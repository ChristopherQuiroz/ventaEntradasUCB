<?php
class Database
{
    public function connect(): PDO
    {
        $config = require __DIR__ . '/local.php';
        $database = $config['database'] ?? [];
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            (string) ($database['host'] ?? '127.0.0.1'),
            (int) ($database['port'] ?? 33065),
            (string) ($database['name'] ?? 'EventosUCB')
        );
        return new PDO($dsn, (string) ($database['username'] ?? 'root'),
            (string) ($database['password'] ?? ''), [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
    }
}
