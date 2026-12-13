// src/hooks/useTodayTasks.js
import { useState, useCallback } from 'react'
import { loadTasks, saveTasks, makeTask } from '../lib/todayTasks'
import { localDateStr } from '../lib/dates'
import { recordWin } from '../lib/winLog'

export function useTodayTasks() {
  const [tasks, setTasks] = useState(loadTasks)

  const update = useCallback((fn) => {
    setTasks((prev) => {
      const next = fn(prev)
      saveTasks(next)
      return next
    })
  }, [])

  return {
    tasks,
    add: (title, kind, energy) => {
      if (!title || !title.trim()) return
      update((prev) => [...prev, makeTask(title, kind, energy)])
    },
    toggle: (id) => {
      // Record the win outside the state updater: StrictMode runs updaters twice in development
      const task = tasks.find((t) => t.id === id)
      if (task && !task.done) recordWin()
      update((prev) => prev.map((t) => (
        t.id === id ? { ...t, done: !t.done, doneOn: !t.done ? localDateStr() : null } : t
      )))
    },
    remove: (id) => update((prev) => prev.filter((t) => t.id !== id)),
    clearDone: () => update((prev) => prev.filter((t) => !t.done)),
  }
}

export default useTodayTasks
