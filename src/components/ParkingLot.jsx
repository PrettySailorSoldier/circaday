import { useState } from 'react'
import { loadTasks, saveTasks, makeTask } from '../lib/todayTasks'

// Stray thoughts during a focus session go to the today list instead of pulling you off task
export default function ParkingLot() {
  const [text, setText] = useState('')
  const [parked, setParked] = useState(0)

  function park() {
    if (!text.trim()) return
    saveTasks([...loadTasks(), makeTask(text, 'admin', 1)])
    setText('')
    setParked((n) => n + 1)
  }

  return (
    <div style={styles.wrap}>
      <input
        style={styles.input}
        placeholder="Stray thought? Park it here and keep going"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') park() }}
      />
      {parked > 0 && <span style={styles.note}>Parked {parked} for later ✓</span>}
    </div>
  )
}

const styles = {
  wrap: { width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '4px', margin: '8px 0' },
  input: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '9px 12px',
    borderRadius: '999px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
  },
  note: { fontFamily: "'Inter', sans-serif", fontSize: '11px', color: 'var(--text-muted)' },
}
