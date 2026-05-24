<?php
require_once __DIR__ . '/../middleware/sanitize.php';
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Sanitize inputs for shop creation
if ($method === 'POST') {
    $body = sanitizeInput($body, ['name', 'category', 'description', 'logo_url', 'website', 'instagram']);
}

// GET /shops
if ($method === 'GET' && !$id) {
    $where = ['s.is_active = 1']; $params = [];
    if (!empty($_GET['category'])) { $where[] = 's.category = ?'; $params[] = $_GET['category']; }
    $sql = 'SELECT * FROM shops s WHERE ' . implode(' AND ', $where) . ' ORDER BY s.name ASC';
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /shops/{id}
if ($method === 'GET' && $id) {
    $stmt = $db->prepare('SELECT * FROM shops WHERE id = ? AND is_active = 1');
    $stmt->execute([$id]);
    $shop = $stmt->fetch();
    if (!$shop) { http_response_code(404); echo json_encode(['error' => 'Tienda no encontrada']); exit; }
    echo json_encode($shop);
    exit;
}

// POST /shops
if ($method === 'POST') {
    $payload = requireAuth();
    $required = ['name', 'category'];
    foreach ($required as $f) { if (empty($body[$f])) { http_response_code(422); echo json_encode(['error' => "El campo '$f' es requerido"]); exit; } }
    $stmt = $db->prepare('INSERT INTO shops (owner_id, name, category, description, logo_url, website, instagram) VALUES (?,?,?,?,?,?,?)');
    $stmt->execute([$payload['sub'], $body['name'], $body['category'], $body['description'] ?? null, $body['logo_url'] ?? null, $body['website'] ?? null, $body['instagram'] ?? null]);
    http_response_code(201);
    echo json_encode(['id' => $db->lastInsertId(), 'message' => 'Tienda creada']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
