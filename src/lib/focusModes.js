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
