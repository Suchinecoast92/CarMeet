<?php
$db   = getDB();
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// GET /events  — listado público con filtros
if ($method === 'GET' && !$id) {
    $where  = ['e.status = "published"'];
    $params = [];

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
    if (isset($_GET['upcoming']) && $_GET['upcoming'] === '1') {
        $where[]  = 'e.event_date >= CURDATE()';
    }

    $whereSQL = implode(' AND ', $where);
    $stmt = $db->prepare("
        SELECT e.*, u.name AS organizer_name,
               COUNT(ep.id) AS participant_count
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.status != 'no_show'
        WHERE $whereSQL
        GROUP BY e.id
        ORDER BY e.event_date ASC
        LIMIT 50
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
        LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.status != 'no_show'
        WHERE e.id = ?
        GROUP BY e.id
    ");
    $stmt->execute([$id]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }

    // Participants
    $stmt2 = $db->prepare("
        SELECT ep.id, ep.status, ep.registered_at, ep.qr_code,
               u.name AS user_name, u.avatar_url,
               c.make, c.model, c.year, c.category, c.image_url
        FROM event_participants ep
        JOIN users u ON ep.user_id = u.id
        JOIN cars  c ON ep.car_id  = c.id
        WHERE ep.event_id = ?
        ORDER BY ep.registered_at ASC
    ");
    $stmt2->execute([$id]);
    $event['participants'] = $stmt2->fetchAll();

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

    $required = ['name', 'event_date', 'event_time', 'address'];
    foreach ($required as $f) {
        if (empty($body[$f])) {
            http_response_code(422);
            echo json_encode(['error' => "El campo '$f' es requerido"]);
            exit;
        }
    }

    $stmt = $db->prepare("
        INSERT INTO events (organizer_id, name, description, event_date, event_time, address, lat, lng, banner_url, type, max_capacity, is_public, rules)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $payload['sub'],
        $body['name'],
        $body['description'] ?? null,
        $body['event_date'],
        $body['event_time'],
        $body['address'],
        $body['lat'] ?? null,
        $body['lng'] ?? null,
        $body['banner_url'] ?? null,
        $body['type'] ?? 'carmeet',
        $body['max_capacity'] ?? 100,
        $body['is_public'] ?? 1,
        $body['rules'] ?? null,
    ]);
    $eventId = $db->lastInsertId();
    http_response_code(201);
    echo json_encode(['id' => $eventId, 'message' => 'Evento creado exitosamente']);
    exit;
}

// PUT /events/{id}
if ($method === 'PUT' && $id) {
    $payload = requireAuth();
    requireRole($payload, ['organizer', 'admin']);

    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE id = ?');
    $stmt->execute([$id]);
    $event = $stmt->fetch();
    if (!$event) { http_response_code(404); echo json_encode(['error' => 'Evento no encontrado']); exit; }
    if ($event['organizer_id'] != $payload['sub'] && $payload['role'] !== 'admin') {
        http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit;
    }

    $fields = ['name', 'description', 'event_date', 'event_time', 'address', 'lat', 'lng', 'banner_url', 'type', 'max_capacity', 'is_public', 'rules', 'status'];
    $sets = []; $vals = [];
    foreach ($fields as $f) {
        if (array_key_exists($f, $body)) { $sets[] = "$f = ?"; $vals[] = $body[$f]; }
    }
    if (!$sets) { echo json_encode(['message' => 'Sin cambios']); exit; }
    $vals[] = $id;
    $db->prepare('UPDATE events SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    echo json_encode(['message' => 'Evento actualizado']);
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
    if ($event['organizer_id'] != $payload['sub'] && $payload['role'] !== 'admin') {
        http_response_code(403); echo json_encode(['error' => 'No autorizado']); exit;
    }
    $db->prepare('UPDATE events SET status = "cancelled" WHERE id = ?')->execute([$id]);
    echo json_encode(['message' => 'Evento cancelado']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
