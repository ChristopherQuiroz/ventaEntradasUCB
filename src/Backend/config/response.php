<?php
function apiJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function requireMethod(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method . ', OPTIONS');
        apiJson(['success' => false, 'message' => 'Método HTTP no permitido'], 405);
    }
}
function readJsonBody(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) {
        apiJson(['success' => false, 'message' => 'El cuerpo debe ser JSON válido'], 400);
    }
    return $data;
}
function apiDatabase(): PDO
{
    try {
        require_once __DIR__ . '/database.php';
        return (new Database())->connect();
    } catch (Throwable $exception) {
        error_log('EventosUCB DB connection failed: ' . $exception->getMessage());
        apiJson(['success' => false, 'message' => 'No se pudo conectar a la base de datos'], 503);
    }
}
