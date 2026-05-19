<?php
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// POST /participants/register  — registrarse a un evento
if ($method === 'POST' && $id === 'register') {
    $eventId = $body['event_id'] ?? null;
    $carId   = $body['car_id']   ?? null;

    if (!$eventId || !$carId) {
        http_response_code(422); echo json_encode(['error' => 'event_id y car_id son requeridos']); exit;
    }

    // Verificar que el evento existe y hay cupo
    $stmt = $db->prepare('SELECT id, max_capacity FROM events WHERE id = ? AND status = "published"');
    $stmt->execute([$eventId]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado o no disponible']); exit; }

    $stmt = $db->prepare('SELECT COUNT(*) AS cnt FROM event_participants WHERE event_id = ? AND status != "no_show"');
    $stmt->execute([$eventId]);
    $cnt = $stmt->fetch()['cnt'];
    if ($cnt >= $event['max_capacity']) { http_response_code(409); echo json_encode(['error' => 'El evento está lleno']); exit; }

    // Verificar que no esté ya registrado
    $stmt = $db->prepare('SELECT id FROM event_participants WHERE event_id = ? AND user_id = ?');
    $stmt->execute([$eventId, $payload['sub']]);
    if ($stmt->fetch()) { http_response_code(409); echo json_encode(['error' => 'Ya estás registrado en este evento']); exit; }

    // Verificar que el carro le pertenece
    $stmt = $db->prepare('SELECT id FROM cars WHERE id = ? AND user_id = ? AND is_active = 1');
    $stmt->execute([$carId, $payload['sub']]);
    if (!$stmt->fetch()) { http_response_code(403); echo json_encode(['error' => 'Vehículo no válido']); exit; }

    $qrCode = bin2hex(random_bytes(32));
    $stmt = $db->prepare('INSERT INTO event_participants (event_id, user_id, car_id, qr_code) VALUES (?, ?, ?, ?)');
    $stmt->execute([$eventId, $payload['sub'], $carId, $qrCode]);
    $participantId = $db->lastInsertId();

    http_response_code(201);
    echo json_encode(['id' => $participantId, 'qr_code' => $qrCode, 'message' => '¡Registro exitoso!']);
    exit;
}

// GET /participants/my-events  — mis eventos registrados
if ($method === 'GET' && $id === 'my-events') {
    $stmt = $db->prepare("
        SELECT ep.id, ep.qr_code, ep.status, ep.registered_at,
               e.name AS event_name, e.event_date, e.event_time, e.address, e.banner_url, e.type,
               c.make, c.model, c.year, c.category, c.image_url AS car_image
        FROM event_participants ep
        JOIN events e ON ep.event_id = e.id
        JOIN cars   c ON ep.car_id   = c.id
        WHERE ep.user_id = ?
        ORDER BY e.event_date DESC
    ");
    $stmt->execute([$payload['sub']]);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /participants/verify/{qr_code}  — verificar QR
if ($method === 'GET' && $id === 'verify') {
    requireRole($payload, ['organizer', 'staff', 'admin']);
    $qr = $parts[2] ?? null;
    if (!$qr) { http_response_code(422); echo json_encode(['error' => 'QR requerido']); exit; }

    $stmt = $db->prepare("
        SELECT ep.id, ep.status, ep.registered_at, ep.qr_code,
               u.name AS user_name, u.avatar_url, u.instagram,
               c.make, c.model, c.year, c.category, c.image_url AS car_image,
               e.name AS event_name, e.event_date
        FROM event_participants ep
        JOIN users  u ON ep.user_id  = u.id
        JOIN cars   c ON ep.car_id   = c.id
        JOIN events e ON ep.event_id = e.id
        WHERE ep.qr_code = ?
    ");
    $stmt->execute([$qr]);
    $data = $stmt->fetch();
    if (!$data) { http_response_code(404); echo json_encode(['error' => 'QR no válido o no encontrado']); exit; }
    echo json_encode($data);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
