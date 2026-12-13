// Dawn by day, dusk during the user's own Wind Down / Sleep blocks (or as chosen in Profile).
const KEY = 'circaday.theme.v1' // 'auto' | 'dawn' | 'dusk'

export function readThemePref() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'dawn' || v === 'dusk' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

export function writeThemePref(value) {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // ignore
  }
}

export function resolveTheme(pref, currentPhase) {
  if (pref === 'dawn' || pref === 'dusk') return pref
  const label = currentPhase?.label
  return label === 'Wind Down' || label === 'Sleep' ? 'dusk' : 'dawn'
}

export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'dusk') root.dataset.theme = 'dusk'
  else delete root.dataset.theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dusk' ? '#17152e' : '#dfe3f6')
}
