import { useState } from 'react'
import { localDateStr } from '../../lib/dates'
import { winsSince } from '../../lib/winLog'

const DISMISS_KEY = 'circaday.startHelperDismissed'

function readDismissed() {
  try { return localStorage.getItem(DISMISS_KEY) === localDateStr() } catch { return false }
}

export default function StartHelper({ startAid = 'if_then', lowerAversion = false, tone = 'direct', onOpenMomentum, onOpenSystems }) {
  const [dismissed, setDismissed] = useState(readDismissed)
  if (dismissed) return null

  const inviting = tone === 'invitational'
  const wins = winsSince(7)

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, localDateStr()) } catch { /* ignore */ }
    setDismissed(true)
  }

  let title
  let body
  let action = null
  if (startAid === 'momentum_first') {
    title = inviting ? 'Starting feels heavy?' : 'Hard to start?'
    body = 'Shrink it to five minutes and one tiny first move. Starting is the hard part; the rest usually follows.'
    action = { label: '🚀 Five-minute start', onClick: onOpenMomentum }
  } else if (startAid === 'micro_steps') {
    title = wins > 0 ? `You finished ${wins} thing${wins === 1 ? '' : 's'} this week.` : 'Small counts.'
    body = 'Pick one task and name the very first physical step, like opening the file or standing up.'
    action = { label: 'Pick a step', onClick: onOpenMomentum }
  } else {
    title = 'Anchor it'
    body = 'Plans written as "After ___, I will ___" are some of the most reliable for following through.'
    action = { label: 'Make an if-then plan', onClick: onOpenSystems }
  }

  return (
    <div style={styles.card}>
      <div style={styles.headerRow}>
        <span style={styles.title}>{title}</span>
        <button style={styles.close} onClick={dismiss} aria-label="Hide for today">×</button>
      </div>
      <p style={styles.body}>{body}</p>
      {lowerAversion && (
        <p style={styles.tip}>
          {inviting ? 'If a task feels dull, you could pair it with music or a show you like, or try just two minutes.' : 'Dull task? Pair it with music or a show you like, or commit to just two minutes.'}
        </p>
      )}
      {action && action.onClick && (
        <button style={styles.action} onClick={action.onClick}>{action.label}</button>
      )}
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    padding: '12px 14px',
    marginBottom: '16px',
    borderRadius: '28px 28px 8px 28px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: "'Fraunces', serif", fontSize: '17px', color: 'var(--text-primary)' },
  close: { background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '18px', cursor: 'pointer' },
  body: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '6px 0' },
  tip: { fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 8px 0' },
  action: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    padding: '8px 12px',
    borderRadius: '999px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
