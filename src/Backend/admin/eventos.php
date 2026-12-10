<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/response.php';
require_once __DIR__ . '/../middleware/authMiddleware.php';

$user = authenticatedUser();
if (($user->user_type ?? '') !== 'admin') {
    apiJson(['success' => false, 'message' => 'Se requieren permisos de administrador'], 403);
}

$connection = apiDatabase();
$method = $_SERVER['REQUEST_METHOD'] ?? '';

function readEventInput(): array
{
    $data = readJsonBody();
    $name = trim((string) ($data['name'] ?? ''));
    $details = trim((string) ($data['details'] ?? ''));
    $type = trim((string) ($data['type_of_event'] ?? ''));
    $date = trim((string) ($data['date_of_event'] ?? ''));
    $price = filter_var($data['price_for_ticket'] ?? null, FILTER_VALIDATE_FLOAT);
    $capacity = filter_var($data['total_of_participants'] ?? null, FILTER_VALIDATE_INT);

    if (mb_strlen($name) < 3 || mb_strlen($name) > 160) {
        apiJson(['success' => false, 'message' => 'Nombre de evento inválido'], 422);
    }
    if (mb_strlen($details) > 2000) {
        apiJson(['success' => false, 'message' => 'La descripción no puede superar los 2000 caracteres'], 422);
    }
    if (mb_strlen($type) < 2 || mb_strlen($type) > 80) {
        apiJson(['success' => false, 'message' => 'Categoría de evento inválida'], 422);
    }
    if ($price === false || $price < 0 || $capacity === false || $capacity < 1) {
        apiJson(['success' => false, 'message' => 'Precio o aforo inválido'], 422);
    }

    try {
        $eventDate = new DateTimeImmutable($date);
    } catch (Throwable) {
        apiJson(['success' => false, 'message' => 'Fecha de evento inválida'], 422);
    }
    if ($eventDate <= new DateTimeImmutable()) {
        apiJson(['success' => false, 'message' => 'La fecha del evento debe ser futura'], 422);
    }

    return [
        'name' => $name,
        'details' => $details !== '' ? $details : null,
        'date_of_event' => $eventDate->format('Y-m-d H:i:s'),
        'type_of_event' => $type,
        'price_for_ticket' => $price,
        'total_of_participants' => $capacity,
    ];
}

if ($method === 'GET') {
    $query = $connection->query(
        'SELECT e.event_id, e.name, e.details, e.date_of_event, e.type_of_event,
                e.price_for_ticket, e.total_of_participants,
                COALESCE(s.amount_sold, 0) AS amount_sold,
                GREATEST(e.total_of_participants - COALESCE(s.amount_sold, 0), 0) AS seats_available
         FROM events e
         LEFT JOIN vw_event_sales_summary s ON s.event_id = e.event_id
         ORDER BY e.date_of_event DESC'
    );
    $events = $query->fetchAll();
    apiJson(['success' => true, 'total' => count($events), 'eventos' => $events]);
}

if ($method === 'POST') {
    $event = readEventInput();
    $statement = $connection->prepare(
        'INSERT INTO events
            (name, details, date_of_event, type_of_event, price_for_ticket, total_of_participants)
         VALUES
            (:name, :details, :date_of_event, :type_of_event, :price_for_ticket, :total_of_participants)'
    );
    $statement->execute($event);
    apiJson([
        'success' => true,
        'message' => 'Evento creado',
        'event_id' => (int) $connection->lastInsertId(),
    ], 201);
}

if ($method === 'PUT') {
    $eventId = filter_var($_GET['event_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$eventId || $eventId < 1) {
        apiJson(['success' => false, 'message' => 'Indica un event_id válido'], 422);
    }
    $event = readEventInput();
    $existing = $connection->prepare(
        'SELECT e.event_id, COUNT(t.ticket_id) AS amount_sold
         FROM events e
         LEFT JOIN tickets t ON t.event_id = e.event_id
         WHERE e.event_id = :event_id
         GROUP BY e.event_id'
    );
    $existing->execute(['event_id' => $eventId]);
    $currentEvent = $existing->fetch();
    if (!$currentEvent) {
        apiJson(['success' => false, 'message' => 'Evento no encontrado'], 404);
    }
    if ($event['total_of_participants'] < (int) $currentEvent['amount_sold']) {
        apiJson(['success' => false, 'message' => 'El aforo no puede ser menor que las entradas emitidas'], 409);
    }
    $statement = $connection->prepare(
        'UPDATE events e
         SET name = :name, details = :details, date_of_event = :date_of_event,
             type_of_event = :type_of_event, price_for_ticket = :price_for_ticket,
             total_of_participants = :total_of_participants
         WHERE e.event_id = :event_id'
    );
    $event['event_id'] = $eventId;
    $statement->execute($event);
    apiJson(['success' => true, 'message' => 'Evento actualizado']);
}

if ($method === 'DELETE') {
    $eventId = filter_var($_GET['event_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$eventId || $eventId < 1) {
        apiJson(['success' => false, 'message' => 'Indica un event_id válido'], 422);
    }
    try {
        $statement = $connection->prepare('DELETE FROM events WHERE event_id = :event_id');
        $statement->execute(['event_id' => $eventId]);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            apiJson(['success' => false, 'message' => 'No se puede eliminar un evento con entradas emitidas'], 409);
        }
        throw $exception;
    }
    if ($statement->rowCount() === 0) {
        apiJson(['success' => false, 'message' => 'Evento no encontrado'], 404);
    }
    apiJson(['success' => true, 'message' => 'Evento eliminado']);
}

header('Allow: GET, POST, PUT, DELETE, OPTIONS');
apiJson(['success' => false, 'message' => 'Método HTTP no permitido'], 405);
