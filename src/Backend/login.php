<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
require_once __DIR__ . '/config/jwt.php';
require_once __DIR__ . '/vendor/autoload.php';
use Firebase\JWT\JWT;

requireMethod('POST');
$data = readJsonBody();
$email = strtolower(trim((string) ($data['email'] ?? '')));
$password = (string) ($data['password'] ?? '');
if ($email === '' || $password === '') {
    apiJson(['success' => false, 'message' => 'Correo y contraseña son requeridos'], 422);
}
$connection = apiDatabase();
$statement = $connection->prepare(
    'SELECT user_id, name, email, password_hash, user_type, cell_phone, region
     FROM users WHERE email = :email LIMIT 1'
);
$statement->execute(['email' => $email]);
$user = $statement->fetch();
if (!$user || !password_verify($password, $user['password_hash'])) {
    apiJson(['success' => false, 'message' => 'Correo o contraseña incorrectos'], 401);
}
$now = time();
$role = $user['user_type'] === 'admin' ? 'admin' : 'guest';
$publicUser = [
    'user_id' => (int) $user['user_id'], 'name' => $user['name'],
    'email' => $user['email'], 'user_type' => $role,
];
$profileUser = $publicUser + [
    'cell_phone' => $user['cell_phone'], 'region' => $user['region'],
];
$token = JWT::encode([
    'iss' => JWT_ISSUER, 'iat' => $now, 'exp' => $now + JWT_EXPIRE,
    'jti' => bin2hex(random_bytes(16)),
    'user_id' => $publicUser['user_id'], 'user' => $publicUser,
], JWT_SECRET, 'HS256');
apiJson([
    'success' => true, 'token' => $token, 'token_type' => 'Bearer',
    'expires_in' => JWT_EXPIRE, 'user' => $profileUser,
]);
