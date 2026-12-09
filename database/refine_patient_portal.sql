ALTER TABLE public.patients
  ADD COLUMN height_in numeric(4,1),
  ADD COLUMN weight_lb numeric(5,1),
  ADD COLUMN measurements_updated_at timestamptz,
  ADD COLUMN measurements_updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.patients
  ADD CONSTRAINT patients_height_in_check
    CHECK (height_in IS NULL OR height_in BETWEEN 12 AND 108),
  ADD CONSTRAINT patients_weight_lb_check
    CHECK (weight_lb IS NULL OR weight_lb BETWEEN 1 AND 1500);

create or replace function public.get_my_appointments()
returns table (
  id bigint,
  scheduled_start_at timestamptz,
  scheduled_end_at timestamptz,
  duration_minutes integer,
  appointment_type text,
  location_room text,
  status text
)
language sql
security definer
set search_path = ''
as $$
  select a.id, a.scheduled_start_at, a.scheduled_end_at, a.duration_minutes,
         a.appointment_type, a.location_room, a.status
  from public.appointments a
  where a.patient_id = (select auth.uid())
  order by a.scheduled_start_at desc;
$$;

revoke all on function public.get_my_appointments() from public, anon;
grant execute on function public.get_my_appointments() to authenticated;

revoke update on public.patients from authenticated;
grant update (height_in, weight_lb, measurements_updated_at, measurements_updated_by)
  on public.patients to authenticated;

create policy "Receptionists can update patient measurements"
on public.patients
for update
to authenticated
using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'receptionist')
with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'receptionist');

revoke all on public.patients, public.appointments, public.medications, public.after_visit_summaries from anon;

-- ROLLBACK (run only to undo; dropping the columns deletes saved measurements)
-- grant all on public.patients, public.appointments, public.medications, public.after_visit_summaries to anon;
-- drop policy if exists "Receptionists can update patient measurements" on public.patients;
-- revoke update (height_in, weight_lb, measurements_updated_at, measurements_updated_by) on public.patients from authenticated;
-- grant update on public.patients to authenticated;
-- drop function if exists public.get_my_appointments();
-- alter table public.patients drop column measurements_updated_by, drop column measurements_updated_at, drop column weight_lb, drop column height_in;