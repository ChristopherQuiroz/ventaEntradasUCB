<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
requireMethod('POST');
$data = readJsonBody();
$name = trim((string) ($data['name'] ?? ''));
$email = strtolower(trim((string) ($data['email'] ?? '')));
$password = (string) ($data['password'] ?? '');
$cellPhone = trim((string) ($data['cell_phone'] ?? ''));
$region = trim((string) ($data['region'] ?? ''));

if ($name === '' || mb_strlen($name) > 120) {
    apiJson(['success' => false, 'message' => 'Nombre inválido'], 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
    apiJson(['success' => false, 'message' => 'Correo inválido'], 422);
}
if (strlen($password) < 8) {
    apiJson(['success' => false, 'message' => 'La contraseña debe tener al menos 8 caracteres'], 422);
}
if (strlen($cellPhone) > 30 || ($cellPhone !== '' && (
    !preg_match('/^[0-9+()\\-\\s]{6,30}$/', $cellPhone)
    || !preg_match('/[0-9]/', $cellPhone)
))) {
    apiJson(['success' => false, 'message' => 'El teléfono debe contener entre 6 y 30 caracteres válidos'], 422);
}
if (mb_strlen($region) > 100) {
    apiJson(['success' => false, 'message' => 'La región no puede superar los 100 caracteres'], 422);
}
$connection = apiDatabase();
try {
    $statement = $connection->prepare(
        'INSERT INTO users (name, email, password_hash, cell_phone, region, user_type)
         VALUES (:name, :email, :password_hash, :cell_phone, :region, :user_type)'
    );
    $statement->execute([
        'name' => $name,
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        'cell_phone' => $cellPhone !== '' ? $cellPhone : null,
        'region' => $region !== '' ? $region : null,
        'user_type' => 'guest',
    ]);
} catch (PDOException $exception) {
    if ($exception->getCode() === '23000') {
        apiJson(['success' => false, 'message' => 'Ya existe una cuenta con ese correo'], 409);
    }
    error_log('EventosUCB registration failed: ' . $exception->getMessage());
    apiJson(['success' => false, 'message' => 'No se pudo registrar el usuario'], 500);
}
apiJson([
    'success' => true, 'message' => 'Usuario registrado',
    'user' => [
        'user_id' => (int) $connection->lastInsertId(),
        'name' => $name, 'email' => $email, 'user_type' => 'guest',
    ],
], 201);
