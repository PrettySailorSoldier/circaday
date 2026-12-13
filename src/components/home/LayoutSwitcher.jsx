// Lets the user override the auto-picked layout. null = Auto.
const KEY = 'circaday.layoutOverride'

const OPTIONS = [
  { id: null, label: 'Auto' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'zones', label: 'Zones' },
  { id: 'deck', label: 'Deck' },
]

const AUTO_NAMES = { timeline: 'timeline', zones: 'zones', deck: 'deck', energy_deck: 'energy' }

export function readLayoutOverride() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'timeline' || v === 'zones' || v === 'deck' ? v : null
  } catch {
    return null
  }
}

export function writeLayoutOverride(value) {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export default function LayoutSwitcher({ value, autoValue, onChange }) {
  return (
    <div style={styles.wrap}>
      {OPTIONS.map((opt) => {
        const selected = value === opt.id
        const label = opt.id === null && autoValue ? `Auto · ${AUTO_NAMES[autoValue] ?? autoValue}` : opt.label
        return (
          <button
            key={String(opt.id)}
            style={{ ...styles.seg, ...(selected ? styles.segOn : {}) }}
            onClick={() => onChange(opt.id)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

const styles = {
  wrap: {
    display: 'flex',
    gap: '4px',
    padding: '4px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    marginBottom: '20px',
  },
  seg: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    padding: '6px 10px',
    borderRadius: '999px',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    cursor: 'pointer',
  },
  segOn: { backgroundColor: 'var(--accent)', color: '#fff' },
}
