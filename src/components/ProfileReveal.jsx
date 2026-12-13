import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

// ─── Static description tables ─────────────────────────────────────────────

const PRODUCTIVITY_DESC = {
  prioritizer: 'You think in outcomes. You cut through ambiguity by asking "what\'s the actual goal here?" You work best when you can focus on the highest-value task and ignore the rest.',
  planner: 'You think in sequences. You feel most productive when you have a clear map. Unexpected detours cost you more than most people.',
  arranger: 'You think in relationships. You organize by people and energy, not just tasks. Collaboration fuels you.',
  visualizer: 'You think in systems. You see the whole picture before others do, and struggle when forced to zoom in too early.',
}

const PROCRASTINATION_DESC = {
  perfectionist: 'You delay to avoid the gap between what you made and what you imagined. Starting is the hardest part because starting makes failure possible.',
  thrill_seeker: 'Urgency is your fuel. The research says you likely believe you do better work under pressure — the data is more mixed than it feels.',
  overwhelmed: 'The task feels too big to start, so your brain stalls at the threshold. This isn\'t laziness — it\'s your nervous system protecting you from an undefined threat.',
  interest_blocked: 'Your brain runs on dopamine, not deadlines. If something isn\'t interesting, urgent, challenging, or novel, motivation genuinely doesn\'t activate. This is neurological, not a character flaw.',
  anxious: 'Fear of judgment keeps you at the starting line. The task isn\'t the problem — the imagined audience is.',
  rebellious: 'Being told you have to do something (including by yourself) triggers resistance. Your autonomy is non-negotiable to your nervous system.',
}

const HABIT_DESC = {
  upholder: 'You meet expectations reliably — your own and others\'. This is a gift, but watch for rigidity and difficulty when systems break down.',
  questioner: 'You\'ll follow through when you understand why. Rules without reasons frustrate you. Build your own reasoning into every system.',
  obliger: 'You show up for others more reliably than for yourself. External accountability isn\'t weakness — it\'s your operating system. Build it deliberately.',
  rebel: 'You resist expectations as a core expression of identity. The trick is finding ways to frame goals as your own choice, not obligations.',
}

const STRUCTURE_DESC = {
  rigid: 'You work best with specific time blocks. Circaday will give you precise scheduling.',
  thematic: 'You work best with themed time zones, not rigid appointments. "This block is for creative work" beats "9:15: write email."',
  fluid: 'You work best when you can follow your energy. Circaday will offer anchors, not schedules.',
}

// Quick-reference row per chronotype (Section A) plus fuller strategies (Section F).
// Caffeine has a ~5–6 hour half-life, so cutoffs sit roughly 8 hours before a typical bedtime.
const CHRONOTYPE_STRATEGIES = {
  lion: {
    row: { light: 'Bright light right after waking', melatonin: 'Rarely needed', nap: 'Before 1 PM, ≤20 min' },
    lightTherapy: 'Get outdoor light within 30 minutes of waking, and dim screens and overhead lights after about 8 PM so your evening doesn\'t end too early.',
    caffeine: 'Caffeine cutoff around noon to 1 PM.',
    nap: 'If you nap, keep it short (20 min) and before about 1 PM.',
  },
  bear: {
    row: { light: 'Morning light within an hour of waking', melatonin: 'Usually unnecessary', nap: '1–3 PM, ≤20 min' },
    lightTherapy: 'Morning outdoor light anchors your cycle to the sun. A short walk before work does more than most supplements.',
    caffeine: 'Caffeine cutoff around 2 PM.',
    nap: 'Your natural afternoon dip lands around 1–3 PM — a 20-minute nap there is ideal if you need one.',
  },
  wolf: {
    row: { light: 'Bright light soon after waking; dim evenings', melatonin: 'Low dose, early evening (ask a clinician)', nap: 'Before 3 PM, or skip' },
    lightTherapy: 'If your schedule demands earlier hours, bright light (outdoors or a 10,000-lux lamp) soon after waking plus dim light for 2–3 hours before bed can shift your rhythm earlier.',
    caffeine: 'Caffeine cutoff around 3–4 PM.',
    nap: 'Naps late in the day push your sleep even later — keep them before 3 PM, or skip them.',
  },
  dolphin: {
    row: { light: 'Same-time light every morning', melatonin: 'Talk to a clinician first', nap: 'Usually skip' },
    lightTherapy: 'Consistency matters more than timing for you: get light at the same time every morning, even after a rough night.',
    caffeine: 'Keep caffeine to the morning — before about noon.',
    nap: 'Naps tend to eat into the sleep pressure you need at night. Rest without sleeping if you can.',
  },
}

