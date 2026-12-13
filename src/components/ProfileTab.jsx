import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import SleepTracker from './SleepTracker'
import FixedBlocksEditor from './FixedBlocksEditor'
import { signOut } from '../lib/db'
import { writeThemePref } from '../lib/theme'
import { chronotypeKeyFromArchetypeId, chronotypeKeyFromScore } from '../lib/scoring'

const humanize = (str) => (str ? str.replace(/_/g, ' ') : '')
const hasValue = (v) => v !== undefined && v !== null

const CHRONOTYPE_LABEL = { lion: '🦁 Lion', bear: '🐻 Bear', wolf: '🐺 Wolf', dolphin: '🐬 Dolphin' }

function ScoreBar({ label, value, max = 10 }) {
  return (
    <div style={{ marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
        <span style={styles.barLabel}>{label}</span>
        <span style={styles.barValue}>{value ?? '—'}/{max}</span>
      </div>
      <div style={styles.barTrack}>
        <motion.div
          style={styles.barFill}
          initial={{ width: 0 }}
          animate={{ width: `${((value ?? 0) / max) * 100}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

export default function ProfileTab({ archetype, profile, onChronotypeUpdate, onProfileSaved, toolConfig, themePref, onThemePrefChange }) {
  const navigate = useNavigate()
  // The archetype id carries the current chronotype (sleep calibration can update it).
  const chronoKey =
    chronotypeKeyFromArchetypeId(profile?.archetype_id) ??
    chronotypeKeyFromScore(profile?.chronotype_score)
  const productivityStyle = profile?.productivity_style
  const procrastinationType = profile?.procrastination_type
  const habitTendency = profile?.habit_tendency
  const hasBars = [profile?.initiation_difficulty, profile?.hyperfocus_tendency, profile?.sensory_sensitivity].some(hasValue)
  const hasDimensions = hasBars || productivityStyle || procrastinationType || habitTendency

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <p style={styles.tagline}>{archetype?.tagline}</p>
        <h1 style={styles.name}>{archetype?.name}</h1>
      </div>

      <div style={styles.card}>
        <p style={styles.cardLabel}>What your plan is based on</p>
        <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
          {toolConfig?.dataConfidence === 'data'
            ? 'Mostly your logged sleep and Mirror sessions. What you actually do now outranks the quiz.'
            : toolConfig?.dataConfidence === 'mixed'
              ? 'Your quiz answers plus your sleep log. Logging Mirror sessions will sharpen your focus window.'
              : 'Your quiz answers so far. Log sleep and Mirror sessions and the plan will adjust to what you actually do.'}
          {' '}Animal names are nicknames for where you sit on a spectrum, not diagnoses.
        </p>
      </div>

      {/* Chronotype badge */}
      {chronoKey && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Chronotype</p>
          <div style={styles.chronotypeRow}>
            <span style={styles.chronotypeBadge}>{CHRONOTYPE_LABEL[chronoKey] ?? chronoKey}</span>
            {hasValue(profile?.chronotype_score) && (
              <span style={styles.chronoScore}>{profile.chronotype_score}<span style={styles.chronoScoreMax}>/100</span></span>
            )}
          </div>
          {hasValue(profile?.chronotype_score) && (
            <div style={styles.chronoBar}>
              <span style={styles.chronoEdge}>Early bird</span>
              <div style={styles.chronoTrack}>
                <motion.div
                  style={{ ...styles.chronoFill, width: `${profile.chronotype_score}%` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${profile.chronotype_score}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
              <span style={styles.chronoEdge}>Night owl</span>
            </div>
          )}
        </div>
      )}

      {/* Trait pills */}
      {(productivityStyle || procrastinationType || habitTendency) && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Your Traits</p>
          <div style={styles.pillRow}>
            {productivityStyle && <span style={styles.pill}>{humanize(productivityStyle)}</span>}
            {procrastinationType && <span style={styles.pill}>{humanize(procrastinationType)}</span>}
            {habitTendency && <span style={styles.pill}>{humanize(habitTendency)}</span>}
          </div>
        </div>
      )}

      {/* Scored bars */}
      {hasBars && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Focus Profile</p>
          <ScoreBar label="Initiation difficulty" value={profile.initiation_difficulty} />
          <ScoreBar label="Hyperfocus tendency" value={profile.hyperfocus_tendency} />
          <ScoreBar label="Sensory sensitivity" value={profile.sensory_sensitivity} />
        </div>
      )}

      {/* Profiles from the original 5-question quiz have no dimensions yet */}
      {!hasDimensions && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Your Dimensions</p>
          <p style={styles.emptyText}>
            Take the full assessment to see how you start tasks, focus and build habits. It takes about five minutes.
          </p>
        </div>
      )}

      {/* Fixed commitments */}
      <FixedBlocksEditor profile={profile} onSaved={onProfileSaved} />

      {/* Sleep calibration — compares against the chronotype, not the full archetype id */}
      <SleepTracker
        currentArchetypeId={chronoKey}
        onChronotypeUpdate={onChronotypeUpdate}
      />

      {/* Optional ADHD screener link — never a diagnosis */}
      {(profile?.hyperfocus_tendency >= 7 || profile?.distractibility_score >= 7 || profile?.initiation_difficulty >= 7) && (
        <div style={styles.card}>
          <p style={styles.cardLabel}>Curious about ADHD traits?</p>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 8px 0' }}>
            Some of your answers overlap with common ADHD experiences. That's not a diagnosis. If you want to explore it,
            the WHO's free 6-question ASRS screener is a starting point, and a clinician can give you a real answer.
          </p>
          <a
            href="https://www.hcp.med.harvard.edu/ncs/asrs.php"
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--accent)' }}
          >
            ASRS screener (Harvard / WHO) ↗
          </a>
        </div>
      )}

      <div style={styles.card}>
        <p style={styles.cardLabel}>Appearance</p>
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'auto', label: 'Auto' },
            { id: 'dawn', label: 'Dawn' },
            { id: 'dusk', label: 'Dusk' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => { writeThemePref(opt.id); onThemePrefChange?.(opt.id) }}
              style={{
                flex: 1,
                padding: '8px 0',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                fontSize: '13px',
                cursor: 'pointer',
                backgroundColor: themePref === opt.id ? 'var(--accent)' : 'transparent',
                color: themePref === opt.id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 0 0', lineHeight: 1.5 }}>
          Auto switches to the darker Dusk look during your wind-down and sleep hours.
        </p>
      </div>

      {/* Retake */}
      <button style={styles.retakeBtn} onClick={() => navigate('/quiz', { state: { retake: true } })}>
        {hasDimensions ? 'Retake Assessment' : 'Take the Full Assessment'}
      </button>
      <button
        style={{ ...styles.retakeBtn, marginTop: '8px', opacity: 0.7 }}
        onClick={async () => {
          await signOut()
          window.location.href = '/auth'
        }}
      >
        Sign out
      </button>
    </div>
  )
}

const styles = {
  container: {
    padding: '24px 20px 80px',
    maxWidth: '480px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  header: {
    textAlign: 'center',
    paddingBottom: '8px',
  },
  tagline: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    margin: '0 0 8px 0',
  },
  name: {
    fontFamily: "'Fraunces', serif",
    fontSize: '28px',
    fontWeight: '500',
    color: 'var(--text-primary)',
    margin: 0,
  },
  card: {
    backgroundColor: 'var(--bg-elevated)',
    borderRadius: '24px',
    padding: '16px',
  },
  cardLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'var(--text-secondary)',
    margin: '0 0 12px 0',
  },
  chronotypeRow: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: '12px',
  },
  chronotypeBadge: {
    fontFamily: "'Fraunces', serif",
    fontSize: '22px',
    color: 'var(--text-primary)',
  },
  chronoScore: {
    fontFamily: "'Fraunces', serif",
    fontSize: '20px',
    color: 'var(--accent)',
  },
  chronoScoreMax: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginLeft: '2px',
  },
  emptyText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    margin: 0,
  },
  chronoBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  chronoEdge: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '10px',
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
  },
  chronoTrack: {
    flex: 1,
    height: '5px',
    backgroundColor: 'var(--border)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  chronoFill: {
    height: '100%',
    backgroundColor: 'var(--accent)',
    borderRadius: '3px',
  },
  pillRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  pill: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--accent)',
    borderRadius: '999px',
    padding: '5px 14px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    fontWeight: '500',
    letterSpacing: '0.03em',
  },
  barLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '13px',
    color: 'var(--text-primary)',
  },
  barValue: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  barTrack: {
    height: '5px',
    backgroundColor: 'var(--border)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: 'var(--accent)',
    borderRadius: '3px',
  },
  retakeBtn: {
    width: '100%',
    padding: '14px',
    backgroundColor: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: '20px',
    color: 'var(--text-secondary)',
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    cursor: 'pointer',
    marginTop: '4px',
  },
}
