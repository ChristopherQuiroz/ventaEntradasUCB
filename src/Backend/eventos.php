<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
requireMethod('GET');
$connection = apiDatabase();
$eventId = filter_var($_GET['event_id'] ?? null, FILTER_VALIDATE_INT);
$search = trim((string) ($_GET['search'] ?? ''));
if (array_key_exists('event_id', $_GET) && ($eventId === false || $eventId < 1)) {
    apiJson(['success' => false, 'message' => 'Indica un event_id válido'], 422);
}
$sql = 'SELECT e.event_id, e.name, e.details, e.date_of_event, e.type_of_event,
               e.price_for_ticket, e.total_of_participants, e.image_url, e.image_alt,
               COALESCE(s.amount_sold, 0) AS amount_sold,
               GREATEST(e.total_of_participants - COALESCE(s.amount_sold, 0), 0) AS seats_available
        FROM events e
        LEFT JOIN vw_event_sales_summary s ON s.event_id = e.event_id';
$conditions = [];
$parameters = [];

if ($eventId !== false && $eventId !== null) {
    $conditions[] = 'e.event_id = :event_id';
    $parameters['event_id'] = $eventId;
} else {
    $conditions[] = 'e.date_of_event >= CURRENT_TIMESTAMP';
}

if ($search !== '') {
    $conditions[] = '(e.name LIKE :search_name OR e.details LIKE :search_details OR e.type_of_event LIKE :search_type)';
    $searchPattern = '%' . $search . '%';
    $parameters['search_name'] = $searchPattern;
    $parameters['search_details'] = $searchPattern;
    $parameters['search_type'] = $searchPattern;
}

$sql .= ' WHERE ' . implode(' AND ', $conditions) . ' ORDER BY e.date_of_event ASC';
$query = $connection->prepare($sql);
$query->execute($parameters);
$events = $query->fetchAll();
apiJson(['success' => true, 'total' => count($events), 'eventos' => $events]);
