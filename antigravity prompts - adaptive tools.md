# Circaday — Adaptive Tools: Antigravity Prompts (Supabase version)

Written 2026-12-13, from the assessment review on the Circaday notes page in Notion. Updated the same morning to move the backend from Appwrite to Supabase, and to build on the fixes in commit `64e7e37` (profile upsert, quiz saving, archetype modifier, Profile tab chronotype).

## What these prompts do (the "why")

Right now the quiz scores 11 things, but only one of them (chronotype) changes how the app works. It picks one of 4 fixed clock schedules. Everything else is only text on the reveal screen.

These prompts change the model from **profile → schedule** to **profile + logged data → tool configuration**. The quiz result, your sleep logs and your Mirror sessions together decide:

- which home screen you get: Timeline, Zones, Deck or Energy deck
- when your day starts (it's built from your wake time)
- which helpers are switched on: start aids, hyperfocus brakes, break mode, countdowns, tone, reduced motion

## How to run them

1. Do **Step 0 (Supabase setup)** first, by hand.
2. Run the prompts **one at a time, in order**. Each one is a standalone Antigravity session. Copy everything between `===== COPY FROM HERE =====` and `===== COPY TO HERE =====`.
3. After each prompt, run `npm run build`. It must pass before you start the next prompt. Then open the app (`npm run dev`) and click through that prompt's verification checklist.

| # | Prompt | Changes |
|---|---|---|
| 0 | Supabase setup (you, by hand) | Tables, security rules, auth settings, keys |
| P0 | Move to Supabase | Database + sign-in code swapped from Appwrite to Supabase |
| 1 | Data fixes | Chronotype math, sleep calibration, new profile fields |
| 2 | Quiz v3 | New questions (sleep times, start/focus drivers, planning), new scoring |
| 3 | Tool config + schedule engine | Profile + data → config; schedule built from wake time |
| 4 | Home layouts | Timeline / Zones / Deck / Energy deck + today list |
| 5 | Profile tools | Fixed-blocks editor, if-then rule builder, reduced motion |
| 6 | Focus modules | Hyperfocus brakes, break A/B test, countdowns, layout rotation, ASRS link |
| 7 | Bug fixes from code review | Local dates (not UTC), stuck loading, placeholder text, sign out, today-list rollover |
| 8 | Research-based helpers | Start helper, light cues, parking lot, buddy share, honest habit timeline, "what your plan is based on" |
| 9 | Second review | .env untracked, config refresh, quiz resume, password reset, energy memory, protect/adapt helpers, dead code |
| 10 | Calmer dashboard + environment | One helper card at a time for sensory-sensitive users; quiz environment pre-fills Mirror |
| 11 | Ethereal iridescent glass UI | Aurora backdrop, glass panels, iridescent primary buttons, compartment corners, floating nav |
| 12 | Glass polish | Readable hint text; no sticky hover lift on phones |

**For the Claude Code loop:** run P0 through 12 in order, one at a time, committing after each one once `npm run build` passes. Step 0 is done by hand in the Supabase dashboard, so don't attempt it. Checklist items that need a live Supabase login can be skipped until Sarah has finished Step 0; note which ones were skipped in the commit message. If a prompt's anchor text isn't found exactly, stop and report it instead of guessing.

**Note:** this starts Supabase fresh. Test accounts and data in Appwrite are not copied over, so you'll sign up again.

---

## Step 0 — Supabase setup (you do this by hand)

### Walkthrough

1. **Create the project.** On the "Create a new project" screen, keep **Enable Data API** on, leave **Grant API access** on, and turn **Enable RLS on new tables automatically** ON. Click **Create new project** and wait until it finishes setting up (a minute or two).
2. **Run the setup SQL.**
   - In the left sidebar, click **SQL Editor**, then **New query**.
   - Paste the whole SQL block below and click **Run**. It should say "Success. No rows returned".
   - If it says something "already exists", tell Claude before changing anything.
3. **Check the tables.** Click **Table Editor**. You should see 7 tables: `profiles`, `intentions`, `habits`, `habit_logs`, `systems`, `sleep_logs`, `work_sessions`. Each one should show that RLS is enabled. Don't click "Disable RLS".
4. **Set the auth URLs.**
   - Go to **Authentication → URL Configuration**.
   - Set **Site URL** to your Vercel production URL for Circaday (the `https://….vercel.app` address, or your custom domain).
   - Under **Redirect URLs**, add `http://localhost:5173/**` and your Vercel URL followed by `/**`. Click **Save**.
5. **Check email sign-in.**
   - Go to **Authentication → Sign In / Providers** (on some versions just **Providers**) and make sure **Email** is enabled.
   - **Confirm email** can stay on. After Prompt 0, the app tells new users to check their inbox.
   - If you want faster testing for now, you can turn it off and turn it back on before real users sign up.
6. **Copy your two keys.**
   - Click the **Connect** button at the top of the project, or go to **Project Settings → API Keys**.
   - Copy the **Project URL** and the **publishable key** (older projects call it the **anon** key).
   - **Never** use the `service_role` or secret key in the app.
7. **Add the keys to your local `.env`** (in the circaday folder):

   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```

   Leave the old `VITE_APPWRITE_…` lines for now. Prompt 0 tells you when to delete them.
8. **Add the same keys in Vercel.**
   - Go to your Circaday project → **Settings → Environment Variables**.
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the same values, ticked for Production and Preview.
   - The Vercel–Supabase integration may have added variables with other names (like `SUPABASE_URL` or `NEXT_PUBLIC_…`). A Vite app can only read variables that start with `VITE_`, so these two still need adding. Vercel applies them on the next deploy.

### Setup SQL (paste into SQL Editor → Run)

```sql
-- Circaday schema for Supabase. Run once on a fresh project.

-- Keeps profiles.updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── PROFILES (one row per user; id = the user's auth id) ──────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  archetype_id text,
  quiz_answers text,
  assessment_version smallint,
  chronotype_score smallint,
  chronotype_key text,
  msf_sc real,
  social_jetlag smallint,
  irregular_sleep boolean,
  typical_wake_hour smallint,
  sleep_confidence text,
  productivity_style text,
  interruption_style text,
  pressure_response text,
  structure_preference text,
  procrastination_type text,
  interest_driven boolean,
  perfectionism_worry boolean,
  demand_avoidance smallint,
  initiation_difficulty smallint,
  dread_score smallint,
  confidence_score smallint,
  distractibility_score smallint,
  tm_structure smallint,
  tm_protect smallint,
  tm_adapt smallint,
  follow_through smallint,
  accountability text,
  habit_tendency text,
  demand_response text,
  system_pattern text,
  hyperfocus_tendency smallint,
  sensory_sensitivity smallint,
  environment_pref text,
  fixed_blocks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ── DAILY INTENTIONS (Plan tab) ───────────────────────────────────────────
create table public.intentions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  framework text not null,
  content text not null,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

-- ── HABITS + HABIT LOGS ───────────────────────────────────────────────────
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text not null,
  created_at timestamptz not null default now()
);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  logged_date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, logged_date)
);

-- ── SYSTEMS (operating rules) ─────────────────────────────────────────────
create table public.systems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rule_text text not null,
  category text not null default 'general',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── SLEEP LOGS ────────────────────────────────────────────────────────────
create table public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  bedtime text not null,        -- 'HH:MM' 24h
  wake_time text not null,      -- 'HH:MM' 24h
  duration_min integer not null,
  used_alarm boolean not null,
  is_free_day boolean not null,
  sleep_quality smallint not null,
  morning_feel smallint not null,
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- ── WORK SESSIONS (Mirror) ────────────────────────────────────────────────
create table public.work_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_min integer not null,
  task_type text not null,
  environment text not null,
  energy_in smallint not null,
  quality_out smallint not null,
  was_planned boolean not null default false,
  was_interrupted boolean not null default false,
  notes text,
  break_mode text,
  created_at timestamptz not null default now()
);

-- ── INDEXES ───────────────────────────────────────────────────────────────
create index sleep_logs_user_date_idx on public.sleep_logs (user_id, log_date desc);
create index work_sessions_user_started_idx on public.work_sessions (user_id, started_at desc);
create index habit_logs_user_date_idx on public.habit_logs (user_id, logged_date);
create index habits_user_idx on public.habits (user_id);
create index systems_user_idx on public.systems (user_id);

-- ── ROW LEVEL SECURITY: every user can only touch their own rows ──────────
alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

do $$
declare
  t text;
begin
  foreach t in array array['intentions', 'habits', 'habit_logs', 'systems', 'sleep_logs', 'work_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: read own" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: insert own" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: update own" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: delete own" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t, t);
  end loop;
end $$;

-- Signed-in users can use the tables (RLS above still limits them to their own rows)
grant select, insert, update, delete on all tables in schema public to authenticated;
```

---

## PROMPT 0 — Move the database and sign-in from Appwrite to Supabase

===== COPY FROM HERE =====

I'm working on Circaday, a React + Vite PWA for neurodivergent users, deployed on Vercel. It currently uses Appwrite for auth and data. This task moves it to Supabase.

The Supabase project is already set up. All tables exist with Row Level Security, so every user can only read and write their own rows. The env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are in `.env` and in Vercel.

The goal is a drop-in swap. Every function in `src/lib/db.ts` keeps its exact name, arguments and return shape, so the components barely change. Rows get a `$id` alias (equal to `id`), so components written for Appwrite (`session.$id`, `profile.$id`) keep working. This also fixes HabitsTab and SystemsTab, which already use `.id` (that was always undefined under Appwrite).

TECH STACK RULES:
- React 18 + Vite. Components are plain JSX. `src/lib/db.ts` is loosely typed TypeScript (there is no type-check step, only `npm run build`).
- Inline JS style objects only. No CSS files, no Tailwind.
- The ONLY package change allowed: run `npm uninstall appwrite` and `npm install @supabase/supabase-js`.
- Only use the publishable/anon key in the app. Never a service_role or secret key.

SUPABASE TABLES (already created; column names match what db.ts writes):
- `profiles` (id = auth user id, plus archetype/quiz/dimension columns)
- `intentions` (user_id, date, framework, content text, unique per user+date)
- `habits` (user_id, name, color, created_at)
- `habit_logs` (user_id, habit_id, logged_date, unique per habit+date)
- `systems` (user_id, rule_text, category, is_active, created_at)
- `sleep_logs` (user_id, log_date date, bedtime 'HH:MM' text, wake_time 'HH:MM' text, duration_min, used_alarm, is_free_day, sleep_quality, morning_feel, notes)
- `work_sessions` (user_id, started_at timestamptz, ended_at, duration_min, task_type, environment, energy_in, quality_out, was_planned, was_interrupted, notes, break_mode)

FILE SCOPE:
- NEW: `src/lib/supabase.ts` (full contents below)
- REPLACE ENTIRELY: `src/lib/db.ts` (full contents below)
- DELETE: `src/lib/appwrite.ts`
- MODIFY: `src/components/Auth.jsx` (import + the sign-in/sign-up block + a notice line)
- MODIFY: `src/App.jsx` (`checkSession` + imports only)
- MODIFY: `src/components/MirrorTab.jsx` and `src/components/SleepTracker.jsx` (replace `account.get()` only)
- MODIFY: `.env.example`, `.gitignore`
- DO NOT CHANGE: any other file, any UI layout, or any other function's behaviour.

### 1. NEW `src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — check .env and Vercel env vars.')
}

// Sessions persist in localStorage and refresh automatically.
export const supabase = createClient(url as string, key as string)
```

### 2. REPLACE `src/lib/db.ts`

```typescript
// src/lib/db.ts
// All database calls (Supabase). Function names and return shapes match the old Appwrite version.
// Rows get a `$id` alias (= id) so components written for Appwrite keep working.

import { supabase } from './supabase'

// ============ HELPERS ============

/**
 * Calculates duration in minutes between two HH:MM strings.
 * Handles midnight crossing (e.g., 23:00 to 07:00 = 480 mins).
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number)
  const [endH, endM] = endTime.split(':').map(Number)

  let startTotal = startH * 60 + startM
  let endTotal = endH * 60 + endM

  if (startTotal > endTotal) {
    endTotal += 24 * 60
  }

  return endTotal - startTotal
}

/**
 * Formats minutes into "7h 15m" or similar.
 */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const withId = (row: any) => (row ? { ...row, $id: row.id } : row)
const withIds = (rows: any[] | null) => (rows || []).map(withId)

function daysAgoDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10) // YYYY-MM-DD
}

// ============ AUTH HELPERS ============

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getSession()
  const user = data?.session?.user ?? null
  return { data: { user }, error }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// ============ SLEEP LOGS ============

export async function createSleepLog(userId: string, logData: any) {
  const duration_min = calculateDuration(logData.bedtime, logData.wake_time)
  const { data, error } = await supabase
    .from('sleep_logs')
    .insert({ user_id: userId, ...logData, duration_min })
    .select()
    .single()
  if (error) console.error('Error creating sleep log:', error)
  return { data: withId(data), error }
}

export async function getSleepLogs(userId: string, limitDays = 30) {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', daysAgoDate(limitDays))
    .order('log_date', { ascending: false })
    .limit(100)
  if (error) {
    console.error('Error fetching sleep logs:', error)
    return { data: [], error }
  }
  return { data: withIds(data), error: null }
}

export async function updateSleepLog(logId: string, updates: any) {
  const payload = { ...updates }
  if (updates.bedtime && updates.wake_time) {
    payload.duration_min = calculateDuration(updates.bedtime, updates.wake_time)
  }
  const { data, error } = await supabase
    .from('sleep_logs')
    .update(payload)
    .eq('id', logId)
    .select()
    .single()
  if (error) console.error('Error updating sleep log:', error)
  return { data: withId(data), error }
}

// Pure function — no database calls, safe to use client-side too
export function calculateChronotype(sleepLogs) {
  const freeDays = sleepLogs.filter(l => l.is_free_day)

  if (freeDays.length < 3) {
    return { chronotype: null, confidence: 'insufficient', freeDaysUsed: freeDays.length, msfsc: null }
  }

  const midpoints = freeDays.map(log => {
    const [bedH, bedM] = log.bedtime.split(':').map(Number)
    const [wakeH, wakeM] = log.wake_time.split(':').map(Number)
    const bedDecimal = bedH + bedM / 60
    let wakeDecimal = wakeH + wakeM / 60
    // Handle crossing midnight
    if (bedDecimal > wakeDecimal) wakeDecimal += 24
    return bedDecimal + (wakeDecimal - bedDecimal) / 2
  })

  const msfsc = midpoints.reduce((a, b) => a + b, 0) / midpoints.length
  // Normalise to 0-24
  const normalised = ((msfsc % 24) + 24) % 24

  let chronotype
  if (normalised < 3.5) chronotype = 'lion'
  else if (normalised < 5.0) chronotype = 'bear'
  else if (normalised < 6.5) chronotype = 'wolf'
  else chronotype = 'dolphin'

  const confidence = freeDays.length >= 7 ? 'high' : freeDays.length >= 4 ? 'medium' : 'low'

  return { chronotype, confidence, freeDaysUsed: freeDays.length, msfsc: Math.round(normalised * 100) / 100 }
}

// ============ PROFILES ============

export async function getProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }
  return withId(data)
}

export async function createProfile(userId: string, archetypeId: string, quizAnswers: any) {
  const answersStr = typeof quizAnswers === 'object' ? JSON.stringify(quizAnswers) : quizAnswers
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, archetype_id: archetypeId, quiz_answers: answersStr }, { onConflict: 'id' })
    .select()
    .single()
  if (error) console.error('Error creating profile:', error)
  return { data: withId(data), error }
}

export async function updateProfile(userId: string, updates: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  if (error) console.error('Error updating profile:', error)
  return { data: withId(data), error }
}

const DIMENSION_FIELDS = [
  'chronotype_score', 'productivity_style', 'procrastination_type',
  'habit_tendency', 'social_jetlag', 'demand_avoidance',
  'initiation_difficulty', 'hyperfocus_tendency', 'sensory_sensitivity',
  'structure_preference',
]

// Insert or update this user's profile row
async function upsertProfile(userId: string, payload: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...payload }, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return withId(data)
}

/**
 * Saves the assessment result: archetype, raw answers and all dimensional scores.
 * Works for new users (creates the profile) and retakes (updates it).
 * If the full save fails, it still saves archetype_id + quiz_answers so the user can get into the app.
 */
export async function updateProfileDimensions(userId: string, scores: Record<string, unknown>, quizAnswers?: unknown) {
  const base: Record<string, unknown> = {}
  if (scores.archetype_id !== undefined) base.archetype_id = scores.archetype_id
  if (quizAnswers !== undefined) {
    base.quiz_answers = typeof quizAnswers === 'string' ? quizAnswers : JSON.stringify(quizAnswers)
  }

  const payload: Record<string, unknown> = { ...base }
  for (const key of DIMENSION_FIELDS) {
    if (scores[key] !== undefined && scores[key] !== null) payload[key] = scores[key]
  }

  try {
    const data = await upsertProfile(userId, payload)
    return { data, error: null }
  } catch (error) {
    console.error('Error saving profile dimensions:', error)
    try {
      const data = await upsertProfile(userId, base)
      return { data, error }
    } catch (fallbackError) {
      console.error('Error saving base profile:', fallbackError)
      return { data: null, error: fallbackError }
    }
  }
}

// ============ DAILY INTENTIONS ============

export async function getTodayIntention(userId: string) {
  const today = new Date().toISOString().split('T')[0]
  const { data, error } = await supabase
    .from('intentions')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
    .maybeSingle()
  if (error) {
    console.error('Error fetching intention:', error)
    return null
  }
  return withId(data)
}

export async function saveIntention(userId: string, framework: string, content: any) {
  const today = new Date().toISOString().split('T')[0]
  const contentStr = typeof content === 'object' ? JSON.stringify(content) : content
  const { data, error } = await supabase
    .from('intentions')
    .upsert({ user_id: userId, date: today, framework, content: contentStr }, { onConflict: 'user_id,date' })
    .select()
    .single()
  if (error) console.error('Error saving intention:', error)
  return { data: withId(data), error }
}

// ============ HABITS ============

export async function getHabits(userId: string) {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (error) {
    console.error('Error fetching habits:', error)
    return []
  }
  return withIds(data)
}

export async function createHabit(userId: string, name: string, color: string) {
  const { data, error } = await supabase
    .from('habits')
    .insert({ user_id: userId, name, color })
    .select()
    .single()
  if (error) console.error('Error creating habit:', error)
  return { data: withId(data), error }
}

export async function deleteHabit(habitId: string) {
  const { error } = await supabase.from('habits').delete().eq('id', habitId)
  if (error) console.error('Error deleting habit:', error)
  return { error }
}

// ============ HABIT LOGS ============

export async function getHabitLogs(userId: string, days = 35) {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('logged_date', daysAgoDate(days))
  if (error) {
    console.error('Error fetching habit logs:', error)
    return []
  }
  return withIds(data)
}

export async function toggleHabitLog(userId: string, habitId: string, date: string) {
  const { data: existing, error: findError } = await supabase
    .from('habit_logs')
    .select('id')
    .eq('habit_id', habitId)
    .eq('logged_date', date)
    .maybeSingle()
  if (findError) {
    console.error('Error toggling habit log:', findError)
    return { error: findError }
  }

  if (existing) {
    const { error } = await supabase.from('habit_logs').delete().eq('id', existing.id)
    if (error) console.error('Error deleting habit log:', error)
    return { deleted: true, error }
  }

  const { data, error } = await supabase
    .from('habit_logs')
    .insert({ user_id: userId, habit_id: habitId, logged_date: date })
    .select()
    .single()
  if (error) console.error('Error creating habit log:', error)
  return { data: withId(data), deleted: false, error }
}

// ============ SYSTEMS ============

export async function getSystems(userId: string) {
  const { data, error } = await supabase
    .from('systems')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (error) {
    console.error('Error fetching systems:', error)
    return []
  }
  return withIds(data)
}

export async function createSystem(userId: string, ruleText: string, category: string) {
  const { data, error } = await supabase
    .from('systems')
    .insert({ user_id: userId, rule_text: ruleText, category, is_active: true })
    .select()
    .single()
  if (error) console.error('Error creating system:', error)
  return { data: withId(data), error }
}

export async function updateSystemActive(systemId: string, isActive: boolean) {
  const { data, error } = await supabase
    .from('systems')
    .update({ is_active: isActive })
    .eq('id', systemId)
    .select()
    .single()
  if (error) console.error('Error updating system:', error)
  return { data: withId(data), error }
}

export async function deleteSystem(systemId: string) {
  const { error } = await supabase.from('systems').delete().eq('id', systemId)
  if (error) console.error('Error deleting system:', error)
  return { error }
}

// ============ WORK SESSIONS (Mirror) ============

export async function createWorkSession(userId: string, sessionData: any) {
  const { data, error } = await supabase
    .from('work_sessions')
    .insert({
      user_id: userId,
      started_at: sessionData.started_at,
      ended_at: sessionData.ended_at,
      duration_min: sessionData.duration_min,
      task_type: sessionData.task_type,
      environment: sessionData.environment,
      energy_in: sessionData.energy_in,
      quality_out: sessionData.quality_out,
      was_planned: sessionData.was_planned,
      was_interrupted: sessionData.was_interrupted,
      notes: sessionData.notes || null,
      break_mode: sessionData.break_mode ?? null,
    })
    .select()
    .single()
  if (error) console.error('Error creating work session:', error)
  return { data: withId(data), error }
}

export async function getWorkSessions(userId: string, limitDays = 30) {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - limitDays)
  const { data, error } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('started_at', cutoff.toISOString())
    .order('started_at', { ascending: false })
    .limit(200)
  if (error) {
    console.error('Error fetching work sessions:', error)
    return []
  }
  return withIds(data)
}

export async function deleteWorkSession(sessionId: string) {
  const { error } = await supabase.from('work_sessions').delete().eq('id', sessionId)
  if (error) console.error('Error deleting work session:', error)
  return { error }
}
```

### 3. MODIFY `src/components/Auth.jsx`

Edit A. Replace `import { account, ID_GEN } from '../lib/appwrite'` with:

```javascript
import { supabase } from '../lib/supabase'
```

Edit B. Directly after `const [error, setError] = useState('')`, add:

```javascript
  const [notice, setNotice] = useState('')
