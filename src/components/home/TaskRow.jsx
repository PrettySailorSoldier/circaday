import { TASK_KINDS } from '../../lib/todayTasks'

export default function TaskRow({ task, onToggle, onRemove }) {
  const kind = TASK_KINDS.find((k) => k.id === task.kind)
  return (
    <div style={styles.row}>
      <button
        style={{ ...styles.check, ...(task.done ? styles.checkOn : {}) }}
        onClick={() => onToggle(task.id)}
        aria-label={task.done ? 'Mark not done' : 'Mark done'}
      >
        {task.done ? '✓' : ''}
      </button>
      <span style={{ ...styles.title, ...(task.done ? styles.titleDone : {}) }}>
        {kind?.icon} {task.title}
      </span>
      <button style={styles.remove} onClick={() => onRemove(task.id)} aria-label="Remove task">
        ×
      </button>
    </div>
  )
}

const styles = {
  row: { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0' },
  check: {
    width: '22px',
    height: '22px',
    flexShrink: 0,
    borderRadius: '6px',
    border: '1.5px solid var(--border)',
    backgroundColor: 'transparent',
    color: '#fff',
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
  },
  checkOn: { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' },
  title: { flex: 1, fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' },
  titleDone: { color: 'var(--text-muted)', textDecoration: 'line-through' },
  remove: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '0 4px',
  },
}
