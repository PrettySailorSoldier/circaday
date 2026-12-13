import { useState, useEffect } from 'react'
import { nextFixedBlock } from '../../lib/focusModes'

function fmtSpan(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

export function hasVisibleCommitment(fixedBlocks = [], mode = 'normal', date = new Date()) {
  if (mode === 'normal' || !fixedBlocks.length) return false
  const next = nextFixedBlock(fixedBlocks, date)
  if (!next) return false
  if (next.inside || mode === 'runway') return true
  return next.minutesUntil <= 90
}

export default function NextCommitment({ fixedBlocks = [], mode = 'normal', tone = 'direct' }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  if (mode === 'normal' || !fixedBlocks.length) return null
  const next = nextFixedBlock(fixedBlocks, now)
  if (!next) return null

  if (next.inside) {
    return <div style={styles.card}><span style={styles.text}>In: {next.label}</span></div>
  }

  if (mode === 'runway') {
    return (
      <div style={styles.card}>
        <span style={styles.small}>FREE RUNWAY</span>
        <span style={styles.text}>{fmtSpan(next.minutesUntil)} until {next.label}</span>
      </div>
    )
  }

  // countdown mode: only show within 90 minutes
  if (next.minutesUntil > 90) return null
  const urgent = next.minutesUntil <= 15
  return (
    <div style={{ ...styles.card, ...(urgent ? styles.urgent : {}) }}>
      <span style={styles.small}>COMING UP</span>
      <span style={styles.text}>{next.label} in {fmtSpan(next.minutesUntil)}</span>
      {urgent && (
        <span style={styles.nudge}>
          {tone === 'invitational' ? 'Might be a good moment to start getting ready.' : 'Start getting ready now — shoes, keys, bag.'}
        </span>
      )}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '10px 14px',
    marginBottom: '16px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  urgent: { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' },
  small: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  text: { fontFamily: "'Inter', sans-serif", fontSize: '15px', color: 'var(--text-primary)' },
  nudge: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' },
}