```

Edit C. In `handleSubmit`, replace everything inside the `try { … }` block (from `if (isSignUp) {` down to and including the `if (onLogin) { onLogin() }` block) with:

```javascript
      setNotice('')
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
        if (signUpError) throw signUpError
        if (!data.session) {
          // Email confirmation is on: no session until they click the link
          setNotice('Check your email for a confirmation link, then sign in here.')
          setIsSignUp(false)
          setPassword('')
          return
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
      }

      if (onLogin) {
        onLogin()
      }
```

Edit D. Directly after the line `{error && <p style={styles.error}>{error}</p>}`, add:

```jsx
              {notice && <p style={{ ...styles.error, color: 'var(--text-secondary)' }}>{notice}</p>}
```

Edit E. In `toggleAuthMode`, also add `setNotice('')`.

### 4. MODIFY `src/App.jsx`

- Remove the line `import { account } from './lib/appwrite'`.
- Change `import { getProfile, updateProfile } from './lib/db'` to `import { getProfile, updateProfile, getCurrentUser } from './lib/db'`.
- Replace the whole `checkSession` function with:

```javascript
  async function checkSession() {
    const { data: { user } } = await getCurrentUser()
    if (!user) {
      setSession(null)
      setProfile(null)
      setLoading(false)
      return
    }
    setSession({ user })
    checkProfile(user.id)
  }
```

### 5. MODIFY `src/components/MirrorTab.jsx` and `src/components/SleepTracker.jsx`

In each file:
- Remove `import { account } from '../lib/appwrite'`.
- Add `getCurrentUser` to the existing `import { … } from '../lib/db'` line.

In **MirrorTab.jsx**'s `init()`, replace:

```javascript
        const user = await account.get()
        setUserId(user.$id)
        const data = await getWorkSessions(user.$id, 30)
```

with:

```javascript
        const { data: { user } } = await getCurrentUser()
        if (!user) return
        setUserId(user.id)
        const data = await getWorkSessions(user.id, 30)
```

In **SleepTracker.jsx**'s `init()`, replace:

```javascript
        const user = await account.get()
        setUserId(user.$id)
        const { data } = await getSleepLogs(user.$id, 30)
```

with:

```javascript
        const { data: { user } } = await getCurrentUser()
        if (!user) return
        setUserId(user.id)
        const { data } = await getSleepLogs(user.id, 30)
```

### 6. MODIFY `.env.example`

Replace its contents with:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

### 7. Stop committing `.env`

`.env` is currently tracked by git, which means it gets pushed to GitHub. Add these lines to the end of `.gitignore`:

```
# Local environment variables (keys live in Vercel, not in git)
.env
.env.*
!.env.example
```

Then run `git rm --cached .env`. This only untracks the file. It stays on disk and the app still reads it. Commit that with the rest of this prompt.

VERIFICATION CHECKLIST:
1. `npm uninstall appwrite && npm install @supabase/supabase-js`, then `npm run build` passes.
1b. `git ls-files | grep -x .env` returns nothing, and the `.env` file still exists in the folder.
2. `grep -rn "appwrite" src` returns nothing.
3. Sign up with a new email.
   - With email confirmation on: the "Check your email" notice shows. Click the link in the email, then sign in.
   - With it off: you go straight to the quiz.
4. Finish the quiz. In Supabase → Table Editor → `profiles`, there is one row whose `id` matches your user (Authentication → Users), with `archetype_id` and `quiz_answers` filled.
5. Reload. You land on the dashboard, not the quiz.
6. Click through every tab:
   - Plan: save an intention, reload, and it's still there.
   - Habits: add a habit, tap a day on and off.
   - Systems: add a rule and toggle it.
   - Mirror: start a session, stop it, log it. It shows under Today, and deleting it works.
   - Profile → sleep tracker: log a night, reload, and it's still there.
7. Sign in as a SECOND test user. None of the first user's data shows anywhere.
8. Once the build passes, you can delete the `VITE_APPWRITE_…` lines from `.env`, and the old Appwrite variables from Vercel → Settings → Environment Variables.

EDGE CASES:
- If any call fails with code `42501` or "row-level security", that table's RLS policy is blocking it. Report the table and the call, and do NOT disable RLS.
- If a call fails with `PGRST204` ("column … not found"), a column name doesn't match the setup SQL. Report it rather than renaming columns.
- `getCurrentUser()` reads the stored session (no network call). Supabase refreshes tokens automatically.
- Supabase returns `started_at` like `2026-12-13T19:00:00+00:00`. `new Date()` handles this and the Mirror insights don't need changes.

===== COPY TO HERE =====

---

## PROMPT 1 — Data fixes (chronotype math, sleep calibration, new profile fields)

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. It builds a daily rhythm from a quiz plus logged sleep and work sessions. Commit `64e7e37` already fixed:
- profile creation (upsert)
- the quiz saving its own answers
- the archetype modifier being kept on chronotype updates
- the Profile tab passing the chronotype key to SleepTracker

This task fixes what is left, without changing any UI layout.

TECH STACK RULES:
- React 18 + Vite. Components are plain JSX. `src/lib/db.ts` is loosely typed TypeScript (there is no type-check step, only `npm run build`).
- Supabase backend. All database calls live in `src/lib/db.ts`. The `profiles` table already has every column listed below.
- Inline JS style objects only. No CSS files, no Tailwind. Do NOT add npm packages.

WHAT'S BEING FIXED:
1. `calculateChronotype` in `db.ts` gives the latest sleepers the label "dolphin". Dolphin describes a sleep problem, not a timing. It also counts free days where an alarm was used, never applies the sleep correction its `msfsc` name implies, and doesn't report social jetlag, irregular sleep or typical wake time.
2. `DIMENSION_FIELDS` in `db.ts` only saves 10 fields. The upcoming quiz and sleep data produce many more, and the `profiles` table already has columns for them.
3. SleepTracker only sends the chronotype string up (`onChronotypeUpdate(ct.chronotype)`), and only once, at day 14. The app also needs mid-sleep, social jetlag, irregular sleep and wake time, and every log after calibration should keep refining them.

FILE SCOPE:
- NEW: `src/lib/chronotype.js` (full contents below)
- MODIFY: `src/lib/db.ts`. Add one import, and replace ONLY `calculateChronotype` and the `DIMENSION_FIELDS` array.
- MODIFY: `src/App.jsx`. Replace ONLY `handleChronotypeUpdate` inside `MainApp`.
- MODIFY: `src/components/SleepTracker.jsx`. One small edit, shown below.
- DO NOT CHANGE: any other file. Leave `GuidedSession.jsx` alone (it is not imported anywhere).

### 1. NEW FILE `src/lib/chronotype.js`

```javascript
// src/lib/chronotype.js
// Shared chronotype math (used by db.ts and scoring.js).
// Mid-sleep times are "unwrapped" so averages work across midnight:
// any clock time before noon gets +24 (so 2:00 AM = 26). Unwrapped range: 12–36.

export function toDecimalHour(hhmm) {
  if (typeof hhmm !== 'string' || !hhmm.includes(':')) return null
  const [h, m] = hhmm.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h + m / 60
}

export function unwrapHour(h) {
  return h < 12 ? h + 24 : h
}

// Returns { durationH, midUnwrapped } or null if either time is missing/invalid
export function sleepWindow(bedtime, wakeTime) {
  const bed = toDecimalHour(bedtime)
  let wake = toDecimalHour(wakeTime)
  if (bed === null || wake === null) return null
  if (bed > wake) wake += 24
  const durationH = wake - bed
  const mid = (bed + durationH / 2) % 24
  return { durationH, midUnwrapped: unwrapHour(mid) }
}

// MCTQ-style sleep correction: if free-day sleep is longer than work-day sleep
// (catching up on sleep debt), pull free-day mid-sleep earlier by half the extra.
export function sleepCorrectedMSF(msfUnwrapped, freeDurH, workDurH) {
  if (typeof workDurH !== 'number' || freeDurH <= workDurH) return msfUnwrapped
  const weekAvg = (5 * workDurH + 2 * freeDurH) / 7
  return msfUnwrapped - (freeDurH - weekAvg) / 2
}

function normalise(unwrapped) {
  return unwrapHour(((unwrapped % 24) + 24) % 24)
}

// Lion / Bear / Wolf from sleep-corrected mid-sleep on free days.
// Clock cutoffs: before 3:30 AM = lion, before 5:00 AM = bear, otherwise wolf.
// Dolphin is no longer a timing type; irregular sleep is a separate flag.
export function chronotypeFromMSF(msfUnwrapped) {
  const u = normalise(msfUnwrapped)
  if (u < 27.5) return 'lion'
  if (u < 29) return 'bear'
  return 'wolf'
}

// 0–100 evening-ness from mid-sleep: 2:00 AM → 0, 7:00 AM → 100.
// Same cutoffs as above: lion < 30, bear < 60, wolf ≥ 60.
export function eveningScoreFromMSF(msfUnwrapped) {
  const u = normalise(msfUnwrapped)
  return Math.max(0, Math.min(100, Math.round(((u - 26) / 5) * 100)))
}

export function keyFromEveningScore(score) {
  if (score < 30) return 'lion'
  if (score < 60) return 'bear'
  return 'wolf'
}

// Unwrapped hours → clock hours 0–24, 2 decimals
export function toClockHours(unwrapped) {
  return Math.round((((unwrapped % 24) + 24) % 24) * 100) / 100
}

export function mean(arr) {
  return arr.reduce((s, x) => s + x, 0) / arr.length
}

export function stdDev(arr) {
  const m = mean(arr)
  return Math.sqrt(mean(arr.map((x) => (x - m) ** 2)))
}
```

### 2. MODIFY `src/lib/db.ts`

Add this import directly under `import { supabase } from './supabase'`:

```typescript
import { sleepWindow, sleepCorrectedMSF, chronotypeFromMSF, toClockHours, toDecimalHour, mean, stdDev } from './chronotype'
```

Replace the whole existing `calculateChronotype` function (from its `// Pure function` comment through its closing brace) with:

```typescript
// Pure function — no database calls, safe to use client-side too
export function calculateChronotype(sleepLogs: any[]) {
  const windows = (sleepLogs || [])
    .map((log) => ({ log, w: sleepWindow(log.bedtime, log.wake_time) }))
    .filter((x) => x.w !== null)

  // Free days only count when no alarm was used (an alarm hides your natural timing)
  const free = windows.filter((x) => x.log.is_free_day && !x.log.used_alarm)
  const work = windows.filter((x) => !x.log.is_free_day)

  // Irregular sleep: mid-sleep swings more than 1.5 h (standard deviation) across a week+ of logs
  const allMids = windows.map((x) => x.w.midUnwrapped)
  const irregular = allMids.length >= 7 ? stdDev(allMids) > 1.5 : null

  const wakeSource = work.length >= 3 ? work : windows
  const typicalWakeHour = wakeSource.length >= 3
    ? Math.round(mean(wakeSource.map((x) => toDecimalHour(x.log.wake_time)))) % 24
    : null

  if (free.length < 3) {
    return {
      chronotype: null,
      confidence: 'insufficient',
      freeDaysUsed: free.length,
      msfsc: null,
      socialJetlagMin: null,
      irregular,
      typicalWakeHour,
    }
  }

  const msf = mean(free.map((x) => x.w.midUnwrapped))
  const freeDur = mean(free.map((x) => x.w.durationH))
  const workDur = work.length >= 3 ? mean(work.map((x) => x.w.durationH)) : undefined
  const msfsc = sleepCorrectedMSF(msf, freeDur, workDur)
  const socialJetlagMin = work.length >= 3
    ? Math.round(Math.abs(msf - mean(work.map((x) => x.w.midUnwrapped))) * 60)
    : null

  const confidence = free.length >= 7 ? 'high' : free.length >= 4 ? 'medium' : 'low'

  return {
    chronotype: chronotypeFromMSF(msfsc),
    confidence,
    freeDaysUsed: free.length,
    msfsc: toClockHours(msfsc),
    socialJetlagMin,
    irregular,
    typicalWakeHour,
  }
}
```

Replace the `DIMENSION_FIELDS` array with:

```typescript
const DIMENSION_FIELDS = [
  'assessment_version',
  'chronotype_score', 'chronotype_key', 'msf_sc', 'social_jetlag', 'irregular_sleep',
  'typical_wake_hour', 'sleep_confidence',
  'productivity_style', 'interruption_style', 'pressure_response', 'structure_preference',
  'procrastination_type', 'interest_driven', 'perfectionism_worry', 'demand_avoidance',
  'initiation_difficulty', 'dread_score', 'confidence_score', 'distractibility_score',
  'tm_structure', 'tm_protect', 'tm_adapt', 'follow_through', 'accountability',
  'habit_tendency', 'demand_response', 'system_pattern',
  'hyperfocus_tendency', 'sensory_sensitivity', 'environment_pref',
]
```

Leave `updateProfileDimensions` and everything else as it is.

### 3. MODIFY `src/App.jsx`

In `MainApp`, replace the whole `handleChronotypeUpdate` function with the version below. It keeps using `modifierFromArchetypeId`, which is already imported from `./lib/scoring`.

```javascript
  // Called by SleepTracker with the full calculateChronotype() result
  async function handleChronotypeUpdate(result) {
    if (!profile?.$id || !result) return
    const updates = {}
    if (result.msfsc != null) updates.msf_sc = result.msfsc
    if (result.socialJetlagMin != null) updates.social_jetlag = Math.min(result.socialJetlagMin, 300)
    if (result.irregular != null) updates.irregular_sleep = result.irregular
    if (result.typicalWakeHour != null) updates.typical_wake_hour = result.typicalWakeHour
    if (result.confidence) updates.sleep_confidence = result.confidence

    // Only re-label the chronotype when the sleep data is reasonably confident
    if (result.chronotype && (result.confidence === 'medium' || result.confidence === 'high')) {
      const modifier = modifierFromArchetypeId(profile.archetype_id) ?? 'deep_diving'
      updates.chronotype_key = result.chronotype
      updates.archetype_id = `${modifier}_${result.chronotype}`
    }

    if (Object.keys(updates).length === 0) return
    const { error } = await updateProfile(profile.$id, updates)
    if (error) console.error('Failed to update chronotype:', error)
  }
```

### 4. MODIFY `src/components/SleepTracker.jsx`

In `handleSave`, replace this block:

```javascript
      // Check if calibration just completed and trigger callback
      if (!calibrationComplete && refreshed && refreshed.length >= CALIBRATION_DAYS) {
        const ct = calculateChronotype(refreshed)
        if (ct.chronotype && onChronotypeUpdate) {
          onChronotypeUpdate(ct.chronotype)
        }
      }
```

with:

```javascript
      // Once calibration is complete, every new log refines the profile
      if (refreshed && refreshed.length >= CALIBRATION_DAYS && onChronotypeUpdate) {
        onChronotypeUpdate(calculateChronotype(refreshed))
      }
```

Leave the `dolphin` entry in `CHRONOTYPE_LABELS`. Older profiles may still have it.

VERIFICATION CHECKLIST:
1. `npm run build` passes with no errors.
2. Quick math check: temporarily add `console.log` calls (and remove them after) confirming that:
   - `chronotypeFromMSF(26)` = 'lion', `chronotypeFromMSF(28)` = 'bear', `chronotypeFromMSF(30)` = 'wolf'
   - `sleepWindow('23:00','07:00')` = `{ durationH: 8, midUnwrapped: 27 }`
   - `sleepWindow('01:00','09:00')` gives midUnwrapped 29
3. The Profile tab still loads, and the sleep tracker still shows the day count.
4. Retake the quiz. It still saves (check the `profiles` row in Supabase → Table Editor).
5. No UI layout changes anywhere.

EDGE CASES:
- Free-day logs with an alarm no longer count, so some users will need more free days before calibration shows a result. That is intended.
- Logs where bedtime equals wake time produce a 0-hour window. They are kept but barely affect the averages.
- A `PGRST204` "column not found" error means a name in `DIMENSION_FIELDS` doesn't match the `profiles` table. Report which one rather than renaming it.
- `typicalWakeHour` uses work days when there are at least 3, otherwise all days.

===== COPY TO HERE =====

---

## PROMPT 2 — Quiz v3 (new questions + new scoring)

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. This task replaces the assessment questions and scoring with a more accurate version.

WHY:
- The research favours measured timing over feelings. MCTQ-style sleep and wake times on work vs free days are the best quiz-based chronotype measure.
- Procrastination is one tendency driven by dread (how unpleasant a task feels), low confidence and distractibility. It is not 6 separate types.
- Time-management habits (structure, protect, adapt) and follow-through have the strongest evidence, and the current quiz doesn't ask about them.
- Each trait now gets 2–3 questions, with one reverse-worded question where it matters.
- Accuracy is more important than length. The quiz grows from 20 to 35 questions.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent.
- Fonts: 'Fraunces' (headers), 'Inter' (body).

EXISTING CONTEXT:
- `src/components/QuizFlow.jsx` renders the questions. It supports the formats `single_select`, `slider` and `scale_5`, and records answers through `recordAnswer({ questionId, answerId, value })` (which also updates `answersRef`). Its `finish()` scores with `scoreQuiz`, resolves the archetype (falling back to `calculateArchetype(scores.legacyAnswers)`), saves with `updateProfileDimensions(userId, scores, answers)`, and calls `onComplete(archetype, scores, savedProfile)`. Keep all of that.
- `src/lib/chronotype.js` already exists (from the previous task) and exports `sleepWindow`, `sleepCorrectedMSF`, `chronotypeFromMSF`, `eveningScoreFromMSF`, `keyFromEveningScore`, `toClockHours`, `toDecimalHour`, `mean`.
- `src/components/ProfileReveal.jsx` reads: `chronotype_key`, `chronotype_score`, `social_jetlag`, `productivity_style`, `procrastination_type`, `procrastination_colabels`, `demand_avoidance`, `habit_tendency`, `initiation_difficulty`, `hyperfocus_tendency`, `sensory_sensitivity`, `structure_preference`. All of these are still returned.
- `src/App.jsx` imports `modifierFromArchetypeId`, and `src/components/ProfileTab.jsx` imports `chronotypeKeyFromArchetypeId` and `chronotypeKeyFromScore`, all from `scoring.js`. They stay exported.

FILE SCOPE:
- REPLACE ENTIRELY: `src/data/questions.js` (full contents below)
- REPLACE ENTIRELY: `src/lib/scoring.js` (full contents below)
- MODIFY: `src/components/QuizFlow.jsx`. Add the new `time_pair` format: one handler, one render block and one style. Exact code below.
- DO NOT CHANGE: `ProfileReveal.jsx`, `ProfileTab.jsx`, `App.jsx`, `archetypes.js`, `db.ts`, or any other file. (`db.ts` already saves every new field via `DIMENSION_FIELDS` from the previous task.)

### 1. REPLACE `src/data/questions.js`

```javascript
// src/data/questions.js
// Circaday assessment v3.
// sectionIndex / sectionTotal are computed at the bottom, so questions can be reordered freely.

const SCALE = {
  format: 'scale_5',
  scaleMin: 'Strongly disagree',
  scaleMax: 'Strongly agree',
}

const raw = [
  // ─── SLEEP & TIMING ───────────────────────────────────────────────────────
  {
    id: 'sleep_work',
    dimension: 'chronotype',
    section: 'SLEEP & TIMING',
    question: 'On a typical work or school day, when do you fall asleep and wake up?',
    subtext: 'Your usual times, not your ideal ones.',
    format: 'time_pair',
    bedLabel: 'Fall asleep',
    wakeLabel: 'Wake up',
    defaults: { bed: '23:00', wake: '07:00' },
  },
  {
    id: 'sleep_free',
    dimension: 'chronotype',
    section: 'SLEEP & TIMING',
    question: 'On a free day with nothing scheduled, when do you fall asleep and wake up?',
    subtext: "If you don't have free days right now, think of the last stretch you did.",
    format: 'time_pair',
    bedLabel: 'Fall asleep',
    wakeLabel: 'Wake up',
    defaults: { bed: '00:00', wake: '08:30' },
  },
  {
    id: 'sleep_free_alarm',
    dimension: 'chronotype',
    section: 'SLEEP & TIMING',
    question: 'On those free days, do you use an alarm?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'No — I wake up on my own', value: 'no' },
      { id: 'B', label: 'Yes, usually', value: 'yes' },
    ],
  },
  {
    id: 'sleep_trouble',
    dimension: 'irregular_sleep',
    section: 'SLEEP & TIMING',
    question: 'My sleep is broken up, or my sleep times swing a lot from night to night.',
    subtext: null,
    ...SCALE,
  },
  {
    id: 'chrono_2',
    dimension: 'chronotype',
    section: 'SLEEP & TIMING',
    question: 'When do you feel most mentally sharp?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'Early morning (before 9 AM)', value: 1 },
      { id: 'B', label: 'Late morning (9 AM–noon)', value: 2 },
      { id: 'C', label: 'Afternoon (noon–5 PM)', value: 3 },
      { id: 'D', label: 'Evening (5–9 PM)', value: 4 },
      { id: 'E', label: 'Late night (after 9 PM)', value: 5 },
    ],
  },
  {
    id: 'chrono_4',
    dimension: 'chronotype',
    section: 'SLEEP & TIMING',
    question: 'How difficult is it for you to function in the early morning?',
    subtext: 'Think about your actual experience, not what you wish were true.',
    format: 'slider',
    sliderMin: 'Not at all difficult',
    sliderMax: 'Extremely difficult',
    min: 1,
    max: 5,
  },

  // ─── PRODUCTIVITY STYLE ───────────────────────────────────────────────────
  {
    id: 'prod_1',
    dimension: 'productivity_style',
    section: 'PRODUCTIVITY STYLE',
    question: 'You have a big project to start. What do you do first?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'Define the goal and highest-value outcome', value: 'prioritizer' },
      { id: 'B', label: 'Map out a step-by-step plan', value: 'planner' },
      { id: 'C', label: 'Think about who needs to be involved', value: 'arranger' },
      { id: 'D', label: 'Try to understand the big picture first', value: 'visualizer' },
    ],
  },
  {
    id: 'prod_2',
    dimension: 'interruption_style',
    section: 'PRODUCTIVITY STYLE',
    question: 'Does having a meeting scheduled later in the day make it hard to focus before it?',
    subtext: 'Even if the meeting is hours away.',
    format: 'single_select',
    options: [
      { id: 'A', label: 'Yes, it fragments my whole day', value: 'maker_schedule' },
      { id: 'B', label: 'Not really, I just note it and keep working', value: 'manager_schedule' },
      { id: 'C', label: "Only if it's something I'm anxious about", value: 'anxiety_related' },
      { id: 'D', label: 'I forget about it until right before', value: 'time_blindness' },
    ],
  },
  {
    id: 'prod_3',
    dimension: 'pressure_response',
    section: 'PRODUCTIVITY STYLE',
    question: 'Do you produce better work under deadline pressure, or does pressure make you anxious?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'Definitely better — I need the urgency', value: 'sprinter' },
      { id: 'B', label: 'Worse — pressure makes me freeze or spiral', value: 'marathoner' },
      { id: 'C', label: 'Better in the moment but I regret waiting', value: 'mixed' },
      { id: 'D', label: 'It depends entirely on whether I care about the task', value: 'interest_based' },
    ],
  },
  {
    id: 'prod_4',
    dimension: 'structure_preference',
    section: 'PRODUCTIVITY STYLE',
    question: "When something unexpected disrupts your plan, what's your gut reaction?",
    subtext: 'Not what you think you should feel — what you actually feel.',
    format: 'single_select',
    options: [
      { id: 'A', label: 'Significant distress, hard to recover', value: 'structured_high' },
      { id: 'B', label: 'Mild frustration, I adapt fairly quickly', value: 'structured_moderate' },
      { id: 'C', label: 'Honestly kind of relieved — a reason to pivot', value: 'fluid' },
      { id: 'D', label: 'Both: I hate it AND I secretly welcome it', value: 'audhd_signal' },
    ],
  },

  // ─── STARTING & FOCUS (procrastination drivers) ───────────────────────────
  { id: 'drv_dread_1', dimension: 'dread', section: 'STARTING & FOCUS',
    question: "Some tasks feel so unpleasant that I'll do almost anything else first.", subtext: null, ...SCALE },
  { id: 'drv_dread_2', dimension: 'dread', section: 'STARTING & FOCUS',
    question: 'The more boring a task looks, the harder it is to make myself begin.', subtext: null, ...SCALE },
  { id: 'drv_dread_3', dimension: 'dread', section: 'STARTING & FOCUS',
    question: "Even dull tasks don't bother me much once I decide to do them.", subtext: null, ...SCALE },
  { id: 'drv_conf_1', dimension: 'confidence', section: 'STARTING & FOCUS',
    question: "When I start something hard, I usually trust that I'll figure it out.", subtext: null, ...SCALE },
  { id: 'drv_conf_2', dimension: 'confidence', section: 'STARTING & FOCUS',
    question: 'I put things off because I doubt I can do them well.', subtext: null, ...SCALE },
  { id: 'drv_conf_3', dimension: 'confidence', section: 'STARTING & FOCUS',
    question: 'Looking back, I usually manage hard things in the end.', subtext: null, ...SCALE },
  { id: 'drv_distract_1', dimension: 'distractibility', section: 'STARTING & FOCUS',
    question: 'Whatever is in front of me — a notification, a new idea, a noise — pulls me off track.', subtext: null, ...SCALE },
  { id: 'drv_distract_2', dimension: 'distractibility', section: 'STARTING & FOCUS',
    question: 'I can stay with one task even when something more interesting is nearby.', subtext: null, ...SCALE },
  { id: 'drv_distract_3', dimension: 'distractibility', section: 'STARTING & FOCUS',
    question: 'I often start one thing and end up doing three others.', subtext: null, ...SCALE },

  // ─── WHEN YOU DELAY ───────────────────────────────────────────────────────
  {
    id: 'proc_1',
    dimension: 'procrastination_type',
    section: 'WHEN YOU DELAY',
    question: 'You have an important project due in two weeks. What most likely happens?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'I start right away but keep revising endlessly', value: 'perfectionist' },
      { id: 'B', label: 'I feel weirdly energized as the deadline gets close', value: 'thrill_seeker' },
      { id: 'C', label: 'I think about starting constantly but feel too overwhelmed to begin', value: 'overwhelmed' },
      { id: 'D', label: 'I forget about it until something reminds me', value: 'interest_blocked' },
      { id: 'E', label: 'I feel anxious every time I think about it', value: 'anxious' },
      { id: 'F', label: 'I resent that I have to do it at all', value: 'rebellious' },
    ],
  },
  { id: 'proc_2', dimension: 'interest_driven', section: 'WHEN YOU DELAY',
    question: 'My motivation depends on whether I find something interesting, not on how important it is.',
    subtext: "Answer honestly — there's no wrong answer here.", ...SCALE },
  { id: 'proc_3', dimension: 'perfectionism_worry', section: 'WHEN YOU DELAY',
    question: "I avoid tasks because I'm afraid the result won't be good enough.", subtext: null, ...SCALE },
  { id: 'proc_4', dimension: 'demand_avoidance', section: 'WHEN YOU DELAY',
    question: "Being told I 'have to' do something makes me want to do it less — even if I chose it myself.", subtext: null, ...SCALE },

  // ─── HOW YOU PLAN ─────────────────────────────────────────────────────────
  { id: 'tm_structure', dimension: 'time_management', section: 'HOW YOU PLAN',
    question: "I decide ahead of time what I'll work on and roughly when.", subtext: null, ...SCALE },
  { id: 'tm_protect', dimension: 'time_management', section: 'HOW YOU PLAN',
    question: "When I'm focusing, I protect that time — I silence things or say no.", subtext: null, ...SCALE },
  { id: 'tm_adapt', dimension: 'time_management', section: 'HOW YOU PLAN',
    question: 'When my plan falls apart, I can rebuild a new one fairly quickly.', subtext: null, ...SCALE },
  { id: 'ft_1', dimension: 'follow_through', section: 'HOW YOU PLAN',
    question: 'I finish what I start, even after the exciting part is over.', subtext: null, ...SCALE },
  { id: 'ft_2', dimension: 'follow_through', section: 'HOW YOU PLAN',
    question: 'My things and plans are organized enough that I can find what I need.', subtext: null, ...SCALE },
  {
    id: 'acct_1',
    dimension: 'accountability',
    section: 'HOW YOU PLAN',
    question: 'When you want to stick with something, what helps most?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'Keeping it to myself', value: 'private' },
      { id: 'B', label: 'Someone else knowing or checking in', value: 'external' },
      { id: 'C', label: 'Working alongside someone, even quietly', value: 'body_double' },
      { id: 'D', label: "Neither makes much difference", value: 'private' },
    ],
  },
  {
    id: 'habit_2',
    dimension: 'demand_response',
    section: 'HOW YOU PLAN',
    question: 'When asked to do something you think is pointless, what do you do?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: "Do it anyway — it's expected", value: 'upholder' },
      { id: 'B', label: "Ask why and push back if the answer isn't satisfying", value: 'questioner' },
      { id: 'C', label: 'Do it to avoid conflict, and quietly resent it', value: 'obliger' },
      { id: 'D', label: "Find a way around it, or just don't do it", value: 'rebel' },
    ],
  },
  {
    id: 'habit_3',
    dimension: 'system_pattern',
    section: 'HOW YOU PLAN',
    question: 'What usually happens when you try a new productivity system?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'I use it consistently for months', value: 'upholder' },
      { id: 'B', label: "I'm really excited at first, then stop using it within a few weeks", value: 'novelty' },
      { id: 'C', label: 'I use it sometimes and sometimes forget', value: 'inconsistent' },
      { id: 'D', label: "I've never found one that actually works for my brain", value: 'system_failure' },
    ],
  },

  // ─── YOUR PATTERNS ────────────────────────────────────────────────────────
  {
    id: 'nd_1',
    dimension: 'hyperfocus_tendency',
    section: 'YOUR PATTERNS',
    question: 'How often do you lose track of time without realizing it?',
    subtext: "Starting a task and suddenly it's been 3 hours.",
    format: 'slider',
    sliderMin: 'Never',
    sliderMax: 'Constantly',
    min: 1,
    max: 5,
  },
  {
    id: 'nd_2',
    dimension: 'hyperfocus_tendency',
    section: 'YOUR PATTERNS',
    question: "When you're deeply absorbed in something interesting, how hard is it to stop?",
    subtext: null,
    format: 'slider',
    sliderMin: 'Easy to stop',
    sliderMax: 'Nearly impossible',
    min: 1,
    max: 5,
  },
  {
    id: 'nd_3',
    dimension: 'sensory_sensitivity',
    section: 'YOUR PATTERNS',
    question: 'How sensitive are you to your environment — noise, light, temperature, textures?',
    subtext: null,
    format: 'slider',
    sliderMin: 'Not sensitive',
    sliderMax: 'Very sensitive',
    min: 1,
    max: 5,
  },
  {
    id: 'nd_4',
    dimension: 'environment',
    section: 'YOUR PATTERNS',
    question: 'What environment do you actually work best in?',
    subtext: null,
    format: 'single_select',
    options: [
      { id: 'A', label: 'Very quiet and calm', value: 'silent' },
      { id: 'B', label: 'Specific background sounds (music, white noise)', value: 'ambient_music' },
      { id: 'C', label: 'Content audio — podcasts, videos, something to listen to', value: 'content_audio' },
      { id: 'D', label: 'Some activity and buzz around me', value: 'noisy' },
      { id: 'E', label: 'It changes completely depending on my mood or task', value: 'variable' },
    ],
  },
]

export const questions = raw.map((q) => {
  const inSection = raw.filter((x) => x.section === q.section)
  return { ...q, sectionIndex: inSection.indexOf(q) + 1, sectionTotal: inSection.length }
})

export const totalQuestions = questions.length

export const sections = [...new Set(raw.map((q) => q.section))].map((label) => ({
  id: label.toLowerCase().replace(/[^a-z]+/g, '_'),
  label,
  count: raw.filter((q) => q.section === label).length,
}))
```

### 2. REPLACE `src/lib/scoring.js`

Keep these exports: `chronotypeKeyFromScore`, `chronotypeKeyFromArchetypeId` and `modifierFromArchetypeId` (App.jsx and ProfileTab.jsx import them), plus `legacyAnswers` and `procrastination_colabels` in the result (QuizFlow and ProfileReveal read them).

```javascript
// src/lib/scoring.js
// Scoring engine for the Circaday assessment (v3).
// Produces continuous scores (0–10, or 0–100 for chronotype) plus a few flags.
// The animal + archetype names are a nickname layer on top, not the measurement.

import {
  sleepWindow,
  sleepCorrectedMSF,
  chronotypeFromMSF,
  eveningScoreFromMSF,
  keyFromEveningScore,
  toClockHours,
  toDecimalHour,
  mean,
} from './chronotype'

// 'dolphin' stays in this list only so older saved archetype ids still parse
const CHRONOTYPE_KEYS = ['lion', 'bear', 'wolf', 'dolphin']

/** 0–100 chronotype score → lion / bear / wolf (same cutoffs as the sleep-time math) */
export function chronotypeKeyFromScore(score) {
  if (score == null || Number.isNaN(Number(score))) return null
  return keyFromEveningScore(Number(score))
}

/** Pulls the chronotype key off an archetype id such as "wandering_wolf". */
export function chronotypeKeyFromArchetypeId(archetypeId) {
  if (!archetypeId) return null
  const key = archetypeId.split('_').pop()
  return CHRONOTYPE_KEYS.includes(key) ? key : null
}

/** Pulls the modifier off an archetype id such as "novelty_seeking_wolf". */
export function modifierFromArchetypeId(archetypeId) {
  const key = chronotypeKeyFromArchetypeId(archetypeId)
  if (!key) return null
  return archetypeId.slice(0, -(key.length + 1))
}

const to10 = (v) => Math.max(0, Math.min(10, Math.round(((v - 1) / 4) * 10))) // 1–5 → 0–10
const rev = (v) => 6 - v // reverse-worded 1–5 question

const MODIFIER_MAP = {
  perfectionist: 'precision',
  thrill_seeker: 'novelty_seeking',
  overwhelmed: 'wandering',
  interest_blocked: 'novelty_seeking',
  anxious: 'deep_diving',
  rebellious: 'wandering',
}

/**
 * @param {Array<{ questionId: string, answerId: string, value: any }>} answers
 * @returns {Object} scored profile
 */
export function scoreQuiz(answers) {
  const get = (id) => answers.find((a) => a.questionId === id)
  const val = (id, fallback) => {
    const v = get(id)?.value
    return v === undefined || v === null ? fallback : v
  }
  const num = (id, fallback) => {
    const v = Number(get(id)?.value)
    return Number.isFinite(v) ? v : fallback
  }

  // ─── SLEEP & TIMING ──────────────────────────────────────────────────────
  const work = val('sleep_work', null)
  const free = val('sleep_free', null)
  const workW = work ? sleepWindow(work.bed, work.wake) : null
  const freeW = free ? sleepWindow(free.bed, free.wake) : null
  const freeUsesAlarm = val('sleep_free_alarm', 'no') === 'yes'

  const c2 = num('chrono_2', 3)
  const c4 = num('chrono_4', 3)
  const selfReportScore = Math.round((((c2 - 1) / 4) * 0.7 + ((c4 - 1) / 4) * 0.3) * 100)

  let msf_sc = null
  let social_jetlag = 0
  let chronotype_score = selfReportScore
  let chronotype_key = keyFromEveningScore(selfReportScore)

  if (freeW) {
    const corrected = sleepCorrectedMSF(freeW.midUnwrapped, freeW.durationH, workW?.durationH)
    msf_sc = toClockHours(corrected)
    if (workW) {
      social_jetlag = Math.min(300, Math.round(Math.abs(freeW.midUnwrapped - workW.midUnwrapped) * 60))
    }
    const timeScore = eveningScoreFromMSF(corrected)
    if (freeUsesAlarm) {
      // An alarm hides natural timing, so blend measured times with the self-report
      chronotype_score = Math.round(timeScore * 0.5 + selfReportScore * 0.5)
      chronotype_key = keyFromEveningScore(chronotype_score)
    } else {
      chronotype_score = timeScore
      chronotype_key = chronotypeFromMSF(corrected)
    }
  }

  const typical_wake_hour = workW ? Math.round(toDecimalHour(work.wake)) % 24 : null
  const irregular_sleep = num('sleep_trouble', 1) >= 4

  // ─── PRODUCTIVITY STYLE ───────────────────────────────────────────────────
  const productivity_style = val('prod_1', 'prioritizer')
  const interruption_style = val('prod_2', null)
  const pressure_response = val('prod_3', null)
  const prod4 = val('prod_4', null)
  let structure_preference = 'fluid'
  if (prod4 === 'structured_high') structure_preference = 'rigid'
  else if (prod4 === 'structured_moderate' || prod4 === 'audhd_signal') structure_preference = 'thematic'

  // ─── STARTING & FOCUS (drivers) ──────────────────────────────────────────
  const dread_score = to10(mean([num('drv_dread_1', 3), num('drv_dread_2', 3), rev(num('drv_dread_3', 3))]))
  const confidence_score = to10(mean([num('drv_conf_1', 3), rev(num('drv_conf_2', 3)), num('drv_conf_3', 3)]))
  const distractibility_score = to10(mean([num('drv_distract_1', 3), rev(num('drv_distract_2', 3)), num('drv_distract_3', 3)]))

  // ─── WHEN YOU DELAY ──────────────────────────────────────────────────────
  // proc_1 is kept as the nickname modifier and a reveal label; the drivers above do the real work.
  const procrastination_type = val('proc_1', 'overwhelmed')
  const interest_driven = num('proc_2', 3) >= 4
  const perfectionism_worry = num('proc_3', 3) >= 4 || procrastination_type === 'perfectionist'
  const demand_avoidance = to10(num('proc_4', 3))

  const procrastination_colabels = []
  if (interest_driven && procrastination_type !== 'interest_blocked') procrastination_colabels.push('interest_blocked')
  if (perfectionism_worry && procrastination_type !== 'perfectionist') procrastination_colabels.push('perfectionist')

  const initiation_difficulty = Math.max(0, Math.min(10, Math.round(
    dread_score * 0.4 + (10 - confidence_score) * 0.2 + demand_avoidance * 0.2 + (interest_driven ? 2 : 0)
  )))

  // ─── HOW YOU PLAN ────────────────────────────────────────────────────────
  const tm_structure = to10(num('tm_structure', 3))
  const tm_protect = to10(num('tm_protect', 3))
  const tm_adapt = to10(num('tm_adapt', 3))
  const follow_through = to10(mean([num('ft_1', 3), num('ft_2', 3)]))
  const accountability = val('acct_1', 'private')
  const habit_tendency = val('habit_2', 'questioner')
  const demand_response = habit_tendency
  const system_pattern = val('habit_3', null)

  // ─── YOUR PATTERNS ───────────────────────────────────────────────────────
  const hyperfocus_tendency = to10(mean([num('nd_1', 3), num('nd_2', 3)]))
  const sensory_sensitivity = to10(num('nd_3', 3))
  const environment_pref = val('nd_4', null)

  // ─── NICKNAME LAYER ──────────────────────────────────────────────────────
  const archetype_modifier = MODIFIER_MAP[procrastination_type] ?? 'deep_diving'
  const archetype_id = `${archetype_modifier}_${chronotype_key}`

  // Answers in the format calculateArchetype() expects, as a fallback
  const legacyAnswers = [
    { questionId: 'chronotype', answerId: { lion: 'A', bear: 'B', wolf: 'C' }[chronotype_key] },
    { questionId: 'procrastination', answerId: { novelty_seeking: 'A', deep_diving: 'B', precision: 'C', wandering: 'D' }[archetype_modifier] },
  ]

  return {
    assessment_version: 3,
    chronotype_score,
    chronotype_key,
    msf_sc,
    social_jetlag,
    irregular_sleep,
    typical_wake_hour,
    productivity_style,
    interruption_style,
    pressure_response,
    structure_preference,
    dread_score,
    confidence_score,
    distractibility_score,
    procrastination_type,
    procrastination_colabels,
    interest_driven,
    perfectionism_worry,
    demand_avoidance,
    initiation_difficulty,
    tm_structure,
    tm_protect,
    tm_adapt,
    follow_through,
    accountability,
    habit_tendency,
    demand_response,
    system_pattern,
    hyperfocus_tendency,
    sensory_sensitivity,
    environment_pref,
    archetype_modifier,
    archetype_id,
    legacyAnswers,
  }
}
```

### 3. MODIFY `src/components/QuizFlow.jsx`

Edit A. Directly after the existing `handleScale` function, add:

```javascript
  function handleTimePair(field, hhmm) {
    if (!hhmm) return
    const prev = currentAnswer?.value ?? question.defaults
    recordAnswer({
      questionId: question.id,
      answerId: 'time_pair',
      value: { ...prev, [field]: hhmm },
    })
  }

  function confirmTimePair() {
    if (!currentAnswer) {
      recordAnswer({ questionId: question.id, answerId: 'time_pair', value: question.defaults })
    }
    advance()
  }
```

Edit B. Directly after the `{/* Scale 1–5 */}` block (after its closing `)}`), and still inside the `<motion.div ... style={styles.questionPane}>`, add the block below. (`recordAnswer` updates `answersRef` right away, so calling `advance()` straight after is safe even on the last question.)

```jsx
          {/* Time pair (fall asleep / wake up) */}
          {question.format === 'time_pair' && (
            <div style={styles.sliderWrap}>
              {[['bed', question.bedLabel], ['wake', question.wakeLabel]].map(([field, label]) => (
                <div key={field} style={styles.timeRow}>
                  <span style={styles.timeLabel}>{label}</span>
                  <input
                    type="time"
                    step="900"
                    value={(currentAnswer?.value ?? question.defaults)[field]}
                    onChange={(e) => handleTimePair(field, e.target.value)}
                    style={styles.timeInput}
                  />
                </div>
              ))}
              <button style={{ ...styles.nextBtn, marginTop: '24px' }} onClick={confirmTimePair}>
                {isLast ? 'See My Profile' : 'Next →'}
              </button>
            </div>
          )}
```

Edit C. Add these three entries inside the `styles` object at the bottom of the file:

```javascript
  timeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    marginBottom: '16px',
    width: '100%',
  },
  timeLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    color: 'var(--text-secondary)',
  },
  timeInput: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '18px',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    colorScheme: 'dark',
  },
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. `grep -rn "chrono_1\|chrono_3\|chrono_5\|habit_1" src` returns nothing outside comments.
3. The quiz shows 35 questions. The section labels read correctly, for example "SLEEP & TIMING · 1 OF 6" and "STARTING & FOCUS · 3 OF 9".
4. The time questions show two time pickers with defaults. Next works without touching them (the defaults are saved). Changing a time and going Back then Next keeps the change.
5. Test run: work 23:00–07:00, free 01:00–10:00, no alarm. This should give `chronotype_key` 'wolf' and `social_jetlag` 150. Add a temporary `console.log(scored)` in `finish()`, then remove it.
6. Test run: work 22:00–06:00, free 22:30–06:30, no alarm. This should give 'lion'.
7. The reveal screen still renders every section with no "undefined" text, and the Supabase `profiles` row now has values in the new columns (dread_score, tm_structure, msf_sc and so on).

EDGE CASES:
- If someone types a bedtime after midnight (01:00) with an early wake (09:00), `sleepWindow` treats it as the same night. That is correct.
- If a free-day alarm is used, measured times and self-report are blended 50/50.
- If the time input is cleared (empty string), `handleTimePair` ignores it, so the last valid time is kept.
- `acct_1` option D maps to 'private' on purpose.

===== COPY TO HERE =====

---

## PROMPT 3 — Tool config + wake-relative schedule engine

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. Today the dashboard schedule comes from `archetype.arcSchedule`: one of 4 fixed clock-hour schedules in `src/data/archetypes.js`.

This task adds a config layer. Profile + sleep logs + Mirror work sessions go in, and a tool configuration comes out. It also adds a schedule engine that builds the day from the user's wake time instead of fixed clock hours.

WHY:
- Late chronotypes do worst right after waking, and time since waking predicts performance better than clock time.
- Chronotype only predicts the personal peak some of the time. Once the Mirror has enough logged sessions, its measured peak should replace the quiz estimate.
- Fixed commitments (caregiving, work, school) have to be placed first.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- All database calls stay in `src/lib/db.ts` (Supabase). Use the existing `getCurrentUser`, `getSleepLogs`, `getWorkSessions` and `calculateChronotype`.

EXISTING CONTEXT:
- Schedule block shape used by `CircadianClock.jsx`, `DaySchedule.jsx`, `PhaseCard.jsx` and `useCurrentPhase.js`: `{ id, label, type, startHour, endHour, color, tip }` with integer hours. `DaySchedule` uses `phase.id` as the key and for the "current" check. It colours by `type`: 'focus', 'rest', 'creative', 'admin', 'shallow'. `CircadianClock` also knows 'social' and 'general'.
- `getSleepLogs(userId, days)` returns `{ data, error }`. `getWorkSessions(userId, days)` returns an array. Work sessions have `started_at` (ISO), `duration_min`, `quality_out` (1–5), `energy_in` (1–5), and later `break_mode`.
- `calculateChronotype(logs)` returns `{ chronotype, confidence, freeDaysUsed, msfsc, socialJetlagMin, irregular, typicalWakeHour }`.
- Profile fields come from the quiz (see the scoring.js return object). `fixed_blocks` is a JSON string of `[{ label, start, end }]`, where start and end are integer hours 0–23.

FILE SCOPE:
- NEW: `src/lib/mirrorStats.js`, `src/lib/scheduleEngine.js`, `src/lib/toolConfig.js`, `src/hooks/useToolConfig.js` (full contents below)
- MODIFY: `src/App.jsx`. Replace ONLY the `Dashboard` function, add 2 lines to `MainApp`, add 1 import, and add 1 style. Exact code below.
- DO NOT CHANGE: `archetypes.js` (its schedules stay as the fallback), `CircadianClock.jsx`, `DaySchedule.jsx`, `PhaseCard.jsx`, `useCurrentPhase.js`, or any other file.

### 1. NEW `src/lib/mirrorStats.js`

```javascript
// src/lib/mirrorStats.js
// Turns logged work sessions into planning signals. Pure functions only.

const MIN_SESSIONS = 10      // total sessions before we trust a peak
const MIN_PER_WINDOW = 3     // sessions inside a window before it can win
const WINDOW_HOURS = 3

export function computeMirrorStats(sessions = []) {
  const valid = (sessions || []).filter(
    (s) => s && s.started_at && typeof s.quality_out === 'number'
  )

  const stats = {
    sessionCount: valid.length,
    confident: false,
    peak: null,            // { startHour, endHour, avgQuality, count }
    medianFocusMin: null,
    breakWinner: null,     // 'fixed' | 'self' | null
  }
  if (valid.length === 0) return stats

  const durations = valid
    .map((s) => s.duration_min)
    .filter((n) => typeof n === 'number' && n > 0)
    .sort((a, b) => a - b)
  if (durations.length) stats.medianFocusMin = durations[Math.floor(durations.length / 2)]

  if (valid.length >= MIN_SESSIONS) {
    let best = null
    for (let start = 0; start < 24; start++) {
      const inWindow = valid.filter((s) => {
        const h = new Date(s.started_at).getHours()
        return (h - start + 24) % 24 < WINDOW_HOURS
      })
      if (inWindow.length < MIN_PER_WINDOW) continue
      const avgQ = inWindow.reduce((sum, s) => sum + s.quality_out, 0) / inWindow.length
      if (!best || avgQ > best.avgQuality || (avgQ === best.avgQuality && inWindow.length > best.count)) {
        best = {
          startHour: start,
          endHour: (start + WINDOW_HOURS) % 24,
          avgQuality: Math.round(avgQ * 10) / 10,
          count: inWindow.length,
        }
      }
    }
    if (best) {
      stats.peak = best
      stats.confident = true
    }
  }

  // Break-mode A/B result (sessions get a break_mode tag in a later task)
  const fixed = valid.filter((s) => s.break_mode === 'fixed')
  const self = valid.filter((s) => s.break_mode === 'self')
  if (fixed.length >= 5 && self.length >= 5) {
    const avgQ = (arr) => arr.reduce((sum, s) => sum + s.quality_out, 0) / arr.length
    stats.breakWinner = avgQ(fixed) >= avgQ(self) ? 'fixed' : 'self'
  }

  return stats
}
```

### 2. NEW `src/lib/scheduleEngine.js`

```javascript
// src/lib/scheduleEngine.js
// Builds the day from wake time instead of fixed clock hours.
// Output matches the old arcSchedule shape, so CircadianClock, DaySchedule and useCurrentPhase keep working:
// [{ id, label, type, startHour, endHour, color, tip }] — blocks never cross midnight (split at 0/24).

export const PHASE_COLORS = {
  deepFocus: '#5b7fa6',
  shallowWork: '#7a6fa6',
  rest: '#4a8a6a',
  creative: '#a6756a',
  admin: '#6a8a8a',
  social: '#8a7a50',
  fixed: '#5a5a6e',
}

const BLOCKS = {
  warmup:   { label: 'Warm-up',      type: 'admin',    color: PHASE_COLORS.admin,       tip: 'Easy start. Nothing hard yet — your brain is still waking up.' },
  shallow:  { label: 'Shallow Work', type: 'shallow',  color: PHASE_COLORS.shallowWork, tip: 'Build momentum with lighter tasks.' },
  deep:     { label: 'Deep Focus',   type: 'focus',    color: PHASE_COLORS.deepFocus,   tip: 'Your best thinking window. Protect it.' },
  dip:      { label: 'Rest',         type: 'rest',     color: PHASE_COLORS.rest,        tip: 'Natural dip. Eat, move, or rest.' },
  admin:    { label: 'Admin',        type: 'admin',    color: PHASE_COLORS.admin,       tip: 'Email, errands, logistics.' },
  creative: { label: 'Creative',     type: 'creative', color: PHASE_COLORS.creative,    tip: 'Looser thinking suits this stretch.' },
  social:   { label: 'Social',       type: 'social',   color: PHASE_COLORS.social,      tip: 'Connection and lighter energy.' },
  winddown: { label: 'Wind Down',    type: 'rest',     color: PHASE_COLORS.rest,        tip: 'Dim lights, screens down. Protect tomorrow.' },
  sleep:    { label: 'Sleep',        type: 'rest',     color: PHASE_COLORS.rest,        tip: 'Sleep window.' },
}

const DEFAULT_WAKE = { lion: 6, bear: 7, wolf: 9 }
const WARMUP_HOURS = { lion: 1, bear: 1, wolf: 2 }        // late types: protected easy start
const DEFAULT_DEEP_OFFSET = { lion: 1, bear: 2, wolf: 4 } // hours after waking
const AWAKE_HOURS = 16
const DEEP_LEN = 4
const MAX_DEEP_OFFSET = 8

const wrap24 = (h) => ((h % 24) + 24) % 24

export function generateSchedule({
  chronotypeKey = 'bear',
  wakeHour = null,
  peakWindow = null,
  fixedBlocks = [],
} = {}) {
  const key = ['lion', 'bear', 'wolf'].includes(chronotypeKey) ? chronotypeKey : 'bear'
  const wake = Number.isInteger(wakeHour) ? wrap24(wakeHour) : DEFAULT_WAKE[key]
  const warmup = WARMUP_HOURS[key]

  let deepOffset = DEFAULT_DEEP_OFFSET[key]
  if (peakWindow && Number.isInteger(peakWindow.startHour)) {
    const offset = wrap24(peakWindow.startHour - wake)
    if (offset < AWAKE_HOURS - DEEP_LEN) deepOffset = offset
  }
  deepOffset = Math.max(warmup, Math.min(deepOffset, MAX_DEEP_OFFSET))

  // grid[i] = block key for the hour that starts i hours after waking
  const grid = new Array(24).fill('sleep')
  const put = (from, to, blockKey) => {
    for (let i = Math.max(0, from); i < Math.min(to, 24); i++) grid[i] = blockKey
  }
  put(0, warmup, 'warmup')
  put(warmup, deepOffset, 'shallow')
  put(deepOffset, deepOffset + DEEP_LEN, 'deep')
  const afterDeep = deepOffset + DEEP_LEN
  put(afterDeep, afterDeep + 1, 'dip')
  const fillStart = afterDeep + 1
  const fillEnd = 13
  const mid = fillStart + Math.ceil(Math.max(0, fillEnd - fillStart) / 2)
  put(fillStart, mid, 'admin')
  put(mid, fillEnd, 'creative')
  put(Math.max(13, fillStart), 15, 'social')
  put(15, AWAKE_HOURS, 'winddown')

  // Map onto the clock
  const clock = new Array(24)
  for (let i = 0; i < 24; i++) clock[wrap24(wake + i)] = grid[i]

  // Fixed commitments overwrite whatever was planned
  for (const fb of fixedBlocks || []) {
    const s = wrap24(fb.start)
    const e = wrap24(fb.end)
    let h = s
    let guard = 0
    while (h !== e && guard < 24) {
      clock[h] = `fixed:${fb.label || 'Fixed'}`
      h = wrap24(h + 1)
      guard++
    }
  }

  // Merge consecutive hours into blocks (iterating 0→23 splits naturally at midnight)
  const merged = []
  for (let h = 0; h < 24; h++) {
    const last = merged[merged.length - 1]
    if (last && last.key === clock[h]) last.endHour = h + 1
    else merged.push({ key: clock[h], startHour: h, endHour: h + 1 })
  }

  return merged.map(({ key: blockKey, startHour, endHour }) => {
    if (blockKey.startsWith('fixed:')) {
      const label = blockKey.slice(6) || 'Fixed'
      return {
        id: `${startHour}-fixed-${label}`,
        label,
        type: 'fixed',
        startHour,
        endHour,
        color: PHASE_COLORS.fixed,
        tip: 'Fixed commitment — the plan works around it.',
      }
    }
    return { id: `${startHour}-${blockKey}`, ...BLOCKS[blockKey], startHour, endHour }
  })
}
```

### 3. NEW `src/lib/toolConfig.js`

```javascript
// src/lib/toolConfig.js
// Profile + sleep stats + Mirror stats → which tools the app shows.
// Every rule is a starting guess. Logged data overrides the quiz when it's confident.

const num = (v, fallback) => (typeof v === 'number' && !Number.isNaN(v) ? v : fallback)

export function keyFromArchetypeId(id) {
  if (!id) return null
  const k = id.split('_').pop()
  if (k === 'dolphin') return 'wolf' // legacy: dolphin is no longer a timing type
  return ['lion', 'bear', 'wolf'].includes(k) ? k : null
}

export function parseFixedBlocks(raw) {
  if (!raw) return []
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(arr)) return []
    return arr.filter(
      (b) => b && Number.isInteger(b.start) && Number.isInteger(b.end) && b.start !== b.end
    )
  } catch {
    return []
  }
}

