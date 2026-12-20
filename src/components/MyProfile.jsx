import { useEffect, useState } from 'react'
import {
  User,
  Pencil,
  X,
  Check,
  Loader2,
  Palette,
  Save,
  GraduationCap,
  CalendarDays,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

// Avatar collection
const AVATARS = [
  { id: 'boy-1', style: 'adventurer', seed: 'CampusBoyOne', bg: 'b6e3f4' },
  { id: 'girl-1', style: 'adventurer', seed: 'CampusGirlOne', bg: 'ffd5dc' },
  { id: 'boy-2', style: 'adventurer', seed: 'CampusBoyTwo', bg: 'c0aede' },
  { id: 'girl-2', style: 'lorelei', seed: 'CampusGirlTwo', bg: 'd1f4d1' },
  { id: 'bear', style: 'fun-emoji', seed: 'CampusBear', bg: 'ffdfbf' },
  { id: 'cat', style: 'fun-emoji', seed: 'CampusCat', bg: 'c0e8ff' },
  { id: 'dog', style: 'fun-emoji', seed: 'CampusDog', bg: 'ffd5a5' },
  { id: 'robot', style: 'bottts', seed: 'CampusRobot', bg: 'c4b5fd' },
  { id: 'girl-3', style: 'lorelei', seed: 'CampusGirlThree', bg: 'fbcfe8' },
  { id: 'boy-3', style: 'adventurer', seed: 'CampusBoyThree', bg: 'bfdbfe' },
  { id: 'panda', style: 'fun-emoji', seed: 'CampusPanda', bg: 'd1fae5' },
  { id: 'robot-2', style: 'bottts', seed: 'CampusRobotTwo', bg: 'fde68a' },
  { id: 'girl-4', style: 'adventurer', seed: 'CampusGirlFour', bg: 'f5d0fe' },
  { id: 'boy-4', style: 'lorelei', seed: 'CampusBoyFour', bg: 'a5f3fc' },
  { id: 'fox', style: 'fun-emoji', seed: 'CampusFox', bg: 'fed7aa' },
  { id: 'girl-5', style: 'lorelei', seed: 'CampusGirlFive', bg: 'ddd6fe' },
  { id: 'boy-5', style: 'adventurer', seed: 'CampusBoyFive', bg: 'bbf7d0' },
  { id: 'penguin', style: 'fun-emoji', seed: 'CampusPenguin', bg: 'bae6fd' },
  { id: 'robot-3', style: 'bottts', seed: 'CampusRobotThree', bg: 'fbcfe8' },
  { id: 'girl-6', style: 'lorelei', seed: 'CampusGirlSix', bg: 'fde68a' },
]

function getAvatarUrl(avatar) {
  return `https://api.dicebear.com/9.x/${avatar.style}/svg?seed=${avatar.seed}&backgroundColor=${avatar.bg}`
}

export default function MyProfile({
  profile,
  loading,
  error,
  onProfileUpdated,
}) {
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // Edit profile states
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileMessage, setProfileMessage] = useState('')

  const [editForm, setEditForm] = useState({
    full_name: '',
    username: '',
    department: '',
    year_of_study: '',
    bio: '',
  })

  useEffect(() => {
    setSelectedAvatar(profile?.avatar_url || '')
  }, [profile?.avatar_url])

  const selectedAvatarOption = AVATARS.find(
    (avatar) => getAvatarUrl(avatar) === selectedAvatar
  )

  function handleOpenEdit() {
    setEditForm({
      full_name: profile?.full_name || '',
      username: profile?.username || '',
      department: profile?.department || '',
      year_of_study: profile?.year_of_study
        ? String(profile.year_of_study)
        : '',
      bio: profile?.bio || '',
    })

    setProfileError('')
    setProfileMessage('')
    setEditModalOpen(true)
  }

  function handleEditChange(event) {
    const { name, value } = event.target

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSaveProfile(event) {
    event.preventDefault()

    if (!profile?.id) return

    const fullName = editForm.full_name.trim()
    const username = editForm.username.trim().replace(/^@/, '')

    if (!fullName || !username) {
      setProfileError('Full name and username are required.')
      return
    }

    if (!/^[a-zA-Z0-9_.]+$/.test(username)) {
      setProfileError(
        'Username can contain only letters, numbers, underscores and dots.'
      )
      return
    }

    setProfileSaving(true)
    setProfileError('')

    try {
      const updates = {
        full_name: fullName,
        username,
        department: editForm.department.trim() || null,
        year_of_study: editForm.year_of_study
          ? Number(editForm.year_of_study)
          : null,
        bio: editForm.bio.trim() || null,
      }

      const { data, error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id)
        .select()
        .single()

      if (updateError) throw updateError

      onProfileUpdated?.(data)
      setEditModalOpen(false)
      setProfileMessage('Your profile has been updated successfully!')
    } catch (err) {
      console.error('Profile update error:', err)

      if (err.code === '23505') {
        setProfileError('This username is already taken. Try another one.')
      } else {
        setProfileError(err.message || 'Unable to update your profile.')
      }
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleSaveAvatar() {
    if (!profile?.id || !selectedAvatar) return

    setSaving(true)
    setSaveError('')

    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: selectedAvatar })
        .eq('id', profile.id)
        .select()
        .single()

      if (updateError) throw updateError

      onProfileUpdated?.(data)
      setAvatarModalOpen(false)
    } catch (err) {
      console.error('Avatar update error:', err)
      setSaveError(err.message || 'Unable to save your avatar.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-12 text-slate-400">
        <Loader2 size={20} className="animate-spin text-cyan-400" />
        Loading profile...
      </div>
    )
  }

  if (error) {
    return (
      <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
        {error}
      </p>
    )
  }

  return (
    <>
      {/* Profile Card */}
      <section className="max-w-3xl overflow-hidden rounded-[28px] bg-gradient-to-br from-cyan-400/35 via-violet-500/30 to-fuchsia-500/30 p-[1px]">
        <div className="relative overflow-hidden rounded-[27px] bg-[#090c18]/92 p-6 backdrop-blur-2xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-500/15 blur-[80px]" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[2px] shadow-[0_0_32px_rgba(34,211,238,0.28)]">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#090c18]">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Student avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User size={34} className="text-cyan-300" />
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="font-display text-2xl font-bold text-white">
                  {profile?.full_name || 'Student'}
                </h3>

                <p className="font-mono mt-0.5 text-sm text-cyan-300">
                  @{profile?.username || 'username'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleOpenEdit}
                className="btn-neon inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                <Pencil size={16} />
                Edit Profile
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedAvatar(profile?.avatar_url || '')
                  setSaveError('')
                  setAvatarModalOpen(true)
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-cyan-400/40 hover:bg-cyan-400/10"
              >
                <Palette size={16} className="text-fuchsia-300" />
                Change Avatar
              </button>
            </div>
          </div>

          {profileMessage && (
            <p className="relative mt-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">
              {profileMessage}
            </p>
          )}

          <div className="relative mt-7 grid gap-4 border-t border-white/[0.09] pt-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-400">
                <GraduationCap size={13} className="text-cyan-300" />
                Department
              </p>
              <p className="mt-1.5 text-sm font-medium text-white">
                {profile?.department || 'Not added yet'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="font-mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-400">
                <CalendarDays size={13} className="text-violet-300" />
                Year of Study
              </p>
              <p className="mt-1.5 text-sm font-medium text-white">
                {profile?.year_of_study
                  ? `Year ${profile.year_of_study}`
                  : 'Not added yet'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 sm:col-span-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                Bio
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {profile?.bio || 'No bio added yet'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6">
          <div className="glass-modal flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px]">
            <div className="flex items-center justify-between border-b border-white/[0.09] p-5 sm:p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  Edit Your Profile
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Update your student information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close edit profile"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="min-h-0 space-y-4 overflow-y-auto p-5 sm:p-6"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={editForm.full_name}
                  onChange={handleEditChange}
                  required
                  maxLength={80}
                  placeholder="Enter your full name"
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Username *
                </label>
                <div className="glass-input flex items-center rounded-xl px-4 focus-within:border-cyan-400/70 focus-within:ring-4 focus-within:ring-cyan-400/10">
                  <span className="font-mono text-cyan-300">@</span>
                  <input
                    type="text"
                    name="username"
                    value={editForm.username}
                    onChange={handleEditChange}
                    required
                    maxLength={30}
                    placeholder="your_username"
                    className="w-full bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-slate-500"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Letters, numbers, underscores and dots are allowed.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  value={editForm.department}
                  onChange={handleEditChange}
                  maxLength={100}
                  placeholder="e.g. Computer Science and Engineering"
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Year of Study
                </label>
                <select
                  name="year_of_study"
                  value={editForm.year_of_study}
                  onChange={handleEditChange}
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                >
                  <option value="">Select your year</option>
                  {[1, 2, 3, 4, 5].map((year) => (
                    <option key={year} value={year}>
                      {year}
                      {year === 1
                        ? 'st'
                        : year === 2
                          ? 'nd'
                          : year === 3
                            ? 'rd'
                            : 'th'}{' '}
                      Year
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Bio
                </label>
                <textarea
                  name="bio"
                  value={editForm.bio}
                  onChange={handleEditChange}
                  maxLength={250}
                  rows={4}
                  placeholder="Tell other students a little about yourself..."
                  className="glass-input w-full resize-none rounded-xl px-4 py-3 text-sm"
                />
                <p className="font-mono mt-1 text-right text-[11px] text-slate-500">
                  {editForm.bio.length}/250
                </p>
              </div>

              {profileError && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                  {profileError}
                </p>
              )}

              <button
                type="submit"
                disabled={profileSaving}
                className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
              >
                {profileSaving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving Profile...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Save Changes
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Avatar Selection Modal */}
      {avatarModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6">
          <div className="glass-modal flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/[0.09] p-5 sm:p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  Select Your Avatar
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Choose a character that represents you.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close avatar selection"
              >
                <X size={21} />
              </button>
            </div>

            {/* Selected Avatar Preview */}
            <div className="flex flex-col items-center px-5 pt-6">
              <div className="rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[3px] shadow-[0_0_40px_rgba(139,92,246,0.35)]">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#090c18] sm:h-32 sm:w-32">
                  {selectedAvatar ? (
                    <img
                      src={selectedAvatar}
                      alt="Selected avatar preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User size={46} className="text-cyan-300" />
                  )}
                </div>
              </div>

              <p className="mt-3 text-xs font-medium text-cyan-200">
                {selectedAvatarOption ? 'Selected Avatar' : 'Choose an avatar below'}
              </p>
            </div>

            {/* Avatar Grid */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5 sm:gap-4">
                {AVATARS.map((avatar) => {
                  const avatarUrl = getAvatarUrl(avatar)
                  const isSelected = selectedAvatar === avatarUrl

                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setSelectedAvatar(avatarUrl)}
                      className={`relative aspect-square overflow-hidden rounded-full border-2 bg-white/[0.05] p-1 transition hover:scale-105 ${
                        isSelected
                          ? 'border-cyan-400 ring-2 ring-cyan-400/35'
                          : 'border-white/10 hover:border-cyan-400/50'
                      }`}
                      aria-label={`Select avatar ${avatar.id}`}
                      aria-pressed={isSelected}
                    >
                      <img
                        src={avatarUrl}
                        alt={avatar.id}
                        loading="lazy"
                        className="h-full w-full rounded-full object-cover"
                      />

                      {isSelected && (
                        <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#090c18] bg-cyan-400 text-slate-950">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-white/[0.09] p-5 sm:p-6">
              {saveError && (
                <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {saveError}
                </p>
              )}

              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={!selectedAvatar || saving}
                className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving Avatar...
                  </>
                ) : (
                  <>
                    <Check size={18} />
                    Save Avatar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