const CHRONOTYPE_LABEL = { lion: '🦁 Lion', bear: '🐻 Bear', wolf: '🐺 Wolf', dolphin: '🐬 Dolphin' }

const humanize = (str) => (str ? str.replace(/_/g, ' ') : '')

function describeJetlag(minutes) {
  if (!minutes) return 'Your schedule and your biology are pretty well aligned.'
  const hours = minutes / 60
  const amount = hours === 1 ? 'about an hour' : `about ${Number.isInteger(hours) ? hours : hours.toFixed(1)} hours`
  return `Your schedule runs ${amount} ahead of your biology. That gap is information, not a failing — it tells you where friction comes from.`
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function ScoreBar({ label, value, max = 10 }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '14px', color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' }}>{value}/{max}</span>
      </div>
      <div style={{ height: '6px', backgroundColor: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
        <motion.div
          style={{ height: '100%', backgroundColor: 'var(--accent)', borderRadius: '3px' }}
          initial={{ width: 0 }}
          animate={{ width: `${(value / max) * 100}%` }}
          transition={{ duration: 0.8, delay: 0.3 }}
        />
      </div>
    </div>
  )
}

function SectionCard({ title, children }) {
  return (
    <div style={styles.sectionCard}>
      <h3 style={styles.sectionTitle}>{title}</h3>
      {children}
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function ProfileReveal({ archetype, scores, onContinue }) {
  const [screen, setScreen] = useState('reveal') // 'reveal' | 'dimensions'

  if (screen === 'dimensions') {
    return <DimensionalBreakdown archetype={archetype} scores={scores} onContinue={onContinue} />
  }

  return (
    <div style={styles.container}>
      <motion.div
        style={styles.content}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
      >
        <motion.p
          style={styles.tagline}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          {archetype.tagline}
        </motion.p>

        <motion.h1
          style={styles.name}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          {archetype.name}
        </motion.h1>

        <motion.p
          style={styles.description}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
        >
          {archetype.description}
        </motion.p>

        <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', maxWidth: '320px', margin: '8px auto 0', lineHeight: 1.5 }}>
          This name is a nickname. Circaday plans from the scores behind it, and from what you log over time.
        </p>

        <motion.div
          style={styles.decorLine}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
        />

        <motion.button
          style={styles.ctaButton}
          onClick={() => setScreen('dimensions')}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          See My Full Profile <span style={styles.arrow}>→</span>
        </motion.button>
      </motion.div>

      <div style={styles.bgGlow} />
    </div>
  )
}

// ─── Dimensional Breakdown Screen ──────────────────────────────────────────

function DimensionalBreakdown({ archetype, scores, onContinue }) {
  const s = scores || {}
  const chronoKey = s.chronotype_key ?? 'bear'
  const strategy = CHRONOTYPE_STRATEGIES[chronoKey] ?? CHRONOTYPE_STRATEGIES.bear

  return (
    <motion.div
      style={styles.breakdownContainer}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div style={styles.breakdownInner}>

        {/* A — CHRONOTYPE */}
        <SectionCard title="A — Your Chronotype">
          <div style={styles.chronotypeBadge}>{CHRONOTYPE_LABEL[chronoKey]}</div>
          {s.chronotype_score !== undefined && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={styles.dimLabel}>Early bird</span>
                <span style={styles.dimLabel}>Night owl</span>
              </div>
              <div style={{ height: '6px', backgroundColor: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
                <motion.div
                  style={{ height: '100%', backgroundColor: 'var(--accent)', borderRadius: '3px' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${s.chronotype_score}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
          )}
          <p style={styles.insightText}>{describeJetlag(s.social_jetlag)}</p>
          <div style={styles.strategyTable}>
            {[
              ['💡 Light', strategy.row.light],
              ['🌙 Melatonin', strategy.row.melatonin],
              ['😴 Napping', strategy.row.nap],
            ].map(([label, value]) => (
              <div key={label} style={styles.strategyCell}>
                <span style={styles.strategyCellLabel}>{label}</span>
                <span style={styles.strategyCellValue}>{value}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* B — HOW YOU WORK BEST */}
        {s.productivity_style && (
          <SectionCard title="B — How You Work Best">
            <span style={styles.pill}>{humanize(s.productivity_style)}</span>
            <p style={styles.bodyText}>{PRODUCTIVITY_DESC[s.productivity_style] ?? ''}</p>
          </SectionCard>
        )}

        {/* C — PROCRASTINATION PATTERN */}
        {s.procrastination_type && (
          <SectionCard title="C — Your Procrastination Pattern">
            <span style={styles.pill}>{humanize(s.procrastination_type)}</span>
            <p style={styles.bodyText}>{PROCRASTINATION_DESC[s.procrastination_type] ?? ''}</p>
            {s.procrastination_colabels?.length > 0 && (
              <p style={styles.insightText}>
                You also show some of the {s.procrastination_colabels.map(humanize).join(' and ')} pattern
                {s.procrastination_colabels.length > 1 ? 's' : ''} — most people are a blend.
              </p>
            )}
            {s.demand_avoidance >= 6 && (
              <div style={styles.noteBox}>
                <p style={styles.noteText}>You also show signs of demand avoidance — the more something feels mandatory, the harder it becomes, even if you want to do it. Framing tasks as choices rather than obligations helps.</p>
              </div>
            )}
          </SectionCard>
        )}

        {/* D — HABIT TENDENCY */}
        {s.habit_tendency && (
          <SectionCard title="D — How You Build Habits">
            <span style={styles.pill}>{humanize(s.habit_tendency)}</span>
            <p style={styles.bodyText}>{HABIT_DESC[s.habit_tendency] ?? ''}</p>
          </SectionCard>
        )}

        {/* E — INITIATION & FOCUS */}
        <SectionCard title="E — Initiation & Focus Profile">
          <ScoreBar label="Initiation difficulty" value={s.initiation_difficulty ?? 0} />
          <ScoreBar label="Hyperfocus tendency" value={s.hyperfocus_tendency ?? 0} />
          <ScoreBar label="Sensory sensitivity" value={s.sensory_sensitivity ?? 0} />
          {s.initiation_difficulty >= 7 && (
            <p style={styles.insightText}>Starting tasks is a significant friction point for you. The app will prioritize getting you to the starting line, not just tracking what's planned.</p>
          )}
          {s.hyperfocus_tendency >= 7 && (
            <p style={styles.insightText}>You're prone to deep absorption. This is a superpower and a liability — you'll need time boundaries, not just task lists.</p>
          )}
          {s.sensory_sensitivity >= 7 && (
            <p style={styles.insightText}>Your environment is a major factor in your performance. Treat it as a tool, not an afterthought.</p>
          )}
        </SectionCard>

        {/* F — SCHEDULE PREFERENCE */}
        {s.structure_preference && (
          <SectionCard title="F — What This Means For Your Schedule">
            <span style={styles.pill}>{humanize(s.structure_preference)}</span>
            <p style={styles.bodyText}>{STRUCTURE_DESC[s.structure_preference] ?? ''}</p>
            <p style={{ ...styles.sectionTitle, margin: '20px 0 8px 0' }}>For your {CHRONOTYPE_LABEL[chronoKey].split(' ')[1]} rhythm</p>
            <div style={styles.strategyGrid}>
              <p style={styles.strategyItem}>💡 {strategy.lightTherapy}</p>
              <p style={styles.strategyItem}>☕ {strategy.caffeine}</p>
              <p style={styles.strategyItem}>😴 {strategy.nap}</p>
            </div>
            <p style={styles.disclaimer}>General guidance, not medical advice — check with a clinician before starting melatonin or light therapy.</p>
          </SectionCard>
        )}

        <p style={styles.frameNote}>This is how you're wired, not what's wrong with you.</p>

        <button style={styles.enterBtn} onClick={onContinue}>
          Enter Circaday →
        </button>
      </div>
    </motion.div>
  )
}

// ─── Styles ────────────────────────────────────────────────────────────────

const styles = {
  // Original reveal screen
  container: {
    minHeight: '100vh',
    backgroundColor: 'var(--bg-base)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 24px',
    position: 'relative',
    overflow: 'hidden',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    maxWidth: '360px',
    zIndex: 1,
  },
  tagline: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    marginBottom: '16px',
  },
  name: {
    fontFamily: "'Fraunces', serif",
    fontSize: '36px',
    fontWeight: '500',
    color: 'var(--text-primary)',
    marginBottom: '24px',
    lineHeight: '1.2',
  },
  description: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    lineHeight: '1.7',
    color: 'var(--text-secondary)',
    marginBottom: '40px',
  },
  decorLine: {
    width: '60px',
    height: '1px',
    backgroundColor: 'var(--border)',
    marginBottom: '40px',
    transformOrigin: 'center',
  },
  ctaButton: {
    width: '100%',
    padding: '18px 32px',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    borderRadius: '20px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    cursor: 'pointer',
    border: 'none',
    transition: 'transform 0.2s ease',
  },
  arrow: { fontSize: '18px' },
  bgGlow: {
    position: 'absolute',
    top: '30%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '400px',
    height: '400px',
    background: 'radial-gradient(circle, rgba(139, 127, 212, 0.1) 0%, transparent 60%)',
    filter: 'blur(60px)',
    pointerEvents: 'none',
  },
  // Breakdown screen
  breakdownContainer: {
    minHeight: '100vh',
    backgroundColor: 'var(--bg-base)',
    overflowY: 'auto',
  },
  breakdownInner: {
    maxWidth: '480px',
    margin: '0 auto',
    padding: '40px 24px 60px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  sectionCard: {
    backgroundColor: 'var(--bg-elevated)',
    borderRadius: '24px',
    padding: '20px',
    borderLeft: '3px solid var(--accent)',
  },
  sectionTitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'var(--text-secondary)',
    marginBottom: '12px',
    margin: '0 0 12px 0',
  },
  chronotypeBadge: {
    fontFamily: "'Fraunces', serif",
    fontSize: '24px',
    fontWeight: '500',
    color: 'var(--text-primary)',
    marginBottom: '16px',
  },
  insightText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    margin: '8px 0 0 0',
  },
  strategyGrid: {
    marginTop: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  strategyTable: {
    marginTop: '16px',
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px',
  },
  strategyCell: {
    backgroundColor: 'rgba(99, 102, 241, 0.06)',
    borderRadius: '24px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  strategyCellLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  strategyCellValue: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    color: 'var(--text-primary)',
    lineHeight: 1.35,
  },
  disclaimer: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
    lineHeight: 1.4,
    margin: '12px 0 0 0',
  },
  frameNote: {
    fontFamily: "'Fraunces', serif",
    fontSize: '16px',
    fontStyle: 'italic',
    color: 'var(--text-secondary)',
    textAlign: 'center',
    margin: '8px 0 0 0',
  },
  strategyItem: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.4,
    margin: 0,
  },
  pill: {
    display: 'inline-block',
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--accent)',
    borderRadius: '999px',
    padding: '4px 12px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    fontWeight: '500',
    letterSpacing: '0.04em',
    marginBottom: '10px',
  },
  bodyText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    margin: 0,
  },
  noteBox: {
    marginTop: '12px',
    backgroundColor: 'rgba(99, 102, 241, 0.06)',
    borderRadius: '24px',
    padding: '12px',
    border: '1px solid rgba(99, 102, 241, 0.15)',
  },
  noteText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    margin: 0,
  },
  dimLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  enterBtn: {
    width: '100%',
    padding: '18px',
    backgroundColor: 'var(--accent)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontSize: '17px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: "'Inter', sans-serif",
    boxShadow: '0 6px 16px rgba(99, 102, 241, 0.25)',
    marginTop: '8px',
  },
}
