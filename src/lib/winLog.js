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
