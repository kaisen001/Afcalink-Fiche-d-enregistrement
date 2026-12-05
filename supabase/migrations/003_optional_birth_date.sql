-- Birth date is no longer collected at pre-registration.
alter table public.students
  alter column birth_date drop not null;
