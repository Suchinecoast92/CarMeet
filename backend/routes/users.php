<?php
require_once __DIR__ . '/../middleware/sanitize.php';
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// Sanitize inputs for profile update
if ($method === 'PUT' && $id === 'profile') {
    $body = sanitizeInput($body, ['name', 'avatar_url', 'instagram', 'tiktok', 'facebook', 'club', 'bio', 'state', 'city']);
}

// GET /users/profile
if ($method === 'GET' && $id === 'profile') {
    $stmt = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.instagram, u.tiktok, u.facebook, u.club, u.bio, u.state, u.city, r.name AS role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?');
    $stmt->execute([$payload['sub']]);
    echo json_encode($stmt->fetch());
    exit;
}

// PUT /users/profile
if ($method === 'PUT' && $id === 'profile') {
    $allowedFields = ['name', 'avatar_url', 'instagram', 'tiktok', 'facebook', 'club', 'bio', 'state', 'city'];
    $sets = []; $vals = [];
    
    // Validar municipio si se proporciona estado y ciudad
    if (!empty($body['state']) && !empty($body['city'])) {
        $stmt = $db->prepare('SELECT COUNT(*) FROM municipios WHERE estado = ? AND municipio = ?');
        $stmt->execute([$body['state'], $body['city']]);
        if ($stmt->fetchColumn() == 0) {
            http_response_code(422);
            echo json_encode(['error' => 'El municipio seleccionado no es válido para el estado']);
            exit;
        }
    }
    
    foreach ($allowedFields as $f) {
        if (array_key_exists($f, $body)) {
            $val = trim($body[$f]);
            // Permitir string vacío para state/city (se guardará como NULL o vacío según DB)
            if ($val === '' && ($f === 'state' || $f === 'city')) {
                $sets[] = "$f = NULL";
                $vals[] = null;
            } else {
                $sets[] = "$f = ?";
                $vals[] = $val;
            }
        }
    }
    if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
    $vals[] = $payload['sub'];
    $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    echo json_encode(['message' => 'Perfil actualizado']);
    exit;
}

// DELETE /users/profile  — Usuario elimina su propia cuenta
if ($method === 'DELETE' && $id === 'profile') {
    $db->prepare('DELETE FROM users WHERE id = ?')->execute([$payload['sub']]);
    echo json_encode(['message' => 'Cuenta eliminada exitosamente']);
    exit;
}

// GET /users/all  — Admin only
if ($method === 'GET' && $id === 'all') {
    requireRole($payload, ['admin']);
    
    $role = $_GET['role'] ?? null;
    $status = $_GET['status'] ?? null;
    $search = $_GET['search'] ?? null;
    
    $sql = 'SELECT u.id, u.name, u.email, u.avatar_url, u.is_active, u.is_approved, r.name AS role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE 1=1';
    $params = [];
    
    if ($role) {
        $sql .= ' AND r.name = ?';
        $params[] = $role;
    }
    
    if ($status === 'active') {
        $sql .= ' AND u.is_active = 1';
    } elseif ($status === 'blocked') {
        $sql .= ' AND u.is_active = 0';
    }
    
    if ($search) {
        $sql .= ' AND (u.name LIKE ? OR u.email LIKE ?)';
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    $sql .= ' ORDER BY u.created_at DESC';
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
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
    
    // Si se cambia a organizer, establecer is_approved = 0
    if ($roleName === 'organizer') {
        $db->prepare('UPDATE users SET role_id = ?, is_approved = 0 WHERE id = ?')->execute([$role['id'], $userId]);
    } else {
        $db->prepare('UPDATE users SET role_id = ? WHERE id = ?')->execute([$role['id'], $userId]);
    }
    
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

// PUT /users/unblock/{user_id}  — Admin: desbloquear usuario
if ($method === 'PUT' && $id === 'unblock') {
    requireRole($payload, ['admin']);
    $userId = $parts[2] ?? null;
    $db->prepare('UPDATE users SET is_active = 1 WHERE id = ?')->execute([$userId]);
    echo json_encode(['message' => 'Usuario desbloqueado']);
    exit;
}

// GET /users/{id}/events  — Admin: ver eventos de organizador (más específico, va antes)
if ($method === 'GET' && is_numeric($id) && ($parts[2] ?? null) === 'events') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT e.id, e.name, e.event_date, e.address as location, e.status, e.is_public, e.created_at FROM events e WHERE e.organizer_id = ? ORDER BY e.event_date DESC');
    $stmt->execute([$id]);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /users/{id}/cars  — Admin: ver autos de participante (más específico, va antes)
if ($method === 'GET' && is_numeric($id) && ($parts[2] ?? null) === 'cars') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT c.id, c.make, c.model, c.year, c.category, c.image_url, c.created_at FROM cars c WHERE c.user_id = ? ORDER BY c.created_at DESC');
    $stmt->execute([$id]);
    echo json_encode($stmt->fetchAll());
    exit;
}

// PUT /users/{id}/approve  — Admin: aprobar organizador
if ($method === 'PUT' && is_numeric($id) && ($parts[2] ?? null) === 'approve') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('UPDATE users SET is_approved = 1 WHERE id = ?');
    $stmt->execute([$id]);
    echo json_encode(['message' => 'Organizador aprobado']);
    exit;
}

