import { useState } from 'react'
import { updateProfile } from '../lib/db'
import { parseFixedBlocks } from '../lib/toolConfig'

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MAX_BLOCKS = 12

function fmtHour(h) {
  const suffix = h < 12 ? 'AM' : 'PM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12} ${suffix}`
}

export default function FixedBlocksEditor({ profile, onSaved }) {
  const [blocks, setBlocks] = useState(() => parseFixedBlocks(profile?.fixed_blocks))
  const [label, setLabel] = useState('')
  const [start, setStart] = useState(9)
  const [end, setEnd] = useState(17)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function persist(next) {
    if (!profile?.$id) return
    setSaving(true)
    setError(null)
    const { error: err } = await updateProfile(profile.$id, { fixed_blocks: JSON.stringify(next) })
    setSaving(false)
    if (err) {
      setError("Couldn't save. Check your connection and try again.")
      return
    }
    setBlocks(next)
    if (onSaved) onSaved()
  }

  function add() {
    if (start === end || blocks.length >= MAX_BLOCKS) return
    persist([...blocks, { label: label.trim().slice(0, 40) || 'Fixed', start, end }])
    setLabel('')
  }

  function remove(index) {
    persist(blocks.filter((_, i) => i !== index))
  }

  return (
    <div style={styles.card}>
      <p style={styles.cardLabel}>Fixed Commitments</p>
      <p style={styles.help}>Work, school, caregiving: anything your day has to fit around.</p>

      {blocks.length === 0 && <p style={styles.empty}>None yet.</p>}
      {blocks.map((b, i) => (
        <div key={`${b.label}-${i}`} style={styles.blockRow}>
          <span style={styles.blockText}>{b.label} · {fmtHour(b.start)} – {fmtHour(b.end)}</span>
          <button style={styles.remove} onClick={() => remove(i)} disabled={saving} aria-label={`Remove ${b.label}`}>×</button>
        </div>
      ))}

      {blocks.length < MAX_BLOCKS && (
        <div style={styles.form}>
          <input
            style={styles.input}
            placeholder="Label (e.g. Work)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <div style={styles.timeRow}>
            <select style={styles.select} value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
            </select>
            <span style={styles.to}>to</span>
            <select style={styles.select} value={end} onChange={(e) => setEnd(Number(e.target.value))}>
              {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
            </select>
          </div>
          <button
            style={{ ...styles.addBtn, opacity: start === end || saving ? 0.4 : 1 }}
            disabled={start === end || saving}
            onClick={add}
          >
            {saving ? 'Saving…' : 'Add block'}
          </button>
        </div>
      )}
      {error && <p style={styles.error}>{error}</p>}
    </div>
  )
}

const styles = {
  card: {
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '24px',
    padding: '16px',
    marginBottom: '16px',
  },
  cardLabel: { fontFamily: "'Inter', sans-serif", fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '0 0 6px 0' },
  help: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px 0' },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 8px 0' },
  blockRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' },
  blockText: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  remove: { background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '18px', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' },
  input: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '9px 12px',
    borderRadius: '16px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
  },
  timeRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  select: {
    flex: 1,
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '8px',
    borderRadius: '16px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
    colorScheme: 'dark',
  },
  to: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)' },
  addBtn: {
    alignSelf: 'flex-end',
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '8px 16px',
    borderRadius: '999px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
  error: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#e07a7a', margin: '8px 0 0 0' },
}
