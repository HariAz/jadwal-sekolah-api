-- Buat database (jalankan sebagai superuser jika perlu)
-- CREATE DATABASE jadwal_sekolah;

-- Aktifkan ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabel utama jadwal
CREATE TABLE IF NOT EXISTS schedules (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_code   VARCHAR(10)  NOT NULL,
    class_name   VARCHAR(10)  NOT NULL,
    subject_code VARCHAR(10)  NOT NULL,
    teacher_nik  VARCHAR(20)  NOT NULL,
    teacher_name VARCHAR(100) NOT NULL,
    date         DATE         NOT NULL,
    jam_ke       INTEGER      NOT NULL,
    time_start   TIME         NOT NULL,
    time_end     TIME         NOT NULL,
    created_at   TIMESTAMP    DEFAULT NOW()
);

-- Index untuk query umum
CREATE INDEX IF NOT EXISTS idx_schedules_date       ON schedules(date);
CREATE INDEX IF NOT EXISTS idx_schedules_class_code ON schedules(class_code);
CREATE INDEX IF NOT EXISTS idx_schedules_teacher_nik ON schedules(teacher_nik);

-- Contoh data awal (opsional)
INSERT INTO schedules (class_code, class_name, subject_code, teacher_nik, teacher_name, date, jam_ke, time_start, time_end)
VALUES
  ('XA01', 'X-A',  'CHEM', '20222029', 'Najdin Aqmarina, S.Pd.', '2025-02-10', 1, '07:30:00', '08:10:00'),
  ('XA01', 'X-A',  'MATH', '20233145', 'Rendi Putra, S.Pd.',     '2025-02-10', 2, '08:10:00', '08:50:00'),
  ('XB01', 'X-B',  'CHEM', '20222029', 'Najdin Aqmarina, S.Pd.', '2025-02-11', 3, '09:20:00', '10:00:00'),
  ('XIB1', 'XI-B', 'MATH', '20233145', 'Rendi Putra, S.Pd.',     '2025-02-11', 1, '07:30:00', '08:10:00');
