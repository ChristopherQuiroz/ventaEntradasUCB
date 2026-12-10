<?php
$config = require __DIR__ . '/local.php';
$jwt = $config['jwt'] ?? [];
$secret = (string) ($jwt['secret'] ?? '');
if (strlen($secret) < 32) {
    throw new RuntimeException('JWT secret must contain at least 32 characters.');
}
define('JWT_SECRET', $secret);
define('JWT_EXPIRE', (int) ($jwt['ttl_seconds'] ?? 3600));
define('JWT_ISSUER', (string) ($jwt['issuer'] ?? 'apiventosucb'));
