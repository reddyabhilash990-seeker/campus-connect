import { useState, useEffect } from 'react'
import { GraduationCap, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Hero from './sections/Hero'
import Features from './sections/Features'
import About from './sections/About'
import Community from './sections/Community'

import Signup from './components/Signup'
import Login from './components/Login'
import Dashboard from './components/Dashboard'

import { supabase } from './lib/supabase'
import { logoutStudent } from './lib/auth'
import { testSupabase } from './lib/testSupabase'

function App() {
  const [page, setPage] = useState('home')
  const [student, setStudent] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [recoveryPassword, setRecoveryPassword] = useState('')
  const [recoveryConfirm, setRecoveryConfirm] = useState('')
  const [showRecoveryPw, setShowRecoveryPw] = useState(false)
  const [recoverySaving, setRecoverySaving] = useState(false)
  const [recoveryMsg, setRecoveryMsg] = useState('')
  const [recoveryError, setRecoveryError] = useState('')

  useEffect(() => {
    testSupabase()
    if (localStorage.getItem('cc_reduced_motion') === 'true') {
      document.documentElement.classList.add('reduce-motion')
    }
    if (localStorage.getItem('cc_theme') === 'dark') {
      document.documentElement.classList.add('dark')
    }
  }, [])

  // Listen for Supabase authentication changes
  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      if (event === 'PASSWORD_RECOVERY') {
        setStudent(session?.user || null)
        setPage('recovery')
      } else if (session?.user) {
        setStudent(session.user)
        setPage('dashboard')
      } else if (event === 'SIGNED_OUT') {
        setStudent(null)
        setPage('home')
      }
    })

    // Restore existing login session
    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        console.error('Session error:', error.message)
      }

      if (data?.session?.user) {
        setStudent(data.session.user)
        setPage('dashboard')
      }

      setCheckingSession(false)
    }

    checkSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Handle successful login
  function handleLogin(user) {
    setStudent(user)
    setPage('dashboard')
  }

  // Handle logout
  async function handleLogout() {
    const { error } = await logoutStudent()

    if (error) {
      console.error('Logout error:', error)
      return
    }

    setStudent(null)
    setPage('home')
  }

  // Handle password recovery submission
  async function handleRecoverySubmit(e) {
    e.preventDefault()
    setRecoveryError('')
    setRecoveryMsg('')

    if (recoveryPassword.length < 8) {
      setRecoveryError('Password must contain at least 8 characters.')
      return
    }

    if (recoveryPassword !== recoveryConfirm) {
      setRecoveryError('Passwords do not match.')
      return
    }

    setRecoverySaving(true)

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: recoveryPassword,
      })

      if (error) throw error

      setRecoveryMsg('Password updated! Redirecting to your dashboard...')
      setRecoveryPassword('')
      setRecoveryConfirm('')

      setTimeout(() => {
        if (data?.user) setStudent(data.user)
        setPage('dashboard')
      }, 900)
    } catch (error) {
      setRecoveryError(error.message || 'Unable to update your password.')
    } finally {
      setRecoverySaving(false)
    }
  }

  // Loading screen
  if (checkingSession) {
    return (
      <div className="cc-canvas cc-text flex min-h-screen flex-col items-center justify-center px-4">
        <div className="cc-btn-primary flex h-12 w-12 items-center justify-center rounded-2xl">
          <GraduationCap size={22} />
        </div>
        <p className="font-display cc-text-secondary mt-4 text-sm font-medium">
          Loading Campus Connect...
        </p>
      </div>
    )
  }

  // Password recovery screen
  if (page === 'recovery') {
    return (
      <div className="cc-canvas cc-text flex min-h-screen items-center justify-center px-4 py-10">
        <div className="cc-glass-strong w-full max-w-md rounded-3xl p-7 sm:p-9">
          <h1 className="font-display cc-text text-2xl font-bold tracking-tight sm:text-3xl">
            Set new password
          </h1>
          <p className="cc-text-secondary mt-1.5 text-sm">
            Choose a strong password for your Campus Connect account.
          </p>

          <form onSubmit={handleRecoverySubmit} className="mt-6 space-y-4">
            <div>
              <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
                New Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  type={showRecoveryPw ? 'text' : 'password'}
                  value={recoveryPassword}
                  onChange={(e) => setRecoveryPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  className="cc-input w-full rounded-xl py-3 pl-10 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowRecoveryPw((prev) => !prev)}
                  className="cc-text-muted cc-hover-bg absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1"
                  aria-label={showRecoveryPw ? 'Hide password' : 'Show password'}
                >
                  {showRecoveryPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div>
              <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  type={showRecoveryPw ? 'text' : 'password'}
                  value={recoveryConfirm}
                  onChange={(e) => setRecoveryConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  minLength={8}
                  required
                  className="cc-input w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            {recoveryError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
                <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{recoveryError}</span>
              </div>
            )}

            {recoveryMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{recoveryMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={recoverySaving}
              className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
            >
              {recoverySaving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Updating Password...
                </>
              ) : (
                'Save New Password'
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Dashboard
  if (page === 'dashboard' && student) {
    return <Dashboard onLogout={handleLogout} />
  }

  // Signup page
  if (page === 'signup') {
    return (
      <Signup
        onSwitchToLogin={() => setPage('login')}
        onBackHome={() => setPage('home')}
      />
    )
  }

  // Login page
  if (page === 'login') {
    return (
      <Login
        onLogin={handleLogin}
        onSwitchToSignup={() => setPage('signup')}
        onBackHome={() => setPage('home')}
      />
    )
  }

  // Main landing page
  return (
    <main className="cc-canvas cc-text min-h-screen">
      <Navbar
        onLogin={() => setPage('login')}
        onJoin={() => setPage('signup')}
      />

      <Hero
        onJoin={() => setPage('signup')}
        onLogin={() => setPage('login')}
      />

      <Features />

      <About />

      <Community
        onJoin={() => setPage('signup')}
        onLogin={() => setPage('login')}
      />

      <Footer
        onLogin={() => setPage('login')}
        onJoin={() => setPage('signup')}
      />
    </main>
  )
}

export default App