export function deriveToolConfig(profile, sleepStats, mirrorStats) {
  const p = profile ?? {}
  const sleep = sleepStats ?? {}
  const mirror = mirrorStats ?? {}

  const sleepTrusted = sleep.confidence === 'medium' || sleep.confidence === 'high'
  const irregularSleep = sleep.irregular === true || (sleep.irregular == null && p.irregular_sleep === true)

  const chronotypeKey = (sleepTrusted && sleep.chronotype)
    || p.chronotype_key
    || keyFromArchetypeId(p.archetype_id)
    || 'bear'

  let planningSurface = 'timeline' // legacy profiles without dimensional scores
  if (irregularSleep) planningSurface = 'energy_deck'
  else if (p.structure_preference === 'rigid') planningSurface = 'timeline'
  else if (p.structure_preference === 'thematic') planningSurface = 'zones'
  else if (p.structure_preference === 'fluid') planningSurface = 'deck'

  let startAid = 'if_then'
  if (num(p.dread_score, -1) >= 7 || num(p.initiation_difficulty, -1) >= 7) startAid = 'momentum_first'
  else if (num(p.confidence_score, 99) <= 3 || p.perfectionism_worry === true || num(p.follow_through, 99) <= 3) startAid = 'micro_steps'

  let interruptionMode = 'normal'
  if (p.interruption_style === 'time_blindness') interruptionMode = 'countdown'
  else if (p.interruption_style === 'maker_schedule') interruptionMode = 'runway'

  const demandSensitive = num(p.demand_avoidance, 0) >= 6 || p.demand_response === 'rebel'
  const socialJetlag = num(sleep.socialJetlagMin, num(p.social_jetlag, 0))

  return {
    chronotypeKey,
    irregularSleep,
    planningSurface,
    wakeHour: sleep.typicalWakeHour ?? (Number.isInteger(p.typical_wake_hour) ? p.typical_wake_hour : null),
    peakWindow: mirror.confident ? mirror.peak : null,
    peakSource: mirror.confident ? 'mirror' : 'estimate',
    lightCues: socialJetlag >= 90,
    startAid,
    focusGuard: num(p.distractibility_score, -1) >= 7,
    hyperfocusBrakes: num(p.hyperfocus_tendency, 0) >= 7,
    interruptionMode,
    breakMode: mirror.breakWinner ?? 'ab_test',
    tone: demandSensitive ? 'invitational' : 'direct',
    accountability: p.accountability === 'external' || p.accountability === 'body_double' ? 'buddy' : 'private',
    novelty: p.system_pattern === 'novelty' ? 'rotate' : 'stable',
    sensory: num(p.sensory_sensitivity, 0) >= 7 ? 'low_stim' : 'standard',
    medianFocusMin: mirror.medianFocusMin ?? null,
    fixedBlocks: parseFixedBlocks(p.fixed_blocks),
    dataConfidence: mirror.confident || sleep.confidence === 'high'
      ? 'data'
      : sleep.confidence === 'medium' ? 'mixed' : 'quiz_only',
  }
}
```

### 4. NEW `src/hooks/useToolConfig.js`

```javascript
// src/hooks/useToolConfig.js
import { useEffect, useMemo, useState, useCallback } from 'react'
import { getCurrentUser, getSleepLogs, getWorkSessions, calculateChronotype } from '../lib/db'
import { computeMirrorStats } from '../lib/mirrorStats'
import { deriveToolConfig } from '../lib/toolConfig'
import { generateSchedule } from '../lib/scheduleEngine'

