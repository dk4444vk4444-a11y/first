import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://phzdjdehdpfzjwjablcy.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBoemRqZGVoZHBmemp3amFibGN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTAzMTAsImV4cCI6MjA5MTkyNjMxMH0.J4cXxheEP690YWcYaN7GTkDOPYm5RIAa4iwHw4Sdbms'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    // Use a custom storage key to avoid lock conflicts from stale sessions
    storageKey: 'smartseg-auth',
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
})
