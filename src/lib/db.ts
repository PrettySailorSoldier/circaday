// src/lib/db.ts
// All database calls (Supabase). Function names and return shapes match the old Appwrite version.
// Rows get a `$id` alias (= id) so components written for Appwrite keep working.

import { supabase } from './supabase'
import { localDateStr, localDaysAgo } from './dates'
import { sleepWindow, sleepCorrectedMSF, chronotypeFromMSF, toClockHours, toDecimalHour, mean, stdDev } from './chronotype'

// ============ HELPERS ============

/**
 * Calculates duration in minutes between two HH:MM strings.
 * Handles midnight crossing (e.g., 23:00 to 07:00 = 480 mins).
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number)
  const [endH, endM] = endTime.split(':').map(Number)

  let startTotal = startH * 60 + startM
  let endTotal = endH * 60 + endM

  if (startTotal > endTotal) {
    endTotal += 24 * 60
  }

  return endTotal - startTotal
}

/**
 * Formats minutes into "7h 15m" or similar.
 */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const withId = (row: any) => (row ? { ...row, $id: row.id } : row)
const withIds = (rows: any[] | null) => (rows || []).map(withId)

function daysAgoDate(days: number): string {
  return localDaysAgo(days)
}

// ============ AUTH HELPERS ============

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getSession()
  const user = data?.session?.user ?? null
  return { data: { user }, error }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// ============ SLEEP LOGS ============

export async function createSleepLog(userId: string, logData: any) {
  const duration_min = calculateDuration(logData.bedtime, logData.wake_time)
  const { data, error } = await supabase
    .from('sleep_logs')
    .insert({ user_id: userId, ...logData, duration_min })
    .select()
    .single()
  if (error) console.error('Error creating sleep log:', error)
  return { data: withId(data), error }
}

export async function getSleepLogs(userId: string, limitDays = 30) {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', daysAgoDate(limitDays))
    .order('log_date', { ascending: false })
    .limit(100)
  if (error) {
    console.error('Error fetching sleep logs:', error)
    return { data: [], error }
  }
  return { data: withIds(data), error: null }
}

export async function updateSleepLog(logId: string, updates: any) {
  const payload = { ...updates }
  if (updates.bedtime && updates.wake_time) {
    payload.duration_min = calculateDuration(updates.bedtime, updates.wake_time)
  }
  const { data, error } = await supabase
    .from('sleep_logs')
    .update(payload)
    .eq('id', logId)
    .select()
    .single()
  if (error) console.error('Error updating sleep log:', error)
  return { data: withId(data), error }
}

// Pure function — no database calls, safe to use client-side too
export function calculateChronotype(sleepLogs: any[]) {
  const windows = (sleepLogs || [])
    .map((log) => ({ log, w: sleepWindow(log.bedtime, log.wake_time) }))
    .filter((x) => x.w !== null)

  // Free days only count when no alarm was used (an alarm hides your natural timing)
  const free = windows.filter((x) => x.log.is_free_day && !x.log.used_alarm)
  const work = windows.filter((x) => !x.log.is_free_day)

  // Irregular sleep: mid-sleep swings more than 1.5 h (standard deviation) across a week+ of logs
  const allMids = windows.map((x) => x.w.midUnwrapped)
  const irregular = allMids.length >= 7 ? stdDev(allMids) > 1.5 : null

  const wakeSource = work.length >= 3 ? work : windows
  const typicalWakeHour = wakeSource.length >= 3
    ? Math.round(mean(wakeSource.map((x) => toDecimalHour(x.log.wake_time)))) % 24
    : null

  if (free.length < 3) {
    return {
      chronotype: null,
      confidence: 'insufficient',
      freeDaysUsed: free.length,
      msfsc: null,
      socialJetlagMin: null,
      irregular,
      typicalWakeHour,
    }
  }

  const msf = mean(free.map((x) => x.w.midUnwrapped))
  const freeDur = mean(free.map((x) => x.w.durationH))
  const workDur = work.length >= 3 ? mean(work.map((x) => x.w.durationH)) : undefined
  const msfsc = sleepCorrectedMSF(msf, freeDur, workDur)
  const socialJetlagMin = work.length >= 3
    ? Math.round(Math.abs(msf - mean(work.map((x) => x.w.midUnwrapped))) * 60)
    : null

  const confidence = free.length >= 7 ? 'high' : free.length >= 4 ? 'medium' : 'low'

  return {
    chronotype: chronotypeFromMSF(msfsc),
    confidence,
    freeDaysUsed: free.length,
    msfsc: toClockHours(msfsc),
    socialJetlagMin,
    irregular,
    typicalWakeHour,
  }
}

