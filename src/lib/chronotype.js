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
