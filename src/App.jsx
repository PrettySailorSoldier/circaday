import { useState, useEffect } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { updateProfile, getCurrentUser, fetchProfile } from './lib/db'
import { modifierFromArchetypeId } from './lib/scoring'
import Auth from './components/Auth'
import QuizFlow from './components/QuizFlow'
import ProfileReveal from './components/ProfileReveal'
import CircadianClock from './components/CircadianClock'
import PhaseCard from './components/PhaseCard'
import PlanTab from './components/PlanTab'
import HabitsTab from './components/HabitsTab'
import SystemsTab from './components/SystemsTab'
import BottomNav from './components/BottomNav'
import DaySchedule from './components/DaySchedule'
import MirrorTab from './components/MirrorTab'
import SleepTracker from './components/SleepTracker'
import ProfileTab from './components/ProfileTab'
import MomentumTool from './components/MomentumTool'
import { useArchetype } from './hooks/useArchetype'
import { useCurrentPhase } from './hooks/useCurrentPhase'
import { useToolConfig } from './hooks/useToolConfig'
import { supabase, isRecoveryLink } from './lib/supabase'
import SetNewPassword from './components/SetNewPassword'
import AuroraBackdrop from './components/AuroraBackdrop'
import { readThemePref, resolveTheme, applyTheme } from './lib/theme'
import NextCommitment, { hasVisibleCommitment } from './components/home/NextCommitment'
import { rotatedSurface } from './lib/focusModes'
import StartHelper from './components/home/StartHelper'
import LightCue, { getLightCueKind } from './components/home/LightCue'
import { useTodayTasks } from './hooks/useTodayTasks'
import ZonesHome from './components/home/ZonesHome'
import DeckHome from './components/home/DeckHome'
import LayoutSwitcher, { readLayoutOverride, writeLayoutOverride } from './components/home/LayoutSwitcher'

