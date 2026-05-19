<?php
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// GET /users/profile
if ($method === 'GET' && $id === 'profile') {
    $stmt = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.instagram, u.tiktok, u.facebook, u.club, u.bio, u.state, u.city, r.name AS role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?');
    $stmt->execute([$payload['sub']]);
    echo json_encode($stmt->fetch());
    exit;
}

// PUT /users/profile
if ($method === 'PUT' && $id === 'profile') {
    $fields = ['name', 'avatar_url', 'instagram', 'tiktok', 'facebook', 'club', 'bio', 'state', 'city'];
    $sets = []; $vals = [];
    foreach ($fields as $f) { if (array_key_exists($f, $body)) { $sets[] = "$f = ?"; $vals[] = $body[$f]; } }
    if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
    $vals[] = $payload['sub'];
    $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    echo json_encode(['message' => 'Perfil actualizado']);
    exit;
}

// GET /users/all  — Admin only
if ($method === 'GET' && $id === 'all') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.is_active, r.name AS role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id ORDER BY u.created_at DESC');
    $stmt->execute();
    echo json_encode($stmt->fetchAll());
    exit;
}

// PUT /users/role/{user_id}  — Admin: cambiar rol
if ($method === 'PUT' && $id === 'role') {
    requireRole($payload, ['admin']);
    $userId  = $parts[2] ?? null;
    $roleName = $body['role'] ?? null;
    if (!$userId || !$roleName) { http_response_code(422); echo json_encode(['error' => 'user_id y role requeridos']); exit; }
    $stmt = $db->prepare('SELECT id FROM roles WHERE name = ?');
    $stmt->execute([$roleName]);
    $role = $stmt->fetch();
    if (!$role) { http_response_code(422); echo json_encode(['error' => 'Rol inválido']); exit; }
    $db->prepare('UPDATE users SET role_id = ? WHERE id = ?')->execute([$role['id'], $userId]);
    echo json_encode(['message' => 'Rol actualizado']);
    exit;
}

// PUT /users/block/{user_id}  — Admin: bloquear usuario
if ($method === 'PUT' && $id === 'block') {
    requireRole($payload, ['admin']);
    $userId = $parts[2] ?? null;
    $db->prepare('UPDATE users SET is_active = 0 WHERE id = ?')->execute([$userId]);
    echo json_encode(['message' => 'Usuario bloqueado']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
