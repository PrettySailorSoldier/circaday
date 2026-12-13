import { useState, useEffect } from 'react'

// 'morning' in the first 2 hours after waking, 'evening' 14–16 h after waking, otherwise null
export function getLightCueKind(wakeHour, hour = new Date().getHours()) {
  if (!Number.isInteger(wakeHour)) return null
  const sinceWake = (hour - wakeHour + 24) % 24
  if (sinceWake < 2) return 'morning'
  if (sinceWake >= 14 && sinceWake < 16) return 'evening'
  return null
}

// Shown only when toolConfig.lightCues is true (high social jetlag)
export default function LightCue({ wakeHour, tone = 'direct' }) {
  const [hour, setHour] = useState(() => new Date().getHours())

  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000)
    return () => clearInterval(id)
  }, [])

  const kind = getLightCueKind(wakeHour, hour)
  if (!kind) return null
  const inviting = tone === 'invitational'

  const text = kind === 'morning'
    ? (inviting
      ? 'Morning light could help: time outside or by a bright window soon after waking nudges a late body clock earlier.'
      : 'Get bright light now: go outside or sit by a bright window. Morning light nudges a late body clock earlier.')
    : (inviting
      ? 'Evening: dimmer lights and screens could make tomorrow morning easier.'
      : 'Dim the lights and screens now. Bright evening light pushes your body clock later.')

  return (
    <div style={styles.card}>
      <span style={styles.icon}>{kind === 'morning' ? '☀️' : '🌙'}</span>
      <span style={styles.text}>{text}</span>
    </div>
  )
}

const styles = {
  card: {
    width: '100%',
    maxWidth: '380px',
    boxSizing: 'border-box',
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    padding: '10px 14px',
    marginBottom: '16px',
    borderRadius: '24px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  icon: { fontSize: '18px' },
  text: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 },
}
