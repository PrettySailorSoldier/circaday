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
    goodEnoughPrompt: p.perfectionism_worry === true,
    lowerAversion: num(p.dread_score, -1) >= 7 || p.interest_driven === true,
    protectChecklist: num(p.tm_protect, 10) <= 4,
    adaptHelp: num(p.tm_adapt, 10) <= 4,
    focusGuard: num(p.distractibility_score, -1) >= 7,
    hyperfocusBrakes: num(p.hyperfocus_tendency, 0) >= 7,
    interruptionMode,
    breakMode: mirror.breakWinner ?? 'ab_test',
    tone: demandSensitive ? 'invitational' : 'direct',
    accountability: p.accountability === 'external' || p.accountability === 'body_double' ? 'buddy' : 'private',
    novelty: p.system_pattern === 'novelty' ? 'rotate' : 'stable',
    sensory: num(p.sensory_sensitivity, 0) >= 7 ? 'low_stim' : 'standard',
    environmentPref: p.environment_pref ?? null,
    medianFocusMin: mirror.medianFocusMin ?? null,
    fixedBlocks: parseFixedBlocks(p.fixed_blocks),
    dataConfidence: mirror.confident || sleep.confidence === 'high'
      ? 'data'
      : sleep.confidence === 'medium' ? 'mixed' : 'quiz_only',
  }
}
