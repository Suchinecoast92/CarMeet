-- Crear tabla de municipios
CREATE TABLE IF NOT EXISTS municipios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estado VARCHAR(100) NOT NULL,
    codigo_municipio INT NOT NULL,
    municipio VARCHAR(100) NOT NULL,
    UNIQUE KEY unique_municipio (estado, codigo_municipio),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
