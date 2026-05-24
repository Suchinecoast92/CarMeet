<?php
require_once __DIR__ . '/../config/database.php';
$db = getDB();

// GET /municipios - obtener todos los estados
if ($method === 'GET' && !$id) {
    $stmt = $db->prepare('SELECT DISTINCT estado FROM municipios ORDER BY estado ASC');
    $stmt->execute();
    $estados = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo json_encode($estados);
    exit;
}

// GET /municipios/{estado} - obtener municipios de un estado
if ($method === 'GET' && $id) {
    $estado = urldecode($id);
    $stmt = $db->prepare('SELECT municipio FROM municipios WHERE estado = ? ORDER BY municipio ASC');
    $stmt->execute([$estado]);
    $municipios = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo json_encode($municipios);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método no permitido']);
