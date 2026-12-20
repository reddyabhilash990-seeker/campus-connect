import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { loginStudent } from '../lib/auth'

const perks = [
  {
    icon: ShieldCheck,
    text: 'Verified VIT-AP student-only access',
    color: 'text-emerald-300',
  },
  {
    icon: MessageCircle,
    text: 'Realtime study circles & direct chat',
    color: 'text-cyan-300',
  },
  {
    icon: Users,
    text: 'Live campus feed, events & lost & found',
    color: 'text-fuchsia-300',
  },
]

function Login({ onLogin, onSwitchToSignup, onBackHome }) {
  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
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
    setLoading(true)

    try {
      const { data, error } = await loginStudent(form)

      if (error) {
        setMessage(error)
      } else if (data?.user) {
        onLogin(data.user)
      }
    } catch (error) {
      setMessage('Something went wrong. Please try again.')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05060b] text-white">
      {/* Background texture + ambient neon orbs */}
      <div className="bg-grid-pattern pointer-events-none fixed inset-0 opacity-60 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_25%,#000_25%,transparent_100%)]" />
      <div className="animate-aurora-float pointer-events-none fixed -left-24 top-10 h-[440px] w-[440px] rounded-full bg-cyan-500/20 blur-[135px]" />
      <div className="animate-aurora-drift pointer-events-none fixed -right-20 bottom-10 h-[460px] w-[460px] rounded-full bg-violet-600/25 blur-[140px]" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Top utility bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm text-slate-300 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to home
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2.5 lg:hidden"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#070913]">
                <GraduationCap size={18} className="text-cyan-300" />
              </div>
            </div>
            <span className="font-display text-lg font-bold text-white">
              Campus<span className="text-gradient-neon">Connect</span>
            </span>
          </button>
        </div>

        {/* Split layout */}
        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Showcase Panel */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:col-span-6 lg:block"
          >
            <div className="inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px] shadow-[0_0_30px_rgba(139,92,246,0.45)]">
                <div className="flex h-full w-full items-center justify-center rounded-[15px] bg-[#070913]">
                  <GraduationCap size={24} className="text-cyan-300" />
                </div>
              </div>
              <div>
                <p className="font-display text-2xl font-bold tracking-tight text-white">
                  Campus<span className="text-gradient-neon">Connect</span>
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
                  VIT-AP University
                </p>
              </div>
            </div>

            <h1 className="font-display mt-10 text-5xl font-bold leading-[1.08] tracking-tight text-white">
              Jump back into
              <br />
              <span className="text-gradient-neon">your campus live.</span>
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300/90">
              Catch up on trending posts, study circle discussions, upcoming
              club events, and messages from classmates.
            </p>

            <div className="mt-8 space-y-3.5">
              {perks.map((perk) => {
                const Icon = perk.icon

                return (
                  <div
                    key={perk.text}
                    className="flex w-fit items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 backdrop-blur-xl"
                  >
                    <Icon size={18} className={perk.color} />
                    <span className="text-sm text-slate-200">{perk.text}</span>
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* Right Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-md lg:col-span-6 lg:mr-0"
          >
            <div className="relative rounded-[30px] bg-gradient-to-br from-cyan-400/35 via-violet-500/30 to-fuchsia-500/30 p-[1px] shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <div className="rounded-[29px] bg-[#090c18]/90 p-7 backdrop-blur-2xl sm:p-9">
                <div className="mb-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] font-medium text-cyan-200">
                    <Sparkles size={12} />
                    Welcome back
                  </span>

                  <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-white">
                    Log in to your account
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400">
                    Use your VIT-AP student email to continue.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email */}
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-300"
                    >
                      Student Email
                    </label>
                    <div className="relative">
                      <Mail
                        size={18}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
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
                        className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-300"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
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
                        className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3.5 pl-11 pr-12 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {message && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                    >
                      <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                      <span>{message}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-neon group mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>
                        Login to Campus Connect
                        <ArrowRight
                          size={17}
                          className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 border-t border-white/[0.08] pt-6 text-center text-sm text-slate-400">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={onSwitchToSignup}
                    className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline"
                  >
                    Create one
                  </button>
                </div>

                <p className="font-mono mt-4 text-center text-[11px] text-slate-500">
                  Exclusive to @vitapstudent.ac.in accounts
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default Login