function Dashboard({ archetype, profile, toolConfig, isSessionActive, onStartSession, onEndSession, onOpenMomentum, onOpenSystems }) {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  const schedule = toolConfig?.schedule?.length ? toolConfig.schedule : (archetype?.arcSchedule || [])
  const currentPhase = useCurrentPhase(schedule)
  const tasksApi = useTodayTasks()
  const [layoutOverride, setLayoutOverride] = useState(readLayoutOverride)

  const baseSurface = toolConfig?.planningSurface ?? 'timeline'
  const autoSurface = toolConfig?.novelty === 'rotate' ? rotatedSurface(baseSurface) : baseSurface
  const surface = layoutOverride ?? autoSurface
  const tone = toolConfig?.tone ?? 'direct'
  const lowStim = toolConfig?.sensory === 'low_stim'
  const [showLayoutPicker, setShowLayoutPicker] = useState(false)
  const lightWakeHour = toolConfig?.wakeHour ?? schedule.find((b) => b.label === 'Warm-up')?.startHour
  const commitmentVisible = hasVisibleCommitment(toolConfig?.fixedBlocks ?? [], toolConfig?.interruptionMode)
  const lightVisible = !!toolConfig?.lightCues && !!getLightCueKind(lightWakeHour)
  // Sensory-sensitive users get one helper card at a time
  const showCommitment = commitmentVisible
  const showLight = lightVisible && !(lowStim && showCommitment)
  const showStartHelper = !(lowStim && (showCommitment || showLight))

  function handleLayoutChange(value) {
    setLayoutOverride(value)
    writeLayoutOverride(value)
  }

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.greeting}>
        <span style={styles.dateText}>
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}
        </span>
        <h1 style={styles.greetingText}>Good {getTimeOfDay()}</h1>
        {toolConfig?.peakSource === 'mirror' && toolConfig.peakWindow && (
          <p style={styles.adaptNote}>
            Deep focus follows your measured peak ({toolConfig.peakWindow.count} sessions)
          </p>
        )}
      </div>

      {lowStim && !showLayoutPicker ? (
        <button
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', cursor: 'pointer', marginBottom: '16px' }}
          onClick={() => setShowLayoutPicker(true)}
        >
          Change layout
        </button>
      ) : (
        <LayoutSwitcher value={layoutOverride} autoValue={autoSurface} onChange={handleLayoutChange} />
      )}
      {showCommitment && (
        <NextCommitment fixedBlocks={toolConfig?.fixedBlocks ?? []} mode={toolConfig?.interruptionMode} tone={tone} />
      )}

      {showLight && (
        <LightCue
          wakeHour={lightWakeHour}
          tone={tone}
        />
      )}

      {showStartHelper && (
        <StartHelper
          startAid={toolConfig?.startAid}
          lowerAversion={toolConfig?.lowerAversion}
          tone={tone}
          onOpenMomentum={onOpenMomentum}
          onOpenSystems={onOpenSystems}
        />
      )}

      {surface === 'zones' && (
        <ZonesHome currentPhase={currentPhase} tasksApi={tasksApi} tone={tone} />
      )}

      {(surface === 'deck' || surface === 'energy_deck') && (
        <DeckHome
          tasksApi={tasksApi}
          askEnergyFirst={surface === 'energy_deck'}
          tone={tone}
          startAid={toolConfig?.startAid}
          goodEnoughPrompt={toolConfig?.goodEnoughPrompt}
        />
      )}

      {surface === 'timeline' && (
        <>
          <CircadianClock
            arcSchedule={schedule}
            currentHour={currentHour}
            currentMinute={currentMinute}
            isSessionActive={isSessionActive}
          />
          {isSessionActive ? (
            <DaySchedule arcSchedule={schedule} currentPhase={currentPhase} onEndSession={onEndSession} />
          ) : (
            <div style={{ width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
              {currentPhase && <PhaseCard phase={currentPhase} />}
              <button
                style={styles.startSessionBtn}
                onClick={() => onStartSession({ schedule, archetype: archetype?.name })}
              >
                {tone === 'invitational' ? 'Start a session?' : 'Start Guided Session'}
              </button>
              {toolConfig?.adaptHelp && (
                <button
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer' }}
                  onClick={() => handleLayoutChange('deck')}
                >
                  {tone === 'invitational' ? 'Plan stopped fitting? You could switch to pick-one mode.' : 'Plan fell apart? Switch to pick-one mode.'}
                </button>
              )}
            </div>
          )}
        </>
      )}

      <button style={{ ...styles.momentumBtn, marginTop: '16px' }} onClick={onOpenMomentum}>
        🚀 Momentum
      </button>
    </div>
  )
}

function getTimeOfDay() {
  const hour = new Date().getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  return 'evening'
}