// ============ PROFILES ============

export async function getProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }
  return withId(data)
}

// Like getProfile, but tells "no profile yet" apart from "couldn't load"
export async function fetchProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) {
    console.error('Error fetching profile:', error)
    return { profile: null, error }
  }
  return { profile: withId(data), error: null }
}

export async function createProfile(userId: string, archetypeId: string, quizAnswers: any) {
  const answersStr = typeof quizAnswers === 'object' ? JSON.stringify(quizAnswers) : quizAnswers
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, archetype_id: archetypeId, quiz_answers: answersStr }, { onConflict: 'id' })
    .select()
    .single()
  if (error) console.error('Error creating profile:', error)
  return { data: withId(data), error }
}

export async function updateProfile(userId: string, updates: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  if (error) console.error('Error updating profile:', error)
  return { data: withId(data), error }
}

const DIMENSION_FIELDS = [
  'assessment_version',
  'chronotype_score', 'chronotype_key', 'msf_sc', 'social_jetlag', 'irregular_sleep',
  'typical_wake_hour', 'sleep_confidence',
  'productivity_style', 'interruption_style', 'pressure_response', 'structure_preference',
  'procrastination_type', 'interest_driven', 'perfectionism_worry', 'demand_avoidance',
  'initiation_difficulty', 'dread_score', 'confidence_score', 'distractibility_score',
  'tm_structure', 'tm_protect', 'tm_adapt', 'follow_through', 'accountability',
  'habit_tendency', 'demand_response', 'system_pattern',
  'hyperfocus_tendency', 'sensory_sensitivity', 'environment_pref',
]

// Insert or update this user's profile row
async function upsertProfile(userId: string, payload: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...payload }, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return withId(data)
}

/**
 * Saves the assessment result: archetype, raw answers and all dimensional scores.
 * Works for new users (creates the profile) and retakes (updates it).
 * If the full save fails, it still saves archetype_id + quiz_answers so the user can get into the app.
 */
export async function updateProfileDimensions(userId: string, scores: Record<string, unknown>, quizAnswers?: unknown) {
  const base: Record<string, unknown> = {}
  if (scores.archetype_id !== undefined) base.archetype_id = scores.archetype_id
  if (quizAnswers !== undefined) {
    base.quiz_answers = typeof quizAnswers === 'string' ? quizAnswers : JSON.stringify(quizAnswers)
  }

  const payload: Record<string, unknown> = { ...base }
  for (const key of DIMENSION_FIELDS) {
    if (scores[key] !== undefined && scores[key] !== null) payload[key] = scores[key]
  }

  try {
    const data = await upsertProfile(userId, payload)
    return { data, error: null }
  } catch (error) {
    console.error('Error saving profile dimensions:', error)
    try {
      const data = await upsertProfile(userId, base)
      return { data, error }
    } catch (fallbackError) {
      console.error('Error saving base profile:', fallbackError)
      return { data: null, error: fallbackError }
    }
  }
}

// ============ DAILY INTENTIONS ============

export async function getTodayIntention(userId: string) {
  const today = localDateStr()
  const { data, error } = await supabase
    .from('intentions')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
    .maybeSingle()
  if (error) {
    console.error('Error fetching intention:', error)
    return null
  }
  return withId(data)
}

export async function saveIntention(userId: string, framework: string, content: any) {
  const today = localDateStr()
  const contentStr = typeof content === 'object' ? JSON.stringify(content) : content
  const { data, error } = await supabase
    .from('intentions')
    .upsert({ user_id: userId, date: today, framework, content: contentStr }, { onConflict: 'user_id,date' })
    .select()
    .single()
  if (error) console.error('Error saving intention:', error)
  return { data: withId(data), error }
}