export function useToolConfig(profile) {
  const [sleepStats, setSleepStats] = useState(null)
  const [mirrorStats, setMirrorStats] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const { data: { user } } = await getCurrentUser()
        if (!user || cancelled) return
        const [sleepRes, sessions] = await Promise.all([
          getSleepLogs(user.id, 30),
          getWorkSessions(user.id, 60),
        ])
        if (cancelled) return
        setSleepStats(calculateChronotype(sleepRes?.data ?? []))
        setMirrorStats(computeMirrorStats(sessions ?? []))
      } catch (e) {
        console.error('useToolConfig load:', e)
      }
    }
    load()
    return () => { cancelled = true }
  }, [refreshKey])

  const config = useMemo(() => {
    const base = deriveToolConfig(profile, sleepStats, mirrorStats)
    const schedule = generateSchedule({
      chronotypeKey: base.chronotypeKey,
      wakeHour: base.wakeHour,
      peakWindow: base.peakWindow,
      fixedBlocks: base.fixedBlocks,
    })
    return { ...base, schedule }
  }, [profile, sleepStats, mirrorStats])

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  return { config, refresh }
}

export default useToolConfig
```

### 5. MODIFY `src/App.jsx`

Add this import next to the other hook imports:

```javascript
import { useToolConfig } from './hooks/useToolConfig'
```

Replace the entire `Dashboard` function with:

```jsx
function Dashboard({ archetype, profile, toolConfig, isSessionActive, onStartSession, onEndSession, onOpenMomentum }) {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  const schedule = toolConfig?.schedule?.length ? toolConfig.schedule : (archetype?.arcSchedule || [])
  const currentPhase = useCurrentPhase(schedule)

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.greeting}>
        <span style={styles.dateText}>
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}
        </span>
        <h1 style={styles.greetingText}>Good {getTimeOfDay()}</h1>
        {toolConfig?.peakSource === 'mirror' && toolConfig.peakWindow && (
          <p style={styles.adaptNote}>
            Deep focus follows your measured peak ({toolConfig.peakWindow.count} sessions)
          </p>
        )}
      </div>

      <CircadianClock
        arcSchedule={schedule}
        currentHour={currentHour}
        currentMinute={currentMinute}
        isSessionActive={isSessionActive}
      />

      {isSessionActive ? (
        <DaySchedule
          arcSchedule={schedule}
          currentPhase={currentPhase}
          onEndSession={onEndSession}
        />
      ) : (
        <div style={{ width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
          {currentPhase && <PhaseCard phase={currentPhase} />}
          <button
            style={styles.startSessionBtn}
            onClick={() => onStartSession({ schedule, archetype: archetype?.name })}
          >
            Start Guided Session
          </button>
          <button style={styles.momentumBtn} onClick={onOpenMomentum}>
            🚀 Momentum
          </button>
        </div>
      )}
    </div>
  )
}
```

In `MainApp`, directly after `const { archetype, profile, loading } = useArchetype()`, add:

```javascript
  const { config: toolConfig } = useToolConfig(profile)
```

In `MainApp`'s JSX, add the prop `toolConfig={toolConfig}` to the `<Dashboard ... />` element.

In the `styles` object at the bottom of `App.jsx`, add:

```javascript
  adaptNote: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
    margin: '6px 0 0 0'
  },
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Dashboard loads. The clock and the phase card show a schedule. With an active session, `DaySchedule` highlights exactly ONE current block (not all of them).
3. Temporarily add `console.log(toolConfig)` in `Dashboard`. Check that `schedule` has blocks covering hours 0–24 with no gaps or overlaps, and that every block has an `id`. Remove the log.
4. Unit sanity checks (temporary console.logs, then remove):
   - `generateSchedule({ chronotypeKey: 'wolf', wakeHour: 9 })`: Deep Focus is 13–17, Warm-up is 9–11, Sleep is 1–9 (split as 0–1 Wind Down and 1–9 Sleep).
   - `generateSchedule({ chronotypeKey: 'lion', wakeHour: 6 })`: Deep Focus is 7–11.
   - `generateSchedule({ chronotypeKey: 'bear', wakeHour: 7, fixedBlocks: [{ label: 'Work', start: 9, end: 17 }] })`: a single 'Work' block covers 9–17.
   - `generateSchedule({ chronotypeKey: 'bear', wakeHour: 7, peakWindow: { startHour: 14 } })`: Deep Focus is 14–18.
5. A user with fewer than 10 Mirror sessions sees no "measured peak" note.

EDGE CASES:
- Legacy profiles (no dimensional fields) get a Bear/Lion/Wolf schedule based on their archetype id, with planningSurface 'timeline'.
- A peak window that falls in the sleep period is ignored, and the default deep-focus offset is used.
- Fixed blocks that overlap Deep Focus replace it. Smarter re-placement can come later.
- If the sleep or session fetch fails, the config still builds from the profile alone.

===== COPY TO HERE =====

---

## PROMPT 4 — Home layouts (Timeline, Zones, Deck, Energy deck) + today list

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. `toolConfig` (from `useToolConfig` in `src/hooks/useToolConfig.js`) now includes:
- `planningSurface`: 'timeline' | 'zones' | 'deck' | 'energy_deck'
- `tone`: 'direct' | 'invitational'
- `schedule`: blocks `{ id, label, type, startHour, endHour, color, tip }`

This task makes the home screen itself change by layout, so different profiles get a genuinely different tool:
- **Timeline** (high structure): the existing clock and phase card.
- **Zones** (medium structure): the day as themed areas (Focus, Admin, Creative, Care). Tasks float within their zone, and the zone that matches the current schedule block is highlighted.
- **Deck** (low structure): no timeline. It shows 3 tasks matched to your energy right now. Pick one.
- **Energy deck** (irregular sleep): the deck, but it starts by asking "how's your energy?" instead of using the clock.

Zones and Deck need a simple task list for today. For this MVP it lives in localStorage, wrapped in try/catch.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent. Fonts: 'Fraunces' headers, 'Inter' body.
- Framer Motion is available.
- `tone === 'invitational'` means choice wording ("could", "pick one or none") and no "should"/"must"/"overdue".

FILE SCOPE:
- NEW: `src/lib/todayTasks.js`, `src/hooks/useTodayTasks.js`, `src/components/home/QuickAdd.jsx`, `src/components/home/TaskRow.jsx`, `src/components/home/ZonesHome.jsx`, `src/components/home/DeckHome.jsx`, `src/components/home/LayoutSwitcher.jsx` (full contents below)
- MODIFY: `src/App.jsx`. Replace ONLY the `Dashboard` function and add imports. Exact code below.
- DO NOT CHANGE: any other file.

### 1. NEW `src/lib/todayTasks.js`

```javascript
// src/lib/todayTasks.js
// Lightweight "today" task list for the home layouts.
// Stored per browser in localStorage. Storage can be unavailable, so every access is wrapped.

const KEY = 'circaday.todayTasks.v1'

export const TASK_KINDS = [
  { id: 'focus', label: 'Focus', icon: '🎯' },
  { id: 'admin', label: 'Admin', icon: '📋' },
  { id: 'creative', label: 'Creative', icon: '🎨' },
  { id: 'rest', label: 'Care', icon: '🌿' },
]

export const ENERGY_LEVELS = [
  { id: 1, label: 'Low' },
  { id: 2, label: 'Medium' },
  { id: 3, label: 'High' },
]

export function loadTasks() {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function saveTasks(tasks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(tasks))
  } catch {
    // storage unavailable — keep working in memory
  }
}

export function makeTask(title, kind = 'focus', energy = 2) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim(),
    kind,
    energy,
    done: false,
    createdAt: new Date().toISOString(),
  }
}

// Open tasks that fit the energy you have first (hardest that still fits at the top), then the rest
export function pickForEnergy(tasks, energy, count = 3) {
  const open = tasks.filter((t) => !t.done)
  const fits = open.filter((t) => t.energy <= energy).sort((a, b) => b.energy - a.energy)
  const rest = open.filter((t) => t.energy > energy).sort((a, b) => a.energy - b.energy)
  return [...fits, ...rest].slice(0, count)
}

export function kindForPhase(phase) {
  const type = phase?.type
  if (type === 'focus' || type === 'deep_work') return 'focus'
  if (type === 'creative' || type === 'social') return 'creative'
  if (type === 'rest' || type === 'fixed') return 'rest'
  return 'admin'
}
```

### 2. NEW `src/hooks/useTodayTasks.js`

```javascript
// src/hooks/useTodayTasks.js
import { useState, useCallback } from 'react'
import { loadTasks, saveTasks, makeTask } from '../lib/todayTasks'

export function useTodayTasks() {
  const [tasks, setTasks] = useState(loadTasks)

  const update = useCallback((fn) => {
    setTasks((prev) => {
      const next = fn(prev)
      saveTasks(next)
      return next
    })
  }, [])

  return {
    tasks,
    add: (title, kind, energy) => {
      if (!title || !title.trim()) return
      update((prev) => [...prev, makeTask(title, kind, energy)])
    },
    toggle: (id) => update((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))),
    remove: (id) => update((prev) => prev.filter((t) => t.id !== id)),
    clearDone: () => update((prev) => prev.filter((t) => !t.done)),
  }
}

export default useTodayTasks
```

### 3. NEW `src/components/home/QuickAdd.jsx`

```jsx
import { useState } from 'react'
import { TASK_KINDS, ENERGY_LEVELS } from '../../lib/todayTasks'

export default function QuickAdd({ onAdd, defaultKind = 'focus' }) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState(defaultKind)
  const [energy, setEnergy] = useState(2)

  function submit() {
    if (!title.trim()) return
    onAdd(title, kind, energy)
    setTitle('')
  }

  return (
    <div style={styles.wrap}>
      <input
        style={styles.input}
        placeholder="Add something for today…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
      />
      <div style={styles.row}>
        {TASK_KINDS.map((k) => (
          <button
            key={k.id}
            style={{ ...styles.chip, ...(kind === k.id ? styles.chipOn : {}) }}
            onClick={() => setKind(k.id)}
          >
            {k.icon} {k.label}
          </button>
        ))}
      </div>
      <div style={styles.row}>
        <span style={styles.label}>Energy it needs</span>
        {ENERGY_LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            style={{ ...styles.chip, ...(energy === lvl.id ? styles.chipOn : {}) }}
            onClick={() => setEnergy(lvl.id)}
          >
            {lvl.label}
          </button>
        ))}
      </div>
      <button
        style={{ ...styles.addBtn, opacity: title.trim() ? 1 : 0.4 }}
        disabled={!title.trim()}
        onClick={submit}
      >
        Add
      </button>
    </div>
  )
}

const styles = {
  wrap: {
    width: '100%',
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '14px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    boxSizing: 'border-box',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
    outline: 'none',
  },
  row: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' },
  label: { fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', marginRight: '4px' },
  chip: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    padding: '6px 10px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  chipOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' },
  addBtn: {
    alignSelf: 'flex-end',
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    padding: '8px 18px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
```