// PUT /users/{id}/reject  — Admin: rechazar organizador
if ($method === 'PUT' && is_numeric($id) && ($parts[2] ?? null) === 'reject') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('UPDATE users SET is_approved = 0 WHERE id = ?');
    $stmt->execute([$id]);
    echo json_encode(['message' => 'Organizador rechazado']);
    exit;
}

// GET /users/{id}  — Admin: ver detalles completos de usuario
if ($method === 'GET' && is_numeric($id)) {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.instagram, u.tiktok, u.facebook, u.club, u.bio, u.state, u.city, u.is_active, r.name AS role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?');
    $stmt->execute([$id]);
    $user = $stmt->fetch();
    if (!$user) { http_response_code(404); echo json_encode(['error' => 'Usuario no encontrado']); exit; }
    echo json_encode($user);
    exit;
}

// PUT /users/{id}  — Admin: editar cualquier campo de usuario
if ($method === 'PUT' && is_numeric($id)) {
    requireRole($payload, ['admin']);
    $body = sanitizeInput($body, ['name', 'email', 'avatar_url', 'instagram', 'tiktok', 'facebook', 'club', 'bio', 'state', 'city', 'is_active']);
    $allowedFields = ['name', 'email', 'avatar_url', 'instagram', 'tiktok', 'facebook', 'club', 'bio', 'state', 'city', 'is_active'];
    $sets = []; $vals = [];
    foreach ($allowedFields as $f) {
        if (array_key_exists($f, $body)) {
            $sets[] = "$f = ?";
            $vals[] = trim($body[$f]);
        }
    }
    if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
    $vals[] = $id;
    $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    echo json_encode(['message' => 'Usuario actualizado']);
    exit;
}

// DELETE /users/{id}  — Admin: eliminar usuario
if ($method === 'DELETE' && is_numeric($id)) {
    requireRole($payload, ['admin']);
    if ($id == $payload['sub']) { http_response_code(403); echo json_encode(['error' => 'No puedes eliminar tu propio usuario']); exit; }
    $db->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
    echo json_encode(['message' => 'Usuario eliminado']);
    exit;
}

// GET /users/{id}/events  — Admin: ver eventos de organizador
if ($method === 'GET' && is_numeric($id) && ($parts[2] ?? null) === 'events') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT e.id, e.name, e.event_date, e.address as location, e.status, e.is_public, e.created_at FROM events e WHERE e.organizer_id = ? ORDER BY e.event_date DESC');
    $stmt->execute([$id]);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /users/{id}/cars  — Admin: ver autos de participante
if ($method === 'GET' && is_numeric($id) && ($parts[2] ?? null) === 'cars') {
    requireRole($payload, ['admin']);
    $stmt = $db->prepare('SELECT c.id, c.make, c.model, c.year, c.category, c.image_url, c.created_at FROM cars c WHERE c.user_id = ? ORDER BY c.created_at DESC');
    $stmt->execute([$id]);
    echo json_encode($stmt->fetchAll());
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
