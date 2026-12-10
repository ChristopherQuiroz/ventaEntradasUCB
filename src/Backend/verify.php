<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/middleware/authMiddleware.php';
$authenticatedUser = authenticatedUser();
$connection = apiDatabase();
$statement = $connection->prepare(
    'SELECT user_id, name, email, user_type, cell_phone, region
     FROM users WHERE user_id = :user_id LIMIT 1'
);
$statement->execute(['user_id' => (int) $authenticatedUser->user_id]);
$user = $statement->fetch();

if (!$user) {
    apiJson(['success' => false, 'message' => 'La cuenta asociada a esta sesión no existe'], 401);
}

apiJson([
    'success' => true,
    'user' => [
        'user_id' => (int) $user['user_id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'user_type' => $user['user_type'] === 'admin' ? 'admin' : 'guest',
        'cell_phone' => $user['cell_phone'],
        'region' => $user['region'],
    ],
]);
