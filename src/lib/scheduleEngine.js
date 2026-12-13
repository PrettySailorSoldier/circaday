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