function MainApp() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const { archetype, profile, loading, reload } = useArchetype()
  const { config: toolConfig, refresh: refreshToolConfig } = useToolConfig(profile)
  const [themePref, setThemePref] = useState(readThemePref)
  const themePhase = useCurrentPhase(toolConfig?.schedule)
  useEffect(() => {
    applyTheme(resolveTheme(themePref, themePhase))
  }, [themePref, themePhase])
  // Sensory-sensitive users: calmer glass + no ambient motion (read by global.css)
  useEffect(() => {
    const low = toolConfig?.sensory === 'low_stim'
    if (low) document.documentElement.dataset.stim = 'low'
    else delete document.documentElement.dataset.stim
  }, [toolConfig?.sensory])
  // Pick up new sleep logs / Mirror sessions whenever the dashboard is opened
  useEffect(() => {
    if (activeTab === 'dashboard') refreshToolConfig()
  }, [activeTab, refreshToolConfig])
  
  // Session State Lifted
  const [isSessionActive, setIsSessionActive] = useState(false)
  const [sessionData, setSessionData] = useState(null)
  
  // Momentum State
  const [showMomentum, setShowMomentum] = useState(false)
  const [workSessionTrigger, setWorkSessionTrigger] = useState(null)

  const handleStartSession = (data) => {
    setSessionData(data)
    setIsSessionActive(true)
  }

  const handleEndSession = () => {
    setIsSessionActive(false)
    setSessionData(null)
  }

  const handleMomentumVictory = (data) => {
    setShowMomentum(false)
    setWorkSessionTrigger({ startTime: new Date(), ...data })
    setActiveTab('mirror')
  }

  // Called by SleepTracker with the full calculateChronotype() result
  async function handleChronotypeUpdate(result) {
    if (!profile?.$id || !result) return
    const updates = {}
    if (result.msfsc != null) updates.msf_sc = result.msfsc
    if (result.socialJetlagMin != null) updates.social_jetlag = Math.min(result.socialJetlagMin, 300)
    if (result.irregular != null) updates.irregular_sleep = result.irregular
    if (result.typicalWakeHour != null) updates.typical_wake_hour = result.typicalWakeHour
    if (result.confidence) updates.sleep_confidence = result.confidence

    // Only re-label the chronotype when the sleep data is reasonably confident
    if (result.chronotype && (result.confidence === 'medium' || result.confidence === 'high')) {
      const modifier = modifierFromArchetypeId(profile.archetype_id) ?? 'deep_diving'
      updates.chronotype_key = result.chronotype
      updates.archetype_id = `${modifier}_${result.chronotype}`
    }

    if (Object.keys(updates).length === 0) return
    const { error } = await updateProfile(profile.$id, updates)
    if (error) console.error('Failed to update chronotype:', error)
    else reload()
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loadingText}>Loading your rhythm...</div>
      </div>
    )
  }

  return (
    <MotionConfig reducedMotion={toolConfig?.sensory === 'low_stim' ? 'always' : 'user'}>
      <div style={styles.appContainer}>
        <AnimatePresence>
          {showMomentum && (
            <MomentumTool 
              onClose={() => setShowMomentum(false)} 
              onStartWorkSession={handleMomentumVictory}
            />
          )}
        </AnimatePresence>

        <div style={styles.mainContent}>
          {activeTab === 'dashboard' && (
            <Dashboard 
              archetype={archetype} 
              profile={profile} 
              toolConfig={toolConfig}
              isSessionActive={isSessionActive}
              onStartSession={handleStartSession}
              onEndSession={handleEndSession}
              onOpenMomentum={() => setShowMomentum(true)}
              onOpenSystems={() => setActiveTab('systems')}
            />
          )}
          {activeTab === 'mirror' && (
            <MirrorTab 
              initialActiveSession={workSessionTrigger} 
              onClearTrigger={() => setWorkSessionTrigger(null)} 
              toolConfig={toolConfig}
            />
          )}
          {activeTab === 'plan' && <PlanTab />}
          {activeTab === 'habits' && <HabitsTab />}
          {activeTab === 'systems' && <SystemsTab />}
          {activeTab === 'profile' && (
            <ProfileTab
              archetype={archetype}
              profile={profile}
              onChronotypeUpdate={handleChronotypeUpdate}
              onProfileSaved={reload}
              toolConfig={toolConfig}
              themePref={themePref}
              onThemePrefChange={setThemePref}
            />
          )}
        </div>
        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </MotionConfig>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quizArchetype, setQuizArchetype] = useState(null)
  const [quizScores, setQuizScores] = useState(null)
  const [savedProfile, setSavedProfile] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [profileError, setProfileError] = useState(false)
  const [recovering, setRecovering] = useState(isRecoveryLink)

  useEffect(() => {
    checkSession()
  }, [])

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function checkSession() {
    setLoading(true)
    const { data: { user } } = await getCurrentUser()
    if (!user) {
      setSession(null)
      setProfile(null)
      setLoading(false)
      return
    }
    // Load the profile BEFORE exposing the session to the routes, so "/" never
    // sees a signed-in user with a not-yet-loaded profile and redirects to the quiz.
    await checkProfile(user.id)
    setSession({ user })
    setLoading(false)
  }

  async function checkProfile(userId) {
    setProfileError(false)
    const { profile: profileData, error } = await fetchProfile(userId)
    if (error) {
      setProfileError(true)
      return
    }
    setProfile(profileData)
  }

  // QuizFlow scores the answers and saves them to Supabase before calling this.
  function handleQuizComplete(archetype, scores, savedProfile) {
    setQuizScores(scores)
    setQuizArchetype(archetype)
    setSavedProfile(savedProfile)
    navigate('/reveal')
  }

  if (loading) {
    return (
      <>
        <AuroraBackdrop />
        <div style={styles.loadingContainer}>
          <div style={styles.loadingText}>Loading...</div>
        </div>
      </>
    )
  }

  if (recovering) {
    return (
      <>
        <AuroraBackdrop />
        <SetNewPassword
          onDone={() => {
            setRecovering(false)
            checkSession()
            navigate('/')
          }}
        />
      </>
    )
  }

  if (profileError) {
    return (
      <>
        <AuroraBackdrop />
        <div style={styles.loadingContainer}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div style={styles.loadingText}>Couldn't load your profile. Check your connection.</div>
            <button
              style={{ padding: '10px 20px', borderRadius: '999px', backgroundColor: 'var(--accent)', color: '#fff', cursor: 'pointer' }}
              onClick={checkSession}
            >
              Try again
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <AuroraBackdrop />
      <Routes>
        <Route path="/auth" element={
          session ? <Navigate to="/" /> : <Auth onLogin={checkSession} />
        } />
        <Route path="/quiz" element={
          !session ? <Navigate to="/auth" /> :
          (profile && !location.state?.retake) ? <Navigate to="/" /> :
          <QuizFlow
            userId={session.user.id}
            onComplete={handleQuizComplete}
          />
        } />
        <Route path="/reveal" element={
          !session ? <Navigate to="/auth" /> :
          !quizArchetype ? <Navigate to="/quiz" /> :
          <ProfileReveal
            archetype={quizArchetype}
            scores={quizScores}
            onContinue={() => {
              setProfile(savedProfile ?? { archetype_id: quizScores?.archetype_id ?? quizArchetype.id })
              navigate('/')
            }}
          />
        } />
        <Route path="/" element={
          !session ? <Navigate to="/auth" /> :
          !profile ? <Navigate to="/quiz" /> :
          <MainApp />
        } />
      </Routes>
    </>
  )
}

