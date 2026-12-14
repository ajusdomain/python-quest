# Python Quest

Educational app that teaches a Class 6 student real Python programming through
structured coding missions, gamified with XP, mentor dashboards, and offline support.

## Stack

- Next.js 14 (App Router) + React + TypeScript
- Supabase Auth + Postgres + RLS (existing project — do NOT create a new one)
- Pyodide 0.29.5 in a Web Worker (self-hosted in `public/pyodide/`)
- IndexedDB offline queue (`lib/offline/`)

## Setup

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev -- -p 3014
```

Open http://localhost:3014

### Environment variables

See `.env.example`. Only the **publishable** key is needed by the app.
Never commit `.env` files or the secret key.

## Scripts

| command | purpose |
|---|---|
| `npm run dev -- -p 3014` | dev server |
| `npm run build` | production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit tests |

## Architecture notes

- `lib/curriculum/` — mission/challenge content matching live
  `learning_challenge_catalog` (curriculum `2026.09`, 23 challenges).
- `lib/learningTypes.ts` — D0 data contracts.
- `lib/learningAttempts.ts` — D1 attempt submission via
  `record_learning_attempt` RPC (server-authoritative).
- `components/CodingMission.tsx` — editor, Pyodide runner, hints, grading,
  submit/queue logic.
- `lib/python/runner.ts` + `public/pyodide/python-worker.js` — isolated
  Python execution with 8s timeout (worker recycled on timeout).
- `lib/offline/` — IndexedDB queue; failed submissions retry on reconnect.
- `app/mentor/student/[studentId]` — D2 dashboard using
  `get_learning_activity_summary` RPC.
- `supabase/migrations/` — migration docs; `202612140001_xp_ledger.sql`
  is a PROPOSED D3 migration, not yet applied.

## Database

See `docs/DATABASE-RECON.md` (live schema) and
`supabase/migrations/README.md` (migration status). The existing Supabase
project contains production data — never reset it.

## Disaster recovery

If the machine/disk is lost but this GitHub repository survives:

```bash
git clone https://github.com/ajusdomain/python-quest.git
cd python-quest
npm install
```

Then recreate `.env` from `.env.example` (it is git-ignored and NOT in the
repo — you need the Supabase **publishable** key again):

```
NEXT_PUBLIC_SUPABASE_URL=https://mbfdmgcmvhunzaoyxdul.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<sb_publishable_...>
```

The publishable key is in Supabase Dashboard → Project Settings → API Keys
(regenerable if lost). Store it in a password manager.

Everything else is in the repo: all source code, curriculum, tests,
migration docs, and the self-hosted Pyodide runtime in `public/pyodide/`
(Python execution works with no extra downloads). The Supabase database
itself lives in the cloud and is unaffected by losing the local machine.

Then run:

```bash
npm run dev -- -p 3014
```

## Backup

This directory is a Git repo with remote `origin` →
https://github.com/ajusdomain/python-quest

For an additional offline backup:

```bash
git bundle create python-quest-backup.bundle --all
# copy the bundle elsewhere; restore with: git clone python-quest-backup.bundle
```

Keep `.env` backups somewhere safe — they are not in Git.
