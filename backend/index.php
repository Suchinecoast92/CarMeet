<?php
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/middleware/auth.php';
require_once __DIR__ . '/middleware/rate_limit.php';

setCorsHeaders();

$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = str_replace('/carMeet/backend', '', $uri);
$method = $_SERVER['REQUEST_METHOD'];
$parts  = explode('/', trim($uri, '/'));
$route  = $parts[0] ?? '';
$id     = $parts[1] ?? null;

// Apply rate limiting to sensitive endpoints
if (in_array($route, ['auth'])) {
    requireRateLimit(maxRequests: 10, windowSeconds: 60); // 10 requests per minute for auth
}
if (in_array($route, ['checkins', 'participants'])) {
    requireRateLimit(maxRequests: 30, windowSeconds: 60); // 30 requests per minute for checkins/participants
}
if (in_array($route, ['events', 'cars', 'shops'])) {
    requireRateLimit(maxRequests: 60, windowSeconds: 60); // 60 requests per minute for general endpoints
}

match ($route) {
    'auth'         => require __DIR__ . '/routes/auth.php',
    'events'       => require __DIR__ . '/routes/events.php',
    'cars'         => require __DIR__ . '/routes/cars.php',
    'users'        => require __DIR__ . '/routes/users.php',
    'participants' => require __DIR__ . '/routes/participants.php',
    'checkins'     => require __DIR__ . '/routes/checkins.php',
    'staff'        => require __DIR__ . '/routes/staff.php',
    'shops'        => require __DIR__ . '/routes/shops.php',
    'municipios'   => require __DIR__ . '/routes/municipios.php',
    default        => (function () {
        http_response_code(404);
        echo json_encode(['error' => 'Ruta no encontrada']);
    })()
};