const styles = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    backgroundColor: 'var(--bg-base)'
  },
  loadingText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-muted)'
  },
  appContainer: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    backgroundColor: 'var(--bg-base)'
  },
  mainContent: {
    flex: 1,
    paddingBottom: '100px',
    overflowY: 'auto'
  },
  dashboardContainer: {
    padding: '24px 20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  greeting: {
    textAlign: 'center',
    marginBottom: '32px'
  },
  dateText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '10px',
    letterSpacing: '0.08em',
    color: 'var(--text-muted)',
    marginBottom: '4px',
    display: 'block'
  },
  greetingText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '18px',
    fontWeight: '400',
    color: 'var(--text-primary)',
    margin: 0
  },
  adaptNote: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '11px',
    color: 'var(--text-muted)',
    margin: '6px 0 0 0'
  },
  startSessionBtn: {
    backgroundColor: 'var(--accent)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '16px 32px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    width: '100%',
    maxWidth: '280px',
    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)'
  },
  momentumBtn: {
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border)',
    borderRadius: '12px',
    padding: '16px 32px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    width: '100%',
    maxWidth: '280px',
    transition: 'all 0.2s ease'
  },
  activeSessionCard: {
    marginTop: '24px',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderRadius: '16px',
    padding: '24px',
    width: '100%',
    maxWidth: '280px',
    textAlign: 'center',
    border: '1px solid var(--accent)'
  },
  sessionTitle: {
    fontFamily: "'Fraunces', serif",
    fontSize: '18px',
    color: 'var(--accent)',
    margin: '0 0 8px 0'
  },
  sessionGoal: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '14px',
    color: 'var(--text-primary)',
    margin: '0 0 16px 0'
  },
  endSessionBtn: {
    backgroundColor: 'transparent',
    border: '1px solid var(--text-muted)',
    color: 'var(--text-muted)',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '13px',
    cursor: 'pointer'
  },
  profileContainer: {
    padding: '40px 24px',
    textAlign: 'center'
  },
  profileTitle: {
    fontFamily: "'Fraunces', serif",
    fontSize: '28px',
    fontWeight: '500',
    color: 'var(--text-primary)',
    marginBottom: '8px'
  },
  profileTagline: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '12px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    marginBottom: '16px'
  },
  profileDescription: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    color: 'var(--text-secondary)',
    lineHeight: '1.6',
    maxWidth: '320px',
    margin: '0 auto'
  }
}
