<?php
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// POST /auth/register
if ($method === 'POST' && $id === 'register') {
    $name     = trim($body['name'] ?? '');
    $email    = trim($body['email'] ?? '');
    $password = $body['password'] ?? '';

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

    $stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'El correo ya está registrado']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $db->prepare('INSERT INTO users (name, email, password_hash, role_id) VALUES (?, ?, ?, 4)');
    $stmt->execute([$name, $email, $hash]);
    $userId = $db->lastInsertId();

    $token = generateJWT(['sub' => $userId, 'name' => $name, 'email' => $email, 'role' => 'participant']);
    http_response_code(201);
    echo json_encode(['token' => $token, 'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => 'participant']]);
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

    $token = generateJWT(['sub' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']]);
    unset($user['password_hash']);
    echo json_encode(['token' => $token, 'user' => $user]);
    exit;
}

// GET /auth/me  (verificar token)
if ($method === 'GET' && $id === 'me') {
    $payload = requireAuth();
    $stmt    = $db->prepare('SELECT u.id, u.name, u.email, u.avatar_url, u.instagram, u.tiktok, u.facebook, r.name AS role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?');
    $stmt->execute([$payload['sub']]);
    $user = $stmt->fetch();
    echo json_encode($user);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
