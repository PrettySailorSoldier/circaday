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
