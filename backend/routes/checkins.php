<?php
$db      = getDB();
$payload = requireAuth();
$body    = json_decode(file_get_contents('php://input'), true) ?? [];

function requireActiveStaffEventToken(PDO $db, array $payload): array {
    $tokenId = $payload['token_id'] ?? null;
    $eventId = $payload['event_id'] ?? null;
    if (!$tokenId || !$eventId) {
        http_response_code(401);
        echo json_encode(['error' => 'Token inválido']);
        exit;
    }

    try {
        $stmt = $db->prepare('SELECT id, event_id, expires_at, revoked_at FROM event_staff_tokens WHERE id = ?');
        $stmt->execute([$tokenId]);
        $row = $stmt->fetch();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Sistema de staff por token no inicializado']);
        exit;
    }
    if (!$row) {
        http_response_code(401);
        echo json_encode(['error' => 'Token inválido']);
        exit;
    }
    if ((string)$row['event_id'] !== (string)$eventId) {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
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
    return $row;
}

// POST /checkins  — realizar check-in por QR
if ($method === 'POST') {
    requireRole($payload, ['organizer', 'staff', 'staff_event', 'admin']);
    $qrRaw = $body['qr_code'] ?? null;
    $expectedEventId = $body['event_id'] ?? null;
    if (!$qrRaw) { http_response_code(422); echo json_encode(['error' => 'qr_code es requerido']); exit; }

    $qrCode = trim((string)$qrRaw);
    if (preg_match('/[a-f0-9]{64}/i', $qrCode, $m)) {
        $qrCode = strtolower($m[0]);
    }
    if ($qrCode === '') { http_response_code(422); echo json_encode(['error' => 'qr_code es requerido']); exit; }

    if (($payload['role'] ?? null) === 'staff_event') {
        requireActiveStaffEventToken($db, $payload);
        if ($expectedEventId === null) {
            $expectedEventId = $payload['event_id'] ?? null;
        }
    }

    $stmt = $db->prepare("
        SELECT ep.id, ep.status, ep.event_id,
               u.name AS user_name, u.avatar_url, u.instagram,
               c.make, c.model, c.year, c.category, c.image_url AS car_image,
               e.name AS event_name, e.status AS event_status, e.organizer_id
        FROM event_participants ep
        JOIN users u ON ep.user_id = u.id
        JOIN cars  c ON ep.car_id  = c.id
        JOIN events e ON ep.event_id = e.id
        WHERE ep.qr_code = ?
    ");
    $stmt->execute([$qrCode]);
    $participant = $stmt->fetch();

    if (!$participant) { http_response_code(404); echo json_encode(['error' => 'QR no válido']); exit; }

    if ($expectedEventId !== null && (string)$participant['event_id'] !== (string)$expectedEventId) {
        http_response_code(409);
        echo json_encode(['error' => 'El QR pertenece a otro evento']);
        exit;
    }

    if ($participant['event_status'] !== 'published') {
        http_response_code(409);
        echo json_encode(['error' => 'El evento no está disponible para check-in']);
        exit;
    }

    if ($payload['role'] === 'organizer' && (string)$participant['organizer_id'] !== (string)$payload['sub']) {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
        exit;
    }

    if ($payload['role'] === 'staff') {
        $stmtA = $db->prepare('SELECT 1 FROM event_staff WHERE event_id = ? AND user_id = ?');
        $stmtA->execute([$participant['event_id'], $payload['sub']]);
        if (!$stmtA->fetchColumn()) {
            http_response_code(403);
            echo json_encode(['error' => 'No autorizado']);
            exit;
        }
    }

    if ($participant['status'] === 'cancelled' || $participant['status'] === 'no_show') {
        http_response_code(409);
        echo json_encode(['error' => 'Registro no válido para check-in']);
        exit;
    }

    if ($participant['status'] === 'checked_in') {
        echo json_encode(['warning' => 'Este participante ya hizo check-in', 'participant' => $participant]);
        exit;
    }

    // Actualizar estado
    $db->prepare('UPDATE event_participants SET status = "checked_in" WHERE id = ?')->execute([$participant['id']]);
    // Registrar check-in
    try {
        if (($payload['role'] ?? null) === 'staff_event') {
            $db->prepare('INSERT INTO checkins (participant_id, scanned_by, scanned_by_token_id) VALUES (?, NULL, ?)')
               ->execute([$participant['id'], $payload['token_id']]);
        } else {
            $db->prepare('INSERT INTO checkins (participant_id, scanned_by, scanned_by_token_id) VALUES (?, ?, NULL)')
               ->execute([$participant['id'], $payload['sub']]);
        }
    } catch (Exception $e) {
        if (($payload['role'] ?? null) === 'staff_event') {
            http_response_code(500);
            echo json_encode(['error' => 'Sistema de staff por token no inicializado']);
            exit;
        }
        $db->prepare('INSERT INTO checkins (participant_id, scanned_by) VALUES (?, ?)')
           ->execute([$participant['id'], $payload['sub']]);
    }

    echo json_encode(['success' => true, 'message' => '✅ Check-in exitoso', 'participant' => $participant]);
    exit;
}

// GET /checkins/stats/{event_id}  — estadísticas del evento para organizador
if ($method === 'GET' && $id === 'stats') {
    requireRole($payload, ['organizer', 'staff', 'staff_event', 'admin']);
    $eventId = $parts[2] ?? null;
    if (!$eventId) { http_response_code(422); echo json_encode(['error' => 'event_id requerido']); exit; }

    if ($payload['role'] !== 'admin') {
        if ($payload['role'] === 'staff_event') {
            requireActiveStaffEventToken($db, $payload);
            if ((string)($payload['event_id'] ?? '') !== (string)$eventId) {
                http_response_code(403);
                echo json_encode(['error' => 'No autorizado']);
                exit;
            }
        }
        if ($payload['role'] === 'organizer') {
            $stmtA = $db->prepare('SELECT 1 FROM events WHERE id = ? AND organizer_id = ?');
            $stmtA->execute([$eventId, $payload['sub']]);
            if (!$stmtA->fetchColumn()) {
                http_response_code(403);
                echo json_encode(['error' => 'No autorizado']);
                exit;
            }
        }

        if ($payload['role'] === 'staff') {
            $stmtA = $db->prepare('SELECT 1 FROM event_staff WHERE event_id = ? AND user_id = ?');
            $stmtA->execute([$eventId, $payload['sub']]);
            if (!$stmtA->fetchColumn()) {
                http_response_code(403);
                echo json_encode(['error' => 'No autorizado']);
                exit;
            }
        }
    }

    $stmt = $db->prepare("
        SELECT
            COUNT(ep.id) AS total_registered,
            COALESCE(SUM(ep.status = 'checked_in'), 0) AS total_checked_in,
            COALESCE(SUM(ep.status = 'registered'), 0) AS total_pending,
            e.max_capacity
        FROM events e
        LEFT JOIN event_participants ep
            ON ep.event_id = e.id
           AND ep.status NOT IN ('cancelled', 'no_show')
        WHERE e.id = ?
    ");
    $stmt->execute([$eventId]);
    $stats = $stmt->fetch(PDO::FETCH_ASSOC);

    // Por categoría
    $stmt2 = $db->prepare("
        SELECT c.category, COUNT(*) AS total
        FROM event_participants ep
        JOIN cars c ON ep.car_id = c.id
        WHERE ep.event_id = ? AND ep.status NOT IN ('cancelled', 'no_show')
        GROUP BY c.category ORDER BY total DESC
    ");
    $stmt2->execute([$eventId]);
    $stats['by_category'] = $stmt2->fetchAll(PDO::FETCH_ASSOC);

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
    $stats['recent_checkins'] = $stmt3->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($stats);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
