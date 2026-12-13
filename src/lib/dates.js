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
