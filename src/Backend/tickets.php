<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
require_once __DIR__ . '/middleware/authMiddleware.php';
requireMethod('GET');
$user = authenticatedUser();
$connection = apiDatabase();
$statement = $connection->prepare(
    'SELECT t.ticket_id, t.issued_at, e.event_id, e.name AS event_name,
            e.date_of_event, e.type_of_event
     FROM tickets t INNER JOIN events e ON e.event_id = t.event_id
     WHERE t.user_id = :user_id ORDER BY t.issued_at DESC, t.ticket_id DESC'
);
$statement->execute(['user_id' => $user->user_id]);
$tickets = $statement->fetchAll();
apiJson(['success' => true, 'total' => count($tickets), 'tickets' => $tickets]);
