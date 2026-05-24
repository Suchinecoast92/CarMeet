<?php
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// POST /participants/register  — registrarse a un evento
if ($method === 'POST' && $id === 'register') {
    $eventId = $body['event_id'] ?? null;
    $carId   = $body['car_id']   ?? null;
    $invite  = $body['invite']   ?? null;

    if (!$eventId || !$carId) {
        http_response_code(422); echo json_encode(['error' => 'event_id y car_id son requeridos']); exit;
    }

    // Verificar que el evento existe y hay cupo
    $stmt = $db->prepare('SELECT id, max_capacity, is_public, invite_token FROM events WHERE id = ? AND status = "published"');
    $stmt->execute([$eventId]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado o no disponible']); exit; }

    if ((int)$event['is_public'] !== 1) {
        if (!$invite || !$event['invite_token'] || !hash_equals((string)$event['invite_token'], (string)$invite)) {
            http_response_code(404);
            echo json_encode(['error' => 'Evento no encontrado o no disponible']);
            exit;
        }
    }

    $stmt = $db->prepare('SELECT COUNT(*) AS cnt FROM event_participants WHERE event_id = ? AND status NOT IN ("no_show", "cancelled")');
    $stmt->execute([$eventId]);
    $cnt = $stmt->fetch()['cnt'];
    if ($cnt >= $event['max_capacity']) { http_response_code(409); echo json_encode(['error' => 'El evento está lleno']); exit; }

    // Verificar que no esté ya registrado
    $stmt = $db->prepare('SELECT id, status FROM event_participants WHERE event_id = ? AND user_id = ?');
    $stmt->execute([$eventId, $payload['sub']]);
    $existing = $stmt->fetch();
    if ($existing && $existing['status'] !== 'cancelled') {
        http_response_code(409);
        echo json_encode(['error' => 'Ya estás registrado en este evento']);
        exit;
    }

    // Verificar que el carro le pertenece
    $stmt = $db->prepare('SELECT id FROM cars WHERE id = ? AND user_id = ? AND is_active = 1');
    $stmt->execute([$carId, $payload['sub']]);
    if (!$stmt->fetch()) { http_response_code(403); echo json_encode(['error' => 'Vehículo no válido']); exit; }

    $qrCode = bin2hex(random_bytes(32));
    if ($existing && $existing['status'] === 'cancelled') {
        try {
            $stmt = $db->prepare('UPDATE event_participants SET car_id = ?, qr_code = ?, status = "registered", registered_at = NOW(), cancelled_at = NULL, cancel_reason = NULL, cancelled_by_user_id = NULL WHERE id = ? AND event_id = ? AND user_id = ?');
            $stmt->execute([$carId, $qrCode, (int)$existing['id'], $eventId, $payload['sub']]);
        } catch (Exception $e) {
            $stmt = $db->prepare('UPDATE event_participants SET car_id = ?, qr_code = ?, status = "registered", registered_at = NOW() WHERE id = ? AND event_id = ? AND user_id = ?');
            $stmt->execute([$carId, $qrCode, (int)$existing['id'], $eventId, $payload['sub']]);
        }
        $participantId = (int)$existing['id'];
    } else {
        $stmt = $db->prepare('INSERT INTO event_participants (event_id, user_id, car_id, qr_code) VALUES (?, ?, ?, ?)');
        $stmt->execute([$eventId, $payload['sub'], $carId, $qrCode]);
        $participantId = $db->lastInsertId();
    }

    $stmt = $db->prepare("
        SELECT ep.id, ep.status, ep.registered_at, ep.qr_code, ep.car_id,
               c.make, c.model, c.year, c.category, c.image_url AS car_image
        FROM event_participants ep
        JOIN cars c ON ep.car_id = c.id
        WHERE ep.id = ?
        LIMIT 1
    ");
    $stmt->execute([$participantId]);

    http_response_code(201);
    echo json_encode(['message' => '¡Registro exitoso!', 'registration' => $stmt->fetch()]);
    exit;
}

if ($method === 'DELETE' && $id && is_numeric($id)) {
    requireRole($payload, ['participant', 'admin']);
    $participantId = (int)$id;

    $stmt = $db->prepare('SELECT id, user_id, status FROM event_participants WHERE id = ?');
    $stmt->execute([$participantId]);
    $participant = $stmt->fetch();
    if (!$participant) {
        http_response_code(404);
        echo json_encode(['error' => 'Registro no encontrado']);
        exit;
    }
    if ((string)$participant['user_id'] !== (string)$payload['sub'] && ($payload['role'] ?? null) !== 'admin') {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
        exit;
    }
    if ($participant['status'] === 'checked_in') {
        http_response_code(409);
        echo json_encode(['error' => 'No puedes cancelar después del check-in']);
        exit;
    }
    if ($participant['status'] === 'cancelled') {
        echo json_encode(['message' => 'Registro ya cancelado']);
        exit;
    }

    try {
        $stmt = $db->prepare('UPDATE event_participants SET status = "cancelled", cancelled_at = NOW(), cancelled_by_user_id = ?, cancel_reason = NULL WHERE id = ?');
        $stmt->execute([$payload['sub'], $participantId]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Sistema de cancelación no inicializado']);
        exit;
    }
    echo json_encode(['message' => 'Registro cancelado']);
    exit;
}

// PUT /participants/{id} — actualizar registro (ej. cambiar auto)
if ($method === 'PUT' && $id && is_numeric($id)) {
    $participantId = (int)$id;
    $carId = $body['car_id'] ?? null;
    if (!$carId) {
        http_response_code(422);
        echo json_encode(['error' => 'car_id es requerido']);
        exit;
    }

    $stmt = $db->prepare('SELECT id, user_id, status, event_id FROM event_participants WHERE id = ?');
    $stmt->execute([$participantId]);
    $participant = $stmt->fetch();
    if (!$participant) {
        http_response_code(404);
        echo json_encode(['error' => 'Registro no encontrado']);
        exit;
    }
    if ((string)$participant['user_id'] !== (string)$payload['sub'] && ($payload['role'] ?? null) !== 'admin') {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
        exit;
    }
    if ($participant['status'] !== 'registered') {
        http_response_code(409);
        echo json_encode(['error' => 'No se puede cambiar el vehículo en este estado']);
        exit;
    }

    $stmt = $db->prepare('SELECT id FROM cars WHERE id = ? AND user_id = ? AND is_active = 1');
    $stmt->execute([(int)$carId, $participant['user_id']]);
    if (!$stmt->fetch()) {
        http_response_code(403);
        echo json_encode(['error' => 'Vehículo no válido']);
        exit;
    }

    $db->prepare('UPDATE event_participants SET car_id = ? WHERE id = ?')->execute([(int)$carId, $participantId]);

    $stmt = $db->prepare("
        SELECT ep.id, ep.status, ep.registered_at, ep.qr_code, ep.car_id,
               c.make, c.model, c.year, c.category, c.image_url AS car_image
        FROM event_participants ep
        JOIN cars c ON ep.car_id = c.id
        WHERE ep.id = ?
        LIMIT 1
    ");
    $stmt->execute([$participantId]);
    echo json_encode(['message' => 'Registro actualizado', 'registration' => $stmt->fetch()]);
    exit;
}

// GET /participants/my-events  — mis eventos registrados
if ($method === 'GET' && $id === 'my-events') {
    $stmt = $db->prepare("
        SELECT ep.id, ep.qr_code, ep.status, ep.registered_at,
               ep.cancelled_at, ep.cancel_reason,
               e.id AS event_id, e.name AS event_name, e.event_date, e.event_time, e.address, e.banner_url, e.type,
               c.make, c.model, c.year, c.category, c.image_url AS car_image
        FROM event_participants ep
        JOIN events e ON ep.event_id = e.id
        JOIN cars   c ON ep.car_id   = c.id
        WHERE ep.user_id = ? AND ep.status != 'no_show'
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
