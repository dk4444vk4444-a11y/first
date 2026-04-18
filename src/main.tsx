import './index.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

// Clear stale Supabase auth lock on startup to prevent deadlocks
// This happens when the app was previously run with a different storage key
try {
  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    // Remove old default supabase keys (we now use 'smartseg-auth')
    if (key && key.startsWith('sb-phzdjdehdpfzjwjablcy-auth') && !key.startsWith('smartseg-auth')) {
      keysToRemove.push(key)
    }
  }
  keysToRemove.forEach(k => localStorage.removeItem(k))
} catch {
  // Ignore any localStorage errors
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
