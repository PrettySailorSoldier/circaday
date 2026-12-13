// src/lib/scoring.js
// Scoring engine for the Circaday multi-dimensional assessment.
// Takes the raw answers array and returns a full scored profile object.

const CHRONOTYPE_KEYS = ['lion', 'bear', 'wolf', 'dolphin']

// Slider questions show 3 as their resting value, so an untouched slider means 3.
const SLIDER_DEFAULT = 3

/** 0–100 chronotype score → lion / bear / wolf / dolphin */
export function chronotypeKeyFromScore(score) {
  if (score == null || Number.isNaN(Number(score))) return null
  if (score <= 30) return 'lion'
  if (score <= 50) return 'bear'
  if (score <= 75) return 'wolf'
  return 'dolphin'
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

const clamp = (n, min, max) => Math.min(Math.max(n, min), max)

/**
 * @param {Array<{ questionId: string, answerId: string, value: any, social_jetlag?: number }>} answers
 * @returns {Object} scored profile
 */
export function scoreQuiz(answers) {
  const get = (id) => answers.find((a) => a.questionId === id)
  const num = (id, fallback) => {
    const v = Number(get(id)?.value)
    return Number.isFinite(v) ? v : fallback
  }

  // ─── CHRONOTYPE SCORE (0–100, higher = more evening) ──────────────────────
  // chrono_1–3: option values 1–5, averaged and normalised.
  // chrono_4: morning difficulty slider 1–5, harder mornings lean evening.
  const c1 = num('chrono_1', 3)
  const c2 = num('chrono_2', 3)
  const c3 = num('chrono_3', 3)
  const c4 = num('chrono_4', SLIDER_DEFAULT)

  const timingBias = ((c1 + c2 + c3) / 3 - 1) / 4 // 0–1
  const difficultyBias = (c4 - 1) / 4             // 0–1
  const chronotype_score = Math.round((timingBias * 0.7 + difficultyBias * 0.3) * 100)
  const chronotype_key = chronotypeKeyFromScore(chronotype_score)

  // ─── SOCIAL JETLAG (minutes) ──────────────────────────────────────────────
  const social_jetlag = get('chrono_5')?.social_jetlag ?? 0

  // ─── PRODUCTIVITY STYLE ───────────────────────────────────────────────────
  // prod_1 sets the style; prod_2 / prod_3 are kept as secondary flags.
  const productivity_style = get('prod_1')?.value ?? 'prioritizer'
  const productivity_flags = {
    schedule: get('prod_2')?.value ?? null, // maker_schedule / manager_schedule / anxiety_related / time_blindness
    pressure: get('prod_3')?.value ?? null, // sprinter / marathoner / mixed / interest_based
    disruption: get('prod_4')?.value ?? null,
  }

  // ─── PROCRASTINATION TYPE ─────────────────────────────────────────────────
  const primaryProc = get('proc_1')?.value ?? 'overwhelmed'
  const proc2 = num('proc_2', 1) // interest-driven motivation
  const proc3 = num('proc_3', 1) // fear the result won't be good enough
  const proc4 = num('proc_4', 1) // "have to" makes it harder

  // proc_1 is the primary classification.
  // proc_2 = 5 (strongly agree) overrides to interest_blocked; proc_2 = 4 co-labels it.
  // proc_3 >= 4 co-labels perfectionist.
  let procrastination_type = primaryProc
  const procrastination_colabels = []
  if (proc2 >= 5) {
    procrastination_type = 'interest_blocked'
    if (primaryProc !== 'interest_blocked') procrastination_colabels.push(primaryProc)
  } else if (proc2 >= 4 && primaryProc !== 'interest_blocked') {
    procrastination_colabels.push('interest_blocked')
  }
  if (proc3 >= 4 && procrastination_type !== 'perfectionist' && !procrastination_colabels.includes('perfectionist')) {
    procrastination_colabels.push('perfectionist')
  }

  // ─── DEMAND AVOIDANCE (0–10) ──────────────────────────────────────────────
  const demand_avoidance = clamp(proc4 * 2, 0, 10)

  // ─── HABIT TENDENCY ───────────────────────────────────────────────────────
  const habit_tendency = get('habit_1')?.value ?? 'questioner'

  // ─── NEURODIVERGENT SCORES (0–10) ─────────────────────────────────────────
  const nd1 = num('nd_1', SLIDER_DEFAULT)
  const nd2 = num('nd_2', SLIDER_DEFAULT)
  const nd3 = num('nd_3', SLIDER_DEFAULT)

  const hyperfocus_tendency = clamp(Math.round(((nd1 + nd2) / 2) * 2), 0, 10)
  const sensory_sensitivity = clamp(Math.round(nd3 * 2), 0, 10)

  // ─── INITIATION DIFFICULTY (0–10) ─────────────────────────────────────────
  // Strong signal: proc_1 is overwhelmed / interest_blocked AND proc_2 >= 4 → 8–10.
  // Otherwise scale proc_2 + proc_4 (2–10) onto 0–10.
  let initiation_difficulty
  if (['overwhelmed', 'interest_blocked'].includes(primaryProc) && proc2 >= 4) {
    initiation_difficulty = clamp(8 + Math.round((proc2 - 4) + (proc4 - 1) / 4), 8, 10)
  } else {
    initiation_difficulty = clamp(Math.round(((proc2 + proc4 - 2) / 8) * 10), 0, 10)
  }

  // ─── STRUCTURE PREFERENCE ─────────────────────────────────────────────────
  const prod4 = get('prod_4')?.value
  let structure_preference
  if (prod4 === 'structured_high') structure_preference = 'rigid'
  else if (prod4 === 'structured_moderate') structure_preference = 'thematic'
  else structure_preference = 'fluid' // fluid / audhd_signal / unanswered

  // ─── ARCHETYPE ────────────────────────────────────────────────────────────
  const modifierMap = {
    perfectionist: 'precision',
    thrill_seeker: 'novelty_seeking',
    overwhelmed: 'wandering',
    interest_blocked: 'novelty_seeking',
    anxious: 'deep_diving',
    rebellious: 'wandering',
  }
  const archetype_modifier = modifierMap[procrastination_type] ?? 'deep_diving'
  const archetype_id = `${archetype_modifier}_${chronotype_key}`

  // ─── LEGACY COMPATIBILITY ─────────────────────────────────────────────────
  // Answers in the format calculateArchetype() expects, as a fallback.
  const legacyAnswers = [
    { questionId: 'chronotype', answerId: { lion: 'A', bear: 'B', wolf: 'C', dolphin: 'D' }[chronotype_key] },
    { questionId: 'procrastination', answerId: { novelty_seeking: 'A', deep_diving: 'B', precision: 'C', wandering: 'D' }[archetype_modifier] },
  ]

  return {
    chronotype_score,
    chronotype_key,
    productivity_style,
    productivity_flags,
    procrastination_type,
    procrastination_colabels,
    habit_tendency,
    social_jetlag,
    demand_avoidance,
    initiation_difficulty,
    hyperfocus_tendency,
    sensory_sensitivity,
    structure_preference,
    work_environment: get('nd_4')?.value ?? null,
    archetype_modifier,
    archetype_id,
    legacyAnswers,
  }
}