### 4. NEW `src/components/home/TaskRow.jsx`

```jsx
import { TASK_KINDS } from '../../lib/todayTasks'

export default function TaskRow({ task, onToggle, onRemove }) {
  const kind = TASK_KINDS.find((k) => k.id === task.kind)
  return (
    <div style={styles.row}>
      <button
        style={{ ...styles.check, ...(task.done ? styles.checkOn : {}) }}
        onClick={() => onToggle(task.id)}
        aria-label={task.done ? 'Mark not done' : 'Mark done'}
      >
        {task.done ? '✓' : ''}
      </button>
      <span style={{ ...styles.title, ...(task.done ? styles.titleDone : {}) }}>
        {kind?.icon} {task.title}
      </span>
      <button style={styles.remove} onClick={() => onRemove(task.id)} aria-label="Remove task">
        ×
      </button>
    </div>
  )
}

const styles = {
  row: { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0' },
  check: {
    width: '22px',
    height: '22px',
    flexShrink: 0,
    borderRadius: '6px',
    border: '1.5px solid var(--border)',
    backgroundColor: 'transparent',
    color: '#fff',
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
  },
  checkOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' },
  title: { flex: 1, fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  titleDone: { color: 'var(--text-muted)', textDecoration: 'line-through' },
  remove: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '0 4px',
  },
}
```

### 5. NEW `src/components/home/ZonesHome.jsx`

```jsx
import { motion } from 'framer-motion'
import { TASK_KINDS, kindForPhase } from '../../lib/todayTasks'
import QuickAdd from './QuickAdd'
import TaskRow from './TaskRow'

export default function ZonesHome({ currentPhase, tasksApi, tone = 'direct' }) {
  const nowKind = kindForPhase(currentPhase)
  const nowKindLabel = TASK_KINDS.find((k) => k.id === nowKind)?.label ?? 'Focus'
  const ordered = [...TASK_KINDS].sort((a, b) => (a.id === nowKind ? -1 : b.id === nowKind ? 1 : 0))

  return (
    <div style={styles.wrap}>
      {currentPhase && (
        <div style={{ ...styles.nowCard, borderLeftColor: currentPhase.color }}>
          <span style={styles.nowLabel}>NOW</span>
          <span style={styles.nowPhase}>{currentPhase.label}</span>
          <span style={styles.nowTip}>
            {tone === 'invitational'
              ? `${nowKindLabel} tasks could fit here, if you want them.`
              : `${nowKindLabel} tasks fit here.`}
          </span>
        </div>
      )}

      <QuickAdd onAdd={tasksApi.add} defaultKind={nowKind} />

      {ordered.map((k) => {
        const list = tasksApi.tasks.filter((t) => t.kind === k.id)
        const isNow = k.id === nowKind
        return (
          <motion.div key={k.id} layout style={{ ...styles.zone, ...(isNow ? styles.zoneNow : {}) }}>
            <p style={styles.zoneTitle}>
              {k.icon} {k.label}
              {isNow && <span style={styles.nowBadge}>now</span>}
            </p>
            {list.length === 0 ? (
              <p style={styles.empty}>Nothing here yet.</p>
            ) : (
              list.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={tasksApi.toggle} onRemove={tasksApi.remove} />
              ))
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

const styles = {
  wrap: { width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '12px' },
  nowCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '12px 14px',
    borderLeft: '4px solid var(--accent)',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-elevated)',
  },
  nowLabel: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  nowPhase: { fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)' },
  nowTip: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' },
  zone: {
    padding: '12px 14px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  zoneNow: { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' },
  zoneTitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    margin: '0 0 4px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  nowBadge: {
    fontSize: '10px',
    fontWeight: 500,
    padding: '2px 8px',
    borderRadius: '999px',
    backgroundColor: 'var(--accent)',
    color: '#fff',
  },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0' },
}
```

### 6. NEW `src/components/home/DeckHome.jsx`

```jsx
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ENERGY_LEVELS, TASK_KINDS, pickForEnergy } from '../../lib/todayTasks'
import QuickAdd from './QuickAdd'

export default function DeckHome({ tasksApi, askEnergyFirst = false, tone = 'direct' }) {
  const [energy, setEnergy] = useState(askEnergyFirst ? null : 2)
  const [skipped, setSkipped] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)

  const inviting = tone === 'invitational'
  const openTasks = tasksApi.tasks.filter((t) => !t.done)
  const pool = tasksApi.tasks.filter((t) => !skipped.includes(t.id))
  const cards = energy == null ? [] : pickForEnergy(pool, energy, 3)
  const active = tasksApi.tasks.find((t) => t.id === activeId && !t.done) ?? null

  // ── Energy check (energy deck starts here) ──
  if (energy == null) {
    return (
      <div style={styles.wrap}>
        <p style={styles.heading}>{inviting ? "No wrong answer — how's your energy right now?" : "How's your energy right now?"}</p>
        <div style={styles.energyCol}>
          {ENERGY_LEVELS.map((lvl) => (
            <motion.button key={lvl.id} style={styles.energyBtn} whileTap={{ scale: 0.97 }} onClick={() => setEnergy(lvl.id)}>
              {lvl.label}
            </motion.button>
          ))}
        </div>
      </div>
    )
  }

  // ── Doing one task ──
  if (active) {
    const kind = TASK_KINDS.find((k) => k.id === active.kind)
    return (
      <div style={styles.wrap}>
        <p style={styles.smallLabel}>DOING NOW</p>
        <div style={styles.activeCard}>
          <span style={styles.cardIcon}>{kind?.icon}</span>
          <span style={styles.activeTitle}>{active.title}</span>
        </div>
        <button style={styles.primaryBtn} onClick={() => { tasksApi.toggle(active.id); setActiveId(null) }}>
          Done ✓
        </button>
        <button style={styles.secondaryBtn} onClick={() => { setSkipped((s) => [...s, active.id]); setActiveId(null) }}>
          Not now
        </button>
      </div>
    )
  }

  // ── Deck ──
  return (
    <div style={styles.wrap}>
      <div style={styles.energyRow}>
        <span style={styles.smallLabel}>ENERGY</span>
        {ENERGY_LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            style={{ ...styles.chip, ...(energy === lvl.id ? styles.chipOn : {}) }}
            onClick={() => setEnergy(lvl.id)}
          >
            {lvl.label}
          </button>
        ))}
      </div>

      <p style={styles.heading}>
        {inviting ? 'A few that could fit. Pick one, or none.' : 'Pick one:'}
      </p>

      <AnimatePresence>
        {cards.map((t) => {
          const kind = TASK_KINDS.find((k) => k.id === t.kind)
          return (
            <motion.button
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={styles.card}
              onClick={() => setActiveId(t.id)}
            >
              <span style={styles.cardIcon}>{kind?.icon}</span>
              <span style={styles.cardTitle}>{t.title}</span>
              {t.energy > energy && <span style={styles.stretch}>stretch</span>}
            </motion.button>
          )
        })}
      </AnimatePresence>

      {cards.length === 0 && (
        openTasks.length === 0 ? (
          <p style={styles.empty}>Nothing on your list yet. Add a few things below.</p>
        ) : (
          <>
            <p style={styles.empty}>You've passed on everything for now.</p>
            <button style={styles.secondaryBtn} onClick={() => setSkipped([])}>Reshuffle</button>
          </>
        )
      )}

      <button style={styles.linkBtn} onClick={() => setShowAdd((v) => !v)}>
        {showAdd ? 'Close' : '+ Add something'}
      </button>
      {showAdd && <QuickAdd onAdd={tasksApi.add} />}
    </div>
  )
}

const styles = {
  wrap: { width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'stretch' },
  heading: { fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)', margin: '4px 0', textAlign: 'center' },
  smallLabel: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  energyCol: { display: 'flex', flexDirection: 'column', gap: '10px' },
  energyBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '17px',
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
  },
  energyRow: { display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' },
  chip: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    padding: '6px 10px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  chipOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' },
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    textAlign: 'left',
    padding: '18px 16px',
    borderRadius: '16px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    cursor: 'pointer',
  },
  cardIcon: { fontSize: '22px' },
  cardTitle: { flex: 1, fontFamily: "'Inter', sans-serif", fontSize: '15px', color: 'var(--text-primary)' },
  stretch: { fontFamily: "'Inter', sans-serif", fontSize: '10px', color: 'var(--text-muted)', border: '1px solid var(--border)', borderRadius: '999px', padding: '2px 8px' },
  activeCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '24px 18px',
    borderRadius: '18px',
    border: '1px solid var(--accent)',
    backgroundColor: 'var(--bg-elevated)',
  },
  activeTitle: { flex: 1, fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)' },
  primaryBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '16px',
    fontWeight: 500,
    padding: '14px',
    borderRadius: '12px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
  secondaryBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '12px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    color: 'var(--accent)',
    cursor: 'pointer',
    alignSelf: 'center',
  },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-muted)', textAlign: 'center', margin: '8px 0' },
}
```

### 7. NEW `src/components/home/LayoutSwitcher.jsx`

```jsx
// Lets the user override the auto-picked layout. null = Auto.
const KEY = 'circaday.layoutOverride'

const OPTIONS = [
  { id: null, label: 'Auto' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'zones', label: 'Zones' },
  { id: 'deck', label: 'Deck' },
]

const AUTO_NAMES = { timeline: 'timeline', zones: 'zones', deck: 'deck', energy_deck: 'energy' }

export function readLayoutOverride() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'timeline' || v === 'zones' || v === 'deck' ? v : null
  } catch {
    return null
  }
}

export function writeLayoutOverride(value) {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export default function LayoutSwitcher({ value, autoValue, onChange }) {
  return (
    <div style={styles.wrap}>
      {OPTIONS.map((opt) => {
        const selected = value === opt.id
        const label = opt.id === null && autoValue ? `Auto · ${AUTO_NAMES[autoValue] ?? autoValue}` : opt.label
        return (
          <button
            key={String(opt.id)}
            style={{ ...styles.seg, ...(selected ? styles.segOn : {}) }}
            onClick={() => onChange(opt.id)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

const styles = {
  wrap: {
    display: 'flex',
    gap: '4px',
    padding: '4px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    marginBottom: '20px',
  },
  seg: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    padding: '6px 10px',
    borderRadius: '999px',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    cursor: 'pointer',
  },
  segOn: { backgroundColor: 'var(--accent)', color: '#fff' },
}
```

### 8. MODIFY `src/App.jsx`

Add these imports next to the other component and hook imports:

```javascript
import { useTodayTasks } from './hooks/useTodayTasks'
import ZonesHome from './components/home/ZonesHome'
import DeckHome from './components/home/DeckHome'
import LayoutSwitcher, { readLayoutOverride, writeLayoutOverride } from './components/home/LayoutSwitcher'
```

Replace the entire `Dashboard` function with:

```jsx
function Dashboard({ archetype, profile, toolConfig, isSessionActive, onStartSession, onEndSession, onOpenMomentum }) {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  const schedule = toolConfig?.schedule?.length ? toolConfig.schedule : (archetype?.arcSchedule || [])
  const currentPhase = useCurrentPhase(schedule)
  const tasksApi = useTodayTasks()
  const [layoutOverride, setLayoutOverride] = useState(readLayoutOverride)

  const autoSurface = toolConfig?.planningSurface ?? 'timeline'
  const surface = layoutOverride ?? autoSurface
  const tone = toolConfig?.tone ?? 'direct'

  function handleLayoutChange(value) {
    setLayoutOverride(value)
    writeLayoutOverride(value)
  }

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.greeting}>
        <span style={styles.dateText}>
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}
        </span>
        <h1 style={styles.greetingText}>Good {getTimeOfDay()}</h1>
        {toolConfig?.peakSource === 'mirror' && toolConfig.peakWindow && (
          <p style={styles.adaptNote}>
            Deep focus follows your measured peak ({toolConfig.peakWindow.count} sessions)
          </p>
        )}
      </div>

      <LayoutSwitcher value={layoutOverride} autoValue={autoSurface} onChange={handleLayoutChange} />

      {surface === 'zones' && (
        <ZonesHome currentPhase={currentPhase} tasksApi={tasksApi} tone={tone} />
      )}

      {(surface === 'deck' || surface === 'energy_deck') && (
        <DeckHome tasksApi={tasksApi} askEnergyFirst={surface === 'energy_deck'} tone={tone} />
      )}

      {surface === 'timeline' && (
        <>
          <CircadianClock
            arcSchedule={schedule}
            currentHour={currentHour}
            currentMinute={currentMinute}
            isSessionActive={isSessionActive}
          />
          {isSessionActive ? (
            <DaySchedule arcSchedule={schedule} currentPhase={currentPhase} onEndSession={onEndSession} />
          ) : (
            <div style={{ width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
              {currentPhase && <PhaseCard phase={currentPhase} />}
              <button
                style={styles.startSessionBtn}
                onClick={() => onStartSession({ schedule, archetype: archetype?.name })}
              >
                {tone === 'invitational' ? 'Start a session?' : 'Start Guided Session'}
              </button>
            </div>
          )}
        </>
      )}

      <button style={{ ...styles.momentumBtn, marginTop: '16px' }} onClick={onOpenMomentum}>
        🚀 Momentum
      </button>
    </div>
  )
}
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. The dashboard shows the layout switcher. "Auto · …" names the layout chosen from the profile.
3. Timeline looks the same as before (clock, phase card, start button), and Momentum still opens.
4. Zones: add tasks of different kinds. Each shows under its zone, and the zone matching the current schedule block shows "now" and is listed first.
5. Deck: with 5+ tasks of mixed energy, picking Low energy shows low-energy tasks first. "Not now" removes a card from the deck. "Reshuffle" brings it back. "Done ✓" checks it off (it also shows as done in Zones).
6. Energy deck: choosing Auto for a profile with `irregular_sleep: true` (or temporarily forcing `surface = 'energy_deck'`) starts with the energy question.
7. Reload the page. Tasks and the layout choice persist.
8. In a private window with storage blocked, the app still works (tasks just don't persist).

EDGE CASES:
- An empty task list shows friendly empty states, not blank screens.
- Done tasks stay visible in Zones (struck through) but are never dealt in the Deck.
- The layout override only stores 'timeline' | 'zones' | 'deck'. Energy deck is only reachable through Auto.

===== COPY TO HERE =====

---

## PROMPT 5 — Profile tools: fixed blocks, if-then rules, reduced motion

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. This task adds three tools:

1. **Fixed blocks editor** (Profile tab). The user sets fixed commitments (work, school, caregiving) as `[{ label, start, end }]` with integer hours. These are saved to the profile's `fixed_blocks` attribute (a JSON string, max 2000 chars). The schedule engine already places them first.
2. **If-then rule builder** (Systems tab). "After [anchor], I will [action]." This is the best-supported planning format in the research (implementation intentions). It saves as a normal system rule.
3. **Reduced motion** for high sensory sensitivity (`toolConfig.sensory === 'low_stim'`), using Framer Motion's `MotionConfig`.

It also lets the profile refresh without a page reload after edits.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- All database calls stay in `src/lib/db.ts` (Supabase). Use the existing `updateProfile(userId, updates)`, which returns `{ data, error }`. Profile rows have both `id` and a `$id` alias.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent.

FILE SCOPE:
- REPLACE ENTIRELY: `src/hooks/useArchetype.js` (full contents below)
- NEW: `src/components/FixedBlocksEditor.jsx` (full contents below)
- MODIFY: `src/components/ProfileTab.jsx` (import + render + new prop)
- MODIFY: `src/components/SystemsTab.jsx` (if-then mode in the add form)
- MODIFY: `src/App.jsx` (`MainApp` only: reload wiring + MotionConfig)
- DO NOT CHANGE: any other file.

### 1. REPLACE `src/hooks/useArchetype.js`

```javascript
import { useState, useEffect, useCallback } from 'react'
import { getCurrentUser, getProfile } from '../lib/db'
import { archetypes } from '../data/archetypes'

