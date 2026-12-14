# Python Quest — Supabase Database Reconnaissance Report

Date: 2026-12-14
Project: `mbfdmgcmvhunzaoyxdul` (https://mbfdmgcmvhunzaoyxdul.supabase.co)
Region: ap-south-1 (Mumbai)
Method: PostgREST OpenAPI spec + read-only row reads via secret key.
No data was modified, created, or deleted.

> Note: the project was paused and restored on 2026-12-14. All data below was
> verified live after restoration.

## 1. Tables (public schema)

### profiles
| column | type | notes |
|---|---|---|
| user_id | uuid | PK, FK → auth.users (implied) |
| role | public.app_role (enum) | 'student' \| 'mentor' |
| display_name | text | |
| created_at / updated_at | timestamptz | |

### students
| column | type | notes |
|---|---|---|
| user_id | uuid | PK, FK → profiles.user_id |
| preferred_name | text | |
| created_at / updated_at | timestamptz | |

### mentors
| column | type | notes |
|---|---|---|
| user_id | uuid | PK, FK → profiles.user_id |
| created_at | timestamptz | |

### mentor_students
| column | type | notes |
|---|---|---|
| id | uuid | PK |
| mentor_id | uuid | FK → mentors.user_id |
| student_id | uuid | FK → students.user_id |
| created_at | timestamptz | |

### pairing_codes
| column | type | notes |
|---|---|---|
| id | uuid | PK |
| mentor_id | uuid | FK → mentors.user_id |
| code | text | format e.g. `6FD22-F62F2` |
| created_at / expires_at / used_at | timestamptz | expiry ≈ 7 days |
| used_by_student_id | uuid | FK → students.user_id, nullable |

### learning_challenge_catalog  ← NOT in original docs; discovered
| column | type | notes |
|---|---|---|
| curriculum_version | text | PK part |
| mission_id | text | PK part |
| challenge_id | text | PK part |
| challenge_type | text | run/modify/create/complete/mission |
| reward_xp | int | |
| max_hints | int | |
| stage_index | int | ordering within mission |

23 rows, all `curriculum_version = '2026.09'`.

Missions: `escape-v21` (3 challenges), `robot-energy-v22` (5),
`robot-factory-v22` (5), `robot-memory-v22` (5), `security-door-v22` (5).

### learning_attempts
| column | type | notes |
|---|---|---|
| id | uuid | PK |
| student_id | uuid | FK → students.user_id |
| curriculum_version / mission_id / challenge_id | text | |
| challenge_type | text | |
| attempt_number | int | DB-assigned per challenge |
| started_at / completed_at | timestamptz | |
| success | bool | |
| hints_used | int | |
| time_taken_seconds | numeric | |
| error_type | text | e.g. NONE, SYNTAX_ERROR, NAME_ERROR, WRONG_OUTPUT |
| xp_awarded | int | |
| idempotency_key | text | dedupe key |
| created_at | timestamptz | |

70 rows — all belong to student `e06ef5f8-…` (the paired Akhiljith),
dated 2026-10-02. Includes D1 test records — preserved.

### challenge_completions  ← NOT in original docs; discovered
| column | type | notes |
|---|---|---|
| student_id | uuid | PK part, FK → students.user_id |
| curriculum_version | text | PK part |
| mission_id | text | PK part |
| challenge_id | text | PK part |
| xp_awarded | int | |
| attempt_id | uuid | FK → learning_attempts.id |
| completed_at / created_at | timestamptz | |

18 rows. Composite PK (student, curriculum_version, mission, challenge)
→ this IS the idempotent "first successful completion earns XP" ledger.

## 2. RPC functions (public schema)

| function | signature | purpose |
|---|---|---|
| `current_app_role()` | () → app_role \| null | returns caller's role; returned null under secret key |
| `generate_pairing_code()` | () → ? | mentor generates pairing code |
| `redeem_pairing_code(p_code text)` | → ? | student redeems code |
| `record_learning_attempt(...)` | 12 params | D1 attempt submission RPC (see below) |
| `get_learning_activity_summary(p_student_id uuid)` | → json | D2 mentor dashboard summary (verified working) |

`record_learning_attempt` params (all required):
`p_curriculum_version, p_mission_id, p_challenge_id, p_challenge_type,
p_started_at, p_completed_at, p_success, p_hints_used,
p_time_taken_seconds, p_error_type, p_xp_awarded, p_idempotency_key`

`get_learning_activity_summary` verified output shape:
```json
{
  "total_attempts": 70, "successful_attempts": 33,
  "total_xp": 220, "hints_used": 15, "missions_completed": 4,
  "challenges_completed": 18, "last_activity": "...",
  "error_counts": {"NAME_ERROR":1,"SYNTAX_ERROR":15,"WRONG_OUTPUT":21},
  "mission_summaries": [{"mission_id","attempts","successful_attempts",
    "xp_awarded","challenges_total","challenges_attempted",
    "challenges_completed","challenges_with_success","mission_completed"}]
}
```

## 3. Live data

- **profiles** (3):
  - `9e26a3ab…` student "Akhiljith" (2026-09-24, older/unpaired account)
  - `e06ef5f8…` student "Akhiljith" (2026-09-25, **the active student**)
  - `ba43ef9c…` mentor "Pradeep"
- **students** (2): both Akhiljith accounts
- **mentors** (1): Pradeep
- **mentor_students** (1): Pradeep → e06ef5f8 (paired 2026-09-25 via code)
- **pairing_codes** (1): `6FD22-F62F2`, used 2026-09-25, expired 2026-10-02
- **learning_challenge_catalog**: 23 rows
- **learning_attempts**: 70 rows (all student e06ef5f8)
- **challenge_completions**: 18 rows

## 4. Milestone mapping

| Milestone | DB status |
|---|---|
| Phase B auth/profiles | ✅ `profiles`, `students`, `mentors`, `app_role` enum exist with data |
| Phase C pairing | ✅ `mentor_students`, `pairing_codes`, `generate_pairing_code()`, `redeem_pairing_code()` all exist; pairing preserved |
| D0 contracts | ✅ curriculum `2026.09`, mission/challenge IDs, error types, challenge_type taxonomy all evidenced in catalog + attempts |
| D1 attempts | ✅ `learning_attempts` + `record_learning_attempt()` RPC exist; 70 real rows incl. idempotency keys, attempt numbers, error types |
| D2 mentor dashboard | ✅ `get_learning_activity_summary()` exists and returns full summary JSON |
| D3 XP/progress | ⚠️ PARTIAL — `challenge_completions` is a first-completion XP ledger, but there is **no xp_ledger/balance table** and no dedicated XP RPC. `total_xp` is derived. Needs new migration for a proper ledger if required. |
| D4 offline | ➖ client-side only (IndexedDB) — no DB objects needed beyond existing attempts API |

## 5. Recovered original SQL (from ChatGPT conversation export, 2026-12-14)

The user provided the original ChatGPT conversation. It contains the verbatim
`202609240001_auth_profiles.sql` and the full `record_learning_attempt()`
body. Key facts now confirmed:

- `handle_new_auth_user()` trigger auto-creates `profiles` (role='student')
  + `students` row on every signup; **signup can never self-assign mentor**.
  Mentor promotion is an admin SQL operation.
- `record_learning_attempt` is `SECURITY DEFINER`, `search_path=''`, derives
  identity from `auth.uid()`, requires role='student' + students row.
- Server-side manifest hardcodes all 23 challenges (type, reward_xp,
  max_hints) — client cannot invent challenges or XP.
- `p_xp_awarded` must be `0` or the catalog `reward_xp`; `>0` requires success.
- `p_hints_used <= max_hints`; `p_idempotency_key` must be **UUID v4**.
- `p_error_type` allowlist: NONE, SYNTAX_ERROR, NAME_ERROR, TYPE_ERROR,
  INDENTATION_ERROR, VALUE_ERROR, ZERO_DIVISION_ERROR, RUNTIME_ERROR,
  TIMEOUT, WRONG_OUTPUT, UNKNOWN.
- `p_challenge_type` allowlist: run, modify, complete, create, debug, mission.
- Idempotent replay: same key + identical payload returns prior
  attempt_number; same key + different payload → error 22023.
- Time guards: completed>=started, neither >5min in future, elapsed<=86400s.
- Returns `TABLE(attempt_number)`; uses advisory xact locks.
- RLS: students read own attempts; paired mentors read their students'.
  `authenticated` has SELECT only — no direct INSERT/UPDATE/DELETE.

## 6. Gaps / not verifiable via PostgREST

The following require direct Postgres access (DB password) and remain
unverified — they do NOT block app reconstruction but should be confirmed
before writing new migrations:

- Exact RLS policy definitions on each table
- Function bodies (esp. `record_learning_attempt` — whether XP is
  server-validated against `learning_challenge_catalog`, and how
  `challenge_completions` is written)
- Full index/constraint list beyond PKs/FKs
- `supabase_migrations.schema_migrations` history
- Auth settings (email confirmation, redirect URLs)

## 6. Reconstruction notes

- Two student accounts exist for "Akhiljith"; only `e06ef5f8…` is paired.
  The app must handle the unpaired account gracefully (it will see no
  mentor and cannot redeem into an existing pairing).
- `curriculum_version = '2026.09'` is live; the app must use this exact
  value for attempt submission.
- Error types observed: `NONE`, `SYNTAX_ERROR`, `NAME_ERROR`,
  `WRONG_OUTPUT` (normalized `LearningErrorType` values).
- `challenge_type` values: `run`, `modify`, `create`, `complete`, `mission`.
