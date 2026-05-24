<?php
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'POST' && $id === 'redeem') {
    $token = trim((string)($body['token'] ?? ''));
    if ($token === '') {
        http_response_code(422);
        echo json_encode(['error' => 'token es requerido']);
        exit;
    }

    $hash = hash('sha256', $token);
    $stmt = $db->prepare("
        SELECT est.id, est.event_id, est.label, est.expires_at, est.revoked_at,
               e.name AS event_name
        FROM event_staff_tokens est
        JOIN events e ON est.event_id = e.id
        WHERE est.token_hash = ?
        LIMIT 1
    ");
    $stmt->execute([$hash]);
    $row = $stmt->fetch();

    if (!$row) {
        http_response_code(401);
        echo json_encode(['error' => 'Token inválido']);
        exit;
    }

    if (!empty($row['revoked_at'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Token revocado']);
        exit;
    }

    if (!empty($row['expires_at']) && strtotime($row['expires_at']) <= time()) {
        http_response_code(401);
        echo json_encode(['error' => 'Token expirado']);
        exit;
    }

    $jwt = generateJWT([
        'sub'      => 'staff_token:' . $row['id'],
        'role'     => 'staff_event',
        'event_id' => (int)$row['event_id'],
        'token_id' => (int)$row['id'],
        'label'    => $row['label'] ?? null,
    ]);

    echo json_encode([
        'token' => $jwt,
        'staff' => [
            'role'       => 'staff_event',
            'event_id'   => (int)$row['event_id'],
            'event_name' => $row['event_name'],
            'label'      => $row['label'] ?? null,
            'token_id'   => (int)$row['id'],
        ]
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
