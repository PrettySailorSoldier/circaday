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
