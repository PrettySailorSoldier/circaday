# Circaday — Adaptive Tools: Antigravity Prompts

Written 2026-12-13, from the assessment review on the Circaday notes page in Notion.

## What these prompts do (the "why")

Right now the quiz scores 11 things, but only one of them (chronotype) changes how the app works. It picks one of 4 fixed clock schedules. Everything else is only text on the reveal screen.

These prompts change the model from **profile → schedule** to **profile + logged data → tool configuration**. The quiz result, your sleep logs and your Mirror sessions together decide:

- which home screen you get: Timeline, Zones, Deck or Energy deck
- when your day starts (it's built from your wake time)
- which helpers are switched on: start aids, hyperfocus brakes, break mode, countdowns, tone, reduced motion

## How to run them

1. Do **Step 0 (Appwrite)** first. If you skip it, saves fail with "Unknown attribute".
2. Run the prompts **one at a time, in order**. Each one is a standalone Antigravity session. Copy everything between `===== COPY FROM HERE =====` and `===== COPY TO HERE =====`.
3. After each prompt, run `npm run build`. It must pass before you start the next prompt. Then open the app (`npm run dev`) and click through that prompt's verification checklist.

| # | Prompt | Changes |
|---|---|---|
| 0 | Appwrite setup (you, by hand) | New profile fields, one work-session field, permissions check |
| 1 | Data fixes | Chronotype math, profile saving, sleep calibration bugs |
| 2 | Quiz v3 | New questions (sleep times, start/focus drivers, planning), new scoring |
| 3 | Tool config + schedule engine | Profile + data → config; schedule built from wake time |
| 4 | Home layouts | Timeline / Zones / Deck / Energy deck + today list |
| 5 | Profile tools | Fixed-blocks editor, if-then rule builder, reduced motion |
| 6 | Focus modules | Hyperfocus brakes, break A/B test, countdowns, layout rotation, ASRS link |

---

## Step 0 — Appwrite (you do this by hand)

### Walkthrough

1. **Open the console.** Go to the Appwrite console for this project. It's the server in `VITE_APPWRITE_ENDPOINT` in your `.env`, usually cloud.appwrite.io. Sign in and open the Circaday project.
2. **Open the profiles collection.** In the left sidebar, click **Databases**, then your database. Open the collection whose ID matches `VITE_APPWRITE_COLLECTION_PROFILES` in your `.env`, which is probably named "profiles". (Newer consoles call collections **Tables** and attributes **Columns**. It's the same thing.)
3. **Check what's already there.** Open the **Attributes** (or **Columns**) tab. Compare it with the "Should already exist" table below, and note anything missing.
4. **Check the `quiz_answers` size.** Click it and look at its size. If it's under 5000, raise it to 5000 if the console lets you edit it. If it won't let you, stop and ask Claude (we'll store answers differently).
5. **Add each missing and new attribute, one at a time.**
   - Click **Create attribute** (or **Create column**) and pick the type from the table: String, Integer, Float or Boolean.
   - Type the **Key** exactly as written. The app breaks on typos.
   - For String, enter the **Size**. For Integer and Float, enter the **Min** and **Max**.
   - Leave **Required** off and leave **Default** empty. Don't tick **Array**. Click **Create**.
   - Wait until its status says **available** before adding the next one. This takes a few seconds.
6. **Add `break_mode` to work sessions.** Go back to your database and open the collection matching `VITE_APPWRITE_COLLECTION_WORK_SESSIONS`. Add `break_mode`: String, size 10, not required.
7. **Check permissions.** Back in the profiles collection, open **Settings** and scroll to **Permissions**. Make sure the **Users** role has **Create** ticked. If it's missing, add it and leave the other boxes as they are. Make sure **Document security** (or **Row security**) is **on**. Click **Update** if you changed anything.
8. **Double-check.** Go back to Attributes / Columns and confirm every key in both tables shows **available**. Then run Prompt 1.

### Reference list

### `profiles` collection — all attributes optional (Required = off, no default)

**Should already exist** from the earlier ASSESSMENT_SCHEMA. Check for each one and add any that are missing:

| Key | Type | Size / Range |
|---|---|---|
| archetype_id | String | 64 |
| quiz_answers | String | **at least 5000** (see the note below) |
| chronotype_score | Integer | 0–100 |
| productivity_style | String | 30 |
| procrastination_type | String | 30 |
| habit_tendency | String | 20 |
| social_jetlag | Integer | 0–300 |
| demand_avoidance | Integer | 0–10 |
| initiation_difficulty | Integer | 0–10 |
| hyperfocus_tendency | Integer | 0–10 |
| sensory_sensitivity | Integer | 0–10 |
| structure_preference | String | 20 |

**New:**

| Key | Type | Size / Range |
|---|---|---|
| chronotype_key | String | 10 |
| irregular_sleep | Boolean | — |
| msf_sc | Float | 0–24 |
| typical_wake_hour | Integer | 0–23 |
| sleep_confidence | String | 20 |
| interruption_style | String | 30 |
| pressure_response | String | 30 |
| demand_response | String | 30 |
| system_pattern | String | 30 |
| environment_pref | String | 30 |
| interest_driven | Boolean | — |
| perfectionism_worry | Boolean | — |
| dread_score | Integer | 0–10 |
| confidence_score | Integer | 0–10 |
| distractibility_score | Integer | 0–10 |
| tm_structure | Integer | 0–10 |
| tm_protect | Integer | 0–10 |
| tm_adapt | Integer | 0–10 |
| follow_through | Integer | 0–10 |
| accountability | String | 20 |
| fixed_blocks | String | 2000 |
| assessment_version | Integer | 1–10 |

### `work_sessions` collection

| Key | Type | Size |
|---|---|---|
| break_mode | String | 10 |

### Permissions check (`profiles`)

The **Users** role needs **Create** permission, and Document security needs to be **on**. Prompt 1 makes the app create your profile document if it doesn't exist yet, and that only works with these settings.

---

## PROMPT 1 — Data fixes (chronotype math, profile saving, sleep calibration)

===== COPY FROM HERE =====

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. It builds a daily rhythm from a quiz plus logged sleep and work sessions. This task fixes data bugs found in a code review. It is the foundation for later changes, so it must not change any UI layout.

TECH STACK RULES:
- React 18 + Vite. Components are plain JSX. `src/lib/db.ts` and `src/lib/appwrite.ts` are loosely typed TypeScript (there is no type-check step, only `npm run build`).
- Appwrite backend. All database calls live in `src/lib/db.ts`.
- Framer Motion, React Router 6.
- Inline JS style objects only. No CSS files, no Tailwind, no CSS modules.
- Do NOT add npm packages.

BUGS BEING FIXED:
1. `calculateChronotype` in `db.ts` gives the latest sleepers the label "dolphin". Dolphin describes a sleep problem, not a timing. It also counts free days where an alarm was used, never applies the sleep correction its `msfsc` name implies, and doesn't report social jetlag, irregular sleep or typical wake time.
2. `updateProfileDimensions` only calls `updateDocument`, and `createProfile` is never called anywhere. So a brand-new user's profile document is never created, the dimensional scores fail to save, and on reload the user is sent back to the quiz. It also never saves `chronotype_key` or `quiz_answers`.
3. `handleChronotypeUpdate` in `App.jsx` writes `archetype_id: 'wolf'`. That is not a valid archetype key (valid keys look like `wandering_wolf`), so after sleep calibration the archetype and its schedule disappear.
4. `SleepTracker.jsx` compares the archetype id (`wandering_wolf`) to the chronotype key (`wolf`), so it always says "your chronotype changed". It also only sends the chronotype string up, not the rest of the result.

FILE SCOPE:
- NEW: `src/lib/chronotype.js` (full contents below)
- MODIFY: `src/lib/db.ts`. Replace ONLY `calculateChronotype` and `updateProfileDimensions`, and add one import line.
- MODIFY: `src/App.jsx`. Change ONLY `handleQuizComplete` (one line) and `handleChronotypeUpdate`.
- MODIFY: `src/components/SleepTracker.jsx`. Two small edits, shown below.
- DO NOT CHANGE: any other file. In particular, do not touch `GuidedSession.jsx`. It is not imported anywhere and is out of scope.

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

Add this import directly under the existing `import { databases, account, DB, COL, ID_GEN, Query } from './appwrite'` line:

```typescript
import { sleepWindow, sleepCorrectedMSF, chronotypeFromMSF, toClockHours, toDecimalHour, mean, stdDev } from './chronotype'
```

Replace the whole existing `calculateChronotype` function (from its `// Pure function` comment through its closing brace) with:

```typescript
// Pure function — no Appwrite calls, safe to use client-side too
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

Replace the whole existing `updateProfileDimensions` function with:

```typescript
const PROFILE_FIELDS = [
  'archetype_id', 'quiz_answers', 'assessment_version',
  'chronotype_score', 'chronotype_key', 'msf_sc', 'social_jetlag', 'irregular_sleep',
  'typical_wake_hour', 'sleep_confidence',
  'productivity_style', 'interruption_style', 'pressure_response', 'structure_preference',
  'procrastination_type', 'interest_driven', 'perfectionism_worry', 'demand_avoidance',
  'initiation_difficulty', 'dread_score', 'confidence_score', 'distractibility_score',
  'tm_structure', 'tm_protect', 'tm_adapt', 'follow_through', 'accountability',
  'habit_tendency', 'demand_response', 'system_pattern',
  'hyperfocus_tendency', 'sensory_sensitivity', 'environment_pref',
  'fixed_blocks',
]

// Upsert: updates the profile document, or creates it (document id = user id) if it doesn't exist yet
export async function updateProfileDimensions(userId: string, scores: Record<string, unknown>) {
  const payload: Record<string, unknown> = {}
  for (const key of PROFILE_FIELDS) {
    if (scores[key] !== undefined) payload[key] = scores[key]
  }
  try {
    const data = await databases.updateDocument(DB, COL.profiles, userId, payload)
    return { data, error: null }
  } catch (error: any) {
    if (error?.code === 404) {
      try {
        const data = await databases.createDocument(DB, COL.profiles, userId, payload)
        return { data, error: null }
      } catch (createError) {
        console.error('Error creating profile with dimensions:', createError)
        return { data: null, error: createError }
      }
    }
    console.error('Error updating profile dimensions:', error)
    return { data: null, error }
  }
}
```

### 3. MODIFY `src/App.jsx`

In `handleQuizComplete` (inside `export default function App`), change:

```javascript
        await updateProfileDimensions(session.user.id, scores)
```

to:

```javascript
        await updateProfileDimensions(session.user.id, { ...scores, quiz_answers: JSON.stringify(rawAnswers) })
```

In `MainApp`, replace the whole `handleChronotypeUpdate` function with:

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
      const currentId = profile.archetype_id ?? ''
      const cut = currentId.lastIndexOf('_')
      const modifier = cut > 0 ? currentId.slice(0, cut) : 'deep_diving'
      updates.chronotype_key = result.chronotype
      updates.archetype_id = `${modifier}_${result.chronotype}`
    }

    if (Object.keys(updates).length === 0) return
    const { error } = await updateProfile(profile.$id, updates)
    if (error) console.error('Failed to update chronotype:', error)
  }
```

### 4. MODIFY `src/components/SleepTracker.jsx`

Edit A. In `handleSave`, replace this block:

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

Edit B. In the "STATE 4: Calibration complete" block, replace:

```javascript
    const changed = currentArchetypeId && currentArchetypeId !== chronotypeResult.chronotype
```

with:

```javascript
    const currentKey = currentArchetypeId ? currentArchetypeId.split('_').pop() : null
    const changed = currentKey && currentKey !== chronotypeResult.chronotype
```

Leave the `dolphin` entry in `CHRONOTYPE_LABELS` as it is. Older profiles may still have it.

VERIFICATION CHECKLIST:
1. `npm run build` passes with no errors.
2. `grep -rn "updateProfileDimensions(session.user.id, scores)" src` returns nothing.
3. Quick math check: temporarily add `console.log` calls (and remove them after) confirming that in `chronotype.js`, `chronotypeFromMSF(26)` = 'lion', `chronotypeFromMSF(28)` = 'bear', `chronotypeFromMSF(30)` = 'wolf', `sleepWindow('23:00','07:00')` = `{ durationH: 8, midUnwrapped: 27 }`, and `sleepWindow('01:00','09:00')` gives midUnwrapped 29.
4. Sign up as a brand-new test user and finish the quiz. A document with id = that user's id now exists in the Appwrite `profiles` collection, with `quiz_answers` filled in. Reloading the page goes to the dashboard, not back to the quiz.
5. Existing user: the Profile tab still loads, and the sleep tracker still shows the day count.
6. No UI layout changes anywhere.

EDGE CASES:
- Free-day logs with an alarm no longer count, so some users will need more free days before calibration shows a result. That is intended.
- Logs where bedtime equals wake time produce a 0-hour window. They are kept but barely affect the averages.
- If Appwrite returns "Unknown attribute", a field from Step 0 is missing in the console. Do not remove it from `PROFILE_FIELDS`. Report which one.
- `typicalWakeHour` uses work days when there are at least 3, otherwise all days.

===== COPY TO HERE =====

---

## PROMPT 2 — Quiz v3 (new questions + new scoring)

===== COPY FROM HERE =====

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. This task replaces the assessment questions and scoring with a more accurate version.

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
- `src/components/QuizFlow.jsx` renders the questions. It supports the formats `single_select`, `slider` and `scale_5`, and records answers as `{ questionId, answerId, value }`. It calls `scoreQuiz(answers)` from `src/lib/scoring.js` and passes the result to `onComplete(scores, answers)`.
- `src/lib/chronotype.js` already exists (from the previous task) and exports `sleepWindow`, `sleepCorrectedMSF`, `chronotypeFromMSF`, `eveningScoreFromMSF`, `keyFromEveningScore`, `toClockHours`, `toDecimalHour`, `mean`.
- `src/components/ProfileReveal.jsx` reads: `chronotype_key`, `chronotype_score`, `social_jetlag`, `productivity_style`, `procrastination_type`, `demand_avoidance`, `habit_tendency`, `initiation_difficulty`, `hyperfocus_tendency`, `sensory_sensitivity`, `structure_preference`. All of these are still returned.

FILE SCOPE:
- REPLACE ENTIRELY: `src/data/questions.js` (full contents below)
- REPLACE ENTIRELY: `src/lib/scoring.js` (full contents below)
- MODIFY: `src/components/QuizFlow.jsx`. Add the new `time_pair` format: one handler, one render block and one style. Exact code below.
- DO NOT CHANGE: `ProfileReveal.jsx`, `App.jsx`, `archetypes.js`, `db.ts`, or any other file.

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

  // ─── SLEEP & TIMING ──────────────────────────────────────────────────────
  const work = val('sleep_work', null)
  const free = val('sleep_free', null)
  const workW = work ? sleepWindow(work.bed, work.wake) : null
  const freeW = free ? sleepWindow(free.bed, free.wake) : null
  const freeUsesAlarm = val('sleep_free_alarm', 'no') === 'yes'

  const c2 = val('chrono_2', 3)
  const c4 = val('chrono_4', 3)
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
  const irregular_sleep = val('sleep_trouble', 1) >= 4

  // ─── PRODUCTIVITY STYLE ───────────────────────────────────────────────────
  const productivity_style = val('prod_1', 'prioritizer')
  const interruption_style = val('prod_2', null)
  const pressure_response = val('prod_3', null)
  const prod4 = val('prod_4', null)
  let structure_preference = 'fluid'
  if (prod4 === 'structured_high') structure_preference = 'rigid'
  else if (prod4 === 'structured_moderate' || prod4 === 'audhd_signal') structure_preference = 'thematic'

  // ─── STARTING & FOCUS (drivers) ──────────────────────────────────────────
  const dread_score = to10(mean([val('drv_dread_1', 3), val('drv_dread_2', 3), rev(val('drv_dread_3', 3))]))
  const confidence_score = to10(mean([val('drv_conf_1', 3), rev(val('drv_conf_2', 3)), val('drv_conf_3', 3)]))
  const distractibility_score = to10(mean([val('drv_distract_1', 3), rev(val('drv_distract_2', 3)), val('drv_distract_3', 3)]))

  // ─── WHEN YOU DELAY ──────────────────────────────────────────────────────
  // proc_1 is kept only as the nickname modifier; the drivers above do the real work.
  const procrastination_type = val('proc_1', 'overwhelmed')
  const interest_driven = val('proc_2', 3) >= 4
  const perfectionism_worry = val('proc_3', 3) >= 4 || procrastination_type === 'perfectionist'
  const demand_avoidance = to10(val('proc_4', 3))

  const initiation_difficulty = Math.max(0, Math.min(10, Math.round(
    dread_score * 0.4 + (10 - confidence_score) * 0.2 + demand_avoidance * 0.2 + (interest_driven ? 2 : 0)
  )))

  // ─── HOW YOU PLAN ────────────────────────────────────────────────────────
  const tm_structure = to10(val('tm_structure', 3))
  const tm_protect = to10(val('tm_protect', 3))
  const tm_adapt = to10(val('tm_adapt', 3))
  const follow_through = to10(mean([val('ft_1', 3), val('ft_2', 3)]))
  const accountability = val('acct_1', 'private')
  const habit_tendency = val('habit_2', 'questioner')
  const demand_response = habit_tendency
  const system_pattern = val('habit_3', null)

  // ─── YOUR PATTERNS ───────────────────────────────────────────────────────
  const hyperfocus_tendency = to10(mean([val('nd_1', 3), val('nd_2', 3)]))
  const sensory_sensitivity = to10(val('nd_3', 3))
  const environment_pref = val('nd_4', null)

  // ─── NICKNAME LAYER ──────────────────────────────────────────────────────
  const archetype_modifier = MODIFIER_MAP[procrastination_type] ?? 'deep_diving'
  const archetype_id = `${archetype_modifier}_${chronotype_key}`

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

Edit B. Directly after the `{/* Scale 1–5 */}` block (after its closing `)}`), and still inside the `<motion.div ... style={styles.questionPane}>`, add:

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
2. `grep -rn "_legacyAnswers" src` returns nothing. If something still uses it, stop and report the file.
3. The quiz shows 35 questions. The section labels read correctly, for example "SLEEP & TIMING · 1 OF 6" and "STARTING & FOCUS · 3 OF 9".
4. The time questions show two time pickers with defaults. Next works without touching them (the defaults are saved). Changing a time and going Back then Next keeps the change.
5. Test run: work 23:00–07:00, free 01:00–10:00, no alarm. This should give `chronotype_key` 'wolf' and `social_jetlag` 150. Add a temporary `console.log(scored)` in `finish()`, then remove it.
6. Test run: work 22:00–06:00, free 22:30–06:30, no alarm. This should give 'lion'.
7. The reveal screen still renders every section with no "undefined" text.

EDGE CASES:
- If someone types a bedtime after midnight (01:00) with an early wake (09:00), `sleepWindow` treats it as the same night. That is correct.
- If a free-day alarm is used, measured times and self-report are blended 50/50.
- If the time input is cleared (empty string), `handleTimePair` ignores it, so the last valid time is kept.
- `acct_1` option D maps to 'private' on purpose.

===== COPY TO HERE =====

---

## PROMPT 3 — Tool config + wake-relative schedule engine

===== COPY FROM HERE =====

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. Today the dashboard schedule comes from `archetype.arcSchedule`: one of 4 fixed clock-hour schedules in `src/data/archetypes.js`.

This task adds a config layer. Profile + sleep logs + Mirror work sessions go in, and a tool configuration comes out. It also adds a schedule engine that builds the day from the user's wake time instead of fixed clock hours.

WHY:
- Late chronotypes do worst right after waking, and time since waking predicts performance better than clock time.
- Chronotype only predicts the personal peak some of the time. Once the Mirror has enough logged sessions, its measured peak should replace the quiz estimate.
- Fixed commitments (caregiving, work, school) have to be placed first.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- All Appwrite calls stay in `src/lib/db.ts`. Use the existing `getCurrentUser`, `getSleepLogs`, `getWorkSessions` and `calculateChronotype`.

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

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. `toolConfig` (from `useToolConfig` in `src/hooks/useToolConfig.js`) now includes:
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

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. This task adds three tools:

1. **Fixed blocks editor** (Profile tab). The user sets fixed commitments (work, school, caregiving) as `[{ label, start, end }]` with integer hours. These are saved to the profile's `fixed_blocks` attribute (a JSON string, max 2000 chars). The schedule engine already places them first.
2. **If-then rule builder** (Systems tab). "After [anchor], I will [action]." This is the best-supported planning format in the research (implementation intentions). It saves as a normal system rule.
3. **Reduced motion** for high sensory sensitivity (`toolConfig.sensory === 'low_stim'`), using Framer Motion's `MotionConfig`.

It also lets the profile refresh without a page reload after edits.

TECH STACK RULES:
- React 18 + Vite, plain JSX. Inline JS styles only. No CSS files, no Tailwind. No new npm packages.
- All Appwrite calls stay in `src/lib/db.ts` (use the existing `updateProfile(userId, updates)`, which returns `{ data, error }`).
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
- Directly ABOVE the `{/* Sleep calibration */}` comment, add:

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
2. Profile tab: add "Work 9 AM – 5 PM". It appears in the list, and the Appwrite profile document's `fixed_blocks` is `[{"label":"Work","start":9,"end":17}]`. Go to the dashboard without reloading: a "Work" block now shows 9–17 in the Timeline phase card or clock.
3. Removing a block updates both the list and the schedule.
4. Systems tab: the If-then plan with anchor "I pour my coffee" and action "open my task list" previews and saves the rule "After I pour my coffee, I will open my task list." Plain mode still works as before.
5. Set a test profile's `sensory_sensitivity` to 8 in Appwrite and reload. Animations are reduced (fades only, no sliding motion).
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

I'm working on Circaday, a React + Appwrite PWA for neurodivergent users. `toolConfig` (from `useToolConfig`) includes:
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
- `work_sessions` in Appwrite now has a `break_mode` string attribute (size 10).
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
2. Mirror: start a session. The line under the timer shows this week's break mode. Saved sessions in Appwrite now have `break_mode` = 'fixed' or 'self'.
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

## Not covered by these prompts (next round)

- Light cues for high social jetlag (`toolConfig.lightCues`): a morning-light reminder and evening-dim reminder.
- Buddy check-ins and body-doubling (`toolConfig.accountability === 'buddy'`). These need a sharing design first.
- Showing profile confidence ("quiz only" vs "N days of data") on the Profile tab.
- Moving Deep Focus to the largest free window when a fixed block covers it.
- An honest habit progress curve in HabitsTab (about 66 days on average, early repetitions count most) instead of streaks.
