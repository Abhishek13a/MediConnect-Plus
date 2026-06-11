-- Add consultation_fee column to appointments table if it doesn't exist
USE mediconnect_plus;

ALTER TABLE appointments ADD COLUMN consultation_fee DECIMAL(10, 2) AFTER doctor_specialization;
