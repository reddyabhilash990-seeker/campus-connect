import { Suspense, lazy, useEffect, useState } from 'react'
import Notifications from './Notifications'

const Events = lazy(() => import('./Events'))
const StudyCircles = lazy(() => import('./StudyCircles'))
const Messages = lazy(() => import('./Messages'))
const LostFound = lazy(() => import('./LostFound'))
const CampusFeed = lazy(() => import('./CampusFeed'))
const MyProfile = lazy(() => import('./MyProfile'))
const SettingsPage = lazy(() => import('./Settings'))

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
  Loader2,
  Sun,
  Moon,
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import { logoutStudent } from '../lib/auth'
import { getCurrentTheme, toggleAppTheme } from '../lib/theme'

const menuItems = [
  { name: 'Overview', icon: Home },
  { name: 'Campus Feed', icon: Users },
  { name: 'Lost & Found', icon: Search },
  { name: 'Events & Clubs', icon: CalendarDays },
  { name: 'Study Circles', icon: BookOpen },
  { name: 'Messages', icon: MessageCircle },
  { name: 'Notifications', icon: Bell },
  { name: 'My Profile', icon: User },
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
    description: 'Share updates, photos, and discussions with students.',
    icon: Users,
    tag: 'Feed',
  },
  {
    title: 'Lost & Found',
    description: 'Find missing belongings or help return found items.',
    icon: Search,
    tag: 'Reports',
  },
  {
    title: 'Events & Clubs',
    description: 'Discover workshops, fests, and student club meetups.',
    icon: CalendarDays,
    tag: 'Events',
  },
  {
    title: 'Study Circles',
    description: 'Learn together in subject-focused live chat rooms.',
    icon: BookOpen,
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
  const [theme, setTheme] = useState(getCurrentTheme)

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

    const showOnline = profile?.show_online_status !== false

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
        if (status === 'SUBSCRIBED' && showOnline) {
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
  }, [profile?.id, profile?.show_online_status])

  const studentName = profile?.full_name || 'Student'

  function handleNavigation(section) {
    setActiveSection(section)
    setMenuOpen(false)
  }

  function handleThemeToggle() {
    setTheme(toggleAppTheme())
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
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Welcome Hero Card */}
          <section className="cc-glass-strong flex flex-col justify-between rounded-3xl p-6 sm:p-8 xl:col-span-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono cc-text-muted text-xs">
                  {profile?.username ? `@${profile.username}` : 'VIT-AP Student'}
                  {[
                    profile?.department,
                    profile?.year_of_study
                      ? `Year ${profile.year_of_study}`
                      : null,
                  ]
                    .filter(Boolean)
                    .length > 0 && (
                    <span>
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

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  {onlineUsers.length} online
                </span>
              </div>

              {loading ? (
                <h3 className="font-display cc-text mt-4 text-2xl font-bold sm:text-3xl">
                  Loading your profile...
                </h3>
              ) : error ? (
                <h3 className="mt-4 text-lg font-semibold text-rose-600 dark:text-rose-300">
                  {error}
                </h3>
              ) : (
                <h3 className="font-display cc-text mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
                  Welcome back, {studentName}
                </h3>
              )}

              <p className="cc-text-secondary mt-3 max-w-xl text-sm leading-relaxed">
                Catch up on campus posts, join study circles, discover upcoming
                club events, and message classmates directly.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleNavigation('Campus Feed')}
                className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Open Campus Feed
                <ArrowUpRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => handleNavigation('Study Circles')}
                className="cc-btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Explore Study Circles
              </button>
            </div>
          </section>

          {/* Quick Jump Panel */}
          <section className="cc-glass flex flex-col justify-between rounded-3xl p-6 xl:col-span-4">
            <div>
              <p className="font-mono cc-text-muted text-[11px] uppercase tracking-[0.18em]">
                Quick Access
              </p>
              <h3 className="font-display cc-text mt-1.5 text-lg font-semibold">
                Shortcuts
              </h3>

              <div className="mt-4 space-y-2.5">
                {[
                  {
                    label: 'Direct Messages',
                    sub: `${onlineUsers.length} students online`,
                    section: 'Messages',
                    icon: MessageCircle,
                  },
                  {
                    label: 'My Profile',
                    sub: 'Update bio, year & avatar',
                    section: 'My Profile',
                    icon: User,
                  },
                  {
                    label: 'Settings',
                    sub: 'Notifications, privacy & password',
                    section: 'Settings',
                    icon: Settings,
                  },
                ].map((shortcut) => {
                  const Icon = shortcut.icon
                  return (
                    <button
                      key={shortcut.label}
                      type="button"
                      onClick={() => handleNavigation(shortcut.section)}
                      className="cc-subtle cc-hover-bg group flex w-full items-center gap-3 rounded-2xl p-3 text-left transition"
                    >
                      <div className="cc-muted-bg cc-text flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="cc-text truncate text-sm font-semibold">
                          {shortcut.label}
                        </p>
                        <p className="cc-text-muted truncate text-xs">
                          {shortcut.sub}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={15}
                        className="cc-text-muted shrink-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="cc-text-muted mt-4 text-xs">
              Click the notification bell in the header to jump directly to recent activity.
            </p>
          </section>

          {/* 4 Module Bento Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-12 xl:grid-cols-4">
            {overviewCards.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => handleNavigation(item.title)}
                  className="cc-glass cc-card-hover group rounded-2xl p-5 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="cc-muted-bg cc-text flex h-10 w-10 items-center justify-center rounded-xl">
                      <Icon size={19} />
                    </div>
                    <span className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                      {item.tag}
                    </span>
                  </div>

                  <h3 className="font-display cc-text mt-5 flex items-center justify-between text-base font-semibold">
                    {item.title}
                    <ArrowUpRight
                      size={16}
                      className="cc-text-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </h3>

                  <p className="cc-text-secondary mt-1.5 text-sm leading-relaxed">
                    {item.description}
                  </p>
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
        <Notifications
          userId={profile?.id}
          mode="page"
          onOpenPost={handleOpenNotificationPost}
          onOpenConversation={handleOpenNotificationConversation}
          onOpenStudyCircle={handleOpenNotificationStudyCircle}
        />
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
          onLogout={handleLogout}
          onProfileUpdated={(updatedProfile) => {
            setProfile(updatedProfile)
          }}
        />
      )
    }

    return null
  }

  return (
    <div className="cc-canvas cc-text flex min-h-screen">
      {/* Mobile Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/35 backdrop-blur-sm md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`cc-glass-strong cc-border fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r p-5 transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="mb-7 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <div className="cc-btn-primary flex h-9 w-9 items-center justify-center rounded-xl">
              <GraduationCap size={18} />
            </div>

            <div className="leading-none">
              <h1 className="font-display cc-text text-base font-bold tracking-tight">
                Campus Connect
              </h1>
              <span className="font-mono cc-text-muted text-[10px] uppercase tracking-[0.18em]">
                VIT-AP
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="cc-text-secondary cc-hover-bg rounded-lg p-2 md:hidden"
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
          <p className="font-mono cc-text-muted mb-2 px-3 text-[10px] uppercase tracking-[0.18em]">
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
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'cc-btn-primary shadow-sm'
                    : 'cc-text-secondary cc-hover-bg'
                }`}
              >
                <Icon size={17} />
                <span className="truncate">{item.name}</span>
              </button>
            )
          })}
        </nav>

        {/* Bottom controls */}
        <div className="cc-border mt-4 space-y-1 border-t pt-4">
          <button
            type="button"
            onClick={() => handleNavigation('Settings')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              activeSection === 'Settings'
                ? 'cc-btn-primary shadow-sm'
                : 'cc-text-secondary cc-hover-bg'
            }`}
          >
            <Settings size={17} />
            Settings
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
          >
            <LogOut size={17} />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>

          {/* Mini profile card */}
          {profile && (
            <button
              type="button"
              onClick={() => handleNavigation('My Profile')}
              className="cc-subtle cc-hover-bg mt-3 flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition"
            >
              <div className="relative h-9 w-9 shrink-0">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={studentName}
                    className="cc-border h-full w-full rounded-full border object-cover"
                  />
                ) : (
                  <div className="cc-btn-primary flex h-full w-full items-center justify-center rounded-full text-xs font-bold">
                    {studentName.charAt(0).toUpperCase()}
                  </div>
                )}
                {profile.show_online_status !== false && (
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="cc-text truncate text-xs font-semibold">
                  {studentName}
                </p>
                <p className="cc-text-muted truncate text-[11px]">
                  {profile.username ? `@${profile.username}` : 'Student'}
                </p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 md:px-10 md:py-8">
        <header className="cc-border mb-7 flex items-center justify-between gap-3 border-b pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="cc-btn-secondary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl md:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <h2 className="font-display cc-text truncate text-xl font-bold tracking-tight sm:text-3xl">
                {activeSection === 'Overview' ? 'Dashboard' : activeSection}
              </h2>

              <p className="cc-text-secondary mt-0.5 truncate text-xs sm:text-sm">
                {activeSection === 'Overview'
                  ? 'Your campus. Your community.'
                  : descriptions[activeSection] || 'Manage your Campus Connect account.'}
              </p>
            </div>
          </div>

          {/* Right Top Controls: Light/Dark Symbol beside Bell Icon */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleThemeToggle}
              className="cc-btn-secondary flex h-10 w-10 items-center justify-center rounded-xl"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {profile?.id && (
              <Notifications
                userId={profile.id}
                onOpenPost={handleOpenNotificationPost}
                onOpenConversation={handleOpenNotificationConversation}
                onOpenStudyCircle={handleOpenNotificationStudyCircle}
              />
            )}
          </div>
        </header>

        {/* Dynamic Section Content */}
        <Suspense
          fallback={
            <div className="cc-glass cc-text-secondary flex items-center justify-center gap-3 rounded-2xl py-20 text-sm">
              <Loader2 size={19} className="animate-spin" />
              Loading...
            </div>
          }
        >
          {renderContent()}
        </Suspense>
      </main>
    </div>
  )
}

export default Dashboard
