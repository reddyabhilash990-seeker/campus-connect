import { useState, useEffect } from 'react'
import { GraduationCap } from 'lucide-react'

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

  useEffect(() => {
    testSupabase()
  }, [])

  // Listen for Supabase authentication changes
  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      if (session?.user) {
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

  // Loading screen
  if (checkingSession) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#05060b] text-white">
        <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-violet-600/25 blur-[120px]" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px] shadow-[0_0_40px_rgba(139,92,246,0.45)]">
          <div className="flex h-full w-full items-center justify-center rounded-[15px] bg-[#070913]">
            <GraduationCap size={26} className="animate-pulse text-cyan-300" />
          </div>
        </div>
        <p className="font-display mt-5 text-sm font-medium tracking-wide text-slate-300">
          Loading Campus Connect...
        </p>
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
    <main className="min-h-screen bg-[#05060b] text-white">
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
