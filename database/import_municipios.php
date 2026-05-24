<?php
// Script para importar municipios desde CSV
require_once __DIR__ . '/../backend/config/database.php';

$db = getDB();
$csvFile = __DIR__ . '/catalogo_municipios.csv';

if (!file_exists($csvFile)) {
    die("Error: El archivo CSV no existe en $csvFile\n");
}

// Leer el CSV
$handle = fopen($csvFile, 'r');
if ($handle === false) {
    die("Error: No se pudo abrir el archivo CSV\n");
}

// Saltar el encabezado
fgetcsv($handle);

// Preparar el statement de inserción
$stmt = $db->prepare('INSERT IGNORE INTO municipios (estado, codigo_municipio, municipio) VALUES (?, ?, ?)');

$count = 0;
$errors = 0;

while (($row = fgetcsv($handle)) !== false) {
    if (count($row) < 3) continue;
    
    $estado = trim($row[0]);
    $codigo = trim($row[1]);
    $municipio = trim($row[2]);
    
    try {
        $stmt->execute([$estado, $codigo, $municipio]);
        $count++;
    } catch (PDOException $e) {
        $errors++;
        echo "Error al insertar: $estado, $codigo, $municipio - " . $e->getMessage() . "\n";
    }
}

fclose($handle);

echo "Importación completada:\n";
echo "- Registros insertados: $count\n";
echo "- Errores: $errors\n";
