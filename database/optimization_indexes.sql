-- ============================================
-- CarMeet MX — Optimización de Índices para Escalabilidad
-- Para manejar 500,000+ usuarios y alta concurrencia
-- ============================================

USE carmeet_mx;

-- Índices FULLTEXT para búsqueda eficiente de texto
ALTER TABLE events ADD FULLTEXT INDEX ft_events_search (name, address);
ALTER TABLE users ADD FULLTEXT INDEX ft_users_search (name, email);

-- Índices compuestos para queries comunes
-- Events: búsquedas por estado + fecha + tipo
ALTER TABLE events ADD INDEX idx_events_status_date (status, event_date, type);
ALTER TABLE events ADD INDEX idx_events_organizer_status (organizer_id, status, event_date);
ALTER TABLE events ADD INDEX idx_events_public_status (is_public, status, event_date);
ALTER TABLE events ADD INDEX idx_events_name (name(50));
ALTER TABLE events ADD INDEX idx_events_address (address(50));

-- Users: búsquedas por rol + estado + aprobación
ALTER TABLE users ADD INDEX idx_users_role_state (role_id, state, is_approved);
ALTER TABLE users ADD INDEX idx_users_active (is_active, is_active);
ALTER TABLE users ADD INDEX idx_users_email (email);

-- Event Participants: búsquedas por evento + usuario + estado
ALTER TABLE event_participants ADD INDEX idx_participants_event_status (event_id, status);
ALTER TABLE event_participants ADD INDEX idx_participants_user_status (user_id, status);
ALTER TABLE event_participants ADD INDEX idx_participants_qr (qr_code);

-- Cars: búsquedas por usuario + categoría
ALTER TABLE cars ADD INDEX idx_cars_user (user_id, category);
ALTER TABLE cars ADD INDEX idx_cars_active (is_active);

-- Check-ins: búsquedas por participante + tiempo
ALTER TABLE checkins ADD INDEX idx_checkins_participant (participant_id, checkin_time);

-- Event Staff: búsquedas por evento + usuario
ALTER TABLE event_staff ADD INDEX idx_staff_event_user (event_id, user_id);

-- Event Staff Tokens: búsquedas por evento + expiración
ALTER TABLE event_staff_tokens ADD INDEX idx_tokens_event_expires (event_id, expires_at, revoked_at);

-- Sponsors: búsquedas por evento
ALTER TABLE sponsors ADD INDEX idx_sponsors_event (event_id);

-- Notifications: búsquedas por usuario + leído
ALTER TABLE notifications ADD INDEX idx_notifications_user_read (user_id, is_read);

-- Mostrar índices creados
SHOW INDEX FROM events;
SHOW INDEX FROM users;
SHOW INDEX FROM event_participants;
