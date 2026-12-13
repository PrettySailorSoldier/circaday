import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — check .env and Vercel env vars.')
}

// Read before the client consumes the URL hash: true when the user arrived from a password-reset email
export const isRecoveryLink =
  typeof window !== 'undefined' && window.location.hash.includes('type=recovery')

// Sessions persist in localStorage and refresh automatically.
export const supabase = createClient(url as string, key as string)
