import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function SetNewPassword({ onDone }) {
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setSaving(true)
    setError('')
    const { error: err } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (err) {
      setError(err.message || "Couldn't update the password")
      return
    }
    onDone()
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Choose a new password</h1>
      <input
        type="password"
        style={styles.input}
        placeholder="New password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }}
        autoFocus
      />
      {error && <p style={styles.error}>{error}</p>}
      <button style={{ ...styles.btn, opacity: saving ? 0.5 : 1 }} disabled={saving} onClick={save}>
        {saving ? 'Saving…' : 'Save password'}
      </button>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
    padding: '24px',
    backgroundColor: 'var(--bg-base)',
  },
  title: { fontFamily: "'Fraunces', serif", fontSize: '24px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 },
  input: {
    width: '100%',
    maxWidth: '300px',
    boxSizing: 'border-box',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
  },
  error: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#e57373', margin: 0 },
  btn: {
    width: '100%',
    maxWidth: '300px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    fontWeight: 500,
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
}
