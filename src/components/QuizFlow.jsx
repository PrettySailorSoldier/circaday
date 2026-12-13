import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { questions, totalQuestions } from '../data/questions'
import { scoreQuiz } from '../lib/scoring'
import { updateProfileDimensions } from '../lib/db'
import { archetypes, calculateArchetype } from '../data/archetypes'

const SLIDER_DEFAULT = 3

function upsertAnswer(list, payload) {
  const i = list.findIndex((a) => a.questionId === payload.questionId)
  if (i < 0) return [...list, payload]
  const updated = [...list]
  updated[i] = payload
  return updated
}

const PROGRESS_KEY = 'circaday.quizProgress.v1'

// Returns { index, answers } from an unfinished quiz, or null
function readProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null')
    if (!p || !Array.isArray(p.answers)) return null
    const ids = new Set(questions.map((q) => q.id))
    const answers = p.answers.filter((a) => a && ids.has(a.questionId))
    const index = Math.min(Math.max(0, Number(p.index) || 0), questions.length - 1)
    return { index, answers }
  } catch {
    return null
  }
}

function writeProgress(index, answers) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ index, answers }))
  } catch {
    // ignore
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    // ignore
  }
}

export default function QuizFlow({ userId, onComplete }) {
  const [saved] = useState(readProgress)
  const [currentIndex, setCurrentIndex] = useState(saved?.index ?? 0)
  const [answers, setAnswers] = useState(saved?.answers ?? [])
  const [direction, setDirection] = useState(1) // 1 = forward, -1 = back
  const [pendingSelect, setPendingSelect] = useState(null) // for auto-advance delay
  const [finishing, setFinishing] = useState(false)
  const answersRef = useRef(answers)
  useEffect(() => {
    if (!finishing) writeProgress(currentIndex, answers)
  }, [currentIndex, answers, finishing])

  const question = questions[currentIndex]
  const currentAnswer = answers.find((a) => a.questionId === question.id)

  // Auto-advance single_select after 300ms
  useEffect(() => {
    if (pendingSelect === null) return
    const timer = setTimeout(() => {
      setPendingSelect(null)
      advance()
    }, 300)
    return () => clearTimeout(timer)
  }, [pendingSelect])

  function recordAnswer(payload) {
    answersRef.current = upsertAnswer(answersRef.current, payload)
    setAnswers(answersRef.current)
  }

  function handleSelect(option) {
    if (pendingSelect !== null || finishing) return
    recordAnswer({
      questionId: question.id,
      answerId: option.id,
      value: option.value ?? option.social_jetlag ?? option.id,
      social_jetlag: option.social_jetlag,
    })
    setPendingSelect(option.id)
  }

  function handleSlider(val) {
    recordAnswer({
      questionId: question.id,
      answerId: 'slider',
      value: Number(val),
    })
  }

  function handleScale(val) {
    recordAnswer({
      questionId: question.id,
      answerId: String(val),
      value: Number(val),
    })
  }

  function handleTimePair(field, hhmm) {
    if (!hhmm) return
    const prev = currentAnswer?.value ?? question.defaults
    recordAnswer({
      questionId: question.id,
      answerId: 'time_pair',
      value: { ...prev, [field]: hhmm },
    })
  }

  function confirmTimePair() {
    if (!currentAnswer) {
      recordAnswer({ questionId: question.id, answerId: 'time_pair', value: question.defaults })
    }
    advance()
  }

  function handleNext() {
    // An untouched slider still counts — it's resting on its middle value.
    if (question.format === 'slider' && !currentAnswer) handleSlider(SLIDER_DEFAULT)
    advance()
  }

  function advance() {
    if (currentIndex < totalQuestions - 1) {
      setDirection(1)
      setCurrentIndex((i) => i + 1)
    } else {
      finish()
    }
  }

  function goBack() {
    if (currentIndex > 0 && !finishing) {
      setPendingSelect(null)
      setDirection(-1)
      setCurrentIndex((i) => i - 1)
    }
  }

  async function finish() {
    if (finishing) return
    setFinishing(true)
    clearProgress()
    const finalAnswers = answersRef.current
    const scores = scoreQuiz(finalAnswers)
    const archetype =
      archetypes[scores.archetype_id] ??
      calculateArchetype(scores.legacyAnswers) ??
      { id: scores.archetype_id, name: scores.archetype_id, tagline: '', description: '' }

    let savedProfile = null
    try {
      if (userId) {
        const { data } = await updateProfileDimensions(userId, scores, finalAnswers)
        savedProfile = data
      }
    } catch (e) {
      console.error('Failed to save assessment:', e)
    }

    onComplete(archetype, scores, savedProfile)
  }

  const canProceed = !!currentAnswer
  const isLast = currentIndex === totalQuestions - 1

  if (finishing) {
    return (
      <div style={{ ...styles.container, alignItems: 'center', justifyContent: 'center' }}>
        <motion.p
          style={styles.subtext}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          Putting your profile together…
        </motion.p>
      </div>
    )
  }

  const variants = {
    enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
  }

  return (
    <div style={styles.container}>
      {/* Segmented progress — one segment per question */}
      <div style={styles.progressTrack}>
        {questions.map((q, i) => (
          <motion.div
            key={q.id}
            style={styles.progressSegment}
            animate={{
              backgroundColor: i <= currentIndex ? 'var(--accent)' : 'var(--border)',
              opacity: i === currentIndex ? 1 : i < currentIndex ? 0.75 : 1,
            }}
            transition={{ duration: 0.3 }}
          />
        ))}
      </div>

      {saved?.answers?.length > 0 && currentIndex === saved.index && (
        <p style={{ ...styles.subtext, textAlign: 'center', margin: '12px 0 0 0' }}>Picking up where you left off.</p>
      )}

      {/* Back button — always visible, inactive on the first question */}
      <div style={styles.topBar}>
        <button
          style={{ ...styles.backBtn, opacity: currentIndex > 0 ? 1 : 0.3, cursor: currentIndex > 0 ? 'pointer' : 'default' }}
          onClick={goBack}
          disabled={currentIndex === 0}
          aria-label="Previous question"
        >
          ← Back
        </button>
        <span style={styles.counter}>{currentIndex + 1} of {totalQuestions}</span>
      </div>

      {/* Question screen */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={question.id}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.28, ease: 'easeInOut' }}
          style={styles.questionPane}
        >
          <span style={styles.sectionLabel}>
            {question.section} · {question.sectionIndex} OF {question.sectionTotal}
          </span>

          <h2 style={styles.questionText}>{question.question}</h2>

          {question.subtext && (
            <p style={styles.subtext}>{question.subtext}</p>
          )}

          {/* Single select */}
          {question.format === 'single_select' && (
            <div style={styles.options}>
              {question.options.map((opt) => {
                const selected = currentAnswer?.answerId === opt.id
                const isPending = pendingSelect === opt.id
                return (
                  <motion.button
                    key={opt.id}
                    style={{
                      ...styles.optionCard,
                      ...(selected || isPending ? styles.optionSelected : {}),
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelect(opt)}
                  >
                    {opt.label}
                  </motion.button>
                )
              })}
            </div>
          )}

          {/* Slider */}
          {question.format === 'slider' && (
            <div style={styles.sliderWrap}>
              <input
                type="range"
                min={question.min}
                max={question.max}
                step={1}
                value={currentAnswer?.value ?? SLIDER_DEFAULT}
                onChange={(e) => handleSlider(e.target.value)}
                style={styles.slider}
              />
              <div style={styles.sliderLabels}>
                <span>{question.sliderMin}</span>
                <span>{question.sliderMax}</span>
              </div>
              <div style={styles.sliderValue}>
                {currentAnswer?.value ?? SLIDER_DEFAULT}
              </div>
              <button
                style={{ ...styles.nextBtn, marginTop: '32px' }}
                onClick={handleNext}
              >
                {isLast ? 'See My Profile' : 'Next →'}
              </button>
            </div>
          )}

          {/* Scale 1–5 */}
          {question.format === 'scale_5' && (
            <div style={styles.scaleWrap}>
              <div style={styles.scaleDots}>
                {[1, 2, 3, 4, 5].map((v) => {
                  const selected = currentAnswer?.value === v
                  return (
                    <motion.button
                      key={v}
                      style={{
                        ...styles.scaleDot,
                        ...(selected ? styles.scaleDotSelected : {}),
                      }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleScale(v)}
                    >
                      {v}
                    </motion.button>
                  )
                })}
              </div>
              <div style={styles.scaleLabels}>
                <span>{question.scaleMin}</span>
                <span>{question.scaleMax}</span>
              </div>
              <button
                style={{
                  ...styles.nextBtn,
                  marginTop: '32px',
                  opacity: canProceed ? 1 : 0.4,
                }}
                disabled={!canProceed}
                onClick={handleNext}
              >
                {isLast ? 'See My Profile' : 'Next →'}
              </button>
            </div>
          )}

          {/* Time pair (fall asleep / wake up) */}
          {question.format === 'time_pair' && (
            <div style={styles.sliderWrap}>
              {[['bed', question.bedLabel], ['wake', question.wakeLabel]].map(([field, label]) => (
                <div key={field} style={styles.timeRow}>
                  <span style={styles.timeLabel}>{label}</span>
                  <input
                    type="time"
                    step="900"
                    value={(currentAnswer?.value ?? question.defaults)[field]}
                    onChange={(e) => handleTimePair(field, e.target.value)}
                    style={styles.timeInput}
                  />
                </div>
              ))}
              <button style={{ ...styles.nextBtn, marginTop: '24px' }} onClick={confirmTimePair}>
                {isLast ? 'See My Profile' : 'Next →'}
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: 'var(--bg-base)',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
  },
  progressTrack: {
    display: 'flex',
    gap: '4px',
    width: '100%',
    padding: '14px 20px 0',
    boxSizing: 'border-box',
    flexShrink: 0,
  },
  progressSegment: {
    flex: 1,
    height: '4px',
    borderRadius: '2px',
    backgroundColor: 'var(--border)',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px 0',
    minHeight: '44px',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '15px',
    cursor: 'pointer',
    padding: '4px 0',
  },
  counter: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginLeft: 'auto',
  },
  questionPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '32px 24px 48px',
    maxWidth: '480px',
    margin: '0 auto',
    width: '100%',
    boxSizing: 'border-box',
  },
  sectionLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    letterSpacing: '0.1em',
    color: 'var(--accent)',
    marginBottom: '20px',
    display: 'block',
  },
  questionText: {
    fontFamily: "'Fraunces', serif",
    fontSize: '28px',
    fontWeight: '500',
    color: 'var(--text-primary)',
    lineHeight: 1.25,
    margin: '0 0 12px 0',
  },
  subtext: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    margin: '0 0 28px 0',
  },
  options: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginTop: '8px',
  },
  optionCard: {
    width: '100%',
    minHeight: '60px',
    padding: '16px 20px',
    backgroundColor: 'var(--bg-elevated)',
    border: '1.5px solid var(--border)',
    borderRadius: '24px',
    color: 'var(--text-primary)',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    lineHeight: 1.4,
  },
  optionSelected: {
    border: '1.5px solid var(--accent)',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  sliderWrap: {
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  slider: {
    width: '100%',
    accentColor: 'var(--accent)',
    cursor: 'pointer',
    height: '6px',
  },
  sliderLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginTop: '8px',
  },
  sliderValue: {
    textAlign: 'center',
    fontSize: '32px',
    fontFamily: "'Fraunces', serif",
    color: 'var(--accent)',
    marginTop: '16px',
  },
  scaleWrap: {
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  scaleDots: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
  },
  scaleDot: {
    flex: 1,
    minHeight: '60px',
    border: '1.5px solid var(--border)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    fontSize: '20px',
    fontFamily: "'Fraunces', serif",
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  scaleDotSelected: {
    border: '1.5px solid var(--accent)',
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--accent)',
  },
  scaleLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginTop: '8px',
  },
  timeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    marginBottom: '16px',
    width: '100%',
  },
  timeLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    color: 'var(--text-secondary)',
  },
  timeInput: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '18px',
    padding: '10px 14px',
    borderRadius: '16px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    colorScheme: 'dark',
  },
  nextBtn: {
    width: '100%',
    padding: '18px',
    backgroundColor: 'var(--accent)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontSize: '17px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 6px 16px rgba(99, 102, 241, 0.25)',
    fontFamily: "'Inter', sans-serif",
  },
}
