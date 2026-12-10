<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/response.php';
require_once __DIR__ . '/../middleware/authMiddleware.php';

$admin = authenticatedUser();
if (($admin->user_type ?? '') !== 'admin') {
    apiJson(['success' => false, 'message' => 'Se requieren permisos de administrador'], 403);
}

$connection = apiDatabase();
$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    $statement = $connection->query(
        "SELECT user_id, name, email, user_type, cell_phone, region, created_at
         FROM users
         ORDER BY name ASC, email ASC"
    );
    $users = array_map(static function (array $user): array {
        $user['user_id'] = (int) $user['user_id'];
        $user['user_type'] = $user['user_type'] === 'admin' ? 'admin' : 'guest';
        return $user;
    }, $statement->fetchAll());

    apiJson(['success' => true, 'total' => count($users), 'usuarios' => $users]);
}

if ($method === 'PUT') {
    $userId = filter_var($_GET['user_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$userId || $userId < 1) {
        apiJson(['success' => false, 'message' => 'Indica un user_id válido'], 422);
    }
    if ($userId === (int) $admin->user_id) {
        apiJson(['success' => false, 'message' => 'No puedes cambiar tu propio rol'], 409);
    }

    $data = readJsonBody();
    $role = $data['role'] ?? null;
    if (!is_string($role) || !in_array($role, ['admin', 'guest'], true)) {
        apiJson(['success' => false, 'message' => 'El rol debe ser admin o guest'], 422);
    }

    $connection->beginTransaction();
    try {
        $adminIds = [];
        if ($role === 'guest') {
            $admins = $connection->query(
                "SELECT user_id FROM users WHERE user_type = 'admin' ORDER BY user_id FOR UPDATE"
            );
            $adminIds = array_map('intval', $admins->fetchAll(PDO::FETCH_COLUMN));
        }

        $targetStatement = $connection->prepare(
            'SELECT user_id, user_type FROM users WHERE user_id = :user_id FOR UPDATE'
        );
        $targetStatement->execute(['user_id' => $userId]);
        $target = $targetStatement->fetch();
        if (!$target) {
            $connection->rollBack();
            apiJson(['success' => false, 'message' => 'Usuario no encontrado'], 404);
        }

        $currentRole = $target['user_type'] === 'admin' ? 'admin' : 'guest';
        if ($currentRole === 'admin' && $role === 'guest' && count($adminIds) <= 1) {
            $connection->rollBack();
            apiJson(['success' => false, 'message' => 'No puedes cambiar el rol del último administrador'], 409);
        }

        $update = $connection->prepare(
            'UPDATE users SET user_type = :user_type WHERE user_id = :user_id'
        );
        $update->execute(['user_type' => $role, 'user_id' => $userId]);
        $connection->commit();
    } catch (Throwable $exception) {
        if ($connection->inTransaction()) {
            $connection->rollBack();
        }
        throw $exception;
    }

    apiJson(['success' => true, 'message' => 'Rol de usuario actualizado']);
}

header('Allow: GET, PUT, OPTIONS');
apiJson(['success' => false, 'message' => 'Método HTTP no permitido'], 405);
