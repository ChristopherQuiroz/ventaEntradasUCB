<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
require_once __DIR__ . '/middleware/authMiddleware.php';
$user = authenticatedUser();
$connection = apiDatabase();
requireMethod('POST');

try {
    $connection->beginTransaction();
    $cartQuery = $connection->prepare(
        'SELECT cart_item_id, event_id, quantity FROM cart_items
         WHERE user_id = :user_id ORDER BY event_id ASC FOR UPDATE'
    );
    $cartQuery->execute(['user_id' => $user->user_id]);
    $items = $cartQuery->fetchAll();
    if (!$items) {
        throw new DomainException('El carrito está vacío');
    }
    $eventQuery = $connection->prepare(
        'SELECT event_id, name, total_of_participants FROM events
         WHERE event_id = :event_id AND date_of_event > CURRENT_TIMESTAMP FOR UPDATE'
    );
    $salesQuery = $connection->prepare('SELECT COUNT(*) FROM tickets WHERE event_id = :event_id');
    $insertTicket = $connection->prepare(
        'INSERT INTO tickets (user_id, event_id) VALUES (:user_id, :event_id)'
    );
    $deleteCartItem = $connection->prepare(
        'DELETE FROM cart_items WHERE cart_item_id = :cart_item_id AND user_id = :user_id'
    );
    $issuedTickets = [];

    foreach ($items as $item) {
        $eventQuery->execute(['event_id' => $item['event_id']]);
        $event = $eventQuery->fetch();
        if (!$event) {
            throw new DomainException('Uno de los eventos ya no está disponible');
        }
        $salesQuery->execute(['event_id' => $item['event_id']]);
        $sold = (int) $salesQuery->fetchColumn();
        $quantity = (int) $item['quantity'];
        if ($quantity > (int) $event['total_of_participants'] - $sold) {
            throw new DomainException('Aforo insuficiente para el evento: ' . $event['name']);
        }
        for ($i = 0; $i < $quantity; $i++) {
            $insertTicket->execute([
                'user_id' => $user->user_id, 'event_id' => $event['event_id'],
            ]);
            $issuedTickets[] = (int) $connection->lastInsertId();
        }
        $deleteCartItem->execute([
            'cart_item_id' => $item['cart_item_id'], 'user_id' => $user->user_id,
        ]);
    }
    $connection->commit();
    apiJson([
        'success' => true,
        'message' => 'Compra académica registrada; no se procesó ningún pago',
        'total' => count($issuedTickets), 'ticket_ids' => $issuedTickets,
    ], 201);
} catch (DomainException $exception) {
    if ($connection->inTransaction()) {
        $connection->rollBack();
    }
    apiJson(['success' => false, 'message' => $exception->getMessage()], 409);
} catch (Throwable $exception) {
    if ($connection->inTransaction()) {
        $connection->rollBack();
    }
    error_log('EventosUCB checkout failed: ' . $exception->getMessage());
    apiJson(['success' => false, 'message' => 'No se pudo completar la compra'], 500);
}
