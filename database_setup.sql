-- MediScribe Database Setup v2
-- Multi-user, JWT-authenticated platform

DROP DATABASE IF EXISTS mediscribe_db;
CREATE DATABASE mediscribe_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mediscribe_db;

-- ===================== USERS =====================
CREATE TABLE users (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    username     VARCHAR(80)  UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name    VARCHAR(150) NOT NULL,
    role         ENUM('doctor','patient') NOT NULL,
    email        VARCHAR(150) UNIQUE,
    phone        VARCHAR(30),
    specialty    VARCHAR(100),          -- doctors only
    bio          TEXT,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_active    TINYINT(1) DEFAULT 1,
    force_password_change TINYINT(1) DEFAULT 0
);

-- ===================== DOCTOR-PATIENT RELATIONSHIP =====================
CREATE TABLE doctor_patient (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id      INT NOT NULL,
    patient_id     INT NOT NULL,
    registered_by  INT NOT NULL,        -- the doctor who created this link
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_dp (doctor_id, patient_id),
    FOREIGN KEY (doctor_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id)    REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (registered_by) REFERENCES users(id)
);

-- ===================== PRESCRIPTIONS =====================
CREATE TABLE prescription (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    unique_id   VARCHAR(36) UNIQUE NOT NULL,
    doctor_id   INT,
    patient_id  INT,
    image_path  VARCHAR(255) NOT NULL,
    raw_text    TEXT,
    urdu_text   TEXT,
    audio_path  VARCHAR(255),
    status      ENUM('pending','processed','error') DEFAULT 'pending',
    error_message TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id)  REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ===================== MEDICATIONS =====================
CREATE TABLE medication (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    prescription_id INT NOT NULL,
    name            VARCHAR(200) NOT NULL,
    dose            VARCHAR(100),
    schedule        VARCHAR(200),
    confidence      VARCHAR(20),
    FOREIGN KEY (prescription_id) REFERENCES prescription(id) ON DELETE CASCADE
);

-- ===================== MESSAGES =====================
CREATE TABLE messages (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    sender_id   INT NOT NULL,
    receiver_id INT NOT NULL,
    content     TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    read_at     DATETIME,
    FOREIGN KEY (sender_id)   REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===================== REPORTS =====================
CREATE TABLE reports (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    patient_id  INT NOT NULL,
    doctor_id   INT,                    -- optional: shared with specific doctor
    title       VARCHAR(255) NOT NULL,
    file_path   VARCHAR(255) NOT NULL,
    file_type   VARCHAR(20)  NOT NULL,  -- pdf, doc, docx, image
    file_size   INT,                    -- bytes
    notes       TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id)  REFERENCES users(id) ON DELETE SET NULL
);

-- ===================== INDEXES =====================
CREATE INDEX idx_prescription_doctor  ON prescription(doctor_id);
CREATE INDEX idx_prescription_patient ON prescription(patient_id);
CREATE INDEX idx_prescription_status  ON prescription(status);
CREATE INDEX idx_prescription_created ON prescription(created_at);
CREATE INDEX idx_medication_rx        ON medication(prescription_id);
CREATE INDEX idx_messages_sender      ON messages(sender_id);
CREATE INDEX idx_messages_receiver    ON messages(receiver_id);
CREATE INDEX idx_reports_patient      ON reports(patient_id);
CREATE INDEX idx_reports_doctor       ON reports(doctor_id);
CREATE INDEX idx_dp_doctor            ON doctor_patient(doctor_id);
CREATE INDEX idx_dp_patient           ON doctor_patient(patient_id);

