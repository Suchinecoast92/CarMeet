<?php
require_once __DIR__ . '/../middleware/sanitize.php';
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Sanitize inputs for register
if ($method === 'POST' && $id === 'register') {
    $body = sanitizeInput($body, ['name', 'email']);
}

// POST /auth/register
if ($method === 'POST' && $id === 'register') {
    $name     = trim($body['name'] ?? '');
    $email    = trim($body['email'] ?? '');
    $password = $body['password'] ?? '';
    $role     = trim($body['role'] ?? 'participant');

    if (!$name || !$email || !$password) {
        http_response_code(422);
        echo json_encode(['error' => 'Nombre, correo y contraseña son requeridos']);
        exit;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(422);
        echo json_encode(['error' => 'Correo inválido']);
        exit;
    }
    if (strlen($password) < 8) {
        http_response_code(422);
        echo json_encode(['error' => 'La contraseña debe tener al menos 8 caracteres']);
        exit;
    }
    // Password complexity: at least one uppercase, one lowercase, one number
    if (!preg_match('/[A-Z]/', $password) || !preg_match('/[a-z]/', $password) || !preg_match('/[0-9]/', $password)) {
        http_response_code(422);
        echo json_encode(['error' => 'La contraseña debe contener al menos una mayúscula, una minúscula y un número']);
        exit;
    }

    $stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'El correo ya está registrado']);
        exit;
    }

    // Validar rol
    $validRoles = ['participant', 'organizer'];
    if (!in_array($role, $validRoles)) {
        http_response_code(422);
        echo json_encode(['error' => 'Rol inválido']);
        exit;
    }

    // Obtener role_id
    $stmt = $db->prepare('SELECT id FROM roles WHERE name = ?');
    $stmt->execute([$role]);
    $roleData = $stmt->fetch();
    if (!$roleData) {
        http_response_code(422);
        echo json_encode(['error' => 'Rol no encontrado']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    
    // Organizadores requieren aprobación
    $isApproved = $role === 'organizer' ? 0 : 1;
    
    $stmt = $db->prepare('INSERT INTO users (name, email, password_hash, role_id, is_approved) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$name, $email, $hash, $roleData['id'], $isApproved]);
    $userId = $db->lastInsertId();

    // Si es organizador, no generar token hasta que sea aprobado
    if ($role === 'organizer') {
        http_response_code(201);
        echo json_encode([
            'message' => 'Registro exitoso. Tu cuenta de organizador requiere aprobación del administrador.',
            'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => $role, 'is_approved' => false]
        ]);
        exit;
    }

    $token = generateJWT(['sub' => $userId, 'name' => $name, 'email' => $email, 'role' => $role]);
    http_response_code(201);
    echo json_encode(['token' => $token, 'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => $role]]);
    exit;
}

// POST /auth/login
if ($method === 'POST' && $id === 'login') {
    $email    = trim($body['email'] ?? '');
    $password = $body['password'] ?? '';

    if (!$email || !$password) {
        http_response_code(422);
        echo json_encode(['error' => 'Correo y contraseña son requeridos']);
        exit;
    }

    $stmt = $db->prepare('SELECT u.*, r.name AS role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ? AND u.is_active = 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Credenciales inválidas']);
        exit;
    }

    // Verificar aprobación para organizadores
    if ($user['role'] === 'organizer' && !$user['is_approved']) {
        http_response_code(403);
        echo json_encode(['error' => 'Tu cuenta de organizador aún no ha sido aprobada por el administrador.']);
        exit;
    }

    $token = generateJWT(['sub' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']]);
    unset($user['password_hash']);
    echo json_encode(['token' => $token, 'user' => $user]);
    exit;
}

// GET /auth/me  (verificar token)
if ($method === 'GET' && $id === 'me') {
    $payload = requireAuth();
    $stmt    = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.instagram, u.tiktok, u.facebook, u.club, u.bio, u.state, u.city, r.name AS role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?');
    $stmt->execute([$payload['sub']]);
    $user = $stmt->fetch();
    echo json_encode($user);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
