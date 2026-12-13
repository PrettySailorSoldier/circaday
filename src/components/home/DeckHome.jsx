import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ENERGY_LEVELS, TASK_KINDS, pickForEnergy } from '../../lib/todayTasks'
import QuickAdd from './QuickAdd'

const ENERGY_KEY = 'circaday.energyCheck.v1'
const ENERGY_TTL_MS = 2 * 60 * 60 * 1000

function readRecentEnergy() {
  try {
    const v = JSON.parse(localStorage.getItem(ENERGY_KEY) || 'null')
    return v && Date.now() - v.at < ENERGY_TTL_MS ? v.value : null
  } catch {
    return null
  }
}

function saveEnergy(value) {
  try {
    localStorage.setItem(ENERGY_KEY, JSON.stringify({ value, at: Date.now() }))
  } catch {
    // ignore
  }
}

export default function DeckHome({ tasksApi, askEnergyFirst = false, tone = 'direct', startAid = 'if_then', goodEnoughPrompt = false }) {
  const [energy, setEnergy] = useState(() => (askEnergyFirst ? readRecentEnergy() : 2))

  function pickEnergy(value) {
    saveEnergy(value)
    setEnergy(value)
  }
  const [skipped, setSkipped] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [firstStep, setFirstStep] = useState('')
  const [doneEnough, setDoneEnough] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const inviting = tone === 'invitational'
  const openTasks = tasksApi.tasks.filter((t) => !t.done)
  const pool = tasksApi.tasks.filter((t) => !skipped.includes(t.id))
  const cards = energy == null ? [] : pickForEnergy(pool, energy, 3)
  const active = tasksApi.tasks.find((t) => t.id === activeId && !t.done) ?? null

  // ── Energy check (energy deck starts here) ──
  if (energy == null) {
    return (
      <div style={styles.wrap}>
        <p style={styles.heading}>{inviting ? "No wrong answer — how's your energy right now?" : "How's your energy right now?"}</p>
        <div style={styles.energyCol}>
          {ENERGY_LEVELS.map((lvl) => (
            <motion.button key={lvl.id} style={styles.energyBtn} whileTap={{ scale: 0.97 }} onClick={() => pickEnergy(lvl.id)}>
              {lvl.label}
            </motion.button>
          ))}
        </div>
      </div>
    )
  }

  // ── Doing one task ──
  if (active) {
    const kind = TASK_KINDS.find((k) => k.id === active.kind)
    return (
      <div style={styles.wrap}>
        <p style={styles.smallLabel}>DOING NOW</p>
        <div style={styles.activeCard}>
          <span style={styles.cardIcon}>{kind?.icon}</span>
          <span style={styles.activeTitle}>{active.title}</span>
        </div>
        {startAid !== 'if_then' && (
          <input
            style={styles.promptInput}
            placeholder="First tiny step… (e.g. open the file)"
            value={firstStep}
            onChange={(e) => setFirstStep(e.target.value)}
          />
        )}
        {goodEnoughPrompt && (
          <input
            style={styles.promptInput}
            placeholder="Done enough looks like…"
            value={doneEnough}
            onChange={(e) => setDoneEnough(e.target.value)}
          />
        )}
        <button style={styles.primaryBtn} onClick={() => { tasksApi.toggle(active.id); setActiveId(null) }}>
          Done ✓
        </button>
        <button style={styles.secondaryBtn} onClick={() => { setSkipped((s) => [...s, active.id]); setActiveId(null) }}>
          Not now
        </button>
      </div>
    )
  }

  // ── Deck ──
  return (
    <div style={styles.wrap}>
      <div style={styles.energyRow}>
        <span style={styles.smallLabel}>ENERGY</span>
        {ENERGY_LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            style={{ ...styles.chip, ...(energy === lvl.id ? styles.chipOn : {}) }}
            onClick={() => pickEnergy(lvl.id)}
          >
            {lvl.label}
          </button>
        ))}
      </div>

      <p style={styles.heading}>
        {inviting ? 'A few that could fit. Pick one, or none.' : 'Pick one:'}
      </p>

      <AnimatePresence>
        {cards.map((t) => {
          const kind = TASK_KINDS.find((k) => k.id === t.kind)
          return (
            <motion.button
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={styles.card}
              onClick={() => { setFirstStep(''); setDoneEnough(''); setActiveId(t.id) }}
            >
              <span style={styles.cardIcon}>{kind?.icon}</span>
              <span style={styles.cardTitle}>{t.title}</span>
              {t.energy > energy && <span style={styles.stretch}>stretch</span>}
            </motion.button>
          )
        })}
      </AnimatePresence>

      {cards.length === 0 && (
        openTasks.length === 0 ? (
          <p style={styles.empty}>Nothing on your list yet. Add a few things below.</p>
        ) : (
          <>
            <p style={styles.empty}>You've passed on everything for now.</p>
            <button style={styles.secondaryBtn} onClick={() => setSkipped([])}>Reshuffle</button>
          </>
        )
      )}

      <button style={styles.linkBtn} onClick={() => setShowAdd((v) => !v)}>
        {showAdd ? 'Close' : '+ Add something'}
      </button>
      {showAdd && <QuickAdd onAdd={tasksApi.add} />}
    </div>
  )
}

const styles = {
  promptInput: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '10px 12px',
    borderRadius: '16px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-base)',
    color: 'var(--text-primary)',
  },
  wrap: { width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'stretch' },
  heading: { fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)', margin: '4px 0', textAlign: 'center' },
  smallLabel: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  energyCol: { display: 'flex', flexDirection: 'column', gap: '10px' },
  energyBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '17px',
    padding: '18px',
    borderRadius: '26px 26px 26px 8px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
  },
  energyRow: { display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' },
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
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    textAlign: 'left',
    padding: '18px 16px',
    borderRadius: '28px 28px 28px 10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    cursor: 'pointer',
  },
  cardIcon: { fontSize: '22px' },
  cardTitle: { flex: 1, fontFamily: "'Inter', sans-serif", fontSize: '15px', color: 'var(--text-primary)' },
  stretch: { fontFamily: "'Inter', sans-serif", fontSize: '10px', color: 'var(--text-muted)', border: '1px solid var(--border)', borderRadius: '999px', padding: '2px 8px' },
  activeCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '24px 18px',
    borderRadius: '32px 32px 12px 32px',
    border: '1px solid var(--accent)',
    backgroundColor: 'var(--bg-elevated)',
  },
  activeTitle: { flex: 1, fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)' },
  primaryBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '16px',
    fontWeight: 500,
    padding: '14px',
    borderRadius: '20px',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
  },
  secondaryBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    padding: '12px',
    borderRadius: '20px',
    border: '1px solid var(--border)',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    color: 'var(--accent)',
    cursor: 'pointer',
    alignSelf: 'center',
  },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-muted)', textAlign: 'center', margin: '8px 0' },
}
