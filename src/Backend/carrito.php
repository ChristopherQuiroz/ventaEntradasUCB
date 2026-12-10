<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
require_once __DIR__ . '/middleware/authMiddleware.php';
$user = authenticatedUser();
$connection = apiDatabase();
$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    $statement = $connection->prepare(
        'SELECT ci.cart_item_id, ci.event_id, e.name AS event_name,
                e.date_of_event, e.price_for_ticket, ci.quantity, ci.added_at
         FROM cart_items ci INNER JOIN events e ON e.event_id = ci.event_id
         WHERE ci.user_id = :user_id ORDER BY ci.added_at ASC'
    );
    $statement->execute(['user_id' => $user->user_id]);
    $items = $statement->fetchAll();
    apiJson(['success' => true, 'total' => count($items), 'carrito' => $items]);
}

if ($method === 'POST') {
    $data = readJsonBody();
    $eventId = filter_var($data['event_id'] ?? null, FILTER_VALIDATE_INT);
    $quantity = filter_var($data['quantity'] ?? null, FILTER_VALIDATE_INT);
    if (!$eventId || !$quantity || $eventId < 1 || $quantity < 1) {
        apiJson(['success' => false, 'message' => 'event_id y quantity deben ser enteros positivos'], 422);
    }
    $event = $connection->prepare(
        'SELECT event_id, total_of_participants FROM events
         WHERE event_id = :event_id AND date_of_event > CURRENT_TIMESTAMP'
    );
    $event->execute(['event_id' => $eventId]);
    $eventData = $event->fetch();
    if (!$eventData) {
        apiJson(['success' => false, 'message' => 'Evento no encontrado o ya realizado'], 404);
    }
    if ($quantity > (int) $eventData['total_of_participants']) {
        apiJson(['success' => false, 'message' => 'La cantidad supera el aforo del evento'], 422);
    }
    $statement = $connection->prepare(
        'INSERT INTO cart_items (user_id, event_id, quantity)
         VALUES (:user_id, :event_id, :quantity)
         ON DUPLICATE KEY UPDATE quantity = VALUES(quantity),
                                 updated_at = CURRENT_TIMESTAMP'
    );
    $statement->execute([
        'user_id' => $user->user_id, 'event_id' => $eventId, 'quantity' => $quantity,
    ]);
    apiJson(['success' => true, 'message' => 'Carrito actualizado']);
}

if ($method === 'DELETE') {
    $cartItemId = filter_var($_GET['cart_item_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$cartItemId || $cartItemId < 1) {
        apiJson(['success' => false, 'message' => 'Indica un cart_item_id válido'], 422);
    }
    $statement = $connection->prepare(
        'DELETE FROM cart_items WHERE cart_item_id = :cart_item_id AND user_id = :user_id'
    );
    $statement->execute(['cart_item_id' => $cartItemId, 'user_id' => $user->user_id]);
    if ($statement->rowCount() === 0) {
        apiJson(['success' => false, 'message' => 'Artículo de carrito no encontrado'], 404);
    }
    apiJson(['success' => true, 'message' => 'Artículo eliminado del carrito']);
}

header('Allow: GET, POST, DELETE, OPTIONS');
apiJson(['success' => false, 'message' => 'Método HTTP no permitido'], 405);
