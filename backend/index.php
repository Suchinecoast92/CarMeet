<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/middleware/auth.php';

setCorsHeaders();

$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = str_replace('/carMeet/backend', '', $uri);
$method = $_SERVER['REQUEST_METHOD'];
$parts  = explode('/', trim($uri, '/'));
$route  = $parts[0] ?? '';
$id     = $parts[1] ?? null;

match ($route) {
    'auth'         => require __DIR__ . '/routes/auth.php',
    'events'       => require __DIR__ . '/routes/events.php',
    'cars'         => require __DIR__ . '/routes/cars.php',
    'users'        => require __DIR__ . '/routes/users.php',
    'participants' => require __DIR__ . '/routes/participants.php',
    'checkins'     => require __DIR__ . '/routes/checkins.php',
    'shops'        => require __DIR__ . '/routes/shops.php',
    default        => (function () {
        http_response_code(404);
        echo json_encode(['error' => 'Ruta no encontrada']);
    })()
};
