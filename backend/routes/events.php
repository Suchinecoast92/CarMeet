<?php
require_once __DIR__ . '/../middleware/sanitize.php';
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Sanitize inputs for event creation/update
if ($method === 'POST' || ($method === 'PUT' && $id && is_numeric($id))) {
    $body = sanitizeInput($body, ['name', 'description', 'address', 'banner_url', 'type', 'rules']);
}

function eventOptionalPayload(): ?array {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!str_starts_with($authHeader, 'Bearer ')) return null;
    $token = substr($authHeader, 7);
    return verifyJWT($token);
}

function eventNewInviteToken(): string {
    return bin2hex(random_bytes(32));
}

function eventStaffNewPlainToken(): string {
    return bin2hex(random_bytes(24));
}

if ($id && is_numeric($id) && (($parts[2] ?? null) === 'participants')) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);
    $eventId = (int)$id;

    $participantId = $parts[3] ?? null;
    $action = $parts[4] ?? null;

    if ($method === 'PUT' && $participantId && is_numeric($participantId) && $action === 'cancel') {
        $stmtO = $db->prepare('SELECT organizer_id FROM events WHERE id = ?');
        $stmtO->execute([$eventId]);
        $ev = $stmtO->fetch();
        if (!$ev) {
            http_response_code(404);
            echo json_encode(['error' => 'Evento no encontrado']);
            exit;
        }
        if ($payload['role'] !== 'admin' && (string)$ev['organizer_id'] !== (string)$payload['sub']) {
            http_response_code(403);
            echo json_encode(['error' => 'No autorizado']);
            exit;
        }

        $stmtP = $db->prepare('SELECT id, status FROM event_participants WHERE id = ? AND event_id = ?');
        $stmtP->execute([(int)$participantId, $eventId]);
        $participant = $stmtP->fetch();
        if (!$participant) {
            http_response_code(404);
            echo json_encode(['error' => 'Registro no encontrado']);
            exit;
        }
        if ($participant['status'] === 'cancelled') {
            echo json_encode(['message' => 'Registro ya cancelado']);
            exit;
        }
        if ($participant['status'] === 'checked_in' && ($payload['role'] ?? null) !== 'admin') {
            http_response_code(409);
            echo json_encode(['error' => 'No se puede cancelar después del check-in']);
            exit;
        }

        $reason = isset($body['reason']) ? trim((string)$body['reason']) : null;
        if ($reason === '') $reason = null;

        try {
            $stmtU = $db->prepare('UPDATE event_participants SET status = "cancelled", cancelled_at = NOW(), cancel_reason = ?, cancelled_by_user_id = ? WHERE id = ? AND event_id = ?');
            $stmtU->execute([$reason, $payload['sub'], (int)$participantId, $eventId]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Sistema de cancelación no inicializado']);
            exit;
        }

        echo json_encode(['message' => 'Registro cancelado']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

// /events/{id}/staff-tokens  (organizer/admin)
if ($id && is_numeric($id) && (($parts[2] ?? null) === 'staff-tokens')) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);
    $eventId = (int)$id;

    $stmtO = $db->prepare('SELECT organizer_id FROM events WHERE id = ?');
    $stmtO->execute([$eventId]);
    $ev = $stmtO->fetch();
    if (!$ev) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }
    if ($payload['role'] !== 'admin' && (string)$ev['organizer_id'] !== (string)$payload['sub']) {
        http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit;
    }

    $tokenId = $parts[3] ?? null;

    if ($method === 'GET' && !$tokenId) {
        $stmt = $db->prepare('SELECT id, label, expires_at, revoked_at, created_at FROM event_staff_tokens WHERE event_id = ? ORDER BY created_at DESC');
        $stmt->execute([$eventId]);
        echo json_encode($stmt->fetchAll());
        exit;
    }

    if ($method === 'POST' && !$tokenId) {
        $label = isset($body['label']) ? trim((string)$body['label']) : '';
        if ($label === '') {
            http_response_code(422);
            echo json_encode(['error' => 'El nombre es obligatorio']);
            exit;
        }

        $endDate = null;
        try {
            $stmtD = $db->prepare('SELECT COALESCE(event_end_date, event_date) AS end_date FROM events WHERE id = ?');
            $stmtD->execute([$eventId]);
            $endDate = $stmtD->fetchColumn();
        } catch (Exception $e) {
            $stmtD = $db->prepare('SELECT event_date AS end_date FROM events WHERE id = ?');
            $stmtD->execute([$eventId]);
            $endDate = $stmtD->fetchColumn();
        }
        $expiresAt = $endDate ? ((string)$endDate . ' 23:59:59') : null;

        $plain = eventStaffNewPlainToken();
        $hash = hash('sha256', $plain);

        $stmt = $db->prepare('INSERT INTO event_staff_tokens (event_id, label, token_hash, expires_at) VALUES (?, ?, ?, ?)');
        $stmt->execute([$eventId, $label, $hash, $expiresAt]);
        $newId = $db->lastInsertId();
        http_response_code(201);
        echo json_encode(['token_id' => $newId, 'token' => $plain, 'label' => $label, 'expires_at' => $expiresAt]);
        exit;
    }

    if ($method === 'POST' && $tokenId && is_numeric($tokenId)) {
        $stmt = $db->prepare('SELECT id, label, revoked_at FROM event_staff_tokens WHERE id = ? AND event_id = ?');
        $stmt->execute([(int)$tokenId, $eventId]);
        $token = $stmt->fetch();
        if (!$token) {
            http_response_code(404);
            echo json_encode(['error' => 'Token no encontrado']);
            exit;
        }
        if (!empty($token['revoked_at'])) {
            http_response_code(409);
            echo json_encode(['error' => 'Este token está revocado, crea uno nuevo']);
            exit;
        }

        $endDate = null;
        try {
            $stmtD = $db->prepare('SELECT COALESCE(event_end_date, event_date) AS end_date FROM events WHERE id = ?');
            $stmtD->execute([$eventId]);
            $endDate = $stmtD->fetchColumn();
        } catch (Exception $e) {
            $stmtD = $db->prepare('SELECT event_date AS end_date FROM events WHERE id = ?');
            $stmtD->execute([$eventId]);
            $endDate = $stmtD->fetchColumn();
        }
        $expiresAt = $endDate ? ((string)$endDate . ' 23:59:59') : null;

        $plain = eventStaffNewPlainToken();
        $hash  = hash('sha256', $plain);

        $stmtU = $db->prepare('UPDATE event_staff_tokens SET token_hash = ?, expires_at = ?, revoked_at = NULL WHERE id = ? AND event_id = ?');
        $stmtU->execute([$hash, $expiresAt, (int)$tokenId, $eventId]);

        echo json_encode([
            'token_id'   => (int)$tokenId,
            'token'      => $plain,
            'label'      => $token['label'],
            'expires_at' => $expiresAt,
        ]);
        exit;
    }

    if ($method === 'PUT' && $tokenId && is_numeric($tokenId)) {
        $label = isset($body['label']) ? trim((string)$body['label']) : '';
        if ($label === '') {
            http_response_code(422);
            echo json_encode(['error' => 'El nombre es obligatorio']);
            exit;
        }

        $stmt = $db->prepare('UPDATE event_staff_tokens SET label = ? WHERE id = ? AND event_id = ?');
        $stmt->execute([$label, (int)$tokenId, $eventId]);
        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Token no encontrado']);
            exit;
        }
        echo json_encode(['message' => 'Token actualizado']);
        exit;
    }

    if ($method === 'DELETE' && $tokenId && is_numeric($tokenId)) {
        $stmt = $db->prepare('UPDATE event_staff_tokens SET revoked_at = NOW() WHERE id = ? AND event_id = ? AND revoked_at IS NULL');
        $stmt->execute([(int)$tokenId, $eventId]);
        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Token no encontrado']);
            exit;
        }
        echo json_encode(['message' => 'Token revocado']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

// GET /events?mine=1  — listado del organizador (incluye historial)
if ($method === 'GET' && !$id && (($_GET['mine'] ?? null) === '1')) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);

    $where  = ['e.organizer_id = ?'];
    $params = [$payload['sub']];

    if (!empty($_GET['search'])) {
        $where[]  = '(e.name LIKE ? OR e.address LIKE ?)';
        $params[] = '%' . $_GET['search'] . '%';
        $params[] = '%' . $_GET['search'] . '%';
    }
    if (!empty($_GET['type'])) {
        $where[]  = 'e.type = ?';
        $params[] = $_GET['type'];
    }
    if (!empty($_GET['date_from'])) {
        $where[]  = 'e.event_date >= ?';
        $params[] = $_GET['date_from'];
    }
    if (!empty($_GET['date_to'])) {
        $where[]  = 'e.event_date <= ?';
        $params[] = $_GET['date_to'];
    }

    $whereSQL = implode(' AND ', $where);
    $stmt = $db->prepare("
        SELECT e.*, u.name AS organizer_name,
               COUNT(ep.id) AS participant_count
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.status NOT IN ('no_show', 'cancelled')
        WHERE $whereSQL
        GROUP BY e.id
        ORDER BY e.event_date DESC
        LIMIT 200
    ");
    $stmt->execute($params);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /events  — listado público con filtros
if ($method === 'GET' && !$id) {
    $where  = ['e.status = "published"', 'e.is_public = 1'];
    $params = [];

    if (!empty($_GET['search'])) {
        // Usar LIKE con índices (más compatible y rápido)
        $where[]  = '(e.name LIKE ? OR e.address LIKE ?)';
        $params[] = '%' . $_GET['search'] . '%';
        $params[] = '%' . $_GET['search'] . '%';
    }
    if (!empty($_GET['type'])) {
        $where[]  = 'e.type = ?';
        $params[] = $_GET['type'];
    }
    if (!empty($_GET['date_from'])) {
        $where[]  = 'e.event_date >= ?';
        $params[] = $_GET['date_from'];
    }
    if (!empty($_GET['date_to'])) {
        $where[]  = 'e.event_date <= ?';
        $params[] = $_GET['date_to'];
    }
    if (!empty($_GET['state'])) {
        $where[]  = 'e.state = ?';
        $params[] = $_GET['state'];
    }
    if (!empty($_GET['city'])) {
        $where[]  = 'e.city = ?';
        $params[] = $_GET['city'];
    }
    if (isset($_GET['upcoming']) && $_GET['upcoming'] === '1') {
        $where[]  = 'e.event_date >= CURDATE()';
    }

    $limit = !empty($_GET['limit']) ? (int)$_GET['limit'] : 50;
    $offset = !empty($_GET['offset']) ? (int)$_GET['offset'] : 0;
    $limitSQL = " LIMIT $limit OFFSET $offset";

    $whereSQL = implode(' AND ', $where);
    $stmt = $db->prepare("
        SELECT e.*, u.name AS organizer_name,
               COUNT(ep.id) AS participant_count
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.status NOT IN ('no_show', 'cancelled')
        WHERE $whereSQL
        GROUP BY e.id
        ORDER BY e.event_date ASC
        $limitSQL
    ");
    $stmt->execute($params);
    echo json_encode($stmt->fetchAll());
    exit;
}

// GET /events/{id}
if ($method === 'GET' && $id) {
    $stmt = $db->prepare("
        SELECT e.*, u.name AS organizer_name, u.instagram AS organizer_instagram,
               COUNT(ep.id) AS participant_count
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.status NOT IN ('no_show', 'cancelled')
        WHERE e.id = ?
        GROUP BY e.id
    ");
    $stmt->execute([$id]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }

    $invite = $_GET['invite'] ?? null;
    $payload = eventOptionalPayload();

    $isOwner = $payload && $payload['role'] === 'organizer' && (string)$event['organizer_id'] === (string)$payload['sub'];
    $isAdmin = $payload && $payload['role'] === 'admin';
    $isStaff = $payload && $payload['role'] === 'staff';
    $isStaffEvent = $payload && $payload['role'] === 'staff_event';
    $isAssignedStaff = false;
    if ($isStaff) {
        $stmtA = $db->prepare('SELECT 1 FROM event_staff WHERE event_id = ? AND user_id = ?');
        $stmtA->execute([$event['id'], $payload['sub']]);
        $isAssignedStaff = (bool)$stmtA->fetchColumn();
    }

    $isTokenStaff = false;
    if ($isStaffEvent) {
        $tokenId = $payload['token_id'] ?? null;
        $tokenEventId = $payload['event_id'] ?? null;
        if ($tokenId && $tokenEventId && (string)$tokenEventId === (string)$event['id']) {
            $stmtT = $db->prepare('SELECT 1 FROM event_staff_tokens WHERE id = ? AND event_id = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())');
            $stmtT->execute([(int)$tokenId, (int)$event['id']]);
            $isTokenStaff = (bool)$stmtT->fetchColumn();
        }
    }

    if ($event['status'] !== 'published' && !$isOwner && !$isAdmin) {
        http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit;
    }

    $inviteOk = $invite && $event['invite_token'] && hash_equals((string)$event['invite_token'], (string)$invite);
    if ((int)$event['is_public'] !== 1 && !$inviteOk && !$isOwner && !$isAdmin && !$isAssignedStaff && !$isTokenStaff) {
        http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit;
    }

    if (!$isOwner && !$isAdmin) {
        unset($event['invite_token']);
    }

    $participantWhere = 'ep.event_id = ?';
    if (!$isOwner && !$isAdmin) {
        $participantWhere .= " AND ep.status NOT IN ('no_show', 'cancelled')";
    } else {
        $participantWhere .= " AND ep.status != 'no_show'";
    }

    try {
        $stmt2 = $db->prepare("
            SELECT ep.id, ep.status, ep.registered_at, ep.cancelled_at, ep.cancel_reason,
                   u.name AS user_name, u.avatar_url,
                   c.make, c.model, c.year, c.category, c.image_url
            FROM event_participants ep
            JOIN users u ON ep.user_id = u.id
            JOIN cars  c ON ep.car_id  = c.id
            WHERE $participantWhere
            ORDER BY ep.registered_at ASC
        ");
        $stmt2->execute([$id]);
        $event['participants'] = $stmt2->fetchAll();
    } catch (Exception $e) {
        $stmt2 = $db->prepare("
            SELECT ep.id, ep.status, ep.registered_at,
                   u.name AS user_name, u.avatar_url,
                   c.make, c.model, c.year, c.category, c.image_url
            FROM event_participants ep
            JOIN users u ON ep.user_id = u.id
            JOIN cars  c ON ep.car_id  = c.id
            WHERE $participantWhere
            ORDER BY ep.registered_at ASC
        ");
        $stmt2->execute([$id]);
        $event['participants'] = $stmt2->fetchAll();
    }

    if ($payload) {
        $stmtM = $db->prepare("
            SELECT ep.id, ep.status, ep.registered_at, ep.qr_code, ep.car_id,
                   c.make, c.model, c.year, c.category, c.image_url AS car_image
            FROM event_participants ep
            JOIN cars c ON ep.car_id = c.id
            WHERE ep.event_id = ? AND ep.user_id = ? AND ep.status NOT IN ('cancelled', 'no_show')
            LIMIT 1
        ");
        $stmtM->execute([$id, $payload['sub']]);
        $event['my_registration'] = $stmtM->fetch() ?: null;
    }

    // Sponsors
    $stmt3 = $db->prepare("SELECT * FROM sponsors WHERE event_id = ?");
    $stmt3->execute([$id]);
    $event['sponsors'] = $stmt3->fetchAll();

    echo json_encode($event);
    exit;
}

// POST /events  — crear evento (organizador)
if ($method === 'POST' && !$id) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);

    $required = ['name', 'event_date', 'event_time', 'address', 'state', 'city'];
    foreach ($required as $f) {
        if (empty($body[$f])) {
            http_response_code(422);
            echo json_encode(['error' => "El campo '$f' es requerido"]);
            exit;
        }
    }

    $isPublic = isset($body['is_public']) ? (int)$body['is_public'] : 1;
    $inviteToken = ($isPublic === 1) ? null : eventNewInviteToken();

    $today = date('Y-m-d');
    if (!empty($body['event_date']) && strcmp((string)$body['event_date'], (string)$today) < 0) {
        http_response_code(422);
        echo json_encode(['error' => 'event_date no puede ser una fecha pasada']);
        exit;
    }

    $endDate = $body['event_end_date'] ?? null;
    if ($endDate === '') $endDate = null;
    if ($endDate !== null && !empty($body['event_date']) && strcmp((string)$endDate, (string)$body['event_date']) < 0) {
        http_response_code(422);
        echo json_encode(['error' => 'event_end_date no puede ser menor a event_date']);
        exit;
    }

    try {
        $stmt = $db->prepare("
            INSERT INTO events (organizer_id, name, description, event_date, event_end_date, event_time, address, state, city, lat, lng, banner_url, type, max_capacity, is_public, invite_token, rules)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $payload['sub'],
            $body['name'],
            $body['description'] ?? null,
            $body['event_date'],
            $endDate,
            $body['event_time'],
            $body['address'],
            $body['state'],
            $body['city'],
            $body['lat'] ?? null,
            $body['lng'] ?? null,
            $body['banner_url'] ?? null,
            $body['type'] ?? 'carmeet',
            $body['max_capacity'] ?? 100,
            $isPublic,
            $inviteToken,
            $body['rules'] ?? null,
        ]);
    } catch (Exception $e) {
        $stmt = $db->prepare("
            INSERT INTO events (organizer_id, name, description, event_date, event_time, address, state, city, lat, lng, banner_url, type, max_capacity, is_public, invite_token, rules)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $payload['sub'],
            $body['name'],
            $body['description'] ?? null,
            $body['event_date'],
            $body['event_time'],
            $body['address'],
            $body['state'],
            $body['city'],
            $body['lat'] ?? null,
            $body['lng'] ?? null,
            $body['banner_url'] ?? null,
            $body['type'] ?? 'carmeet',
            $body['max_capacity'] ?? 100,
            $isPublic,
            $inviteToken,
            $body['rules'] ?? null,
        ]);
    }
    $eventId = $db->lastInsertId();
    http_response_code(201);
    echo json_encode(['id' => $eventId, 'invite_token' => $inviteToken, 'message' => 'Evento creado exitosamente']);
    exit;
}

// PUT /events/{id}
if ($method === 'PUT' && $id) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);

    try {
        $stmt = $db->prepare('SELECT organizer_id, invite_token, is_public, event_date, event_end_date FROM events WHERE id = ?');
        $stmt->execute([$id]);
        $event = $stmt->fetch();
    } catch (Exception $e) {
        $stmt = $db->prepare('SELECT organizer_id, invite_token, is_public, event_date FROM events WHERE id = ?');
        $stmt->execute([$id]);
        $event = $stmt->fetch();
        if ($event) { $event['event_end_date'] = null; }
    }
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }
    if ($event['organizer_id'] != $payload['sub'] && $payload['role'] !== 'admin') {
        http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit;
    }

    $fields = ['name', 'description', 'event_date', 'event_end_date', 'event_time', 'address', 'state', 'city', 'lat', 'lng', 'banner_url', 'type', 'max_capacity', 'is_public', 'rules', 'status'];
    $sets = []; $vals = [];
    $generatedInviteToken = null;

    $today = date('Y-m-d');
    if (array_key_exists('event_date', $body) && $body['event_date'] !== '' && strcmp((string)$body['event_date'], (string)$today) < 0) {
        http_response_code(422);
        echo json_encode(['error' => 'event_date no puede ser una fecha pasada']);
        exit;
    }

    $nextStart = array_key_exists('event_date', $body) && $body['event_date'] !== '' ? (string)$body['event_date'] : (string)($event['event_date'] ?? '');
    $nextEnd = null;
    if (array_key_exists('event_end_date', $body)) {
        $nextEnd = $body['event_end_date'];
        if ($nextEnd === '') $nextEnd = null;
    } else {
        $nextEnd = $event['event_end_date'] ?? null;
    }
    if ($nextEnd !== null && $nextStart !== '' && strcmp((string)$nextEnd, (string)$nextStart) < 0) {
        http_response_code(422);
        echo json_encode(['error' => 'event_end_date no puede ser menor a event_date']);
        exit;
    }
    foreach ($fields as $f) {
        if (array_key_exists($f, $body)) {
            $val = $body[$f];
            if ($f === 'event_end_date' && $val === '') $val = null;
            $sets[] = "$f = ?";
            $vals[] = $val;
        }
    }

    if (array_key_exists('is_public', $body) && (int)$body['is_public'] !== 1 && empty($event['invite_token'])) {
        $sets[] = 'invite_token = ?';
        $generatedInviteToken = eventNewInviteToken();
        $vals[] = $generatedInviteToken;
    }

    if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
    $vals[] = $id;
    try {
        $db->prepare('UPDATE events SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    } catch (Exception $e) {
        if (array_key_exists('event_end_date', $body)) {
            $sets = [];
            $vals = [];
            foreach ($fields as $f) {
                if ($f === 'event_end_date') continue;
                if (array_key_exists($f, $body)) { $sets[] = "$f = ?"; $vals[] = $body[$f]; }
            }
            if (array_key_exists('is_public', $body) && (int)$body['is_public'] !== 1 && empty($event['invite_token'])) {
                $sets[] = 'invite_token = ?';
                $generatedInviteToken = eventNewInviteToken();
                $vals[] = $generatedInviteToken;
            }
            if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
            $vals[] = $id;
            $db->prepare('UPDATE events SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
        } else {
            throw $e;
        }
    }
    echo json_encode(['message' => 'Evento actualizado', 'invite_token' => $generatedInviteToken]);
    exit;
}

// DELETE /events/{id}
if ($method === 'DELETE' && $id) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);
    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE id = ?');
    $stmt->execute([$id]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }
    if ($payload['role'] !== 'admin' && (string)$event['organizer_id'] !== (string)$payload['sub']) {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
        exit;
    }
    $db->prepare('DELETE FROM events WHERE id = ?')->execute([$id]);
    echo json_encode(['message' => 'Evento eliminado']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
