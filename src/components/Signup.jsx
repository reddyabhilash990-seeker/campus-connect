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
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react'
import {
  signUpStudent,
  verifyStudentOtp,
  resendStudentOtp,
} from '../lib/auth'
import { getCurrentTheme, toggleAppTheme } from '../lib/theme'

const OTP_LENGTH = 6

function getPasswordStrength(password) {
  if (!password) return { level: 0, label: '', color: '' }

  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  if (score <= 1) return { level: 1, label: 'Weak', color: 'bg-rose-500' }
  if (score === 2) return { level: 2, label: 'Fair', color: 'bg-amber-500' }
  if (score === 3) return { level: 3, label: 'Good', color: 'bg-blue-600' }
  return { level: 4, label: 'Strong', color: 'bg-emerald-600' }
}

function Signup({ onSwitchToLogin, onBackHome }) {
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
  })

  const [theme, setTheme] = useState(getCurrentTheme)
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

  // Step 2: Verify 6-digit OTP
  async function handleVerifyOtp(e) {
    e.preventDefault()

    if (!isOtpComplete) {
      setMessage('Please enter the complete 6-digit OTP.')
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
          {/* Left info panel */}
          <div className="hidden lg:col-span-5 lg:block">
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
              One account for your whole campus.
            </h1>

            <p className="cc-text-secondary mt-4 max-w-md text-base leading-relaxed">
              Join verified VIT-AP peers for study circles, campus updates, club
              events, direct messaging, and lost &amp; found.
            </p>

            {/* Step guide */}
            <div className="mt-7 space-y-3">
              <div className="cc-glass flex items-start gap-3.5 rounded-2xl p-4">
                <span
                  className={`font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    !otpStep
                      ? 'cc-btn-primary'
                      : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  01
                </span>
                <div>
                  <p className="cc-text text-sm font-semibold">
                    Create your student profile
                  </p>
                  <p className="cc-text-secondary mt-0.5 text-xs">
                    Sign up using your official @vitapstudent.ac.in email.
                  </p>
                </div>
              </div>

              <div className="cc-glass flex items-start gap-3.5 rounded-2xl p-4">
                <span
                  className={`font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    otpStep
                      ? 'cc-btn-primary'
                      : 'cc-muted-bg cc-text-muted'
                  }`}
                >
                  02
                </span>
                <div>
                  <p className="cc-text text-sm font-semibold">
                    Verify with 6-digit OTP
                  </p>
                  <p className="cc-text-secondary mt-0.5 text-xs">
                    Quick email verification keeps the community authentic.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="mx-auto w-full max-w-lg lg:col-span-7 lg:mr-0">
            <div className="cc-glass-strong rounded-3xl p-6 sm:p-9">
              {/* Step bar */}
              <div className="mb-6 flex items-center gap-2">
                <span
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    !otpStep ? 'bg-zinc-900 dark:bg-zinc-100' : 'bg-emerald-600'
                  }`}
                />
                <span
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    verified
                      ? 'bg-emerald-600'
                      : otpStep
                        ? 'bg-zinc-900 dark:bg-zinc-100'
                        : 'cc-muted-bg'
                  }`}
                />
              </div>

              {!otpStep ? (
                <>
                  <div className="mb-6">
                    <p className="font-mono cc-accent-text text-xs font-semibold uppercase tracking-wider">
                      Step 1 of 2
                    </p>

                    <h2 className="font-display cc-text mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                      Create your account
                    </h2>
                    <p className="cc-text-secondary mt-1 text-sm">
                      Sign up with your VIT-AP student email.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="signup-name"
                          className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                        >
                          Full Name
                        </label>
                        <div className="relative">
                          <User
                            size={16}
                            className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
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
                            className="cc-input w-full rounded-xl py-3 pl-10 pr-3.5 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="signup-username"
                          className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                        >
                          Username
                        </label>
                        <div className="relative">
                          <AtSign
                            size={16}
                            className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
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
                            className="cc-input w-full rounded-xl py-3 pl-10 pr-3.5 text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-email"
                        className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                      >
                        VIT-AP Student Email
                      </label>
                      <div className="relative">
                        <Mail
                          size={16}
                          className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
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
                          className="cc-input w-full rounded-xl py-3 pl-10 pr-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-password"
                        className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={16}
                          className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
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

                      {form.password && (
                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="flex flex-1 gap-1.5">
                            {[1, 2, 3, 4].map((slot) => (
                              <span
                                key={slot}
                                className={`h-1 flex-1 rounded-full transition-colors ${
                                  slot <= strength.level ? strength.color : 'cc-muted-bg'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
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
                      disabled={loading}
                      className="cc-btn-primary mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        <>
                          Create Account &amp; Send OTP
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="cc-border cc-text-secondary mt-6 border-t pt-5 text-center text-sm">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="cc-accent-text font-semibold hover:underline"
                    >
                      Login
                    </button>
                  </div>

                  <p className="font-mono cc-text-muted mt-4 text-center text-[11px]">
                    Only @vitapstudent.ac.in email addresses are accepted
                  </p>
                </>
              ) : (
                <>
                  <div className="text-center">
                    <div
                      className={`mx-auto mb-4 flex h-13 w-13 items-center justify-center rounded-2xl ${
                        verified
                          ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'cc-muted-bg cc-text'
                      }`}
                    >
                      {verified ? (
                        <CheckCircle2 size={26} />
                      ) : (
                        <ShieldCheck size={26} />
                      )}
                    </div>

                    <h2 className="font-display cc-text text-2xl font-bold tracking-tight sm:text-3xl">
                      {verified ? 'Email Verified!' : 'Verify Your Email'}
                    </h2>

                    <p className="cc-text-secondary mt-1.5 text-sm">
                      {verified
                        ? 'Your Campus Connect account is ready.'
                        : 'Enter the 6-digit verification code sent to'}
                    </p>

                    <p className="font-mono cc-accent-text mt-1 break-all text-sm font-medium">
                      {pendingEmail}
                    </p>
                  </div>

                  {!verified ? (
                    <>
                      <form onSubmit={handleVerifyOtp} className="mt-7 space-y-5">
                        <div
                          className="grid grid-cols-6 gap-2 sm:gap-3"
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
                              className="cc-input font-mono h-12 w-full rounded-xl text-center text-lg font-bold sm:h-14 sm:text-xl"
                            />
                          ))}
                        </div>

                        <button
                          type="submit"
                          disabled={loading || !isOtpComplete}
                          className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
                        >
                          {loading ? (
                            <>
                              <Loader2 size={17} className="animate-spin" />
                              Verifying...
                            </>
                          ) : (
                            <>
                              Verify OTP
                              <ArrowRight size={16} />
                            </>
                          )}
                        </button>
                      </form>

                      <div className="mt-6 flex flex-col items-center gap-2 text-center">
                        <p className="cc-text-muted text-xs">
                          Didn&apos;t receive the code? Check spam or resend.
                        </p>
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          disabled={loading || resendCooldown > 0}
                          className="cc-accent-text inline-flex items-center gap-1.5 text-sm font-semibold hover:underline disabled:cursor-not-allowed disabled:opacity-50"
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
                      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Verification Complete
                        </p>
                        <p className="cc-text-secondary mt-1 text-sm">
                          You can now log in and explore Campus Connect.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={onSwitchToLogin}
                        className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
                      >
                        Continue to Login
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}

                  {message && (
                    <div
                      role={messageType === 'error' ? 'alert' : 'status'}
                      className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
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

                  {!verified && (
                    <div className="cc-border cc-text-secondary mt-6 border-t pt-5 text-center text-sm">
                      Already verified?{' '}
                      <button
                        type="button"
                        onClick={onSwitchToLogin}
                        className="cc-accent-text font-semibold hover:underline"
                      >
                        Login
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Signup
