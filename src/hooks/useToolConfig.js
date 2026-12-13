// src/hooks/useToolConfig.js
import { useEffect, useMemo, useState, useCallback } from 'react'
import { getCurrentUser, getSleepLogs, getWorkSessions, calculateChronotype } from '../lib/db'
import { computeMirrorStats } from '../lib/mirrorStats'
import { deriveToolConfig } from '../lib/toolConfig'
import { generateSchedule } from '../lib/scheduleEngine'

export function useToolConfig(profile) {
  const [sleepStats, setSleepStats] = useState(null)
  const [mirrorStats, setMirrorStats] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const { data: { user } } = await getCurrentUser()
        if (!user || cancelled) return
        const [sleepRes, sessions] = await Promise.all([
          getSleepLogs(user.id, 30),
          getWorkSessions(user.id, 60),
        ])
        if (cancelled) return
        setSleepStats(calculateChronotype(sleepRes?.data ?? []))
        setMirrorStats(computeMirrorStats(sessions ?? []))
      } catch (e) {
        console.error('useToolConfig load:', e)
      }
    }
    load()
    return () => { cancelled = true }
  }, [refreshKey])

  const config = useMemo(() => {
    const base = deriveToolConfig(profile, sleepStats, mirrorStats)
    const schedule = generateSchedule({
      chronotypeKey: base.chronotypeKey,
      wakeHour: base.wakeHour,
      peakWindow: base.peakWindow,
      fixedBlocks: base.fixedBlocks,
    })
    return { ...base, schedule }
  }, [profile, sleepStats, mirrorStats])

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  return { config, refresh }
}

export default useToolConfig
