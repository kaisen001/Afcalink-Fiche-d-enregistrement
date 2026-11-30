-- AFCALINK Travel – Initial Database Schema (PostgreSQL / Supabase)
-- Covers Section 12 of Cahier des Charges v1.0

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
create type campaign_status as enum ('en_preparation', 'active', 'terminee');

create type destination_choice as enum ('chine', 'canada', 'france', 'les_deux');

create type target_level as enum (
  'formation_professionnelle',
  'licence',
  'master',
  'doctorat',
  'autre'
);

create type funding_mode as enum (
  'bourse_complete',
  'bourse_partielle',
  'autofinancement'
);

create type passport_status as enum ('oui', 'non', 'en_cours');

create type language_level as enum ('debutant', 'intermediaire', 'avance', 'courant');

create type follow_up_status as enum (
  'nouveau',
  'a_contacter',
  'contacte',
  'interesse',
  'dossier_en_cours',
  'converti',
  'non_interesse'
);

create type admin_role as enum ('super_admin', 'admin', 'agent_suivi');

-- ============================================================================
-- 1. CAMPAIGNS
-- ============================================================================
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  region text not null,
  localities text[] default '{}',
  start_date date,
  end_date date,
  status campaign_status not null default 'en_preparation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed initial North Region campaign
insert into public.campaigns (name, code, region, localities, status)
values (
  'Campagne d''information – Région du Nord',
  'NORD-2026-01',
  'Nord',
  array['Garoua', 'Guider', 'Figuil', 'Lagdo'],
  'active'
) on conflict (code) do nothing;

-- ============================================================================
-- 2. STUDENTS (Core profile separated from campaign registrations)
-- ============================================================================
create table public.students (
  id uuid primary key default gen_random_uuid(),
  -- Step 1: Personal info
  last_name text not null,
  first_name text not null,
  gender text not null check (gender in ('M', 'F', 'Autre')),
  birth_date date not null,
  nationality text not null default 'Camerounaise',
  phone text not null,
  whatsapp text not null,
  email text,

  -- Step 2: Location
  region text not null,
  department text,
  city text not null,
  neighborhood text,
  current_institution text,

  -- Step 3: Academic background
  last_diploma text not null,
  bac_series text,
  academic_field text,
  diploma_institution text,
  graduation_year integer,
  grade_or_mention text,

  -- Step 4: Study project
  destination destination_choice not null,
  target_degree target_level not null,
  desired_field text not null,
  target_departure text not null,
  funding_mode funding_mode not null,

  -- Step 5: Additional info
  passport passport_status not null default 'non',
  english_level language_level not null default 'debutant',
  french_level language_level not null default 'intermediaire',
  prior_application boolean not null default false,
  prior_scholarship boolean not null default false,
  prior_scholarship_details text,

  -- Step 6: Consent
  consent_given boolean not null default false,
  consent_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_students_phone on public.students (phone);
create index idx_students_email on public.students (lower(email)) where email is not null;

-- ============================================================================
-- 3. REGISTRATIONS (Sequential reference AFT-YYYY-XXXXXX + duplicate flag)
-- ============================================================================
create sequence public.registration_ref_seq start 1;

create or replace function public.generate_registration_reference()
returns text
language plpgsql
as $$
declare
  seq_val bigint;
begin
  seq_val := nextval('public.registration_ref_seq');
  return 'AFT-' || extract(year from now())::int || '-' || lpad(seq_val::text, 6, '0');
end;
$$;

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default public.generate_registration_reference(),
  student_id uuid not null references public.students(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  source text not null default 'direct', -- 'qr_code', 'campaign_link', 'direct', 'offline_sync'
  registered_by text, -- Optional field agent name/code
  potential_duplicate boolean not null default false,
  duplicate_of_student_id uuid references public.students(id) on delete set null,
  client_submission_id uuid unique, -- Idempotency key for offline sync
  created_at timestamptz not null default now()
);

create index idx_registrations_campaign on public.registrations (campaign_id);
create index idx_registrations_student on public.registrations (student_id);

-- ============================================================================
-- 4. FOLLOW_UPS (Internal CRM tracking - never public)
-- ============================================================================
create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  status follow_up_status not null default 'nouveau',
  last_contact_at timestamptz,
  next_action text,
  internal_notes text,
  assigned_to uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 5. ADMIN_USERS
-- ============================================================================
create table public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role admin_role not null default 'agent_suivi',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. AUDIT_LOGS
-- ============================================================================
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null, -- 'update_student', 'change_status', 'export_csv', 'delete_record', etc.
  entity_type text not null,
  entity_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.campaigns enable row level security;
alter table public.students enable row level security;
alter table public.registrations enable row level security;
alter table public.follow_ups enable row level security;
alter table public.admin_users enable row level security;
alter table public.audit_logs enable row level security;

-- Helper function: check if current auth user is an active admin
create or replace function public.is_active_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid() and is_active = true
  );
$$;

-- Campaigns: public can read active campaigns; admins can manage all
create policy "Public can view active campaigns"
  on public.campaigns for select
  using (status = 'active');

create policy "Admins can manage campaigns"
  on public.campaigns for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Students: NO public read; writes go through server API route (service role)
create policy "Admins can manage students"
  on public.students for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Registrations: NO public read; admins can manage all
create policy "Admins can manage registrations"
  on public.registrations for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Follow-ups: Admins only
create policy "Admins can manage follow_ups"
  on public.follow_ups for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Admin users: Admins can view; super_admin can manage
create policy "Admins can view admin_users"
  on public.admin_users for select
  using (public.is_active_admin());

-- Audit logs: Admins can insert and view
create policy "Admins can view audit_logs"
  on public.audit_logs for select
  using (public.is_active_admin());

create policy "Admins can insert audit_logs"
  on public.audit_logs for insert
  with check (public.is_active_admin());

-- ============================================================================
-- EXPLICIT GRANTS (ensures service_role & authenticated roles can access tables)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on public.campaigns to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
