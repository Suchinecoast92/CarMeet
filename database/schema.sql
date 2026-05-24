-- ============================================
-- CarMeet MX — Database Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS carmeet_mx CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE carmeet_mx;

-- --------------------------------------------
-- Roles
-- --------------------------------------------
CREATE TABLE roles (
  id   TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(20) NOT NULL UNIQUE
);
INSERT INTO roles (name) VALUES ('admin'), ('organizer'), ('participant');

-- --------------------------------------------
-- Users
-- --------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id       TINYINT UNSIGNED NOT NULL DEFAULT 3,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url    LONGTEXT,
  club          VARCHAR(100),
  bio           TEXT,
  state         VARCHAR(50),
  city          VARCHAR(100),
  instagram     VARCHAR(100),
  tiktok        VARCHAR(100),
  facebook      VARCHAR(100),
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  is_approved   TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- --------------------------------------------
-- Cars
-- --------------------------------------------
CREATE TABLE cars (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  make          VARCHAR(80)  NOT NULL,
  model         VARCHAR(80)  NOT NULL,
  year          YEAR         NOT NULL,
  category      VARCHAR(50)  NOT NULL,
  image_url     LONGTEXT,
  modifications TEXT,
  description   TEXT,
  instagram     VARCHAR(100),
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- --------------------------------------------
-- Events
-- --------------------------------------------
CREATE TABLE events (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organizer_id  INT UNSIGNED NOT NULL,
  name          VARCHAR(150) NOT NULL,
  description   TEXT,
  event_date    DATE         NOT NULL,
  event_end_date DATE NULL,
  event_time    TIME         NOT NULL,
  address       VARCHAR(300) NOT NULL,
  lat           DECIMAL(10,7),
  lng           DECIMAL(10,7),
  banner_url    LONGTEXT,
  type          VARCHAR(50)  NOT NULL DEFAULT 'carmeet',
  max_capacity  SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  is_public     TINYINT(1) NOT NULL DEFAULT 1,
  invite_token  VARCHAR(64) UNIQUE,
  rules         TEXT,
  status        ENUM('draft','published','cancelled','finished') NOT NULL DEFAULT 'published',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organizer_id) REFERENCES users(id)
);

-- --------------------------------------------
-- Event Participants
-- --------------------------------------------
CREATE TABLE event_participants (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id     INT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  car_id       INT UNSIGNED NOT NULL,
  qr_code      VARCHAR(64)  NOT NULL UNIQUE,
  status       ENUM('registered','checked_in','no_show','cancelled') NOT NULL DEFAULT 'registered',
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cancelled_at  DATETIME NULL,
  cancel_reason TEXT NULL,
  cancelled_by_user_id INT UNSIGNED NULL,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (car_id)   REFERENCES cars(id)   ON DELETE CASCADE,
  UNIQUE KEY uq_event_user (event_id, user_id)
);

-- --------------------------------------------
-- Event Staff Tokens (event-scoped, no user account)
-- --------------------------------------------
CREATE TABLE event_staff_tokens (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id    INT UNSIGNED NOT NULL,
  label       VARCHAR(100),
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  DATETIME NULL,
  revoked_at  DATETIME NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- --------------------------------------------
-- Check-ins
-- --------------------------------------------
CREATE TABLE checkins (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  scanned_by     INT UNSIGNED NULL,
  scanned_by_token_id INT UNSIGNED NULL,
  checkin_time   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes          VARCHAR(255),
  FOREIGN KEY (participant_id) REFERENCES event_participants(id) ON DELETE CASCADE,
  FOREIGN KEY (scanned_by)     REFERENCES users(id),
  FOREIGN KEY (scanned_by_token_id) REFERENCES event_staff_tokens(id) ON DELETE SET NULL
);

-- --------------------------------------------
-- Event Staff
-- --------------------------------------------
CREATE TABLE event_staff (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  user_id  INT UNSIGNED NOT NULL,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  UNIQUE KEY uq_event_staff (event_id, user_id)
);

-- --------------------------------------------
-- Shops / Tiendas Tuning
-- --------------------------------------------
CREATE TABLE shops (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(80)  NOT NULL,
  description TEXT,
  logo_url    VARCHAR(500),
  website     VARCHAR(300),
  instagram   VARCHAR(100),
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

-- --------------------------------------------
-- Sponsors
-- --------------------------------------------
CREATE TABLE sponsors (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id  INT UNSIGNED NOT NULL,
  shop_id   INT UNSIGNED,
  name      VARCHAR(150) NOT NULL,
  logo_url  VARCHAR(500),
  website   VARCHAR(300),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (shop_id)  REFERENCES shops(id)  ON DELETE SET NULL
);

-- --------------------------------------------
-- Notifications
-- --------------------------------------------
CREATE TABLE notifications (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  title      VARCHAR(150) NOT NULL,
  message    TEXT         NOT NULL,
  type       VARCHAR(50)  NOT NULL DEFAULT 'info',
  is_read    TINYINT(1)  NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
