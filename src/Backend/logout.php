<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
require_once __DIR__ . '/middleware/authMiddleware.php';

requireMethod('POST');
$user = authenticatedUser();
$connection = apiDatabase();
$connection->prepare('DELETE FROM revoked_tokens WHERE expires_at <= :now')
    ->execute(['now' => time()]);
$statement = $connection->prepare(
    'INSERT INTO revoked_tokens (token_id, expires_at)
     VALUES (:token_id, :expires_at)
     ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at)'
);
$statement->execute([
    'token_id' => (string) $user->jti,
    'expires_at' => (int) $user->exp,
]);

apiJson(['success' => true, 'message' => 'Sesión cerrada']);