export function useArchetype() {
  const [archetype, setArchetype] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Safe to call again after edits: it does not flip `loading` back on, so there is no loading flash
  const loadArchetype = useCallback(async () => {
    try {
      const { data: { user } } = await getCurrentUser()
      if (!user) return

      const userProfile = await getProfile(user.id)
      if (userProfile) {
        if (userProfile.quiz_answers && typeof userProfile.quiz_answers === 'string') {
          try {
            userProfile.quiz_answers = JSON.parse(userProfile.quiz_answers)
          } catch (e) {
            console.error('Failed to parse quiz_answers', e)
          }
        }
        setProfile(userProfile)
        if (userProfile.archetype_id && archetypes[userProfile.archetype_id]) {
          setArchetype(archetypes[userProfile.archetype_id])
        }
      }
    } catch (err) {
      console.error('Error loading archetype:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadArchetype()
  }, [loadArchetype])

  return { archetype, profile, loading, error, reload: loadArchetype }
}

export default useArchetype
```

### 2. NEW `src/components/FixedBlocksEditor.jsx`

```jsx
import { useState } from 'react'
import { updateProfile } from '../lib/db'
import { parseFixedBlocks } from '../lib/toolConfig'

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MAX_BLOCKS = 12

function fmtHour(h) {
  const suffix = h < 12 ? 'AM' : 'PM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12} ${suffix}`
}

export default function FixedBlocksEditor({ profile, onSaved }) {
  const [blocks, setBlocks] = useState(() => parseFixedBlocks(profile?.fixed_blocks))
  const [label, setLabel] = useState('')
  const [start, setStart] = useState(9)
  const [end, setEnd] = useState(17)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function persist(next) {
    if (!profile?.$id) return
    setSaving(true)
    setError(null)
    const { error: err } = await updateProfile(profile.$id, { fixed_blocks: JSON.stringify(next) })
    setSaving(false)
    if (err) {
      setError("Couldn't save. Check your connection and try again.")
      return
    }
    setBlocks(next)
    if (onSaved) onSaved()
  }

  function add() {
    if (start === end || blocks.length >= MAX_BLOCKS) return
    persist([...blocks, { label: label.trim().slice(0, 40) || 'Fixed', start, end }])
    setLabel('')
  }

  function remove(index) {
    persist(blocks.filter((_, i) => i !== index))
  }

  return (
    <div style={styles.card}>
      <p style={styles.cardLabel}>Fixed Commitments</p>
      <p style={styles.help}>Work, school, caregiving: anything your day has to fit around.</p>

      {blocks.length === 0 && <p style={styles.empty}>None yet.</p>}
      {blocks.map((b, i) => (
        <div key={`${b.label}-${i}`} style={styles.blockRow}>
          <span style={styles.blockText}>{b.label} · {fmtHour(b.start)} – {fmtHour(b.end)}</span>
          <button style={styles.remove} onClick={() => remove(i)} disabled={saving} aria-label={`Remove ${b.label}`}>×</button>
        </div>
      ))}

      {blocks.length < MAX_BLOCKS && (
        <div style={styles.form}>
          <input
            style={styles.input}
            placeholder="Label (e.g. Work)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <div style={styles.timeRow}>
            <select style={styles.select} value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
            </select>
            <span style={styles.to}>to</span>
            <select style={styles.select} value={end} onChange={(e) => setEnd(Number(e.target.value))}>
              {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
            </select>
          </div>
          <button
            style={{ ...styles.addBtn, opacity: start === end || saving ? 0.4 : 1 }}
            disabled={start === end || saving}
            onClick={add}
          >
            {saving ? 'Saving…' : 'Add block'}
          </button>
        </div>
      )}
      {error && <p style={styles.error}>{error}</p>}
    </div>
  )
}

const styles = {
  card: {
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '16px',
    padding: '16px',
    marginBottom: '16px',
  },
  cardLabel: { fontFamily: "'Inter', sans-serif", fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '0 0 6px 0' },
  help: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px 0' },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 8px 0' },
  blockRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' },
  blockText: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  remove: { background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '18px', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' },
  input: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '9px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
  },
  timeRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  select: {
    flex: 1,
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '8px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
    colorScheme: 'dark',
  },
  to: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)' },
  addBtn: {
    alignSelf: 'flex-end',
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '8px 16px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
  error: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#e07a7a', margin: '8px 0 0 0' },
}
```

### 3. MODIFY `src/components/ProfileTab.jsx`

- Add the import: `import FixedBlocksEditor from './FixedBlocksEditor'`
- Change the signature to: `export default function ProfileTab({ archetype, profile, onChronotypeUpdate, onProfileSaved })`
- Directly ABOVE the `{/* Sleep calibration …` comment, add:

```jsx
      {/* Fixed commitments */}
      <FixedBlocksEditor profile={profile} onSaved={onProfileSaved} />
```

### 4. MODIFY `src/components/SystemsTab.jsx`

Edit A. Directly after `const [newCategory, setNewCategory] = useState('general')`, add:

```javascript
  const [ruleMode, setRuleMode] = useState('plain') // 'plain' | 'ifthen'
  const [anchorText, setAnchorText] = useState('')
  const [actionText, setActionText] = useState('')
  const draftText = ruleMode === 'ifthen'
    ? (anchorText.trim() && actionText.trim() ? `After ${anchorText.trim()}, I will ${actionText.trim()}.` : '')
    : newRuleText.trim()
```

Edit B. In `handleAddSystem`, change `if (!newRuleText.trim()) return` to `if (!draftText) return`. Change `createSystem(user.id, newRuleText.trim(), newCategory)` to `createSystem(user.id, draftText, newCategory)`. In the `if (data)` block, also add `setAnchorText('')` and `setActionText('')`.

Edit C. Replace the existing `<textarea ... />` element inside the add form with:

```jsx
            <div style={styles.categoryPicker}>
              {[{ id: 'plain', label: 'Plain rule' }, { id: 'ifthen', label: 'If-then plan' }].map((m) => (
                <button
                  key={m.id}
                  style={{
                    ...styles.categoryOption,
                    backgroundColor: ruleMode === m.id ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: ruleMode === m.id ? '#fff' : 'var(--text-secondary)'
                  }}
                  onClick={() => setRuleMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {ruleMode === 'plain' ? (
              <textarea
                placeholder="Write your operating rule..."
                value={newRuleText}
                onChange={(e) => setNewRuleText(e.target.value)}
                style={styles.ruleInput}
                rows={2}
              />
            ) : (
              <>
                <input
                  placeholder="After… (e.g. I pour my morning coffee)"
                  value={anchorText}
                  onChange={(e) => setAnchorText(e.target.value)}
                  style={styles.ruleInput}
                />
                <input
                  placeholder="I will… (e.g. open my task list)"
                  value={actionText}
                  onChange={(e) => setActionText(e.target.value)}
                  style={styles.ruleInput}
                />
                {draftText && <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>{draftText}</p>}
              </>
            )}
```

Edit D. On the "Create Rule" button, change `disabled={!newRuleText.trim()}` to `disabled={!draftText}`.

### 5. MODIFY `src/App.jsx` (MainApp only)

- Change the framer-motion import to: `import { motion, AnimatePresence, MotionConfig } from 'framer-motion'`
- Change `const { archetype, profile, loading } = useArchetype()` to `const { archetype, profile, loading, reload } = useArchetype()`
- At the end of `handleChronotypeUpdate`, after the `updateProfile` call succeeds, call `reload()`. (Change `if (error) console.error(...)` to `if (error) console.error(...); else reload()`.)
- Add the prop `onProfileSaved={reload}` to `<ProfileTab ... />`.
- Wrap the outermost element returned by `MainApp` (the `<div style={styles.appContainer}>` and everything inside it) in:

```jsx
    <MotionConfig reducedMotion={toolConfig?.sensory === 'low_stim' ? 'always' : 'user'}>
      {/* existing appContainer div and its children, unchanged */}
    </MotionConfig>
```

The loading return above it stays as it is.

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Profile tab: add "Work 9 AM – 5 PM". It appears in the list, and the Supabase `profiles` row's `fixed_blocks` is `[{"label":"Work","start":9,"end":17}]`. Go to the dashboard without reloading: a "Work" block now shows 9–17 in the Timeline phase card or clock.
3. Removing a block updates both the list and the schedule.
4. Systems tab: the If-then plan with anchor "I pour my coffee" and action "open my task list" previews and saves the rule "After I pour my coffee, I will open my task list." Plain mode still works as before.
5. Set a test profile's `sensory_sensitivity` to 8 in Supabase (Table Editor → profiles) and reload. Animations are reduced (fades only, no sliding motion).
6. The quiz → reveal → dashboard flow still works.

EDGE CASES:
- Start equal to end is blocked (the button is disabled).
- Overnight blocks (e.g. 22 → 6) are allowed. The engine wraps them.
- Maximum 12 blocks keeps the JSON under 2000 characters.
- A save error shows a message and leaves the list unchanged.

===== COPY TO HERE =====

---

## PROMPT 6 — Focus modules: hyperfocus brakes, break A/B, countdowns, layout rotation, ASRS link

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. `toolConfig` (from `useToolConfig`) includes:
- `hyperfocusBrakes` (bool)
- `medianFocusMin` (number or null)
- `breakMode`: 'fixed' | 'self' | 'ab_test'
- `interruptionMode`: 'normal' | 'runway' | 'countdown'
- `fixedBlocks`
- `novelty`: 'stable' | 'rotate'
- `planningSurface`
- `tone`

This task turns those into behaviour:
1. **Hyperfocus brakes** (Mirror timer). After a threshold, show a check-in (water, stretch, check the time) with "Keep going +15 min" or "Wrap up".
2. **Break A/B test.** If the break mode isn't decided yet, alternate by week between fixed breaks (25 min on / 5 off) and self-timed breaks. Tag every saved work session with `break_mode`. `mirrorStats` already compares the two once each has 5+ sessions.
3. **Next commitment card** (dashboard). 'runway' shows the free time until the next fixed block. 'countdown' shows a countdown when one is within 90 minutes, plus a get-ready nudge at 15 minutes.
4. **Layout rotation.** For people who drop systems after a few weeks (`novelty === 'rotate'`), the Auto layout rotates every 3 weeks.
5. **ASRS link** (Profile tab). An optional, neutral card pointing to the WHO ADHD screener and a clinician. It is never a diagnosis and never labels the user.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- The Supabase `work_sessions` table has a `break_mode` text column, and `createWorkSession` in `db.ts` already passes `break_mode` through.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent.

FILE SCOPE:
- NEW: `src/lib/focusModes.js`, `src/components/home/NextCommitment.jsx` (full contents below)
- MODIFY: `src/components/MirrorTab.jsx` (props, state, payload, active-timer screen)
- MODIFY: `src/App.jsx` (pass `toolConfig` to MirrorTab; Dashboard rotation + NextCommitment)
- MODIFY: `src/components/ProfileTab.jsx` (ASRS card)
- DO NOT CHANGE: any other file.

### 1. NEW `src/lib/focusModes.js`

```javascript
// src/lib/focusModes.js
// Small pure helpers for focus-time behaviour.

export const FIXED_WORK_MIN = 25
export const FIXED_BREAK_MIN = 5
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// 'fixed' | 'self'. While testing, alternate by calendar week.
export function resolveBreakMode(configMode, date = new Date()) {
  if (configMode === 'fixed' || configMode === 'self') return configMode
  const week = Math.floor(date.getTime() / WEEK_MS)
  return week % 2 === 0 ? 'fixed' : 'self'
}

// Minutes before the hyperfocus check-in: 1.5× your median session, between 45 and 150 (default 90)
export function brakeThresholdMin(medianFocusMin) {
  const base = typeof medianFocusMin === 'number' && medianFocusMin > 0 ? Math.round(medianFocusMin * 1.5) : 90
  return Math.max(45, Math.min(base, 150))
}

// Rotate among the three layouts every 3 weeks, starting from the profile's own layout
const ROTATION = ['timeline', 'zones', 'deck']
export function rotatedSurface(baseSurface, date = new Date()) {
  if (baseSurface === 'energy_deck') return baseSurface // irregular sleep keeps the energy check
  const startIndex = Math.max(0, ROTATION.indexOf(baseSurface))
  const period = Math.floor(date.getTime() / (3 * WEEK_MS))
  return ROTATION[(startIndex + period) % ROTATION.length]
}

// Next fixed block relative to now: { label, minutesUntil, inside }
export function nextFixedBlock(fixedBlocks = [], date = new Date()) {
  if (!fixedBlocks.length) return null
  const nowMin = date.getHours() * 60 + date.getMinutes()
  const nowH = date.getHours()
  let best = null
  for (const b of fixedBlocks) {
    const span = (b.end - b.start + 24) % 24
    if ((nowH - b.start + 24) % 24 < span) {
      return { label: b.label || 'Fixed', minutesUntil: 0, inside: true }
    }
    const minutesUntil = (b.start * 60 - nowMin + 1440) % 1440
    if (!best || minutesUntil < best.minutesUntil) {
      best = { label: b.label || 'Fixed', minutesUntil, inside: false }
    }
  }
  return best
}
```

### 2. NEW `src/components/home/NextCommitment.jsx`

```jsx
import { useState, useEffect } from 'react'
import { nextFixedBlock } from '../../lib/focusModes'

function fmtSpan(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

export default function NextCommitment({ fixedBlocks = [], mode = 'normal', tone = 'direct' }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  if (mode === 'normal' || !fixedBlocks.length) return null
  const next = nextFixedBlock(fixedBlocks, now)
  if (!next) return null

  if (next.inside) {
    return <div style={styles.card}><span style={styles.text}>In: {next.label}</span></div>
  }

  if (mode === 'runway') {
    return (
      <div style={styles.card}>
        <span style={styles.small}>FREE RUNWAY</span>
        <span style={styles.text}>{fmtSpan(next.minutesUntil)} until {next.label}</span>
      </div>
    )
  }

  // countdown mode: only show within 90 minutes
  if (next.minutesUntil > 90) return null
  const urgent = next.minutesUntil <= 15
  return (
    <div style={{ ...styles.card, ...(urgent ? styles.urgent : {}) }}>
      <span style={styles.small}>COMING UP</span>
      <span style={styles.text}>{next.label} in {fmtSpan(next.minutesUntil)}</span>
      {urgent && (
        <span style={styles.nudge}>
          {tone === 'invitational' ? 'Might be a good moment to start getting ready.' : 'Start getting ready now — shoes, keys, bag.'}
        </span>
      )}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '10px 14px',
    marginBottom: '16px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  urgent: { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' },
  small: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  text: { fontFamily: "'Inter', sans-serif", fontSize: '15px', color: 'var(--text-primary)' },
  nudge: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' },
}
```

### 3. MODIFY `src/components/MirrorTab.jsx`

Edit A. Add the import: `import { resolveBreakMode, brakeThresholdMin, FIXED_WORK_MIN, FIXED_BREAK_MIN } from '../lib/focusModes'`

Edit B. Change the signature to `export default function MirrorTab({ initialActiveSession, onClearTrigger, toolConfig })`.

Edit C. Directly after `const intervalRef = useRef(null)`, add:

```javascript
  const [brakeSnoozedUntil, setBrakeSnoozedUntil] = useState(0) // minutes
  const [breaksAcknowledged, setBreaksAcknowledged] = useState(0)
  const breakMode = resolveBreakMode(toolConfig?.breakMode)
```

Edit D. In `handleStart`, `handleDiscard`, and at the end of `handleSave`, also reset: `setBrakeSnoozedUntil(0); setBreaksAcknowledged(0)`.

Edit E. In `handleSave`'s `payload` object, add `break_mode: breakMode,`.

Edit F. In the "Active session screen" return, between the `</motion.div>` that closes the timer block and the Stop Session `<motion.button>`, add:

```jsx
          {(() => {
            const elapsedMin = Math.floor(elapsedSeconds / 60)
            const brakeAt = brakeThresholdMin(toolConfig?.medianFocusMin)
            const showBrake = toolConfig?.hyperfocusBrakes && elapsedMin >= brakeAt && elapsedMin >= brakeSnoozedUntil
            const breakDue = breakMode === 'fixed' && Math.floor(elapsedMin / FIXED_WORK_MIN) > breaksAcknowledged

            if (showBrake) {
              return (
                <div style={styles.checkInCard}>
                  <p style={styles.checkInTitle}>{elapsedMin} minutes in</p>
                  <p style={styles.checkInText}>Quick body check: water, stretch, bathroom, and a look at the clock.</p>
                  <div style={styles.checkInRow}>
                    <button style={styles.checkInBtn} onClick={() => setBrakeSnoozedUntil(elapsedMin + 15)}>Keep going +15 min</button>
                    <button style={styles.checkInBtnPrimary} onClick={handleStop}>Wrap up</button>
                  </div>
                </div>
              )
            }
            if (breakDue) {
              return (
                <div style={styles.checkInCard}>
                  <p style={styles.checkInTitle}>Planned break</p>
                  <p style={styles.checkInText}>{FIXED_BREAK_MIN} minutes away from the screen, then come back.</p>
                  <div style={styles.checkInRow}>
                    <button style={styles.checkInBtnPrimary} onClick={() => setBreaksAcknowledged(Math.floor(elapsedMin / FIXED_WORK_MIN))}>Got it</button>
                  </div>
                </div>
              )
            }
            return (
              <p style={styles.breakModeNote}>
                {breakMode === 'fixed'
                  ? `This week: breaks every ${FIXED_WORK_MIN} min`
                  : 'This week: take breaks when you notice you need one'}
              </p>
            )
          })()}
```

Edit G. Add to the `styles` object:

```javascript
  checkInCard: {
    width: '100%',
    maxWidth: '320px',
    boxSizing: 'border-box',
    margin: '16px 0',
    padding: '14px 16px',
    borderRadius: '14px',
    border: '1px solid var(--accent)',
    backgroundColor: 'var(--bg-elevated)',
    textAlign: 'center',
  },
  checkInTitle: { fontFamily: "'Fraunces', serif", fontSize: '18px', color: 'var(--text-primary)', margin: '0 0 4px 0' },
  checkInText: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px 0' },
  checkInRow: { display: 'flex', gap: '8px', justifyContent: 'center' },
  checkInBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '8px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  checkInBtnPrimary: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '8px 12px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
  breakModeNote: { fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', margin: '12px 0' },
```

### 4. MODIFY `src/App.jsx`

- Add imports: `import NextCommitment from './components/home/NextCommitment'` and `import { rotatedSurface } from './lib/focusModes'`
- In `MainApp`, add `toolConfig={toolConfig}` to `<MirrorTab ... />`.
- In `Dashboard`, change `const autoSurface = toolConfig?.planningSurface ?? 'timeline'` to:

```javascript
  const baseSurface = toolConfig?.planningSurface ?? 'timeline'
  const autoSurface = toolConfig?.novelty === 'rotate' ? rotatedSurface(baseSurface) : baseSurface
```

- In `Dashboard`, directly after the `<LayoutSwitcher ... />` element, add:

```jsx
      <NextCommitment fixedBlocks={toolConfig?.fixedBlocks ?? []} mode={toolConfig?.interruptionMode} tone={tone} />
```

### 5. MODIFY `src/components/ProfileTab.jsx`

Directly above the `{/* Retake */}` comment, add:

```jsx
      {/* Optional ADHD screener link — never a diagnosis */}
      {(profile?.hyperfocus_tendency >= 7 || profile?.distractibility_score >= 7 || profile?.initiation_difficulty >= 7) && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Curious about ADHD traits?</p>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 8px 0' }}>
            Some of your answers overlap with common ADHD experiences. That's not a diagnosis. If you want to explore it,
            the WHO's free 6-question ASRS screener is a starting point, and a clinician can give you a real answer.
          </p>
          <a
            href="https://www.hcp.med.harvard.edu/ncs/asrs.php"
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--accent)' }}
          >
            ASRS screener (Harvard / WHO) ↗
          </a>
        </div>
      )}
```

(`styles.card` and `styles.cardLabel` already exist in ProfileTab.)

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Mirror: start a session. The line under the timer shows this week's break mode. Saved sessions in Supabase (Table Editor → work_sessions) now have `break_mode` = 'fixed' or 'self'.
3. To test the brake, temporarily set `brakeThresholdMin` to return 1 and give the test profile `hyperfocus_tendency` 8. After 1 minute the check-in appears. "Keep going +15 min" hides it, and "Wrap up" opens the log form. Restore the function after.
4. To test the fixed break, temporarily set `FIXED_WORK_MIN = 1`. A planned break appears each minute and "Got it" dismisses it. Restore after.
5. Dashboard: with a fixed block starting about 30 minutes from now and `interruption_style` 'time_blindness', the "COMING UP" card shows. Within 15 minutes it highlights with the get-ready nudge. With 'maker_schedule' it shows "FREE RUNWAY".
6. With `system_pattern` 'novelty', Auto shows a rotated layout name in the switcher.
7. Profile: the ASRS card only shows when one of the three scores is 7 or higher, and the link opens in a new tab.

EDGE CASES:
- The brake and the planned break never show at the same time (the brake wins).
- Inside a fixed block, the card says "In: Work" rather than counting down.
- Energy deck users are never rotated out of the energy check.
- If `toolConfig` hasn't loaded yet, MirrorTab still works (brakes off, break mode follows the week).

===== COPY TO HERE =====

---

---

## PROMPT 7 — Bug fixes from the full code review

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. A full code review (after Prompts 0–6) found these bugs. Fix only these.

1. **Dates use UTC instead of the user's local day.** `new Date().toISOString().split('T')[0]` returns tomorrow's date for anyone in the Americas after about 4–5 PM. So an evening sleep log, habit check-in or Plan intention gets saved under the wrong day, and "today" disappears in the evening.
2. **HabitsTab and SystemsTab can hang on "Loading…" forever.** If there is no user, `loadData` / `loadSystems` return before `setLoading(false)`.
3. **SystemsTab shows placeholder text.** The date tag is hard-coded "Oct 24", and the "all" filter button says "Focus Mode".
4. **There is no way to sign out** anywhere in the app.
5. **The today task list (`src/lib/todayTasks.js`) never clears.** Done tasks pile up forever.

TECH STACK RULES:
- React 18 + Vite, plain JSX. `src/lib/db.ts` is loosely typed TypeScript.
- Inline JS styles only. No CSS files, no Tailwind. No new npm packages.

FILE SCOPE:
- NEW: `src/lib/dates.js` (full contents below)
- MODIFY: `src/lib/db.ts`, `src/components/HabitsTab.jsx`, `src/components/SleepTracker.jsx`, `src/components/SystemsTab.jsx`, `src/components/ProfileTab.jsx`, `src/lib/todayTasks.js`, `src/hooks/useTodayTasks.js` (exact edits below)
- DO NOT CHANGE: any other file.

### 1. NEW `src/lib/dates.js`

```javascript
// src/lib/dates.js
// Local-calendar dates. toISOString() is UTC and gives the wrong day in the evening in the Americas.

const pad2 = (n) => String(n).padStart(2, '0')

// 'YYYY-MM-DD' in the user's own time zone
export function localDateStr(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

// Local date string for N days ago
export function localDaysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return localDateStr(d)
}
```

### 2. MODIFY `src/lib/db.ts`

- Add the import: `import { localDateStr, localDaysAgo } from './dates'`
- Replace the body of `daysAgoDate` with `return localDaysAgo(days)`.
- In `getTodayIntention` and `saveIntention`, change `const today = new Date().toISOString().split('T')[0]` to `const today = localDateStr()`.
- `grep -n "toISOString().split\|toISOString().slice(0, 10)" src/lib/db.ts` must return nothing afterwards. (`cutoff.toISOString()` in `getWorkSessions` is a full timestamp and stays.)

### 3. MODIFY `src/components/HabitsTab.jsx`

- Add the import: `import { localDateStr } from '../lib/dates'`
- In `getLast35Days`, change `days.push(date.toISOString().split('T')[0])` to `days.push(localDateStr(date))`.
- Change `const today = new Date().toISOString().split('T')[0]` to `const today = localDateStr()`.
- In `loadData`, change `if (!user) return` to `if (!user) { setLoading(false); return }`.

### 4. MODIFY `src/components/SleepTracker.jsx`

- Add the import: `import { localDateStr } from '../lib/dates'`
- Make `todayStr()` return `localDateStr()`.
- In `WeekDots`, change `const dateStr = d.toISOString().slice(0, 10)` to `const dateStr = localDateStr(d)`.

### 5. MODIFY `src/components/SystemsTab.jsx`

- In `loadSystems`, change `if (!user) return` to `if (!user) { setLoading(false); return }`.
- Change the "all" filter button's text from `Focus Mode` to `All`.
- Replace `<span style={styles.dateTag}>Oct 24</span>` with:

```jsx
          <span style={styles.dateTag}>
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
```

### 6. MODIFY `src/components/ProfileTab.jsx` (sign out)

- Add `signOut` to the imports: `import { signOut } from '../lib/db'`
- Directly after the Retake button, add:

```jsx
      <button
        style={{ ...styles.retakeBtn, marginTop: '8px', opacity: 0.7 }}
        onClick={async () => {
          await signOut()
          window.location.href = '/auth'
        }}
      >
        Sign out
      </button>
```

### 7. Today-list rollover

In `src/lib/todayTasks.js`:
- Add `import { localDateStr } from './dates'` at the top.
- Replace `loadTasks` with:

```javascript
// Done tasks from earlier days are dropped on load; open tasks carry over
export function loadTasks() {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    if (!Array.isArray(arr)) return []
    const today = localDateStr()
    return arr.filter((t) => !t.done || t.doneOn === today)
  } catch {
    return []
  }
}
```

In `src/hooks/useTodayTasks.js`:
- Add `import { localDateStr } from '../lib/dates'`.
- Change the `toggle` line to:

```javascript
    toggle: (id) => update((prev) => prev.map((t) => (
      t.id === id ? { ...t, done: !t.done, doneOn: !t.done ? localDateStr() : null } : t
    ))),
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. `grep -rn "toISOString().split('T')\[0\]\|toISOString().slice(0, 10)" src` returns nothing.
3. Temporarily change the computer's clock to 9 PM (or test after 5 PM Pacific). Log sleep, check a habit and save a Plan intention. All of them show under today's date, and reloading keeps them on today.
4. Systems shows today's date and an "All" button.
5. Profile → Sign out returns to the sign-in screen. Signing back in works.
6. Mark a task done in Zones or Deck, change `doneOn` in localStorage to yesterday's date, and reload. That task is gone, and open tasks are still there.

EDGE CASES:
- Old sleep logs saved with a UTC date may appear one day off. That only affects test data and needs no migration.
- Tasks created before this change have no `doneOn`. A done task with no `doneOn` is dropped on the next load, which is fine.

===== COPY TO HERE =====

---

## PROMPT 8 — Make each profile's tools actually show up (research-based helpers)

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. `toolConfig` (from `src/hooks/useToolConfig.js`) already works out several settings that nothing in the UI uses yet: `startAid`, `focusGuard`, `lightCues`, `accountability` and `dataConfidence`. This task connects each one to a visible helper.

Each helper comes from the research behind Circaday (the "Productivity Styles: What the Science Supports" doc):
- **If-then plans** ("After X, I will Y") have a medium-to-large effect on reaching goals (Gollwitzer & Sheeran, 2006). This is the default start aid.
- **Procrastination** is driven by how unpleasant a task feels, low confidence and impulsiveness (Steel, 2007). The fixes are:
  - make the task less unpleasant (shrink it, pair it with something enjoyable)
  - build confidence with tiny steps and proof of past wins
  - reduce distraction
- **Perfectionists** procrastinate less but worry more. A "done enough looks like…" line helps.
- **Single-tasking** beats multitasking, and heavy multitaskers overrate their skill (Sanbonmatsu et al., 2013). So distractible users get a parking lot for stray thoughts instead of switching tasks.
- **Light**: a week of natural daytime light plus darker evenings moved body clocks about 2 hours earlier, and late types shifted most (Wright et al., 2013). Users with high social jetlag get light cues.
- **Habits** took 66 days on average to become automatic (range 18–254), and early repetitions gave the biggest gains (Lally et al., 2010). So no "21 days" promises.
- **Labels feel accurate to almost everyone** (the Forer effect). Animal names are nicknames, and the app should say which data it is actually using.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent. Fonts: 'Fraunces' headers, 'Inter' body.
- Wording rule: when `tone === 'invitational'`, use choice language ("could", "if you want") and never "should", "must" or "overdue".
- localStorage access is always wrapped in try/catch.

FILE SCOPE:
- NEW: `src/components/home/StartHelper.jsx`, `src/components/home/LightCue.jsx`, `src/components/ParkingLot.jsx`, `src/lib/winLog.js` (full contents below)
- MODIFY: `src/lib/toolConfig.js` (2 new fields), `src/hooks/useTodayTasks.js` (record wins), `src/App.jsx` (Dashboard + MainApp props), `src/components/home/DeckHome.jsx` (active-card prompts), `src/components/MirrorTab.jsx` (parking lot + buddy share), `src/components/HabitsTab.jsx` (honest habit timeline), `src/components/ProfileTab.jsx` (what the plan is based on), `src/components/ProfileReveal.jsx` (nickname note)
- DO NOT CHANGE: any other file.

### 1. MODIFY `src/lib/toolConfig.js`

In the object returned by `deriveToolConfig`, directly after the `startAid,` line, add:

```javascript
    goodEnoughPrompt: p.perfectionism_worry === true,
    lowerAversion: num(p.dread_score, -1) >= 7 || p.interest_driven === true,
```

### 2. NEW `src/lib/winLog.js`

```javascript
// src/lib/winLog.js
// Remembers the dates tasks were finished (last 30 days) so the app can show proof of past wins.
import { localDateStr, localDaysAgo } from './dates'

const KEY = 'circaday.winLog.v1'

function read() {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function recordWin() {
  try {
    const cutoff = localDaysAgo(30)
    const next = [...read().filter((d) => d >= cutoff), localDateStr()]
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
}

export function winsSince(days = 7) {
  const cutoff = localDaysAgo(days)
  return read().filter((d) => d >= cutoff).length
}
```

### 3. MODIFY `src/hooks/useTodayTasks.js`

- Add `import { recordWin } from '../lib/winLog'`.
- Change `toggle` so that it records a win when a task goes from open to done:

```javascript
    toggle: (id) => update((prev) => prev.map((t) => {
      if (t.id !== id) return t
      if (!t.done) recordWin()
      return { ...t, done: !t.done, doneOn: !t.done ? localDateStr() : null }
    })),
```

### 4. NEW `src/components/home/StartHelper.jsx`

```jsx
import { useState } from 'react'
import { localDateStr } from '../../lib/dates'
import { winsSince } from '../../lib/winLog'

const DISMISS_KEY = 'circaday.startHelperDismissed'

function readDismissed() {
  try { return localStorage.getItem(DISMISS_KEY) === localDateStr() } catch { return false }
}

export default function StartHelper({ startAid = 'if_then', lowerAversion = false, tone = 'direct', onOpenMomentum, onOpenSystems }) {
  const [dismissed, setDismissed] = useState(readDismissed)
  if (dismissed) return null

  const inviting = tone === 'invitational'
  const wins = winsSince(7)

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, localDateStr()) } catch { /* ignore */ }
    setDismissed(true)
  }

  let title
  let body
  let action = null
  if (startAid === 'momentum_first') {
    title = inviting ? 'Starting feels heavy?' : 'Hard to start?'
    body = 'Shrink it to five minutes and one tiny first move. Starting is the hard part; the rest usually follows.'
    action = { label: '🚀 Five-minute start', onClick: onOpenMomentum }
  } else if (startAid === 'micro_steps') {
    title = wins > 0 ? `You finished ${wins} thing${wins === 1 ? '' : 's'} this week.` : 'Small counts.'
    body = 'Pick one task and name the very first physical step, like opening the file or standing up.'
    action = { label: 'Pick a step', onClick: onOpenMomentum }
  } else {
    title = 'Anchor it'
    body = 'Plans written as "After ___, I will ___" are some of the most reliable for following through.'
    action = { label: 'Make an if-then plan', onClick: onOpenSystems }
  }

  return (
    <div style={styles.card}>
      <div style={styles.headerRow}>
        <span style={styles.title}>{title}</span>
        <button style={styles.close} onClick={dismiss} aria-label="Hide for today">×</button>
      </div>
      <p style={styles.body}>{body}</p>
      {lowerAversion && (
        <p style={styles.tip}>
          {inviting ? 'If a task feels dull, you could pair it with music or a show you like, or try just two minutes.' : 'Dull task? Pair it with music or a show you like, or commit to just two minutes.'}
        </p>
      )}
      {action && action.onClick && (
        <button style={styles.action} onClick={action.onClick}>{action.label}</button>
      )}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    padding: '12px 14px',
    marginBottom: '16px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: "'Fraunces', serif", fontSize: '17px', color: 'var(--text-primary)' },
  close: { background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '18px', cursor: 'pointer' },
  body: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '6px 0' },
  tip: { fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 8px 0' },
  action: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '8px 12px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
```

### 5. NEW `src/components/home/LightCue.jsx`

```jsx
import { useState, useEffect } from 'react'

// Shown only when toolConfig.lightCues is true (high social jetlag).
// Morning: first 2 hours after waking. Evening: the 2 hours before the wind-down ends (14–16 h after waking).
export default function LightCue({ wakeHour, tone = 'direct' }) {
  const [hour, setHour] = useState(() => new Date().getHours())

  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000)
    return () => clearInterval(id)
  }, [])

  if (!Number.isInteger(wakeHour)) return null
  const sinceWake = (hour - wakeHour + 24) % 24
  const inviting = tone === 'invitational'

  let text = null
  if (sinceWake < 2) {
    text = inviting
      ? 'Morning light could help: time outside or by a bright window soon after waking nudges a late body clock earlier.'
      : 'Get bright light now: go outside or sit by a bright window. Morning light nudges a late body clock earlier.'
  } else if (sinceWake >= 14 && sinceWake < 16) {
    text = inviting
      ? 'Evening: dimmer lights and screens could make tomorrow morning easier.'
      : 'Dim the lights and screens now. Bright evening light pushes your body clock later.'
  }
  if (!text) return null

  return (
    <div style={styles.card}>
      <span style={styles.icon}>{sinceWake < 2 ? '☀️' : '🌙'}</span>
      <span style={styles.text}>{text}</span>
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    padding: '10px 14px',
    marginBottom: '16px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  icon: { fontSize: '18px' },
  text: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 },
}
```

The wake hour comes from `toolConfig.wakeHour`. If that is null, use the start of the schedule's "Warm-up" block: `schedule.find((b) => b.label === 'Warm-up')?.startHour`.

### 6. MODIFY `src/App.jsx`

- Add imports: `import StartHelper from './components/home/StartHelper'` and `import LightCue from './components/home/LightCue'`.
- Add a new prop `onOpenSystems` to the `Dashboard` function signature. In `MainApp`, pass `onOpenSystems={() => setActiveTab('systems')}` to `<Dashboard ... />`.
- Pass `toolConfig={toolConfig}` to `<ProfileTab ... />` in `MainApp`.
- In `Dashboard`, directly after the `<NextCommitment ... />` element, add:

```jsx
      {toolConfig?.lightCues && (
        <LightCue
          wakeHour={toolConfig.wakeHour ?? schedule.find((b) => b.label === 'Warm-up')?.startHour}
          tone={tone}
        />
      )}

      <StartHelper
        startAid={toolConfig?.startAid}
        lowerAversion={toolConfig?.lowerAversion}
        tone={tone}
        onOpenMomentum={onOpenMomentum}
        onOpenSystems={onOpenSystems}
      />
```

- In `Dashboard`, change the `<DeckHome ... />` element to also pass `startAid={toolConfig?.startAid}` and `goodEnoughPrompt={toolConfig?.goodEnoughPrompt}`.

### 7. MODIFY `src/components/home/DeckHome.jsx`

- Change the signature to: `export default function DeckHome({ tasksApi, askEnergyFirst = false, tone = 'direct', startAid = 'if_then', goodEnoughPrompt = false })`
- Add state: `const [firstStep, setFirstStep] = useState('')` and `const [doneEnough, setDoneEnough] = useState('')`.
- When `activeId` changes to a new task, reset both. The simplest way: inside the card's `onClick`, do `setFirstStep(''); setDoneEnough(''); setActiveId(t.id)`.
- In the "Doing one task" return, directly after the `activeCard` div, add:

```jsx
        {startAid !== 'if_then' && (
          <input
            style={styles.promptInput}
            placeholder="First tiny step… (e.g. open the file)"
            value={firstStep}
            onChange={(e) => setFirstStep(e.target.value)}
          />
        )}
        {goodEnoughPrompt && (
          <input
            style={styles.promptInput}
            placeholder="Done enough looks like…"
            value={doneEnough}
            onChange={(e) => setDoneEnough(e.target.value)}
          />
        )}
```

- Add to `styles`:

```javascript
  promptInput: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
  },
```

### 8. NEW `src/components/ParkingLot.jsx`

```jsx
import { useState } from 'react'
import { loadTasks, saveTasks, makeTask } from '../lib/todayTasks'

// Stray thoughts during a focus session go to the today list instead of pulling you off task
export default function ParkingLot() {
  const [text, setText] = useState('')
  const [parked, setParked] = useState(0)

  function park() {
    if (!text.trim()) return
    saveTasks([...loadTasks(), makeTask(text, 'admin', 1)])
    setText('')
    setParked((n) => n + 1)
  }

  return (
    <div style={styles.wrap}>
      <input
        style={styles.input}
        placeholder="Stray thought? Park it here and keep going"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') park() }}
      />
      {parked > 0 && <span style={styles.note}>Parked {parked} for later ✓</span>}
    </div>
  )
}

const styles = {
  wrap: { width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '4px', margin: '8px 0' },
  input: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '9px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
  },
  note: { fontFamily: "'Inter', sans-serif", fontSize: '11px', color: 'var(--text-muted)' },
}
```

### 9. MODIFY `src/components/MirrorTab.jsx`

- Add `import ParkingLot from './ParkingLot'`.
- In the active-session screen, directly after the banner block added in Prompt 6 (the `{(() => { … })()}` block) and before the Stop Session button, add:

```jsx
          {toolConfig?.focusGuard && <ParkingLot />}

          {toolConfig?.accountability === 'buddy' && (
            <button
              style={styles.checkInBtn}
              onClick={async () => {
                const text = "I'm starting a focus session now — check on me in an hour?"
                try {
                  if (navigator.share) await navigator.share({ text })
                  else await navigator.clipboard.writeText(text)
                } catch {
                  // user cancelled share — nothing to do
                }
              }}
            >
              Tell someone you're starting
            </button>
          )}
```

### 10. MODIFY `src/components/HabitsTab.jsx` (honest habit timeline)

- Change the subtitle text `No streaks. Just patterns.` to `No streaks. New habits usually take about two months to feel automatic, and the early days count most.`
- In each habit card, replace:

```jsx
              <span style={styles.habitCount}>
                {getLogCount(habit.id)} of 35 days
              </span>
```

with:

```jsx
              <span style={styles.habitCount}>
                {getLogCount(habit.id)} of 35 days · day {Math.max(1, Math.floor((Date.now() - new Date(habit.created_at).getTime()) / 86400000) + 1)} of building
              </span>
```

### 11. MODIFY `src/components/ProfileTab.jsx` (what the plan is based on)

- Change the signature to include `toolConfig`: `export default function ProfileTab({ archetype, profile, onChronotypeUpdate, onProfileSaved, toolConfig })`
- Directly after the header block (the one showing the archetype name and tagline), add:

```jsx
      <div style={styles.card}>
        <p style={styles.cardLabel}>What your plan is based on</p>
        <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
          {toolConfig?.dataConfidence === 'data'
            ? 'Mostly your logged sleep and Mirror sessions. What you actually do now outranks the quiz.'
            : toolConfig?.dataConfidence === 'mixed'
              ? 'Your quiz answers plus your sleep log. Logging Mirror sessions will sharpen your focus window.'
              : 'Your quiz answers so far. Log sleep and Mirror sessions and the plan will adjust to what you actually do.'}
          {' '}Animal names are nicknames for where you sit on a spectrum, not diagnoses.
        </p>
      </div>
```

### 12. MODIFY `src/components/ProfileReveal.jsx` (nickname note)

Directly after the `<motion.p style={styles.description} …>{archetype.description}</motion.p>` element, add:

```jsx
        <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', maxWidth: '320px', margin: '8px auto 0', lineHeight: 1.5 }}>
          This name is a nickname. Circaday plans from the scores behind it, and from what you log over time.
        </p>
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Dashboard: the start helper shows once, matching the profile:
   - `initiation_difficulty` ≥ 7 shows "Hard to start?", and its button opens Momentum.
   - `perfectionism_worry` true shows the wins count or "Small counts."
   - Otherwise it shows "Anchor it", and the button opens Systems.
   - × hides it until tomorrow.
3. With `dread_score` ≥ 7, the "dull task" tip shows inside the helper.
4. With `social_jetlag` ≥ 90 and the current time within 2 hours after the wake hour, the ☀️ light cue shows. Test by temporarily setting `typical_wake_hour` in Supabase.
5. Deck: open a task. The "First tiny step…" field shows unless the start aid is if-then, and "Done enough looks like…" shows when `perfectionism_worry` is true.
6. Mirror with `distractibility_score` ≥ 7: the parking-lot field shows during a session. Parked items appear in Zones and Deck under Admin.
7. Mirror with `accountability` 'external' or 'body_double': the "Tell someone" button opens the share sheet on a phone, or copies the text on desktop.
8. Habits shows the new subtitle and "day N of building" per habit.
9. Profile shows "What your plan is based on". The reveal screen shows the nickname note.

EDGE CASES:
- If `toolConfig` hasn't loaded yet, every helper hides or falls back without crashing.
- Tone: with `demand_avoidance` ≥ 6, all new text uses the invitational wording.
- `habit.created_at` comes from Supabase. If it's missing (old data), "day N" shows day 1.

===== COPY TO HERE =====


---

## PROMPT 9 — Second review: real-world fixes + the last unused research results

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. A second review, after Prompts 0–8 were built, found the items below. Fix only these.

1. **`.env` is still tracked by git.** The `.gitignore` step was missed, and `.env` now holds the Supabase keys.
2. **The tool config never refreshes.** New sleep logs and Mirror sessions only change the plan after a full page reload. It should refresh whenever the user returns to the dashboard.
3. **The 35-question quiz loses all answers** if the app is closed or refreshed partway through. That is a real risk for the people this app is for. Progress should be saved and resumed.
4. **There is no password reset.**
5. **The energy deck asks "how's your energy?" every time** the dashboard opens, even a minute later. It should remember the answer for 2 hours.
6. **Two research results are scored but unused.** Time management means structuring, protecting and adapting your time (Aeon et al., 2021):
   - **Protect** (`tm_protect` ≤ 4): show a quick "protect this session" checklist before a Mirror session.
   - **Adapt** (`tm_adapt` ≤ 4): when the plan falls apart, offer a one-tap switch to pick-one (deck) mode instead of a timeline that no longer fits.
7. **`GuidedSession.jsx` is dead code.** It isn't imported anywhere and reads a quiz answer that no longer exists. Delete it.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- Supabase client: `src/lib/supabase.ts` (exports `supabase`). All table access stays in `src/lib/db.ts`.
- localStorage access is always wrapped in try/catch.
- CSS variables: --bg-base, --bg-elevated, --text-primary, --text-secondary, --text-muted, --border, --accent.

FILE SCOPE:
- MODIFY: `.gitignore`, `src/lib/supabase.ts`, `src/App.jsx`, `src/components/Auth.jsx`, `src/components/QuizFlow.jsx`, `src/components/home/DeckHome.jsx`, `src/lib/toolConfig.js`, `src/components/MirrorTab.jsx`
- NEW: `src/components/SetNewPassword.jsx`, `src/components/ProtectChecklist.jsx`
- DELETE: `src/components/GuidedSession.jsx` (first confirm `grep -rn "GuidedSession" src` only finds the file itself)
- DO NOT CHANGE: any other file.

### 1. Untrack `.env`

Append to `.gitignore`:

```
# Local environment variables (keys live in Vercel, not in git)
.env
.env.*
!.env.example
```

Then run `git rm --cached .env` BEFORE committing. The file stays on disk; git just stops tracking it. Make sure the commit for this prompt does NOT include the contents of `.env`.

### 2. Refresh the tool config on returning to the dashboard (`src/App.jsx`, MainApp)

- Change `const { config: toolConfig } = useToolConfig(profile)` to `const { config: toolConfig, refresh: refreshToolConfig } = useToolConfig(profile)`.
- Directly after it, add:

```javascript
  // Pick up new sleep logs / Mirror sessions whenever the dashboard is opened
  useEffect(() => {
    if (activeTab === 'dashboard') refreshToolConfig()
  }, [activeTab, refreshToolConfig])
```

- Fix the stale comment above `handleQuizComplete`: change "saves them to Appwrite" to "saves them to Supabase".

### 3. Save and resume quiz progress (`src/components/QuizFlow.jsx`)

Directly above `export default function QuizFlow`, add:

```javascript
const PROGRESS_KEY = 'circaday.quizProgress.v1'

// Returns { index, answers } from an unfinished quiz, or null
function readProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null')
    if (!p || !Array.isArray(p.answers)) return null
    const ids = new Set(questions.map((q) => q.id))
    const answers = p.answers.filter((a) => a && ids.has(a.questionId))
    const index = Math.min(Math.max(0, Number(p.index) || 0), questions.length - 1)
    return { index, answers }
  } catch {
    return null
  }
}

function writeProgress(index, answers) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ index, answers }))
  } catch {
    // ignore
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    // ignore
  }
}
```

Replace these two lines:

```javascript
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState([])
```

with:

```javascript
  const [saved] = useState(readProgress)
  const [currentIndex, setCurrentIndex] = useState(saved?.index ?? 0)
  const [answers, setAnswers] = useState(saved?.answers ?? [])
