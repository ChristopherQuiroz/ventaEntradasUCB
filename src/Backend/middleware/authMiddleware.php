<?php
require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../config/jwt.php';
require_once __DIR__ . '/../config/response.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

function authenticatedUser(): object
{
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authorization = $_SERVER['HTTP_AUTHORIZATION']
        ?? $headers['Authorization'] ?? $headers['authorization'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', trim($authorization), $matches)) {
        apiJson(['success' => false, 'message' => 'Se requiere un token Bearer'], 401);
    }
    try {
        $decoded = JWT::decode(trim($matches[1]), new Key(JWT_SECRET, 'HS256'));
        if (
            !isset($decoded->user_id, $decoded->jti, $decoded->exp, $decoded->iss)
            || (int) $decoded->user_id < 1
            || !preg_match('/^[a-f0-9]{32}$/', (string) $decoded->jti)
            || $decoded->iss !== JWT_ISSUER
        ) {
            throw new UnexpectedValueException('Missing required JWT claims.');
        }
    } catch (Throwable $exception) {
        apiJson(['success' => false, 'message' => 'Token inválido o expirado'], 401);
    }

    $connection = apiDatabase();
    try {
        $revoked = $connection->prepare(
            'SELECT 1 FROM revoked_tokens WHERE token_id = :token_id AND expires_at > :now LIMIT 1'
        );
        $revoked->execute(['token_id' => (string) $decoded->jti, 'now' => time()]);
    } catch (PDOException $exception) {
        error_log('EventosUCB token revocation lookup failed: ' . $exception->getMessage());
        apiJson(['success' => false, 'message' => 'La base de datos requiere la migración de seguridad 003'], 503);
    }
    if ($revoked->fetchColumn()) {
        apiJson(['success' => false, 'message' => 'La sesión ya fue cerrada'], 401);
    }

    $account = $connection->prepare('SELECT user_type FROM users WHERE user_id = :user_id LIMIT 1');
    $account->execute(['user_id' => (int) $decoded->user_id]);
    $userType = $account->fetchColumn();
    if ($userType === false) {
        apiJson(['success' => false, 'message' => 'La cuenta asociada a esta sesión no existe'], 401);
    }
    $decoded->user_type = $userType === 'admin' ? 'admin' : 'guest';
    return $decoded;
}
