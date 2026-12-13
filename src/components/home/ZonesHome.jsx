import { motion } from 'framer-motion'
import { TASK_KINDS, kindForPhase } from '../../lib/todayTasks'
import QuickAdd from './QuickAdd'
import TaskRow from './TaskRow'

export default function ZonesHome({ currentPhase, tasksApi, tone = 'direct' }) {
  const nowKind = kindForPhase(currentPhase)
  const nowKindLabel = TASK_KINDS.find((k) => k.id === nowKind)?.label ?? 'Focus'
  const ordered = [...TASK_KINDS].sort((a, b) => (a.id === nowKind ? -1 : b.id === nowKind ? 1 : 0))

  return (
    <div style={styles.wrap}>
      {currentPhase && (
        <div style={{ ...styles.nowCard, borderLeftColor: currentPhase.color }}>
          <span style={styles.nowLabel}>NOW</span>
          <span style={styles.nowPhase}>{currentPhase.label}</span>
          <span style={styles.nowTip}>
            {tone === 'invitational'
              ? `${nowKindLabel} tasks could fit here, if you want them.`
              : `${nowKindLabel} tasks fit here.`}
          </span>
        </div>
      )}

      <QuickAdd onAdd={tasksApi.add} defaultKind={nowKind} />

      {ordered.map((k) => {
        const list = tasksApi.tasks.filter((t) => t.kind === k.id)
        const isNow = k.id === nowKind
        return (
          <motion.div key={k.id} layout style={{ ...styles.zone, ...(isNow ? styles.zoneNow : {}) }}>
            <p style={styles.zoneTitle}>
              {k.icon} {k.label}
              {isNow && <span style={styles.nowBadge}>now</span>}
            </p>
            {list.length === 0 ? (
              <p style={styles.empty}>Nothing here yet.</p>
            ) : (
              list.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={tasksApi.toggle} onRemove={tasksApi.remove} />
              ))
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

const styles = {
  wrap: { width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '12px' },
  nowCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '12px 14px',
    borderLeft: '4px solid var(--accent)',
    borderRadius: '10px 28px 28px 10px',
    backgroundColor: 'var(--bg-elevated)',
  },
  nowLabel: { fontFamily: "'Inter', sans-serif", fontSize: '10px', letterSpacing: '0.08em', color: 'var(--text-muted)' },
  nowPhase: { fontFamily: "'Fraunces', serif", fontSize: '20px', color: 'var(--text-primary)' },
  nowTip: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' },
  zone: {
    padding: '12px 14px',
    borderRadius: '28px 10px 28px 10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
  },
  zoneNow: { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' },
  zoneTitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    margin: '0 0 4px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  nowBadge: {
    fontSize: '10px',
    fontWeight: 500,
    padding: '2px 8px',
    borderRadius: '999px',
    backgroundColor: 'var(--accent)',
    color: '#fff',
  },
  empty: { fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0' },
}