// ============ HABITS ============

export async function getHabits(userId: string) {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (error) {
    console.error('Error fetching habits:', error)
    return []
  }
  return withIds(data)
}

export async function createHabit(userId: string, name: string, color: string) {
  const { data, error } = await supabase
    .from('habits')
    .insert({ user_id: userId, name, color })
    .select()
    .single()
  if (error) console.error('Error creating habit:', error)
  return { data: withId(data), error }
}

export async function deleteHabit(habitId: string) {
  const { error } = await supabase.from('habits').delete().eq('id', habitId)
  if (error) console.error('Error deleting habit:', error)
  return { error }
}

// ============ HABIT LOGS ============

export async function getHabitLogs(userId: string, days = 35) {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('logged_date', daysAgoDate(days))
  if (error) {
    console.error('Error fetching habit logs:', error)
    return []
  }
  return withIds(data)
}

export async function toggleHabitLog(userId: string, habitId: string, date: string) {
  const { data: existing, error: findError } = await supabase
    .from('habit_logs')
    .select('id')
    .eq('habit_id', habitId)
    .eq('logged_date', date)
    .maybeSingle()
  if (findError) {
    console.error('Error toggling habit log:', findError)
    return { error: findError }
  }

  if (existing) {
    const { error } = await supabase.from('habit_logs').delete().eq('id', existing.id)
    if (error) console.error('Error deleting habit log:', error)
    return { deleted: true, error }
  }

  const { data, error } = await supabase
    .from('habit_logs')
    .insert({ user_id: userId, habit_id: habitId, logged_date: date })
    .select()
    .single()
  if (error) console.error('Error creating habit log:', error)
  return { data: withId(data), deleted: false, error }
}

// ============ SYSTEMS ============

export async function getSystems(userId: string) {
  const { data, error } = await supabase
    .from('systems')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (error) {
    console.error('Error fetching systems:', error)
    return []
  }
  return withIds(data)
}

export async function createSystem(userId: string, ruleText: string, category: string) {
  const { data, error } = await supabase
    .from('systems')
    .insert({ user_id: userId, rule_text: ruleText, category, is_active: true })
    .select()
    .single()
  if (error) console.error('Error creating system:', error)
  return { data: withId(data), error }
}

export async function updateSystemActive(systemId: string, isActive: boolean) {
  const { data, error } = await supabase
    .from('systems')
    .update({ is_active: isActive })
    .eq('id', systemId)
    .select()
    .single()
  if (error) console.error('Error updating system:', error)
  return { data: withId(data), error }
}

export async function deleteSystem(systemId: string) {
  const { error } = await supabase.from('systems').delete().eq('id', systemId)
  if (error) console.error('Error deleting system:', error)
  return { error }
}

// ============ WORK SESSIONS (Mirror) ============

export async function createWorkSession(userId: string, sessionData: any) {
  const { data, error } = await supabase
    .from('work_sessions')
    .insert({
      user_id: userId,
      started_at: sessionData.started_at,
      ended_at: sessionData.ended_at,
      duration_min: sessionData.duration_min,
      task_type: sessionData.task_type,
      environment: sessionData.environment,
      energy_in: sessionData.energy_in,
      quality_out: sessionData.quality_out,
      was_planned: sessionData.was_planned,
      was_interrupted: sessionData.was_interrupted,
      notes: sessionData.notes || null,
      break_mode: sessionData.break_mode ?? null,
    })
    .select()
    .single()
  if (error) console.error('Error creating work session:', error)
  return { data: withId(data), error }
}

export async function getWorkSessions(userId: string, limitDays = 30) {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - limitDays)
  const { data, error } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('started_at', cutoff.toISOString())
    .order('started_at', { ascending: false })
    .limit(200)
  if (error) {
    console.error('Error fetching work sessions:', error)
    return []
  }
  return withIds(data)
}

export async function deleteWorkSession(sessionId: string) {
  const { error } = await supabase.from('work_sessions').delete().eq('id', sessionId)
  if (error) console.error('Error deleting work session:', error)
  return { error }
}