```

(`answersRef` is initialised from `answers` on the next line and stays as it is.)

Directly after the `answersRef` line, add:

```javascript
  useEffect(() => {
    if (!finishing) writeProgress(currentIndex, answers)
  }, [currentIndex, answers, finishing])
```

In `finish()`, directly after `setFinishing(true)`, add `clearProgress()`.

Under the progress bar, when `saved?.answers?.length > 0 && currentIndex === saved.index`, show one muted line: "Picking up where you left off." Use the existing `styles.subtext` with `textAlign: 'center'`.

### 4. Password reset

**`src/lib/supabase.ts`**: directly ABOVE the `createClient` call, add:

```typescript
// Read before the client consumes the URL hash: true when the user arrived from a password-reset email
export const isRecoveryLink =
  typeof window !== 'undefined' && window.location.hash.includes('type=recovery')
```

**NEW `src/components/SetNewPassword.jsx`**:

```jsx
import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function SetNewPassword({ onDone }) {
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setSaving(true)
    setError('')
    const { error: err } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (err) {
      setError(err.message || "Couldn't update the password")
      return
    }
    onDone()
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Choose a new password</h1>
      <input
        type="password"
        style={styles.input}
        placeholder="New password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }}
        autoFocus
      />
      {error && <p style={styles.error}>{error}</p>}
      <button style={{ ...styles.btn, opacity: saving ? 0.5 : 1 }} disabled={saving} onClick={save}>
        {saving ? 'Saving…' : 'Save password'}
      </button>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
    padding: '24px',
    backgroundColor: 'var(--bg-base)',
  },
  title: { fontFamily: "'Fraunces', serif", fontSize: '24px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 },
  input: {
    width: '100%',
    maxWidth: '300px',
    boxSizing: 'border-box',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
  },
  error: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#e57373', margin: 0 },
  btn: {
    width: '100%',
    maxWidth: '300px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    fontWeight: 500,
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
```

**`src/App.jsx`** (the default `App` component):
- Add imports: `import { supabase, isRecoveryLink } from './lib/supabase'` and `import SetNewPassword from './components/SetNewPassword'`.
- Add state: `const [recovering, setRecovering] = useState(isRecoveryLink)`.
- Add a backup listener next to the existing `useEffect(() => { checkSession() }, [])`:

```javascript
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
    })
    return () => subscription.unsubscribe()
  }, [])
