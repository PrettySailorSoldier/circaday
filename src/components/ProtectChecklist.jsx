import { useState } from 'react'

const ITEMS = [
  'Phone on Do Not Disturb',
  'Extra tabs and apps closed',
  'Water within reach',
]

// Optional prep before a focus session. It never blocks starting.
export default function ProtectChecklist() {
  const [checked, setChecked] = useState([])

  return (
    <div style={styles.card}>
      <p style={styles.title}>Protect this session</p>
      {ITEMS.map((item) => {
        const on = checked.includes(item)
        return (
          <button
            key={item}
            style={styles.row}
            onClick={() => setChecked((c) => (on ? c.filter((x) => x !== item) : [...c, item]))}
          >
            <span style={{ ...styles.box, ...(on ? styles.boxOn : {}) }}>{on ? '✓' : ''}</span>
            <span style={{ ...styles.label, ...(on ? styles.labelOn : {}) }}>{item}</span>
          </button>
        )
      })}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '320px',
    boxSizing: 'border-box',
    padding: '12px 14px',
    marginBottom: '16px',
    borderRadius: '24px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  title: { fontFamily: "'Inter', sans-serif", fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '0 0 6px 0' },
  row: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer', textAlign: 'left' },
  box: { width: '20px', height: '20px', borderRadius: '6px', border: '1.5px solid var(--border)', color: '#fff', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  boxOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' },
  label: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  labelOn: { color: 'var(--text-muted)' },
}
