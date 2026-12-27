import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react'
import { loginStudent, requestPasswordReset } from '../lib/auth'
import { getCurrentTheme, toggleAppTheme } from '../lib/theme'

const perks = [
  {
    icon: ShieldCheck,
    text: 'Verified VIT-AP student-only access',
  },
  {
    icon: MessageCircle,
    text: 'Realtime study circles & direct chat',
  },
  {
    icon: Users,
    text: 'Campus feed, events & lost and found',
  },
]

function Login({ onLogin, onSwitchToSignup, onBackHome }) {
  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [theme, setTheme] = useState(getCurrentTheme)
  const [showPassword, setShowPassword] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setMessageType('error')
    setLoading(true)

    try {
      if (forgotMode) {
        const { error } = await requestPasswordReset({ email: form.email })

        if (error) {
          setMessage(error)
          setMessageType('error')
        } else {
          setResetSent(true)
          setMessageType('success')
          setMessage(
            'Password reset link sent! Check your VIT-AP inbox and spam folder.'
          )
        }
        return
      }

      const { data, error } = await loginStudent(form)

      if (error) {
        setMessage(error)
        setMessageType('error')
      } else if (data?.user) {
        onLogin(data.user)
      }
    } catch (error) {
      setMessage('Something went wrong. Please try again.')
      setMessageType('error')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="cc-canvas cc-text min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="cc-btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium"
          >
            <ArrowLeft size={16} />
            Back to home
          </button>

          <button
            type="button"
            onClick={() => setTheme(toggleAppTheme())}
            className="cc-btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        {/* Split layout */}
        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-12 lg:gap-12">
          {/* Left info panel (Desktop) */}
          <div className="hidden lg:col-span-6 lg:block">
            <div className="inline-flex items-center gap-3">
              <div className="cc-btn-primary flex h-11 w-11 items-center justify-center rounded-2xl">
                <GraduationCap size={22} />
              </div>
              <div>
                <p className="font-display cc-text text-xl font-bold tracking-tight">
                  Campus Connect
                </p>
                <p className="font-mono cc-text-muted text-[11px] uppercase tracking-[0.18em]">
                  VIT-AP University
                </p>
              </div>
            </div>

            <h1 className="font-display cc-text mt-8 text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Welcome back to your campus space.
            </h1>

            <p className="cc-text-secondary mt-4 max-w-md text-base leading-relaxed">
              Catch up on campus posts, study circle discussions, club events,
              and direct messages from classmates.
            </p>

            <div className="mt-7 space-y-3">
              {perks.map((perk) => {
                const Icon = perk.icon

                return (
                  <div
                    key={perk.text}
                    className="cc-glass flex w-fit items-center gap-3 rounded-2xl px-4 py-3"
                  >
                    <Icon size={17} className="cc-accent-text shrink-0" />
                    <span className="cc-text text-sm font-medium">{perk.text}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right Form Card */}
          <div className="mx-auto w-full max-w-md lg:col-span-6 lg:mr-0">
            <div className="cc-glass-strong rounded-3xl p-6 sm:p-9">
              <div className="mb-6">
                <div className="mb-4 flex items-center gap-2.5 lg:hidden">
                  <div className="cc-btn-primary flex h-9 w-9 items-center justify-center rounded-xl">
                    <GraduationCap size={18} />
                  </div>
                  <span className="font-display cc-text text-lg font-bold">
                    Campus Connect
                  </span>
                </div>

                <h2 className="font-display cc-text text-2xl font-bold tracking-tight sm:text-3xl">
                  {forgotMode ? 'Reset your password' : 'Log in'}
                </h2>
                <p className="cc-text-secondary mt-1 text-sm">
                  {forgotMode
                    ? 'We will send a reset link to your VIT-AP email.'
                    : 'Use your @vitapstudent.ac.in email to continue.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                  >
                    Student Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={17}
                      className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      placeholder="you@vitapstudent.ac.in"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                      className="cc-input w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                    />
                  </div>
                </div>

                {!forgotMode && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="cc-text-secondary block text-xs font-semibold uppercase tracking-wider"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true)
                          setResetSent(false)
                          setMessage('')
                        }}
                        className="cc-accent-text text-xs font-medium hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        size={17}
                        className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                      />
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        required
                        className="cc-input w-full rounded-xl py-3 pl-10 pr-12 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="cc-text-muted cc-hover-bg absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                )}

                {message && (
                  <div
                    role={messageType === 'error' ? 'alert' : 'status'}
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                      messageType === 'error'
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    {messageType === 'error' ? (
                      <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || (forgotMode && resetSent)}
                  className="cc-btn-primary mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
                >
                  {loading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      {forgotMode ? 'Sending Reset Link...' : 'Logging in...'}
                    </>
                  ) : (
                    <>
                      {forgotMode ? 'Send Password Reset Link' : 'Log in'}
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                {forgotMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false)
                      setResetSent(false)
                      setMessage('')
                    }}
                    className="cc-btn-secondary w-full rounded-xl py-2.5 text-xs font-medium"
                  >
                    Back to Login
                  </button>
                )}
              </form>

              <div className="cc-border cc-text-secondary mt-6 border-t pt-5 text-center text-sm">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={onSwitchToSignup}
                  className="cc-accent-text font-semibold hover:underline"
                >
                  Create one
                </button>
              </div>

              <p className="font-mono cc-text-muted mt-4 text-center text-[11px]">
                Exclusive to @vitapstudent.ac.in accounts
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
