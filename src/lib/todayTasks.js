// src/lib/todayTasks.js
// Lightweight "today" task list for the home layouts.
// Stored per browser in localStorage. Storage can be unavailable, so every access is wrapped.

import { localDateStr } from './dates'

const KEY = 'circaday.todayTasks.v1'

export const TASK_KINDS = [
  { id: 'focus', label: 'Focus', icon: '🎯' },
  { id: 'admin', label: 'Admin', icon: '📋' },
  { id: 'creative', label: 'Creative', icon: '🎨' },
  { id: 'rest', label: 'Care', icon: '🌿' },
]

export const ENERGY_LEVELS = [
  { id: 1, label: 'Low' },
  { id: 2, label: 'Medium' },
  { id: 3, label: 'High' },
]

// Done tasks from earlier days are dropped on load; open tasks carry over
export function loadTasks() {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    if (!Array.isArray(arr)) return []
    const today = localDateStr()
    return arr.filter((t) => !t.done || t.doneOn === today)
  } catch {
    return []
  }
}

export function saveTasks(tasks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(tasks))
  } catch {
    // storage unavailable — keep working in memory
  }
}

export function makeTask(title, kind = 'focus', energy = 2) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim(),
    kind,
    energy,
    done: false,
    createdAt: new Date().toISOString(),
  }
}

// Open tasks that fit the energy you have first (hardest that still fits at the top), then the rest
export function pickForEnergy(tasks, energy, count = 3) {
  const open = tasks.filter((t) => !t.done)
  const fits = open.filter((t) => t.energy <= energy).sort((a, b) => b.energy - a.energy)
  const rest = open.filter((t) => t.energy > energy).sort((a, b) => a.energy - b.energy)
  return [...fits, ...rest].slice(0, count)
}

export function kindForPhase(phase) {
  const type = phase?.type
  if (type === 'focus' || type === 'deep_work') return 'focus'
  if (type === 'creative' || type === 'social') return 'creative'
  if (type === 'rest' || type === 'fixed') return 'rest'
  return 'admin'
}
