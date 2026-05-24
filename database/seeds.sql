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
INSERT INTO events (organizer_id, name, description, event_date, event_time, address, state, city, lat, lng, type, max_capacity, is_public, rules) VALUES
(2, 'CDMX Car Meet Vol. 12', 'El carmeet más esperado de la temporada en CDMX. Todos los estilos bienvenidos.', '2026-05-25', '16:00:00', 'Foro Sol, Ciudad de México', 'CIUDAD DE MÉXICO', 'Ciudad de México', 19.3594, -99.0763, 'carmeet', 200, 1, 'No burnouts en el estacionamiento. Respeta a los demás participantes. Llega a tiempo.'),
(2, 'JDM Night Monterrey', 'Noche exclusiva para máquinas JDM en la ciudad de las montañas.', '2026-06-07', '20:00:00', 'Paseo San Pedro, San Pedro Garza García, NL', 'NUEVO LEÓN', 'San Pedro Garza García', 25.6572, -100.4013, 'carmeet', 100, 1, 'Solo vehículos JDM. Música permitida a volumen moderado.'),
(2, 'Guadalajara Car Show', 'El evento automotriz más grande de Jalisco.', '2026-06-26', '14:00:00', 'Expo Guadalajara, Guadalajara', 'JALISCO', 'Guadalajara', 20.6597, -103.3496, 'exposicion', 300, 1, 'No se permiten mascotas. Acceso solo con boleto.'),
(2, 'Puerto Vallarta Meet', 'Carmeet playero en la costa de Jalisco.', '2026-07-16', '18:00:00', 'Malecón, Puerto Vallarta', 'JALISCO', 'Puerto Vallarta', 20.6073, -105.2303, 'carmeet', 150, 1, 'Vehículos limpios requeridos. Respeto ambiental.'),
(2, 'Tequila Rally', 'Rally de carretera por los campos de agave.', '2026-08-05', '08:00:00', 'Plaza Principal, Tequila', 'JALISCO', 'Tequila', 20.8784, -103.8415, 'rally', 80, 1, 'Vehículos en buen estado mecánico. Seguro obligatorio.'),
(2, 'Zacatecas Desert Rally', 'Rally por el desierto zacatecano.', '2026-09-10', '09:00:00', 'Centro Histórico, Zacatecas', 'ZACATECAS', 'Zacatecas', 22.7709, -102.5831, 'rally', 100, 1, '4x4 recomendado. Kit de emergencia obligatorio.'),
(2, 'Yucatán Mayan Rally', 'Rally por la ruta maya.', '2026-10-15', '07:00:00', 'Plaza Grande, Mérida', 'YUCATÁN', 'Mérida', 20.9674, -89.5926, 'rally', 120, 1, 'Vehículos preparados para terreno mixto.'),
(2, 'Monterrey Drift Day', 'Día de drifting en el norte.', '2026-07-20', '16:00:00', 'Parque Fundidora, Monterrey', 'NUEVO LEÓN', 'Monterrey', 25.6746, -100.3101, 'drift', 60, 1, 'Casco obligatorio. Vehículos con jaula de seguridad.'),
(2, 'Puebla Track Day', 'Día de pista en Puebla.', '2026-08-20', '08:00:00', 'Autódromo Puebla, Puebla', 'PUEBLA', 'Puebla', 19.0414, -98.2062, 'track', 50, 1, 'Equipamiento de seguridad completo obligatorio.'),
(2, 'Cancún Beach Meet', 'Carmeet en las playas de Cancún.', '2026-09-25', '17:00:00', 'Playa Delfines, Cancún', 'QUINTANA ROO', 'Cancún', 21.1619, -86.8515, 'carmeet', 200, 1, 'Vehículos limpios. Respeto a la playa.'),

-- Staff assignment
INSERT INTO event_staff (event_id, user_id) VALUES (1, 3), (2, 3);

-- Shops
INSERT INTO shops (owner_id, name, category, description, instagram) VALUES
(2, 'Performance Garage MX', 'performance', 'Taller especializado en motores y suspensiones de alto rendimiento', '@perfgarage_mx'),
(2, 'Wrap Studio CDMX', 'wraps', 'Diseño y aplicación de vinilos y wraps profesionales', '@wrapstudio_cdmx');
