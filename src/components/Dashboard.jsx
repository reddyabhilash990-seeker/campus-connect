import Events from './Events'
import StudyCircles from './StudyCircles'
import Messages from './Messages'
import LostFound from './LostFound'
import CampusFeed from './CampusFeed'
import Notifications from './Notifications'
import MyProfile from './MyProfile'
import SettingsPage from './Settings'

import { useEffect, useState } from 'react'

import {
  Home,
  Users,
  Search,
  CalendarDays,
  BookOpen,
  MessageCircle,
  Bell,
  User,
  Settings,
  LogOut,
  GraduationCap,
  Menu,
  X,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import { logoutStudent } from '../lib/auth'

const menuItems = [
  { name: 'Overview', icon: Home, accent: 'text-cyan-300' },
  { name: 'Campus Feed', icon: Users, accent: 'text-cyan-300' },
  { name: 'Lost & Found', icon: Search, accent: 'text-amber-300' },
  { name: 'Events & Clubs', icon: CalendarDays, accent: 'text-fuchsia-300' },
  { name: 'Study Circles', icon: BookOpen, accent: 'text-violet-300' },
  { name: 'Messages', icon: MessageCircle, accent: 'text-emerald-300' },
  { name: 'Notifications', icon: Bell, accent: 'text-sky-300' },
  { name: 'My Profile', icon: User, accent: 'text-cyan-300' },
]

const descriptions = {
  'Campus Feed': 'Discover what is happening around your campus.',
  'Lost & Found': 'Find lost belongings or report something you found.',
  'Events & Clubs': 'Explore upcoming campus events and student clubs.',
  'Study Circles': 'Connect with students and learn together.',
  Messages: 'Chat and communicate with fellow students.',
  Notifications: 'Stay updated with important campus activities.',
  'My Profile': 'View and manage your student profile.',
  Settings: 'Manage your account preferences.',
}

const overviewCards = [
  {
    title: 'Campus Feed',
    description: 'Share updates, photos, and videos with the community.',
    icon: Users,
    iconBox: 'border-cyan-400/30 bg-cyan-400/15 text-cyan-300',
    glow: 'bg-cyan-500/20',
    gradient: 'from-cyan-500/15 via-transparent to-transparent',
    tag: 'Live Feed',
  },
  {
    title: 'Lost & Found',
    description: 'Find missing belongings or help return found items.',
    icon: Search,
    iconBox: 'border-amber-300/30 bg-amber-400/15 text-amber-300',
    glow: 'bg-amber-400/20',
    gradient: 'from-amber-400/15 via-transparent to-transparent',
    tag: 'Utility',
  },
  {
    title: 'Events & Clubs',
    description: 'Discover workshops, fests, and student club meetups.',
    icon: CalendarDays,
    iconBox: 'border-fuchsia-400/30 bg-fuchsia-400/15 text-fuchsia-300',
    glow: 'bg-fuchsia-500/20',
    gradient: 'from-fuchsia-500/15 via-transparent to-transparent',
    tag: 'Events',
  },
  {
    title: 'Study Circles',
    description: 'Learn together in subject-focused live chat rooms.',
    icon: BookOpen,
    iconBox: 'border-violet-400/30 bg-violet-400/15 text-violet-300',
    glow: 'bg-violet-500/20',
    gradient: 'from-violet-500/18 via-transparent to-transparent',
    tag: 'Groups',
  },
]

function Dashboard({ onLogout }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('Overview')
  const [loggingOut, setLoggingOut] = useState(false)

  // Notification navigation state
  const [targetPostId, setTargetPostId] = useState(null)
  const [targetConversationId, setTargetConversationId] = useState(null)
  const [targetCircleId, setTargetCircleId] = useState(null)

  // Shared online presence state
  const [onlineUsers, setOnlineUsers] = useState([])

  // Fetch logged-in student's profile
  useEffect(() => {
    async function fetchProfile() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          setError('Unable to identify the logged-in student.')
          return
        }

        const { data, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (profileError) {
          setError('Unable to load your student profile.')
          console.error(profileError.message)
          return
        }

        setProfile(data)
      } catch (err) {
        setError('Something went wrong while loading your profile.')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  // GLOBAL REALTIME ONLINE PRESENCE
  useEffect(() => {
    if (!profile?.id) return

    const channel = supabase.channel('online-students', {
      config: {
        presence: {
          key: profile.id,
        },
      },
    })

    const updateOnlineUsers = () => {
      const presenceState = channel.presenceState()
      setOnlineUsers(Object.keys(presenceState))
    }

    channel
      .on('presence', { event: 'sync' }, updateOnlineUsers)
      .on('presence', { event: 'join' }, updateOnlineUsers)
      .on('presence', { event: 'leave' }, updateOnlineUsers)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: profile.id,
            online_at: new Date().toISOString(),
          })
        }

        if (status === 'CHANNEL_ERROR') {
          console.error('Online presence subscription failed')
        }
      })

    return () => {
      supabase.removeChannel(channel)
      setOnlineUsers([])
    }
  }, [profile?.id])

  const studentName = profile?.full_name || 'Student'

  function handleNavigation(section) {
    setActiveSection(section)
    setMenuOpen(false)
  }

  // Open a post from a notification
  function handleOpenNotificationPost(postId) {
    setTargetPostId(postId)
    setActiveSection('Campus Feed')
    setMenuOpen(false)
  }

  // Open a conversation from a message notification
  function handleOpenNotificationConversation(conversationId) {
    setTargetConversationId(conversationId)
    setActiveSection('Messages')
    setMenuOpen(false)
  }

  // Open a Study Circle from its notification
  function handleOpenNotificationStudyCircle(circleId) {
    setTargetCircleId(circleId)
    setActiveSection('Study Circles')
    setMenuOpen(false)
  }

  // Clear the target after Messages opens the requested conversation
  function handleConversationOpened() {
    setTargetConversationId(null)
  }

  // Clear the target after Study Circles opens the requested circle
  function handleCircleOpened() {
    setTargetCircleId(null)
  }

  // Logout student using the shared authentication function
  async function handleLogout() {
    setLoggingOut(true)

    const { error } = await logoutStudent()

    if (error) {
      console.error('Logout error:', error)
      setLoggingOut(false)
      return
    }

    if (onLogout) {
      onLogout()
    } else {
      window.location.reload()
    }
  }

  function renderContent() {
    // OVERVIEW
    if (activeSection === 'Overview') {
      return (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Welcome Hero Card */}
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-cyan-400/45 via-violet-500/45 to-fuchsia-500/40 p-[1px] xl:col-span-8">
            <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[27px] bg-[#090d1b]/92 p-6 backdrop-blur-2xl sm:p-8">
              <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_75%_80%_at_80%_20%,#000_25%,transparent_100%)]" />
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-500/20 blur-[80px]" />

              <div className="relative">
                <div className="mb-5 flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
                    <Sparkles size={13} />
                    VIT-AP Student Hub
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                    {onlineUsers.length} online now
                  </span>
                </div>

                {loading ? (
                  <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Loading your profile...
                  </h3>
                ) : error ? (
                  <h3 className="text-xl font-semibold text-rose-300">{error}</h3>
                ) : (
                  <>
                    <h3 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                      Welcome back,{' '}
                      <span className="text-gradient-neon">{studentName}</span>
                    </h3>

                    <p className="mt-2.5 text-sm text-slate-300 sm:text-base">
                      {profile?.username ? `@${profile.username}` : 'Welcome to your student community!'}
                      {[
                        profile?.department,
                        profile?.year_of_study
                          ? `Year ${profile.year_of_study}`
                          : null,
                      ]
                        .filter(Boolean)
                        .length > 0 && (
                        <span className="text-slate-400">
                          {' · '}
                          {[
                            profile?.department,
                            profile?.year_of_study
                              ? `Year ${profile.year_of_study}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </span>
                      )}
                    </p>
                  </>
                )}

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400">
                  Catch up on campus posts, join live study circles, discover
                  upcoming club events, and message classmates directly.
                </p>
              </div>

              <div className="relative mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleNavigation('Campus Feed')}
                  className="btn-neon inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                >
                  Open Campus Feed
                  <ArrowUpRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigation('Study Circles')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                >
                  Explore Study Circles
                </button>
              </div>
            </div>
          </section>

          {/* Quick Jump & Presence Panel */}
          <section className="glass-panel flex flex-col justify-between rounded-[28px] p-6 xl:col-span-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                Quick Access
              </p>
              <h3 className="font-display mt-2 text-xl font-semibold text-white">
                Campus Shortcuts
              </h3>

              <div className="mt-5 space-y-2.5">
                {[
                  {
                    label: 'Direct Messages',
                    sub: `${onlineUsers.length} students online`,
                    section: 'Messages',
                    icon: MessageCircle,
                    color: 'text-emerald-300 bg-emerald-400/15 border-emerald-400/25',
                  },
                  {
                    label: 'My Profile',
                    sub: 'Update bio, year & avatar',
                    section: 'My Profile',
                    icon: User,
                    color: 'text-cyan-300 bg-cyan-400/15 border-cyan-400/25',
                  },
                  {
                    label: 'Settings',
                    sub: 'Notifications & password',
                    section: 'Settings',
                    icon: Settings,
                    color: 'text-violet-300 bg-violet-400/15 border-violet-400/25',
                  },
                ].map((shortcut) => {
                  const Icon = shortcut.icon
                  return (
                    <button
                      key={shortcut.label}
                      type="button"
                      onClick={() => handleNavigation(shortcut.section)}
                      className="group flex w-full items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-left transition hover:border-white/20 hover:bg-white/[0.07]"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${shortcut.color}`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {shortcut.label}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {shortcut.sub}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={16}
                        className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-300"
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-xs text-slate-400">
              Use the <span className="font-semibold text-slate-200">notification bell</span> in the top-right corner to jump straight to likes, comments, DMs, or study circles.
            </div>
          </section>

          {/* 4 Module Bento Cards */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:col-span-12 xl:grid-cols-4">
            {overviewCards.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => handleNavigation(item.title)}
                  className="glass-panel glass-card-hover group relative overflow-hidden rounded-[24px] p-6 text-left"
                >
                  <div
                    className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-35 blur-3xl transition-opacity duration-500 group-hover:opacity-75 ${item.glow}`}
                  />
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70 ${item.gradient}`}
                  />

                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${item.iconBox}`}
                      >
                        <Icon size={21} />
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                        {item.tag}
                      </span>
                    </div>

                    <h3 className="font-display mt-6 flex items-center justify-between text-lg font-semibold text-white">
                      {item.title}
                      <ArrowUpRight
                        size={17}
                        className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                      />
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </section>
        </div>
      )
    }

    // CAMPUS FEED
    if (activeSection === 'Campus Feed') {
      return <CampusFeed targetPostId={targetPostId} />
    }

    // LOST & FOUND
    if (activeSection === 'Lost & Found') {
      return <LostFound />
    }

    // EVENTS & CLUBS
    if (activeSection === 'Events & Clubs') {
      return <Events userId={profile?.id} />
    }

    // STUDY CIRCLES
    if (activeSection === 'Study Circles') {
      return (
        <StudyCircles
          userId={profile?.id}
          targetCircleId={targetCircleId}
          onCircleOpened={handleCircleOpened}
        />
      )
    }

    // MESSAGES
    if (activeSection === 'Messages') {
      return (
        <Messages
          userId={profile?.id}
          onlineUsers={onlineUsers}
          targetConversationId={targetConversationId}
          onConversationOpened={handleConversationOpened}
        />
      )
    }

    // NOTIFICATIONS
    if (activeSection === 'Notifications') {
      return (
        <section className="glass-panel rounded-[26px] p-7 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/15 text-sky-300">
              <Bell size={26} />
            </div>

            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Your Notifications
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Stay updated with likes, comments, direct messages, event updates, and study circle activity.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 text-sm leading-relaxed text-slate-300">
            Click the notification bell in the top-right corner of the header to open your live notification history, mark items as read, and jump directly to posts, conversations, or study circles.
          </div>
        </section>
      )
    }

    // MY PROFILE
    if (activeSection === 'My Profile') {
      return (
        <MyProfile
          profile={profile}
          loading={loading}
          error={error}
          onProfileUpdated={(updatedProfile) => {
            setProfile(updatedProfile)
          }}
        />
      )
    }

    // SETTINGS
    if (activeSection === 'Settings') {
      return (
        <SettingsPage
          profile={profile}
          onNavigate={handleNavigation}
        />
      )
    }

    return null
  }

  return (
    <div className="relative flex min-h-screen bg-[#05060b] text-white">
      {/* Ambient background layer */}
      <div className="bg-grid-pattern pointer-events-none fixed inset-0 opacity-35 [mask-image:radial-gradient(ellipse_75%_65%_at_65%_10%,#000_20%,transparent_100%)]" />
      <div className="pointer-events-none fixed -top-32 right-0 h-[440px] w-[440px] rounded-full bg-violet-600/18 blur-[140px]" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-cyan-500/12 blur-[140px]" />

      {/* Mobile Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/[0.09] bg-[#070913]/92 p-5 backdrop-blur-2xl transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="mb-8 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px] shadow-[0_0_24px_rgba(139,92,246,0.4)]">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#070913]">
                <GraduationCap size={20} className="text-cyan-300" />
              </div>
            </div>

            <div className="leading-none">
              <h1 className="font-display text-lg font-bold tracking-tight text-white">
                Campus<span className="text-gradient-neon">Connect</span>
              </h1>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
                VIT-AP Hub
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white md:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
          <p className="font-mono mb-2 px-3 text-[10px] uppercase tracking-[0.2em] text-slate-500">
            Workspace
          </p>
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.name

            return (
              <button
                key={item.name}
                type="button"
                onClick={() => handleNavigation(item.name)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'border border-cyan-400/25 bg-gradient-to-r from-cyan-400/15 via-violet-500/15 to-transparent text-white shadow-[0_8px_24px_-12px_rgba(34,211,238,0.55)]'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon
                  size={18}
                  className={isActive ? item.accent : 'text-slate-400 transition group-hover:text-slate-200'}
                />
                <span className="truncate">{item.name}</span>
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom controls */}
        <div className="mt-4 space-y-1 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => handleNavigation('Settings')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              activeSection === 'Settings'
                ? 'border border-cyan-400/25 bg-gradient-to-r from-cyan-400/15 via-violet-500/15 to-transparent text-white'
                : 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <Settings
              size={18}
              className={activeSection === 'Settings' ? 'text-cyan-300' : ''}
            />
            Settings
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
          >
            <LogOut size={18} />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>

          {/* Mini profile card */}
          {profile && (
            <button
              type="button"
              onClick={() => handleNavigation('My Profile')}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              <div className="relative h-9 w-9 shrink-0">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={studentName}
                    className="h-full w-full rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-xs font-bold text-slate-950">
                    {studentName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#070913] bg-emerald-400" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {studentName}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {profile.username ? `@${profile.username}` : 'Student'}
                </p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative min-w-0 flex-1 px-4 py-5 sm:px-6 md:px-10 md:py-8">
        <header className="mb-8 flex items-center justify-between gap-4 border-b border-white/[0.07] pb-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white backdrop-blur-xl transition hover:bg-white/10 md:hidden"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h2 className="font-display truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {activeSection === 'Overview' ? 'Dashboard' : activeSection}
              </h2>

              <p className="mt-1 truncate text-xs text-slate-400 sm:text-sm">
                {activeSection === 'Overview'
                  ? 'Your campus. Your community. Your space.'
                  : descriptions[activeSection] || 'Manage your Campus Connect account.'}
              </p>
            </div>
          </div>

          {/* Notification Bell */}
          {profile?.id && (
            <Notifications
              userId={profile.id}
              onOpenPost={handleOpenNotificationPost}
              onOpenConversation={handleOpenNotificationConversation}
              onOpenStudyCircle={handleOpenNotificationStudyCircle}
            />
          )}
        </header>

        {/* Dynamic Section Content */}
        {renderContent()}
      </main>
    </div>
  )
}

export default Dashboard
