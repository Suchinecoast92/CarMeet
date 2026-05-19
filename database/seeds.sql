-- ============================================
-- CarMeet MX — Seed Data (Demo)
-- ============================================
USE carmeet_mx;

-- Users (passwords = "password123" bcrypt hash)
INSERT INTO users (role_id, name, email, password_hash, avatar_url, instagram) VALUES
(1, 'Admin CarMeet', 'admin@carmeet.mx', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', NULL, NULL),
(2, 'Carlos Organizer', 'carlos@carmeet.mx', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', NULL, '@carlos_org'),
(3, 'Staff Miguel', 'miguel@carmeet.mx', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', NULL, '@miguelstaff'),
(4, 'Juan Participante', 'juan@carmeet.mx', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', NULL, '@juanito_mx');

-- Cars
INSERT INTO cars (user_id, make, model, year, category, modifications, description) VALUES
(4, 'Nissan', 'Silvia S15', 2000, 'JDM', 'Motor SR20DET, coilovers Tein, body kit VS20', 'Mi S15 de drift que amo con toda mi alma'),
(4, 'Honda', 'Civic EK', 1999, 'JDM', 'Motor B16A swap, suspensión bajada, rines Work', 'Civic show car build');

-- Events
INSERT INTO events (organizer_id, name, description, event_date, event_time, address, lat, lng, type, max_capacity, is_public, rules) VALUES
(2, 'CDMX Car Meet Vol. 12', 'El carmeet más esperado de la temporada en CDMX. Todos los estilos bienvenidos.', '2026-05-25', '16:00:00', 'Foro Sol, Ciudad de México', 19.3594, -99.0763, 'carmeet', 200, 1, 'No burnouts en el estacionamiento. Respeta a los demás participantes. Llega a tiempo.'),
(2, 'JDM Night Monterrey', 'Noche exclusiva para máquinas JDM en la ciudad de las montañas.', '2026-06-07', '20:00:00', 'Paseo San Pedro, San Pedro Garza García, NL', 25.6572, -100.4013, 'carmeet', 100, 1, 'Solo vehículos JDM. Música permitida a volumen moderado.');

-- Staff assignment
INSERT INTO event_staff (event_id, user_id) VALUES (1, 3), (2, 3);

-- Shops
INSERT INTO shops (owner_id, name, category, description, instagram) VALUES
(2, 'Performance Garage MX', 'performance', 'Taller especializado en motores y suspensiones de alto rendimiento', '@perfgarage_mx'),
(2, 'Wrap Studio CDMX', 'wraps', 'Diseño y aplicación de vinilos y wraps profesionales', '@wrapstudio_cdmx');
