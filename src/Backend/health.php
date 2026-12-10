<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/response.php';
requireMethod('GET');
apiDatabase();
apiJson(['success' => true, 'status' => 'ok', 'database' => 'connected']);
