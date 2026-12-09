-- Doctor-specific read access policies for MediVault Medical Database App:

-- These policies were already applied to the shared
-- Supabase database on December 2, 2026.
--
-- This file documents those changes for GitHub.
-- DO NOT run it again against the existing database.
--
-- Requires the appointments, patients, and medications
-- tables to exist with Row Level Security enabled.

BEGIN;

-- Doctors can view appointments assigned to them.
CREATE POLICY "Doctors can read assigned appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (
    attending_employee_id = (SELECT auth.uid())
    AND
    (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'doctor'
);

-- Doctors can view patients connected to their appointments.
CREATE POLICY "Doctors can read assigned patients"
ON public.patients
FOR SELECT
TO authenticated
USING (
    (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'doctor'
    AND EXISTS (
        SELECT 1
        FROM public.appointments a
        WHERE a.patient_id = patients.auth_user_id
          AND a.attending_employee_id = (SELECT auth.uid())
    )
);

-- Doctors can view medications belonging to those patients.
CREATE POLICY "Doctors can read assigned patient medications"
ON public.medications
FOR SELECT
TO authenticated
USING (
    (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'doctor'
    AND EXISTS (
        SELECT 1
        FROM public.patients p
        JOIN public.appointments a
            ON a.patient_id = p.auth_user_id
        WHERE p.id = medications.patient_id
          AND a.attending_employee_id = (SELECT auth.uid())
    )
);

COMMIT;