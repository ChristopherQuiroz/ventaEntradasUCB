<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
apiJson([
    'success' => true,
    'name' => 'EventosUCB API',
    'version' => '1.0',
    'endpoints' => [
        'GET /health.php', 'GET /eventos.php', 'POST /register.php',
        'POST /login.php', 'GET /verify.php', 'POST /logout.php',
        'GET|POST|DELETE /carrito.php', 'POST /comprar.php', 'GET /tickets.php',
        'GET|POST|PUT|DELETE /admin/eventos.php',
    ],
]);