```

- Directly after the `if (loading) { … }` return, and before `return (<Routes>`, add:

```jsx
  if (recovering) {
    return (
      <SetNewPassword
        onDone={() => {
          setRecovering(false)
          checkSession()
          navigate('/')
        }}
      />
    )
  }
```

**`src/components/Auth.jsx`**:
- Add a function inside the component:

```javascript
  async function handleForgotPassword() {
    if (!email || !isValidEmail(email)) {
      setValidationErrors({ email: 'Enter your email first', password: '' })
      return
    }
    setError('')
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/`,
    })
    if (resetError) setError(resetError.message || "Couldn't send the reset email")
    else setNotice('Check your email for a link to reset your password.')
  }
```

- Directly after the `{notice && …}` line, add (sign-in mode only):

```jsx
              {!isSignUp && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer', padding: 0, alignSelf: 'center' }}
                >
                  Forgot password?
                </button>
              )}
```

### 5. Energy deck remembers your answer for 2 hours (`src/components/home/DeckHome.jsx`)

Above the component, add:

```javascript
const ENERGY_KEY = 'circaday.energyCheck.v1'
const ENERGY_TTL_MS = 2 * 60 * 60 * 1000

function readRecentEnergy() {
  try {
    const v = JSON.parse(localStorage.getItem(ENERGY_KEY) || 'null')
    return v && Date.now() - v.at < ENERGY_TTL_MS ? v.value : null
  } catch {
    return null
  }
}

function saveEnergy(value) {
  try {
    localStorage.setItem(ENERGY_KEY, JSON.stringify({ value, at: Date.now() }))
  } catch {
    // ignore
  }
}
```

- Change `const [energy, setEnergy] = useState(askEnergyFirst ? null : 2)` to `const [energy, setEnergy] = useState(() => (askEnergyFirst ? readRecentEnergy() : 2))`.
- Add `function pickEnergy(value) { saveEnergy(value); setEnergy(value) }` inside the component.
- Replace every `onClick={() => setEnergy(lvl.id)}` with `onClick={() => pickEnergy(lvl.id)}`. There are two: the energy check screen and the energy chips.

### 6. Protect and adapt helpers

**`src/lib/toolConfig.js`**: in the returned object, directly after `lowerAversion: …,`, add:

```javascript
    protectChecklist: num(p.tm_protect, 10) <= 4,
    adaptHelp: num(p.tm_adapt, 10) <= 4,
```

**NEW `src/components/ProtectChecklist.jsx`**:

```jsx
import { useState } from 'react'

const ITEMS = [
  'Phone on Do Not Disturb',
  'Extra tabs and apps closed',
  'Water within reach',
]

// Optional prep before a focus session. It never blocks starting.
export default function ProtectChecklist() {
  const [checked, setChecked] = useState([])

  return (
    <div style={styles.card}>
      <p style={styles.title}>Protect this session</p>
      {ITEMS.map((item) => {
        const on = checked.includes(item)
        return (
          <button
            key={item}
            style={styles.row}
            onClick={() => setChecked((c) => (on ? c.filter((x) => x !== item) : [...c, item]))}
          >
            <span style={{ ...styles.box, ...(on ? styles.boxOn : {}) }}>{on ? '✓' : ''}</span>
            <span style={{ ...styles.label, ...(on ? styles.labelOn : {}) }}>{item}</span>
          </button>
        )
      })}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '320px',
    boxSizing: 'border-box',
    padding: '12px 14px',
    marginBottom: '16px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  title: { fontFamily: "'Inter', sans-serif", fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '0 0 6px 0' },
  row: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer', textAlign: 'left' },
  box: { width: '20px', height: '20px', borderRadius: '6px', border: '1.5px solid var(--border)', color: '#fff', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  boxOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' },
  label: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  labelOn: { color: 'var(--text-muted)' },
}
```

**`src/components/MirrorTab.jsx`**:
- Add `import ProtectChecklist from './ProtectChecklist'`.
- In log mode, directly ABOVE the `{/* Start button */}` comment, add `{toolConfig?.protectChecklist && <ProtectChecklist />}`.

**`src/App.jsx`** (Dashboard, timeline view): directly after the Start Guided Session `<button>` (inside the same `<div>`), add:

```jsx
              {toolConfig?.adaptHelp && (
                <button
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer' }}
                  onClick={() => handleLayoutChange('deck')}
                >
                  {tone === 'invitational' ? 'Plan stopped fitting? You could switch to pick-one mode.' : 'Plan fell apart? Switch to pick-one mode.'}
                </button>
              )}
```

### 7. Delete dead code

Run `git rm src/components/GuidedSession.jsx` after confirming nothing imports it.

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. `git ls-files | grep -x .env` prints nothing, and `.env` still exists on disk. `git show --stat HEAD` does not list `.env` as added.
3. Log a Mirror session, switch to another tab and back to Dash. If the peak changed, the dashboard shows it without a reload.
4. Quiz: answer 5 questions, reload the page, and you land back on question 6 with "Picking up where you left off." Finish the quiz, then start a retake: it begins at question 1.
5. Sign in screen: "Forgot password?" with an empty email shows "Enter your email first". With a real email it shows the check-your-email notice. The emailed link opens "Choose a new password". After saving, you land in the app and can sign in with the new password.
6. Energy deck: pick an energy level, switch tabs and come back. It doesn't ask again. Change the saved `at` time in localStorage to 3 hours ago and reload: it asks again.
7. With `tm_protect` 2 in Supabase, Mirror log mode shows the "Protect this session" checklist, and Start still works without ticking anything.
8. With `tm_adapt` 2, the timeline view shows "Plan fell apart? Switch to pick-one mode", and tapping it switches the layout to Deck.
9. `grep -rn "GuidedSession" src` returns nothing.

EDGE CASES:
- If the questions change in a future version, saved answers for removed question ids are dropped automatically.
- A password-reset link opened in a different browser still works. Supabase signs the user in from the link, and the recovery screen appears.
- If `onAuthStateChange` fires `PASSWORD_RECOVERY` after the first render, the listener catches it too.

===== COPY TO HERE =====


---

## PROMPT 10 — Calmer dashboard for sensory-sensitive users + environment carry-over

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. Run this after Prompt 9.

Two gaps came up when checking that every profile type is served well:

1. **Sensory-sensitive users (`toolConfig.sensory === 'low_stim'`) can get four or five stacked cards** on the dashboard: layout switcher, countdown, light cue, start helper, and the layout itself. Reduced motion alone isn't enough. For these users:
   - The layout switcher collapses to a small "Change layout" link.
   - Only ONE helper card shows at a time, in this priority: next commitment, then light cue, then start helper.
2. **The quiz asks which environment you work best in** (`environment_pref`, same ids as Mirror's environments: silent / ambient_music / content_audio / noisy / variable), but the Mirror log form always starts blank. Pre-fill it, so the Mirror's environment insight compares what you believe with what you log.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No new npm packages.

FILE SCOPE:
- REPLACE ENTIRELY: `src/components/home/LightCue.jsx` (full contents below)
- MODIFY: `src/components/home/NextCommitment.jsx` (export one helper), `src/lib/toolConfig.js`, `src/App.jsx` (Dashboard only), `src/components/MirrorTab.jsx`
- DO NOT CHANGE: any other file.

### 1. REPLACE `src/components/home/LightCue.jsx`

```jsx
import { useState, useEffect } from 'react'

// 'morning' in the first 2 hours after waking, 'evening' 14–16 h after waking, otherwise null
export function getLightCueKind(wakeHour, hour = new Date().getHours()) {
  if (!Number.isInteger(wakeHour)) return null
  const sinceWake = (hour - wakeHour + 24) % 24
  if (sinceWake < 2) return 'morning'
  if (sinceWake >= 14 && sinceWake < 16) return 'evening'
  return null
}

// Shown only when toolConfig.lightCues is true (high social jetlag)
export default function LightCue({ wakeHour, tone = 'direct' }) {
  const [hour, setHour] = useState(() => new Date().getHours())

  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000)
    return () => clearInterval(id)
  }, [])

  const kind = getLightCueKind(wakeHour, hour)
  if (!kind) return null
  const inviting = tone === 'invitational'

  const text = kind === 'morning'
    ? (inviting
      ? 'Morning light could help: time outside or by a bright window soon after waking nudges a late body clock earlier.'
      : 'Get bright light now: go outside or sit by a bright window. Morning light nudges a late body clock earlier.')
    : (inviting
      ? 'Evening: dimmer lights and screens could make tomorrow morning easier.'
      : 'Dim the lights and screens now. Bright evening light pushes your body clock later.')

  return (
    <div style={styles.card}>
      <span style={styles.icon}>{kind === 'morning' ? '☀️' : '🌙'}</span>
      <span style={styles.text}>{text}</span>
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    padding: '10px 14px',
    marginBottom: '16px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  icon: { fontSize: '18px' },
  text: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 },
}
```

### 2. MODIFY `src/components/home/NextCommitment.jsx`

Add this exported helper above the component. It returns whether the card would currently render anything:

```javascript
export function hasVisibleCommitment(fixedBlocks = [], mode = 'normal', date = new Date()) {
  if (mode === 'normal' || !fixedBlocks.length) return false
  const next = nextFixedBlock(fixedBlocks, date)
  if (!next) return false
  if (next.inside || mode === 'runway') return true
  return next.minutesUntil <= 90
}
```

(`nextFixedBlock` is already imported in this file from `../../lib/focusModes`.)

### 3. MODIFY `src/lib/toolConfig.js`

In the returned object, directly after `sensory: …,`, add:

```javascript
    environmentPref: p.environment_pref ?? null,
```

### 4. MODIFY `src/App.jsx` (Dashboard)

- Change the LightCue import to `import LightCue, { getLightCueKind } from './components/home/LightCue'`.
- Change the NextCommitment import to `import NextCommitment, { hasVisibleCommitment } from './components/home/NextCommitment'`.
- Inside `Dashboard`, after `const tone = …`, add:

```javascript
  const lowStim = toolConfig?.sensory === 'low_stim'
  const [showLayoutPicker, setShowLayoutPicker] = useState(false)
  const lightWakeHour = toolConfig?.wakeHour ?? schedule.find((b) => b.label === 'Warm-up')?.startHour
  const commitmentVisible = hasVisibleCommitment(toolConfig?.fixedBlocks ?? [], toolConfig?.interruptionMode)
  const lightVisible = !!toolConfig?.lightCues && !!getLightCueKind(lightWakeHour)
  // Sensory-sensitive users get one helper card at a time
  const showCommitment = commitmentVisible
  const showLight = lightVisible && !(lowStim && showCommitment)
  const showStartHelper = !(lowStim && (showCommitment || showLight))
```

- Replace the `<LayoutSwitcher … />` element with:

```jsx
      {lowStim && !showLayoutPicker ? (
        <button
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', cursor: 'pointer', marginBottom: '16px' }}
          onClick={() => setShowLayoutPicker(true)}
        >
          Change layout
        </button>
      ) : (
        <LayoutSwitcher value={layoutOverride} autoValue={autoSurface} onChange={handleLayoutChange} />
      )}
```

- Wrap the existing `<NextCommitment … />` in `{showCommitment && ( … )}`.
- Replace the condition `{toolConfig?.lightCues && (` around `<LightCue` with `{showLight && (`, and pass `wakeHour={lightWakeHour}`.
- Wrap the existing `<StartHelper … />` in `{showStartHelper && ( … )}`.

### 5. MODIFY `src/components/MirrorTab.jsx`

In `handleStart`, directly after `setActiveSession({ startTime: new Date() })`, add:

```javascript
    if (toolConfig?.environmentPref) {
      setFormData((f) => ({ ...f, environment: f.environment || toolConfig.environmentPref }))
    }
```

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Profile with `sensory_sensitivity` 8, a fixed block starting within 90 minutes and `interruption_style` 'time_blindness': the dashboard shows "Change layout" (tapping it reveals the switcher) and only the COMING UP card. No light cue, no start helper.
3. The same profile with no fixed blocks, `social_jetlag` 200, within 2 hours of the wake hour: only the light cue shows.
4. The same profile outside the light windows: only the start helper shows.
5. A profile with `sensory_sensitivity` 3: everything shows as before.
6. With `environment_pref` 'content_audio', starting a Mirror session and stopping it shows the log form with "Content" already selected, and it can still be changed.

EDGE CASES:
- `getLightCueKind` with a null wake hour returns null, so nothing shows and nothing crashes.
- The Momentum button always shows. It is the main action, not a helper card.

===== COPY TO HERE =====


---

## PROMPT 11 — Ethereal iridescent glass UI

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. All features are built. This task restyles the whole app into an **ethereal, iridescent glassmorphism** look. It must not change any behaviour.

DESIGN DIRECTION (from the owner's stated taste):
- **Iridescent glass, not Apple's frosted grey.** Glass panels tinted by a soft, slowly shifting aurora of violet, teal, rose and a little gold behind them, with a faint rainbow sheen on the edges.
- **Compartments, not rectangle-on-rectangle.** Rounded pieces with slightly unusual corner shapes that look like they fit together, each doing one job.
- **Elements that pop out and recede.** Interactive glass lifts a little (brighter edge, deeper shadow) on hover and press, and settles back.
- **Calm by default.** Ambient motion is slow (40–60 s loops). It stops completely with `prefers-reduced-motion`, and for sensory-sensitive users (`toolConfig.sensory === 'low_stim'`), who also get less blur and lower saturation.
- **Readable.** Body text must keep at least 4.5:1 contrast against the glass. Muted text gets lighter because glass is lighter than the old flat background.

HOW IT WORKS:
Almost every component already styles itself through CSS variables (`--bg-elevated` 47×, `--bg-surface` 10×, `--bg-base` 12×, `--border` 85×, `--accent` 94×). So most of the restyle is:
1. new token values in `global.css`
2. global CSS rules that give any element whose inline style uses `var(--bg-elevated)` / `var(--bg-surface)` the glass treatment (an attribute selector on the inline `style`)
3. a fixed aurora backdrop component
4. a few targeted per-component shape and layout tweaks

TECH STACK RULES:
- React 18 + Vite, plain JSX. Components keep inline JS style objects. Global rules go in `src/styles/global.css`, which is already imported in `main.jsx`. No Tailwind, no new npm packages.
- Do not change any component's logic, props, state or copy.

FILE SCOPE:
- MODIFY: `src/styles/global.css` (tokens + global glass rules, full replacement of the `:root` block plus the additions below)
- NEW: `src/components/AuroraBackdrop.jsx`
- MODIFY: `src/App.jsx` (render the backdrop; set the sensory data attribute)
- MODIFY (style objects only): `src/components/BottomNav.jsx`, `src/components/home/DeckHome.jsx`, `src/components/home/ZonesHome.jsx`, `src/components/home/StartHelper.jsx`, `src/components/PhaseCard.jsx`
- DO NOT CHANGE: anything else.

### 1. `src/styles/global.css`

Replace the `:root { … }` block with:

```css
:root {
  /* canvas behind everything (the aurora sits on top of this) */
  --bg-canvas: #06060c;
  /* full-screen panels: lightly tinted so the aurora shows through */
  --bg-base: rgba(10, 10, 20, 0.35);
  /* glass layers */
  --bg-surface: rgba(255, 255, 255, 0.045);
  --bg-elevated: rgba(255, 255, 255, 0.07);
  --border: rgba(255, 255, 255, 0.12);
  --text-primary: #f1f0fa;
  --text-secondary: #b4b2cc;
  --text-muted: #8c8aa6;
  --accent: #9d8cf0;
  --accent-soft: rgba(157, 140, 240, 0.16);

  --glass-blur: 18px;
  --glass-saturate: 160%;
  --glass-shadow: 0 10px 32px -12px rgba(0, 0, 0, 0.55);
  --glass-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  --glass-sheen: inset 0 0 0 1px rgba(190, 170, 255, 0.05), 0 0 28px -14px rgba(120, 210, 255, 0.45);
  --iridescent: linear-gradient(120deg, #a78bfa 0%, #7dd3fc 35%, #f9a8d4 65%, #fcd34d 100%);
}

:root[data-stim="low"] {
  --glass-blur: 10px;
  --glass-saturate: 115%;
  --glass-sheen: inset 0 0 0 1px rgba(190, 170, 255, 0.04);
}
```

Change the `html, body` rule's `background-color: var(--bg-base);` to `background-color: var(--bg-canvas);`.

Append these rules at the end of the file:

```css
/* ── Glass treatment for every panel that uses the glass tokens ───────── */
[style*="var(--bg-elevated)"],
[style*="var(--bg-surface)"] {
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--glass-highlight), var(--glass-sheen), var(--glass-shadow);
  transition: transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease;
}

/* Inputs stay glass but flat (no drop shadow) */
input[style*="var(--bg-elevated)"],
textarea[style*="var(--bg-elevated)"],
select[style*="var(--bg-elevated)"],
input[style*="var(--bg-base)"],
textarea[style*="var(--bg-base)"],
select[style*="var(--bg-base)"] {
  box-shadow: var(--glass-highlight);
}

/* Pop out on hover / focus, recede on press */
button[style*="var(--bg-elevated)"]:hover,
button[style*="var(--bg-elevated)"]:focus-visible {
  transform: translateY(-2px);
  box-shadow: var(--glass-highlight), 0 0 0 1px rgba(200, 185, 255, 0.18), 0 0 32px -10px rgba(125, 211, 252, 0.55), 0 16px 36px -14px rgba(0, 0, 0, 0.6);
}
button[style*="var(--bg-elevated)"]:active {
  transform: translateY(0) scale(0.985);
}

/* Primary buttons get the iridescent fill */
button[style*="background-color: var(--accent)"] {
  background-image: var(--iridescent);
  background-size: 200% 200%;
  color: #120f24 !important;
  box-shadow: 0 8px 28px -10px rgba(167, 139, 250, 0.65);
  animation: iri-shift 14s ease-in-out infinite;
}

@keyframes iri-shift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

/* Inputs: soft glowing focus */
input:focus, textarea:focus, select:focus {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px var(--accent-soft), var(--glass-highlight);
}

/* Calm modes: no ambient motion */
:root[data-stim="low"] button[style*="background-color: var(--accent)"] { animation: none; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

(The existing `input:focus, textarea:focus` rule near the top can be deleted, since the new one replaces it.)

### 2. NEW `src/components/AuroraBackdrop.jsx`

```jsx
// Fixed, non-interactive aurora behind the whole app. Pure CSS animation; paused for reduced motion / low-stim.
const BLOBS = [
  { color: 'rgba(167, 139, 250, 0.40)', size: 520, top: '-12%', left: '-18%', dur: 52 },
  { color: 'rgba(125, 211, 252, 0.28)', size: 460, top: '28%', left: '55%', dur: 61 },
  { color: 'rgba(249, 168, 212, 0.26)', size: 420, top: '68%', left: '-10%', dur: 47 },
  { color: 'rgba(252, 211, 77, 0.14)', size: 360, top: '82%', left: '62%', dur: 58 },
]

export default function AuroraBackdrop() {
  return (
    <div aria-hidden="true" style={styles.wrap}>
      <style>{`
        @keyframes aurora-drift {
          0%   { transform: translate3d(0, 0, 0) scale(1); }
          33%  { transform: translate3d(6vw, -4vh, 0) scale(1.08); }
          66%  { transform: translate3d(-5vw, 5vh, 0) scale(0.95); }
          100% { transform: translate3d(0, 0, 0) scale(1); }
        }
        :root[data-stim="low"] .aurora-blob { animation: none !important; opacity: 0.6; }
      `}</style>
      {BLOBS.map((b, i) => (
        <div
          key={i}
          className="aurora-blob"
          style={{
            position: 'absolute',
            top: b.top,
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            borderRadius: '50%',
            background: `radial-gradient(circle at 50% 50%, ${b.color} 0%, transparent 68%)`,
            filter: 'blur(40px)',
            animation: `aurora-drift ${b.dur}s ease-in-out ${i * -9}s infinite`,
          }}
        />
      ))}
      <div style={styles.grain} />
    </div>
  )
}

const styles = {
  wrap: {
    position: 'fixed',
    inset: 0,
    zIndex: -1,
    overflow: 'hidden',
    pointerEvents: 'none',
    backgroundColor: 'var(--bg-canvas)',
  },
  // very faint vignette so the edges stay dark and text stays readable
  grain: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(ellipse at 50% 40%, transparent 0%, rgba(6, 6, 12, 0.55) 80%)',
  },
}
```

### 3. MODIFY `src/App.jsx`

- Add `import AuroraBackdrop from './components/AuroraBackdrop'`.
- In the default `App` component, render `<AuroraBackdrop />` once so it shows on EVERY screen (auth, quiz, reveal, main app, password reset). Wrap the existing returns in a fragment, e.g. `return (<><AuroraBackdrop /><Routes>…</Routes></>)`. Do the same for the loading return and the `recovering` return.
- In `MainApp`, add:

```javascript
  // Sensory-sensitive users: calmer glass + no ambient motion (read by global.css)
  useEffect(() => {
    const low = toolConfig?.sensory === 'low_stim'
    if (low) document.documentElement.dataset.stim = 'low'
    else delete document.documentElement.dataset.stim
  }, [toolConfig?.sensory])
```

### 4. Per-component shape tweaks (style objects only)

**`BottomNav.jsx`**: make it a floating glass pill. Replace `styles.nav` with:

```javascript
  nav: {
    position: 'fixed',
    bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'calc(100% - 24px)',
    maxWidth: '460px',
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: '64px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: '24px',
    zIndex: 50,
  },
```

Also change `styles.activeIndicator` to `top: '4px'`, `width: '18px'`, `height: '3px'`, `borderRadius: '2px'`, and `background: 'var(--iridescent)'` instead of `backgroundColor`.

**Compartment corners.** Each piece gets its own corner signature, so the pieces read as fitted compartments rather than identical boxes:
- `home/DeckHome.jsx` → `styles.card.borderRadius = '22px 22px 22px 8px'`; `styles.activeCard.borderRadius = '26px 26px 10px 26px'`; `styles.energyBtn.borderRadius = '20px 20px 20px 6px'`.
- `home/ZonesHome.jsx` → `styles.zone.borderRadius = '22px 8px 22px 8px'`; `styles.nowCard.borderRadius = '8px 22px 22px 8px'`.
- `home/StartHelper.jsx` → `styles.card.borderRadius = '22px 22px 6px 22px'`.
- `PhaseCard.jsx` → change its card's border radius to `'24px 24px 24px 8px'`. If the card uses a solid background color, switch it to `'var(--bg-elevated)'` so it becomes glass.

The bottom page padding in App (`mainContent.paddingBottom: '80px'`) should become `'100px'` so content clears the floating nav.

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. Every screen (sign in, quiz, reveal, dashboard in all 4 layouts, Mirror, Plan, Habits, Systems, Profile, password reset) shows the soft moving aurora behind frosted, slightly iridescent glass panels.
3. **Fixed-position check:** an element with `backdrop-filter` breaks `position: fixed` children inside it. Open Mirror's log sheet, Momentum, the Systems add button and the bottom nav. Each must still be pinned to the screen, not scrolling with content. If one isn't, find its ancestor that matches the glass selector and give that ancestor `backgroundColor: 'transparent'` (or move the fixed element outside it). Report what you changed.
4. Primary buttons (Add, Done, Start, etc.) show the iridescent gradient with dark readable text.
5. Hovering any glass button lifts it slightly with a brighter edge, and pressing settles it back.
6. **Contrast:** using browser DevTools' contrast checker, body text (`--text-secondary` on glass over the brightest aurora area) is at least 4.5:1. If not, raise `--text-secondary` / `--text-muted` lightness until it passes, and note the values.
7. OS "reduce motion" on: the aurora and gradients are still. A profile with `sensory_sensitivity` 8: the aurora is still and dimmer, with less blur.
8. The page still scrolls smoothly on a phone (no jank). If the blur is heavy on older phones, lower `--glass-blur` to 14px.

EDGE CASES:
- Safari needs the `-webkit-backdrop-filter` prefix (included).
- If a component sets its own inline `boxShadow`, it keeps it (inline wins). That's fine.
- No behaviour changes: if something looks like it needs a logic change to fit the design, leave it and report it instead.

===== COPY TO HERE =====


---

## PROMPT 12 — Glass polish: readable hint text + no sticky hover on phones

===== COPY FROM HERE =====

I'm working on Circaday, a React + Supabase PWA for neurodivergent users. Prompt 11 added the iridescent glass UI. A review found two small problems. Fix only these, and only in `src/styles/global.css`.

1. **`--text-muted` is about 3.3–4.2:1 over glass.** It's used for real information, not just decoration: section labels, hints, the energy chip label, start-helper tips, empty states. Raise it so it reaches at least 4.5:1 on a single glass layer over the brightest part of the aurora, while staying visibly dimmer than `--text-secondary` (`#c2c0d8`). Start with `#b3b1cb`. Check it with DevTools' contrast checker. If it still falls short, step it lighter until it passes, and note the final value in the commit message.
2. **The hover lift sticks on touchscreens.** After tapping a glass button on a phone, it stays lifted because mobile browsers keep `:hover` until you tap elsewhere. Wrap ONLY the `:hover` rule in a hover-capable media query. Keep `:focus-visible` (for keyboards) and `:active` (the press) working everywhere:

```css
@media (hover: hover) and (pointer: fine) {
  button[style*="var(--bg-elevated)"]:hover {
    transform: translateY(-2px);
    box-shadow: var(--glass-highlight), 0 0 0 1px rgba(200, 185, 255, 0.18), 0 0 32px -10px rgba(125, 211, 252, 0.55), 0 16px 36px -14px rgba(0, 0, 0, 0.6);
  }
}
button[style*="var(--bg-elevated)"]:focus-visible {
  transform: translateY(-2px);
  box-shadow: var(--glass-highlight), 0 0 0 1px rgba(200, 185, 255, 0.18), 0 0 32px -10px rgba(125, 211, 252, 0.55), 0 16px 36px -14px rgba(0, 0, 0, 0.6);
}
```

(These replace the combined `:hover, :focus-visible` rule from Prompt 11. Leave the `:active` rule as it is.)

FILE SCOPE: MODIFY `src/styles/global.css` only. DO NOT CHANGE anything else.

VERIFICATION CHECKLIST:
1. `npm run build` passes.
2. `--text-muted` measures at least 4.5:1 on glass over the brightest aurora spot, and still looks dimmer than secondary text.
3. On a phone (or DevTools device mode with touch), tapping a glass button presses and releases without staying lifted. With a mouse, hover still lifts it. Keyboard Tab focus still lifts it.

===== COPY TO HERE =====

---

## Still to do later

- Moving Deep Focus to the largest free window when a fixed block covers it.
- Optional cloud sync for the today list (it's per-device for now).
- Deleting the unused `GuidedSession.jsx` once nothing references it.
