<?php
return [
    'database' => [
        'host' => '127.0.0.1',
        'port' => 33065,
        'name' => 'EventosUCB',
        'username' => 'root',
        'password' => '',
    ],
    'jwt' => [
        'secret' => '__JWT_SECRET__',
        'issuer' => 'apiventosucb',
        'ttl_seconds' => 3600,
    ],
];
