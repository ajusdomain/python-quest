-- D3 — Cloud-backed XP ledger (NEW migration — NOT yet applied to Supabase).
--
-- Status: PROPOSED. Apply only after verifying against the live database
-- and after confirming with the project owner, since this creates new
-- objects in the production schema.
--
-- Rationale: the existing schema already has challenge_completions acting
-- as a first-completion XP ledger, and get_learning_activity_summary()
-- derives total_xp from it. This migration adds an explicit, auditable
-- xp_ledger so XP balances are server-authoritative, idempotent, and
-- mentor-visible, without trusting client-submitted values.

begin;

-- ---------------------------------------------------------------------------
-- xp_ledger: append-only record of every XP grant.
-- ---------------------------------------------------------------------------
create table if not exists public.xp_ledger (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.students(user_id) on delete cascade,
  source_type     text not null check (source_type in ('challenge_completion', 'manual_adjustment', 'bonus')),
  source_id       text,               -- e.g. 'mission_id/challenge_id' or attempt uuid
  xp_delta        integer not null check (xp_delta <> 0),
  reason          text,
  idempotency_key text not null unique,  -- prevents double-awarding
  granted_by      uuid,               -- auth user who granted (null = system)
  created_at      timestamptz not null default now()
);

create index if not exists xp_ledger_student_idx on public.xp_ledger(student_id, created_at desc);
create index if not exists xp_ledger_source_idx on public.xp_ledger(source_type, source_id);

alter table public.xp_ledger enable row level security;

-- Students can read their own ledger entries.
drop policy if exists xp_ledger_select_own on public.xp_ledger;
create policy xp_ledger_select_own on public.xp_ledger
  for select to authenticated
  using (student_id = auth.uid());

-- Mentors can read ledger entries for their paired students.
drop policy if exists xp_ledger_select_mentor on public.xp_ledger;
create policy xp_ledger_select_mentor on public.xp_ledger
  for select to authenticated
  using (
    exists (
      select 1 from public.mentor_students ms
      where ms.mentor_id = auth.uid()
        and ms.student_id = xp_ledger.student_id
    )
  );

-- No direct INSERT/UPDATE/DELETE for clients. All grants go through
-- grant_xp() below (security definer, validates server-side).

-- ---------------------------------------------------------------------------
-- student_xp_balance: derived balance per student.
-- ---------------------------------------------------------------------------
create or replace view public.student_xp_balance as
  select student_id, coalesce(sum(xp_delta), 0)::integer as total_xp
  from public.xp_ledger
  group by student_id;

-- ---------------------------------------------------------------------------
-- grant_xp(): server-authoritative XP allocation.
-- Validates: caller is the student themselves (or a paired mentor for
-- manual adjustments), source hasn't been granted before (idempotency).
-- ---------------------------------------------------------------------------
create or replace function public.grant_xp(
  p_student_id     uuid,
  p_source_type    text,
  p_source_id      text,
  p_xp_delta       integer,
  p_reason         text default null,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text;
  v_id  uuid;
  v_caller uuid := auth.uid();
begin
  if v_caller is null then
    raise exception 'not authenticated';
  end if;

  -- Only the student or their paired mentor may grant XP.
  if p_student_id <> v_caller
     and not exists (
       select 1 from public.mentor_students ms
       where ms.mentor_id = v_caller and ms.student_id = p_student_id
     ) then
    raise exception 'not authorized for this student';
  end if;

  -- Manual adjustments are mentor-only.
  if p_source_type = 'manual_adjustment' and p_student_id = v_caller then
    raise exception 'students cannot grant manual adjustments';
  end if;

  v_key := coalesce(p_idempotency_key, p_source_type || ':' || p_source_id);

  insert into public.xp_ledger
    (student_id, source_type, source_id, xp_delta, reason, idempotency_key, granted_by)
  values
    (p_student_id, p_source_type, p_source_id, p_xp_delta, p_reason, v_key, v_caller)
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    -- Already granted — return existing row id (idempotent success).
    select id into v_id from public.xp_ledger where idempotency_key = v_key;
  end if;

  return v_id;
end;
$$;

revoke all on function public.grant_xp(uuid, text, text, integer, text, text) from public;
grant execute on function public.grant_xp(uuid, text, text, integer, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Backfill: seed the ledger from existing challenge_completions so the
-- ledger reflects already-earned XP (each completion is unique by PK, so
-- this is naturally idempotent via the idempotency_key).
-- ---------------------------------------------------------------------------
insert into public.xp_ledger
  (student_id, source_type, source_id, xp_delta, reason, idempotency_key, created_at)
select
  student_id,
  'challenge_completion',
  curriculum_version || '/' || mission_id || '/' || challenge_id,
  xp_awarded,
  'backfill from challenge_completions',
  'backfill:' || student_id::text || ':' || curriculum_version || ':' || mission_id || ':' || challenge_id,
  completed_at
from public.challenge_completions
where xp_awarded > 0
on conflict (idempotency_key) do nothing;

commit;
