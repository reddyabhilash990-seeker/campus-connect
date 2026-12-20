import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { motion } from 'framer-motion'
import {
  signUpStudent,
  verifyStudentOtp,
  resendStudentOtp,
} from '../lib/auth'

const OTP_LENGTH = 8

function getPasswordStrength(password) {
  if (!password) return { level: 0, label: '', color: '' }

  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  if (score <= 1) return { level: 1, label: 'Weak', color: 'bg-rose-400' }
  if (score === 2) return { level: 2, label: 'Fair', color: 'bg-amber-400' }
  if (score === 3) return { level: 3, label: 'Good', color: 'bg-cyan-400' }
  return { level: 4, label: 'Strong', color: 'bg-emerald-400' }
}

function Signup({ onSwitchToLogin, onBackHome }) {
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [otpDigits, setOtpDigits] = useState(() =>
    Array.from({ length: OTP_LENGTH }, () => '')
  )
  const [otpStep, setOtpStep] = useState(false)
  const [pendingEmail, setPendingEmail] = useState('')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [verified, setVerified] = useState(false)

  const otpInputRefs = useRef([])
  const otp = otpDigits.join('')
  const isOtpComplete = otpDigits.every((digit) => digit.length === 1)
  const strength = getPasswordStrength(form.password)

  // Resend OTP countdown
  useEffect(() => {
    if (resendCooldown <= 0) return

    const timer = setTimeout(() => {
      setResendCooldown((previous) => previous - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [resendCooldown])

  // Auto-focus first OTP box when entering OTP step
  useEffect(() => {
    if (otpStep && !verified) {
      const focusTimer = setTimeout(() => {
        otpInputRefs.current[0]?.focus()
      }, 150)

      return () => clearTimeout(focusTimer)
    }
  }, [otpStep, verified])

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  function handleOtpDigitChange(index, rawValue) {
    const cleaned = rawValue.replace(/\D/g, '')

    if (!cleaned) {
      setOtpDigits((previous) => {
        const next = [...previous]
        next[index] = ''
        return next
      })
      return
    }

    // Handle multi-digit paste/autofill
    if (cleaned.length > 1) {
      const digits = cleaned.slice(0, OTP_LENGTH)
      setOtpDigits(
        Array.from({ length: OTP_LENGTH }, (_, i) => digits[i] || '')
      )
      const nextIndex = Math.min(digits.length, OTP_LENGTH - 1)
      otpInputRefs.current[nextIndex]?.focus()
      return
    }

    setOtpDigits((previous) => {
      const next = [...previous]
      next[index] = cleaned
      return next
    })

    if (index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  function handleOtpKeyDown(index, e) {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      e.preventDefault()
      setOtpDigits((previous) => {
        const next = [...previous]
        next[index - 1] = ''
        return next
      })
      otpInputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  function handleOtpPaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH)

    if (!pasted) return

    setOtpDigits(
      Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] || '')
    )
    const nextIndex = Math.min(pasted.length, OTP_LENGTH - 1)
    otpInputRefs.current[nextIndex]?.focus()
  }

  // Step 1: Register student and send OTP
  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setMessageType('')
    setLoading(true)

    try {
      const { data, error } = await signUpStudent(form)

      if (error) {
        setMessage(error)
        setMessageType('error')
      } else if (data?.user) {
        const email = form.email.trim().toLowerCase()

        setPendingEmail(email)
        setOtpStep(true)
        setResendCooldown(60)
        setMessage(`A verification code has been sent to ${email}.`)
        setMessageType('success')
      } else {
        setMessage('Something went wrong. Please try again.')
        setMessageType('error')
      }
    } catch (error) {
      console.error('Signup error:', error)
      setMessage('Something went wrong. Please try again.')
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Verify 8-digit OTP
  async function handleVerifyOtp(e) {
    e.preventDefault()

    if (!isOtpComplete) {
      setMessage('Please enter the complete 8-digit OTP.')
      setMessageType('error')
      return
    }

    setMessage('')
    setMessageType('')
    setLoading(true)

    try {
      const { data, error } = await verifyStudentOtp({
        email: pendingEmail,
        token: otp,
      })

      if (error) {
        setMessage(error)
        setMessageType('error')
      } else if (data?.user) {
        setVerified(true)
        setMessage(
          'Email verified successfully! Your Campus Connect account is ready.'
        )
        setMessageType('success')
      } else {
        setMessage('Verification could not be completed. Please try again.')
        setMessageType('error')
      }
    } catch (error) {
      console.error('OTP verification error:', error)
      setMessage('Something went wrong. Please try again.')
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP
  async function handleResendOtp() {
    if (resendCooldown > 0 || loading || verified) return

    setMessage('')
    setMessageType('')
    setLoading(true)

    try {
      const { error } = await resendStudentOtp({
        email: pendingEmail,
      })

      if (error) {
        setMessage(error)
        setMessageType('error')
      } else {
        setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ''))
        setResendCooldown(60)
        setMessage('A new verification code has been sent to your email.')
        setMessageType('success')
        otpInputRefs.current[0]?.focus()
      }
    } catch (error) {
      console.error('Resend OTP error:', error)
      setMessage('Could not resend OTP. Please try again.')
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05060b] text-white">
      {/* Background texture + ambient neon orbs */}
      <div className="bg-grid-pattern pointer-events-none fixed inset-0 opacity-60 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_25%,#000_25%,transparent_100%)]" />
      <div className="animate-aurora-float pointer-events-none fixed -right-24 top-8 h-[460px] w-[460px] rounded-full bg-fuchsia-500/20 blur-[140px]" />
      <div className="animate-aurora-drift pointer-events-none fixed -left-24 bottom-8 h-[460px] w-[460px] rounded-full bg-cyan-500/20 blur-[140px]" />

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
            className="hidden lg:col-span-5 lg:block"
          >
            <div className="inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px] shadow-[0_0_30px_rgba(34,211,238,0.35)]">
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
              One account.
              <br />
              <span className="text-gradient-neon">Your whole campus.</span>
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300/90">
              Join verified VIT-AP peers for real-time study circles, campus
              updates, club events, direct messaging, and lost &amp; found.
            </p>

            {/* Step guide */}
            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl">
                <span
                  className={`font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    !otpStep
                      ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40'
                      : 'bg-emerald-400/15 text-emerald-300'
                  }`}
                >
                  01
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Create your student profile
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Sign up using your official @vitapstudent.ac.in email.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl">
                <span
                  className={`font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    otpStep
                      ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  02
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Verify with 8-digit OTP
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Quick email verification keeps the community authentic.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-lg lg:col-span-7 lg:mr-0"
          >
            <div className="relative rounded-[30px] bg-gradient-to-br from-fuchsia-500/35 via-violet-500/30 to-cyan-400/35 p-[1px] shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <div className="rounded-[29px] bg-[#090c18]/92 p-7 backdrop-blur-2xl sm:p-9">
                {/* Mobile / card progress pills */}
                <div className="mb-6 flex items-center gap-2">
                  <span
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      !otpStep ? 'bg-gradient-to-r from-cyan-400 to-violet-500' : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      verified
                        ? 'bg-emerald-400'
                        : otpStep
                          ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500'
                          : 'bg-white/10'
                    }`}
                  />
                </div>

                {!otpStep ? (
                  <>
                    <div className="mb-6">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3 py-1 text-[11px] font-medium text-fuchsia-200">
                        <Sparkles size={12} />
                        Step 1 of 2 · Join VIT-AP Hub
                      </span>

                      <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-white">
                        Create your account
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-400">
                        It takes less than a minute to get started.
                      </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        {/* Full Name */}
                        <div>
                          <label
                            htmlFor="signup-name"
                            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
                          >
                            Full Name
                          </label>
                          <div className="relative">
                            <User
                              size={17}
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id="signup-name"
                              name="fullName"
                              type="text"
                              placeholder="Aarav Reddy"
                              value={form.fullName}
                              onChange={handleChange}
                              autoComplete="name"
                              required
                              className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                            />
                          </div>
                        </div>

                        {/* Username */}
                        <div>
                          <label
                            htmlFor="signup-username"
                            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
                          >
                            Username
                          </label>
                          <div className="relative">
                            <AtSign
                              size={17}
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id="signup-username"
                              name="username"
                              type="text"
                              placeholder="aarav_vit"
                              value={form.username}
                              onChange={handleChange}
                              autoComplete="username"
                              required
                              className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Email */}
                      <div>
                        <label
                          htmlFor="signup-email"
                          className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
                        >
                          VIT-AP Student Email
                        </label>
                        <div className="relative">
                          <Mail
                            size={17}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            id="signup-email"
                            name="email"
                            type="email"
                            placeholder="name.23bceXXXX@vitapstudent.ac.in"
                            value={form.email}
                            onChange={handleChange}
                            autoComplete="email"
                            required
                            className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                          />
                        </div>
                      </div>

                      {/* Password */}
                      <div>
                        <label
                          htmlFor="signup-password"
                          className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <Lock
                            size={17}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            id="signup-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Minimum 8 characters"
                            value={form.password}
                            onChange={handleChange}
                            minLength={8}
                            autoComplete="new-password"
                            required
                            className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-3 pl-10 pr-12 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>

                        {form.password && (
                          <div className="mt-2.5 flex items-center gap-2">
                            <div className="flex flex-1 gap-1.5">
                              {[1, 2, 3, 4].map((slot) => (
                                <span
                                  key={slot}
                                  className={`h-1 flex-1 rounded-full transition-colors ${
                                    slot <= strength.level ? strength.color : 'bg-white/10'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              {strength.label}
                            </span>
                          </div>
                        )}
                      </div>

                      {message && (
                        <div
                          role={messageType === 'error' ? 'alert' : 'status'}
                          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                            messageType === 'error'
                              ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                              : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                          }`}
                        >
                          {messageType === 'error' ? (
                            <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                          ) : (
                            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                          )}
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
                            Creating Account...
                          </>
                        ) : (
                          <>
                            Create Account &amp; Send OTP
                            <ArrowRight
                              size={17}
                              className="transition-transform duration-200 group-hover:translate-x-1"
                            />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-6 border-t border-white/[0.08] pt-6 text-center text-sm text-slate-400">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={onSwitchToLogin}
                        className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline"
                      >
                        Login
                      </button>
                    </div>

                    <p className="font-mono mt-4 text-center text-[11px] text-slate-500">
                      Only @vitapstudent.ac.in email addresses are accepted
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-center">
                      <div
                        className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border ${
                          verified
                            ? 'border-emerald-400/35 bg-emerald-400/15 text-emerald-300'
                            : 'border-cyan-400/30 bg-cyan-400/15 text-cyan-300'
                        }`}
                      >
                        {verified ? (
                          <CheckCircle2 size={28} />
                        ) : (
                          <ShieldCheck size={28} />
                        )}
                      </div>

                      <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                        {verified ? 'Email Verified!' : 'Verify Your Email'}
                      </h2>

                      <p className="mt-2 text-sm text-slate-400">
                        {verified
                          ? 'Your Campus Connect account is ready.'
                          : 'Enter the 8-digit verification code sent to'}
                      </p>

                      <p className="font-mono mt-1.5 break-all text-sm font-medium text-cyan-300">
                        {pendingEmail}
                      </p>
                    </div>

                    {!verified ? (
                      <>
                        <form onSubmit={handleVerifyOtp} className="mt-7 space-y-5">
                          <div
                            className="grid grid-cols-8 gap-1.5 sm:gap-2"
                            onPaste={handleOtpPaste}
                          >
                            {Array.from({ length: OTP_LENGTH }).map((_, index) => (
                              <input
                                key={index}
                                ref={(el) => {
                                  otpInputRefs.current[index] = el
                                }}
                                type="text"
                                inputMode="numeric"
                                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                                maxLength={OTP_LENGTH}
                                value={otpDigits[index]}
                                onChange={(e) =>
                                  handleOtpDigitChange(index, e.target.value)
                                }
                                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                aria-label={`OTP digit ${index + 1}`}
                                className="font-mono h-12 w-full rounded-xl border border-white/15 bg-white/[0.05] text-center text-lg font-semibold text-white outline-none transition focus:border-cyan-400 focus:bg-cyan-400/10 focus:ring-4 focus:ring-cyan-400/15 sm:h-14 sm:text-xl"
                              />
                            ))}
                          </div>

                          <button
                            type="submit"
                            disabled={loading || !isOtpComplete}
                            className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {loading ? (
                              <>
                                <Loader2 size={18} className="animate-spin" />
                                Verifying...
                              </>
                            ) : (
                              <>
                                Verify OTP
                                <ArrowRight size={17} />
                              </>
                            )}
                          </button>
                        </form>

                        <div className="mt-6 flex flex-col items-center gap-2 text-center">
                          <p className="text-xs text-slate-400">
                            Didn&apos;t receive the code? Check spam or resend.
                          </p>
                          <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={loading || resendCooldown > 0}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200 disabled:cursor-not-allowed disabled:text-slate-500"
                          >
                            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                            {loading
                              ? 'Please wait...'
                              : resendCooldown > 0
                                ? `Resend OTP in ${resendCooldown}s`
                                : 'Resend OTP'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="mt-7 space-y-4">
                        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-5 text-center">
                          <p className="font-semibold text-emerald-300">
                            Verification Complete
                          </p>
                          <p className="mt-1.5 text-sm text-slate-300">
                            You can now log in and explore Campus Connect.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={onSwitchToLogin}
                          className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
                        >
                          Continue to Login
                          <ArrowRight size={17} />
                        </button>
                      </div>
                    )}

                    {message && (
                      <div
                        role={messageType === 'error' ? 'alert' : 'status'}
                        className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                          messageType === 'error'
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                            : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                        }`}
                      >
                        {messageType === 'error' ? (
                          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                        ) : (
                          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                        )}
                        <span>{message}</span>
                      </div>
                    )}

                    {!verified && (
                      <div className="mt-6 border-t border-white/[0.08] pt-5 text-center text-sm text-slate-400">
                        Already verified?{' '}
                        <button
                          type="button"
                          onClick={onSwitchToLogin}
                          className="font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline"
                        >
                          Login
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default Signup
