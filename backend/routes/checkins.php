<?php
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

// POST /checkins  — realizar check-in por QR
if ($method === 'POST') {
    requireRole($payload, ['organizer', 'staff', 'admin']);
    $qrCode = $body['qr_code'] ?? null;
    if (!$qrCode) { http_response_code(422); echo json_encode(['error' => 'qr_code es requerido']); exit; }

    $stmt = $db->prepare("
        SELECT ep.id, ep.status, ep.event_id,
               u.name AS user_name, u.avatar_url,
               c.make, c.model, c.year, c.category, c.image_url AS car_image,
               e.name AS event_name
        FROM event_participants ep
        JOIN users u ON ep.user_id = u.id
        JOIN cars  c ON ep.car_id  = c.id
        JOIN events e ON ep.event_id = e.id
        WHERE ep.qr_code = ?
    ");
    $stmt->execute([$qrCode]);
    $participant = $stmt->fetch();

    if (!$participant) { http_response_code(404); echo json_encode(['error' => 'QR no válido']); exit; }
    if ($participant['status'] === 'checked_in') {
        echo json_encode(['warning' => 'Este participante ya hizo check-in', 'participant' => $participant]);
        exit;
    }

    // Actualizar estado
    $db->prepare('UPDATE event_participants SET status = "checked_in" WHERE id = ?')->execute([$participant['id']]);
    // Registrar check-in
    $db->prepare('INSERT INTO checkins (participant_id, scanned_by) VALUES (?, ?)')->execute([$participant['id'], $payload['sub']]);

    echo json_encode(['success' => true, 'message' => '✅ Check-in exitoso', 'participant' => $participant]);
    exit;
}

// GET /checkins/stats/{event_id}  — estadísticas del evento para organizador
if ($method === 'GET' && $id === 'stats') {
    requireRole($payload, ['organizer', 'staff', 'admin']);
    $eventId = $parts[2] ?? null;
    if (!$eventId) { http_response_code(422); echo json_encode(['error' => 'event_id requerido']); exit; }

    $stmt = $db->prepare("
        SELECT
            COUNT(*) AS total_registered,
            SUM(status = 'checked_in') AS total_checked_in,
            SUM(status = 'registered')  AS total_pending,
            e.max_capacity
        FROM event_participants ep
        JOIN events e ON ep.event_id = e.id
        WHERE ep.event_id = ?
    ");
    $stmt->execute([$eventId]);
    $stats = $stmt->fetch();

    // Por categoría
    $stmt2 = $db->prepare("
        SELECT c.category, COUNT(*) AS total
        FROM event_participants ep
        JOIN cars c ON ep.car_id = c.id
        WHERE ep.event_id = ?
        GROUP BY c.category ORDER BY total DESC
    ");
    $stmt2->execute([$eventId]);
    $stats['by_category'] = $stmt2->fetchAll();

    // Últimos check-ins
    $stmt3 = $db->prepare("
        SELECT ch.checkin_time, u.name AS user_name, c.make, c.model, c.category
        FROM checkins ch
        JOIN event_participants ep ON ch.participant_id = ep.id
        JOIN users u ON ep.user_id = u.id
        JOIN cars  c ON ep.car_id  = c.id
        WHERE ep.event_id = ?
        ORDER BY ch.checkin_time DESC LIMIT 10
    ");
    $stmt3->execute([$eventId]);
    $stats['recent_checkins'] = $stmt3->fetchAll();

    echo json_encode($stats);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
