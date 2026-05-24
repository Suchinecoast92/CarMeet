<?php
require_once __DIR__ . '/../middleware/sanitize.php';
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// Sanitize inputs for car creation/update
if ($method === 'POST' || ($method === 'PUT' && $id)) {
    $body = sanitizeInput($body, ['make', 'model', 'category', 'image_url', 'modifications', 'description', 'instagram']);
}

// GET /cars  — mis vehículos
if ($method === 'GET' && !$id) {
    $userId = $_GET['user_id'] ?? $payload['sub'];
    $stmt   = $db->prepare('SELECT * FROM cars WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC');
    $stmt->execute([$userId]);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /cars/{id}
if ($method === 'GET' && $id) {
    $stmt = $db->prepare('SELECT * FROM cars WHERE id = ? AND is_active = 1');
    $stmt->execute([$id]);
    $car = $stmt->fetch();
    if (!$car) { http_response_code(404); echo json_encode(['error' => 'Vehículo no encontrado']); exit; }
    echo json_encode($car);
    exit;
}

// POST /cars
if ($method === 'POST') {
    $required = ['make', 'model', 'year', 'category'];
    foreach ($required as $f) {
        if (empty($body[$f])) {
            http_response_code(422); echo json_encode(['error' => "El campo '$f' es requerido"]); exit;
        }
    }
    $stmt = $db->prepare('INSERT INTO cars (user_id, make, model, year, category, image_url, modifications, description, instagram) VALUES (?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$payload['sub'], $body['make'], $body['model'], $body['year'], $body['category'], $body['image_url'] ?? null, $body['modifications'] ?? null, $body['description'] ?? null, $body['instagram'] ?? null]);
    http_response_code(201);
    echo json_encode(['id' => $db->lastInsertId(), 'message' => 'Vehículo registrado']);
    exit;
}

// PUT /cars/{id}
if ($method === 'PUT' && $id) {
    $stmt = $db->prepare('SELECT user_id FROM cars WHERE id = ?');
    $stmt->execute([$id]);
    $car = $stmt->fetch();
    if (!$car || $car['user_id'] != $payload['sub']) { http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit; }
    $fields = ['make', 'model', 'year', 'category', 'image_url', 'modifications', 'description', 'instagram'];
    $sets = []; $vals = [];
    foreach ($fields as $f) { if (array_key_exists($f, $body)) { $sets[] = "$f = ?"; $vals[] = $body[$f]; } }
    if ($sets) { $vals[] = $id; $db->prepare('UPDATE cars SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals); }
    echo json_encode(['message' => 'Vehículo actualizado']);
    exit;
}

// DELETE /cars/{id}
if ($method === 'DELETE' && $id) {
    $stmt = $db->prepare('SELECT user_id FROM cars WHERE id = ?');
    $stmt->execute([$id]);
    $car = $stmt->fetch();
    if (!$car || $car['user_id'] != $payload['sub']) { http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit; }
    $db->prepare('UPDATE cars SET is_active = 0 WHERE id = ?')->execute([$id]);
    echo json_encode(['message' => 'Vehículo eliminado']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
