import { useEffect, useState } from 'react'
import {
  Settings as SettingsIcon,
  UserRound,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Heart,
  MessageCircle,
  Mail,
  CalendarDays,
  BookOpen,
  Bell,
  Loader2,
  Sparkles,
  LogOut,
  Zap,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { logoutStudent } from '../lib/auth'

const DEFAULT_PREFERENCES = {
  likes: true,
  comments: true,
  messages: true,
  events: true,
  study_circles: true,
}

const NOTIFICATION_OPTIONS = [
  {
    key: 'likes',
    title: 'Campus Feed Likes',
    description: 'Get notified when someone likes your posts.',
    icon: Heart,
    iconClass: 'border-rose-400/25 bg-rose-500/15 text-rose-300',
  },
  {
    key: 'comments',
    title: 'Comments and Replies',
    description: 'Get notified about comments and replies on your posts.',
    icon: MessageCircle,
    iconClass: 'border-cyan-400/25 bg-cyan-400/15 text-cyan-300',
  },
  {
    key: 'messages',
    title: 'New Messages',
    description: 'Get notified when another student sends you a message.',
    icon: Mail,
    iconClass: 'border-emerald-400/25 bg-emerald-400/15 text-emerald-300',
  },
  {
    key: 'events',
    title: 'Events and Clubs',
    description: 'Receive updates about events and club activities.',
    icon: CalendarDays,
    iconClass: 'border-fuchsia-400/25 bg-fuchsia-400/15 text-fuchsia-300',
  },
  {
    key: 'study_circles',
    title: 'Study Circle Activity',
    description: 'Get updates about activity in your study circles.',
    icon: BookOpen,
    iconClass: 'border-violet-400/25 bg-violet-400/15 text-violet-300',
  },
]

function getPasswordStrength(value) {
  if (!value) return { level: 0, label: '', color: '' }

  let score = 0
  if (value.length >= 8) score += 1
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1
  if (/\d/.test(value)) score += 1
  if (/[^A-Za-z0-9]/.test(value)) score += 1

  if (score <= 1) return { level: 1, label: 'Weak', color: 'bg-rose-400' }
  if (score === 2) return { level: 2, label: 'Fair', color: 'bg-amber-400' }
  if (score === 3) return { level: 3, label: 'Good', color: 'bg-cyan-400' }
  return { level: 4, label: 'Strong', color: 'bg-emerald-400' }
}

function Settings({ profile, onNavigate, onLogout, onProfileUpdated }) {
  const [accountEmail, setAccountEmail] = useState('')
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [updating, setUpdating] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  // App experience preferences (persisted locally)
  const [reducedMotion, setReducedMotion] = useState(() => {
    return localStorage.getItem('cc_reduced_motion') === 'true'
  })
  const [dmToastsEnabled, setDmToastsEnabled] = useState(() => {
    return localStorage.getItem('cc_dm_toasts') !== 'false'
  })
  const [savingOnlinePrivacy, setSavingOnlinePrivacy] = useState(false)
  const [privacyError, setPrivacyError] = useState('')

  // Notification preferences
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES)
  const [preferencesLoading, setPreferencesLoading] = useState(true)
  const [savingPreference, setSavingPreference] = useState('')
  const [preferenceMessage, setPreferenceMessage] = useState('')
  const [preferenceMessageType, setPreferenceMessageType] = useState('')

  const studentName = profile?.full_name || 'Student'
  const strength = getPasswordStrength(password)

  // Fetch authenticated user's email
  useEffect(() => {
    let active = true

    async function loadUserEmail() {
      const { data } = await supabase.auth.getUser()
      if (active && data?.user?.email) {
        setAccountEmail(data.user.email)
      }
    }

    loadUserEmail()
    return () => {
      active = false
    }
  }, [])

  // Load notification preferences from Supabase
  useEffect(() => {
    let cancelled = false

    async function loadPreferences() {
      if (!profile?.id) {
        setPreferencesLoading(false)
        return
      }

      setPreferencesLoading(true)
      setPreferenceMessage('')
      setPreferences(DEFAULT_PREFERENCES)

      try {
        const { data, error } = await supabase
          .from('notification_preferences')
          .select('likes, comments, messages, events, study_circles')
          .eq('user_id', profile.id)
          .maybeSingle()

        if (error) throw error

        if (!cancelled && data) {
          setPreferences({
            likes: data.likes,
            comments: data.comments,
            messages: data.messages,
            events: data.events,
            study_circles: data.study_circles,
          })
        }
      } catch (error) {
        if (!cancelled) {
          setPreferenceMessage(
            error.message || 'Unable to load notification preferences.'
          )
          setPreferenceMessageType('error')
        }
      } finally {
        if (!cancelled) {
          setPreferencesLoading(false)
        }
      }
    }

    loadPreferences()

    return () => {
      cancelled = true
    }
  }, [profile?.id])

  // Save an individual notification preference
  async function handlePreferenceChange(key) {
    if (!profile?.id || savingPreference) return

    const previousPreferences = preferences
    const updatedPreferences = {
      ...preferences,
      [key]: !preferences[key],
    }

    setPreferences(updatedPreferences)
    setSavingPreference(key)
    setPreferenceMessage('')
    setPreferenceMessageType('')

    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert(
          {
            user_id: profile.id,
            ...updatedPreferences,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )

      if (error) throw error

      setPreferenceMessage('Notification preference saved successfully.')
      setPreferenceMessageType('success')
    } catch (error) {
      setPreferences(previousPreferences)
      setPreferenceMessage(
        error.message || 'Unable to save this preference.'
      )
      setPreferenceMessageType('error')
    } finally {
      setSavingPreference('')
    }
  }

  function toggleReducedMotion() {
    const next = !reducedMotion
    setReducedMotion(next)
    localStorage.setItem('cc_reduced_motion', String(next))
    document.documentElement.classList.toggle('reduce-motion', next)
  }

  function toggleDmToasts() {
    const next = !dmToastsEnabled
    setDmToastsEnabled(next)
    localStorage.setItem('cc_dm_toasts', String(next))
  }

  async function toggleOnlineStatus() {
    if (!profile?.id || savingOnlinePrivacy) return

    const next = !(profile?.show_online_status !== false)
    setSavingOnlinePrivacy(true)
    setPrivacyError('')

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ show_online_status: next })
        .eq('id', profile.id)
        .select()
        .single()

      if (error) throw error

      onProfileUpdated?.(data)
    } catch (error) {
      setPrivacyError(
        error.message || 'Unable to update your online visibility.'
      )
    } finally {
      setSavingOnlinePrivacy(false)
    }
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault()
    setMessage('')
    setMessageType('')

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      setMessageType('error')
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      setMessageType('error')
      return
    }

    setUpdating(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      })

      if (error) throw error

      setMessage('Your password has been updated successfully.')
      setMessageType('success')
      setPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
    } catch (error) {
      setMessage(error.message || 'Unable to update your password.')
      setMessageType('error')
    } finally {
      setUpdating(false)
    }
  }

  async function handleSignOut() {
    if (loggingOut) return
    setLoggingOut(true)

    if (onLogout) {
      await onLogout()
      return
    }

    await logoutStudent()
    window.location.reload()
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Account Overview */}
      <section className="glass-panel rounded-[26px] p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-400/15 text-cyan-300">
              <UserRound size={24} />
            </div>

            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Account Information
              </h3>
              <p className="mt-0.5 text-sm text-slate-400">
                Your Campus Connect student identity.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <CheckCircle2 size={13} />
            Verified Student
          </span>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={studentName}
              className="h-20 w-20 rounded-full border-2 border-cyan-400/40 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-2xl font-bold text-slate-950">
              {studentName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h4 className="font-display text-lg font-semibold text-white">
              {studentName}
            </h4>

            <p className="font-mono mt-0.5 text-sm text-cyan-300">
              {profile?.username ? `@${profile.username}` : 'No username set'}
            </p>

            {accountEmail && (
              <p className="font-mono mt-1 truncate text-xs text-slate-400">
                {accountEmail}
              </p>
            )}

            <p className="mt-1.5 text-sm text-slate-400">
              {[
                profile?.department,
                profile?.year_of_study
                  ? `Year ${profile.year_of_study}`
                  : null,
              ].filter(Boolean).join(' • ') || 'Student account'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.('My Profile')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2.5 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
          >
            Edit Profile
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="glass-panel rounded-[26px] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/25 bg-violet-500/15 text-violet-300">
            <Bell size={24} />
          </div>

          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              Notification Preferences
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              Choose which activities trigger notifications.
            </p>
          </div>
        </div>

        {!profile?.id ? (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-200">
            Student profile is still loading. Please try again shortly.
          </p>
        ) : preferencesLoading ? (
          <div className="flex items-center justify-center gap-3 py-10 text-slate-400">
            <Loader2 size={20} className="animate-spin text-cyan-400" />
            Loading your preferences...
          </div>
        ) : (
          <div className="space-y-3">
            {NOTIFICATION_OPTIONS.map((option) => {
              const Icon = option.icon
              const enabled = preferences[option.key]

              return (
                <div
                  key={option.key}
                  className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${option.iconClass}`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">
                      {option.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {option.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={option.title}
                    disabled={Boolean(savingPreference)}
                    onClick={() => handlePreferenceChange(option.key)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      enabled
                        ? 'bg-gradient-to-r from-cyan-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                        : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        enabled ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {savingPreference && (
          <p className="mt-4 flex items-center gap-2 text-xs text-cyan-300">
            <Loader2 size={14} className="animate-spin" />
            Saving your preference...
          </p>
        )}

        {preferenceMessage && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
              preferenceMessageType === 'success'
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            {preferenceMessageType === 'success'
              ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-400" />
              : <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-400" />}
            <span>{preferenceMessage}</span>
          </div>
        )}

        <p className="mt-4 text-xs text-slate-500">
          Your preferences are saved automatically to your student account.
        </p>
      </section>

      {/* Experience & Display */}
      <section className="glass-panel rounded-[26px] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-fuchsia-400/25 bg-fuchsia-400/15 text-fuchsia-300">
            <SettingsIcon size={24} />
          </div>

          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              App Experience
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              Customize motion and popup behavior on this device.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/15 text-cyan-300">
              <Zap size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                Instant Message Popups
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Show floating toast alerts when a classmate sends a new DM.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={dmToastsEnabled}
              aria-label="Instant Message Popups"
              onClick={toggleDmToasts}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                dmToastsEnabled
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                  : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  dmToastsEnabled ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/15 text-emerald-300">
              <UserRound size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                Show Online Status
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Let classmates see a green active dot next to your name in Messages.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={profile?.show_online_status !== false}
              aria-label="Show Online Status"
              disabled={!profile?.id || savingOnlinePrivacy}
              onClick={toggleOnlineStatus}
              className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                profile?.show_online_status !== false
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                  : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  profile?.show_online_status !== false ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          {privacyError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {privacyError}
            </p>
          )}

          <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/15 text-fuchsia-300">
              <Sparkles size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                Reduced Motion
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Minimize animations and ambient transitions across the UI.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={reducedMotion}
              aria-label="Reduced Motion"
              onClick={toggleReducedMotion}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                reducedMotion
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                  : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  reducedMotion ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Security & Session */}
      <section className="glass-panel rounded-[26px] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/15 text-emerald-300">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              Security &amp; Session
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              Manage your password and active session.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <LockKeyhole size={20} className="text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-white">Change Password</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Use at least 8 characters to keep your account safe.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowPasswordForm(!showPasswordForm)
                setMessage('')
                setMessageType('')
              }}
              className={
                showPasswordForm
                  ? 'rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10'
                  : 'btn-neon rounded-xl px-4 py-2.5 text-sm font-semibold'
              }
            >
              {showPasswordForm ? 'Cancel' : 'Change Password'}
            </button>
          </div>

          {showPasswordForm && (
            <form
              onSubmit={handlePasswordUpdate}
              className="space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  New Password
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                    className="glass-input w-full rounded-xl px-4 py-3 pr-12 text-sm"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                {password && (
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

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Confirm New Password
                </label>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    minLength={8}
                    required
                    className="glass-input w-full rounded-xl px-4 py-3 pr-12 text-sm"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {message && (
                <div
                  className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
                    messageType === 'success'
                      ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {messageType === 'success'
                    ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-400" />
                    : <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-400" />}
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={updating}
                className="btn-neon w-full rounded-xl px-6 py-3 text-sm font-semibold sm:w-auto"
              >
                {updating ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {!showPasswordForm && message && (
            <p
              className={`px-1 text-sm ${
                messageType === 'success' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {message}
            </p>
          )}

          <div className="flex flex-col gap-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <LogOut size={20} className="text-rose-400" />
              <div>
                <p className="text-sm font-semibold text-white">Sign Out</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  End your Campus Connect session on this browser.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
            >
              {loggingOut ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Signing out...
                </>
              ) : (
                <>
                  <LogOut size={15} />
                  Sign Out
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Campus Account Note */}
      <section className="glass-panel rounded-[24px] p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/15 text-cyan-300">
            <GraduationCap size={21} />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              VIT-AP Student Account
            </h3>
            <p className="text-xs text-slate-400">
              Domain-restricted access (@vitapstudent.ac.in)
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Keep your department, year of study, and bio up to date so classmates
          can recognize and connect with you in Study Circles, Events, and Direct Messages.
        </p>
      </section>
    </div>
  )
}

export default Settings
