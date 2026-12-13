import { useState } from 'react'
import { TASK_KINDS, ENERGY_LEVELS } from '../../lib/todayTasks'

export default function QuickAdd({ onAdd, defaultKind = 'focus' }) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState(defaultKind)
  const [energy, setEnergy] = useState(2)

  function submit() {
    if (!title.trim()) return
    onAdd(title, kind, energy)
    setTitle('')
  }

  return (
    <div style={styles.wrap}>
      <input
        style={styles.input}
        placeholder="Add something for today…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
      />
      <div style={styles.row}>
        {TASK_KINDS.map((k) => (
          <button
            key={k.id}
            style={{ ...styles.chip, ...(kind === k.id ? styles.chipOn : {}) }}
            onClick={() => setKind(k.id)}
          >
            {k.icon} {k.label}
          </button>
        ))}
      </div>
      <div style={styles.row}>
        <span style={styles.label}>Energy it needs</span>
        {ENERGY_LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            style={{ ...styles.chip, ...(energy === lvl.id ? styles.chipOn : {}) }}
            onClick={() => setEnergy(lvl.id)}
          >
            {lvl.label}
          </button>
        ))}
      </div>
      <button
        style={{ ...styles.addBtn, opacity: title.trim() ? 1 : 0.4 }}
        disabled={!title.trim()}
        onClick={submit}
      >
        Add
      </button>
    </div>
  )
}

const styles = {
  wrap: {
    width: '100%',
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '24px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    boxSizing: 'border-box',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    padding: '10px 12px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
    outline: 'none',
  },
  row: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' },
  label: { fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', marginRight: '4px' },
  chip: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    padding: '6px 10px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  chipOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' },
  addBtn: {
    alignSelf: 'flex-end',
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    padding: '8px 18px',
    borderRadius: '999px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
