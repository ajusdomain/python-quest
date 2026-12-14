# Migration history

## Applied to live Supabase (verified 2026-12-14 via PostgREST schema)

| Object | Evidence |
|---|---|
| `app_role` enum (student/mentor) | `profiles.role` type |
| `profiles`, `students`, `mentors` | tables + live rows |
| `mentor_students`, `pairing_codes` | tables + live rows |
| `generate_pairing_code()`, `redeem_pairing_code(p_code)` | RPC endpoints |
| `learning_challenge_catalog` | 23 rows, curriculum `2026.09` |
| `learning_attempts` | 70 rows incl. D1 test data |
| `challenge_completions` | 18 rows (first-completion XP ledger) |
| `record_learning_attempt(...)` | RPC, 12 params |
| `get_learning_activity_summary(p_student_id)` | RPC, verified output |
| `current_app_role()` | RPC |

Documented original migration names (from project spec, files lost):
- `202609240001_auth_profiles.sql` → auth + profiles (reconstructed equivalent exists in DB)
- `202609250001_phase_c_mentor_pairing.sql` → pairing objects (exist in DB)
- `202609300001_learning_attempts.sql` → attempts + catalog + completions (exist in DB)
- `202610030001_learning_activity_summary.sql` → summary RPC (exists in DB)

These files are **not** in this repo — they were lost with the old disk.
The DB state above is the authoritative baseline.

## New migrations (this repo)

| File | Status |
|---|---|
| `202612140001_xp_ledger.sql` | PROPOSED — not applied. Creates `xp_ledger`, `student_xp_balance`, `grant_xp()`, backfills from `challenge_completions`. Review before applying. |

## Baseline rule

Do not re-run any migration that recreates objects already present.
Always diff against the live schema first (`docs/DATABASE-RECON.md`).
