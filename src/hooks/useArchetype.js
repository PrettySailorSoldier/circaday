import { useState, useEffect, useCallback } from 'react'
import { getCurrentUser, getProfile } from '../lib/db'
import { archetypes } from '../data/archetypes'

export function useArchetype() {
  const [archetype, setArchetype] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Safe to call again after edits: it does not flip `loading` back on, so there is no loading flash
  const loadArchetype = useCallback(async () => {
    try {
      const { data: { user } } = await getCurrentUser()
      if (!user) return

      const userProfile = await getProfile(user.id)
      if (userProfile) {
        if (userProfile.quiz_answers && typeof userProfile.quiz_answers === 'string') {
          try {
            userProfile.quiz_answers = JSON.parse(userProfile.quiz_answers)
          } catch (e) {
            console.error('Failed to parse quiz_answers', e)
          }
        }
        setProfile(userProfile)
        if (userProfile.archetype_id && archetypes[userProfile.archetype_id]) {
          setArchetype(archetypes[userProfile.archetype_id])
        }
      }
    } catch (err) {
      console.error('Error loading archetype:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadArchetype()
  }, [loadArchetype])

  return { archetype, profile, loading, error, reload: loadArchetype }
}

export default useArchetype
