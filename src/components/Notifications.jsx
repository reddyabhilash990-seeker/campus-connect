import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  Heart,
  MessageCircle,
  CheckCheck,
  Loader2,
  X,
  CalendarX,
  BookOpen,
  Trash2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function Notifications({
  userId,
  mode = 'bell',
  onOpenPost,
  onOpenConversation,
  onOpenStudyCircle,
}) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [toast, setToast] = useState(null)

  const toastTimer = useRef(null)

  const fetchNotifications = useCallback(async () => {
    if (!userId) return

    const { data, error } = await supabase
      .from('notifications')
      .select(
        'id, actor_id, post_id, comment_id, conversation_id, event_id, event_title, circle_id, type, is_read, created_at'
      )
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching notifications:', error.message)
      setLoading(false)
      return
    }

    const actorIds = [
      ...new Set(
        (data || [])
          .map(item => item.actor_id)
          .filter(Boolean)
      ),
    ]

    let profiles = []

    if (actorIds.length > 0) {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .in('id', actorIds)

      if (!profileError) {
        profiles = profileData || []
      }
    }

    const formattedNotifications = (data || []).map(notification => ({
      ...notification,
      actor: profiles.find(
        profile => profile.id === notification.actor_id
      ),
    }))

    setNotifications(formattedNotifications)
    setUnreadCount(
      formattedNotifications.filter(item => !item.is_read).length
    )
    setLoading(false)
  }, [userId])

  // Show instant message notification popup
  const showMessageToast = useCallback(async (notification) => {
    if (localStorage.getItem('cc_dm_toasts') === 'false') return

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, username')
      .eq('id', notification.actor_id)
      .maybeSingle()

    const name =
      profile?.full_name ||
      profile?.username ||
      'A student'

    setToast({
      conversationId: notification.conversation_id,
      message: `${name} sent you a message`,
    })

    if (toastTimer.current) {
      clearTimeout(toastTimer.current)
    }

    toastTimer.current = setTimeout(() => {
      setToast(null)
    }, 5000)
  }, [])

  // Fetch and subscribe to notifications
  useEffect(() => {
    if (!userId) return

    fetchNotifications()

    const channel = supabase
      .channel(`notifications-${mode}-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          if (
            mode === 'bell' &&
            payload.eventType === 'INSERT' &&
            payload.new?.type === 'message' &&
            payload.new?.actor_id !== userId
          ) {
            showMessageToast(payload.new)
          }

          fetchNotifications()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)

      if (toastTimer.current) {
        clearTimeout(toastTimer.current)
      }
    }
  }, [userId, mode, fetchNotifications, showMessageToast])

  const markAsRead = async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('recipient_id', userId)

    if (error) {
      console.error('Error marking notification as read:', error.message)
      return
    }

    setNotifications(previous =>
      previous.map(item =>
        item.id === notificationId
          ? { ...item, is_read: true }
          : item
      )
    )

    setUnreadCount(previous => Math.max(0, previous - 1))
  }

  const markAllAsRead = async () => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', userId)
      .eq('is_read', false)

    if (error) {
      console.error('Error marking all notifications as read:', error.message)
      return
    }

    setNotifications(previous =>
      previous.map(item => ({ ...item, is_read: true }))
    )

    setUnreadCount(0)
  }

  const deleteNotification = async (e, notificationId) => {
    e.stopPropagation()

    const target = notifications.find(item => item.id === notificationId)

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('recipient_id', userId)

    if (error) {
      console.error('Error deleting notification:', error.message)
      return
    }

    setNotifications(previous =>
      previous.filter(item => item.id !== notificationId)
    )

    if (target && !target.is_read) {
      setUnreadCount(previous => Math.max(0, previous - 1))
    }
  }

  // Open the exact post, conversation or Study Circle
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id)
    }

    setIsOpen(false)
    setToast(null)

    if (
      notification.type === 'message' &&
      notification.conversation_id &&
      onOpenConversation
    ) {
      onOpenConversation(notification.conversation_id)
      return
    }

    if (
      ['study_circle_join', 'study_circle_message'].includes(
        notification.type
      ) &&
      notification.circle_id &&
      onOpenStudyCircle
    ) {
      onOpenStudyCircle(notification.circle_id)
      return
    }

    if (notification.post_id && onOpenPost) {
      onOpenPost(notification.post_id)
    }
  }

  // Open conversation from instant popup
  const handleToastClick = () => {
    if (toast?.conversationId && onOpenConversation) {
      onOpenConversation(toast.conversationId)
    }

    setToast(null)
  }

  const getMessage = (notification) => {
    const name =
      notification.actor?.full_name ||
      notification.actor?.username ||
      'A student'

    if (notification.type === 'like') {
      return `${name} liked your post`
    }

    if (notification.type === 'comment') {
      return `${name} commented on your post`
    }

    if (notification.type === 'message') {
      return `${name} sent you a message`
    }

    if (notification.type === 'study_circle_join') {
      return `${name} joined your Study Circle`
    }

    if (notification.type === 'study_circle_message') {
      return `${name} sent a message in your Study Circle`
    }

    if (notification.type === 'event_cancelled') {
      return `${name} cancelled the event "${notification.event_title || 'Untitled event'}"`
    }

    return 'You have a new notification'
  }

  const getTime = (date) => {
    const seconds = Math.floor(
      (Date.now() - new Date(date).getTime()) / 1000
    )

    if (seconds < 60) return 'Just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`

    return new Date(date).toLocaleDateString()
  }

  function renderIcon(type) {
    if (type === 'like') {
      return <Heart size={17} className="text-rose-400" />
    }
    if (type === 'message') {
      return <MessageCircle size={17} className="text-emerald-300" />
    }
    if (type === 'event_cancelled') {
      return <CalendarX size={17} className="text-rose-400" />
    }
    if (['study_circle_join', 'study_circle_message'].includes(type)) {
      return <BookOpen size={17} className="text-violet-300" />
    }
    return <MessageCircle size={17} className="text-cyan-300" />
  }

  if (!userId) return null

  const visibleNotifications =
    mode === 'page' && filter === 'unread'
      ? notifications.filter(item => !item.is_read)
      : notifications

  // Full-page Notifications view
  if (mode === 'page') {
    return (
      <div className="max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                filter === 'all'
                  ? 'btn-neon'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                filter === 'unread'
                  ? 'btn-neon'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-400/20"
            >
              <CheckCheck size={15} />
              Mark all as read
            </button>
          )}
        </div>

        <div className="glass-panel overflow-hidden rounded-[26px]">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-cyan-400" size={26} />
            </div>
          ) : visibleNotifications.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
                <Bell size={24} />
              </div>
              <p className="font-display text-lg font-semibold text-white">
                {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {filter === 'unread'
                  ? 'You have no unread notifications right now.'
                  : 'Likes, comments, direct messages, and study circle updates will appear here.'}
              </p>
            </div>
          ) : (
            visibleNotifications.map(notification => {
              const isStudyCircleNotification = [
                'study_circle_join',
                'study_circle_message',
              ].includes(notification.type)

              return (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleNotificationClick(notification)
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3.5 border-b border-white/[0.06] px-5 py-4 transition last:border-b-0 hover:bg-white/[0.06] ${
                    !notification.is_read ? 'bg-cyan-400/[0.06]' : ''
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                    {renderIcon(notification.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-5 text-slate-100">
                      {getMessage(notification)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[11px] text-slate-500">
                        {getTime(notification.created_at)}
                      </span>
                      {notification.type === 'message' && (
                        <span className="text-[11px] font-medium text-emerald-300">
                          Open conversation →
                        </span>
                      )}
                      {isStudyCircleNotification && (
                        <span className="text-[11px] font-medium text-violet-300">
                          Open Study Circle →
                        </span>
                      )}
                      {notification.post_id && (
                        <span className="text-[11px] font-medium text-cyan-300">
                          View post →
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!notification.is_read && (
                      <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => deleteNotification(e, notification.id)}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      aria-label="Delete notification"
                      title="Delete notification"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Instant Message Toast */}
      {toast && (
        <div className="fixed right-4 top-20 z-[100] w-[340px] max-w-[calc(100vw-32px)]">
          <div className="glass-modal flex items-center gap-3 rounded-2xl border-cyan-400/30 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15">
              <MessageCircle size={20} className="text-cyan-300" />
            </div>

            <button
              type="button"
              onClick={handleToastClick}
              className="min-w-0 flex-1 text-left"
            >
              <p className="text-sm font-semibold text-white">
                New message
              </p>

              <p className="mt-0.5 truncate text-xs text-slate-300">
                {toast.message}
              </p>

              <p className="mt-1.5 text-[11px] font-medium text-cyan-300">
                Click to open conversation →
              </p>
            </button>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="self-start rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Notification Bell */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setIsOpen(previous => !previous)}
          className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/[0.045] text-slate-200 backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/[0.09] hover:text-white"
          aria-label="Notifications"
        >
          <Bell size={19} />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-500 px-1 text-[10px] font-bold text-white shadow-[0_0_12px_rgba(244,63,94,0.6)]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            />

            <div className="glass-modal absolute right-0 top-14 z-50 w-[340px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl sm:w-[390px]">
              <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    Notifications
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-400">
                    {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-[420px] overflow-y-auto">
                {loading ? (
                  <div className="flex justify-center py-10">
                    <Loader2
                      className="animate-spin text-cyan-400"
                      size={24}
                    />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                      <Bell className="text-slate-400" size={22} />
                    </div>

                    <p className="text-sm font-medium text-slate-200">
                      No notifications yet
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      You&apos;ll see likes, comments, messages and event updates here.
                    </p>
                  </div>
                ) : (
                  notifications.map(notification => {
                    const isStudyCircleNotification = [
                      'study_circle_join',
                      'study_circle_message',
                    ].includes(notification.type)

                    return (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() =>
                          handleNotificationClick(notification)
                        }
                        className={`flex w-full items-start gap-3 border-b border-white/[0.06] px-4 py-3.5 text-left transition hover:bg-white/[0.06] ${
                          !notification.is_read
                            ? 'bg-cyan-400/[0.06]'
                            : ''
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                          {renderIcon(notification.type)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm leading-5 text-slate-100">
                            {getMessage(notification)}
                          </p>

                          <p className="font-mono mt-1 text-[11px] text-slate-500">
                            {getTime(notification.created_at)}
                          </p>

                          {notification.type === 'message' && (
                            <p className="mt-1 text-[11px] font-medium text-emerald-300">
                              Open conversation →
                            </p>
                          )}

                          {isStudyCircleNotification && (
                            <p className="mt-1 text-[11px] font-medium text-violet-300">
                              Open Study Circle →
                            </p>
                          )}

                          {notification.type === 'event_cancelled' && (
                            <p className="mt-1 text-[11px] font-medium text-rose-400">
                              Event cancelled
                            </p>
                          )}
                        </div>

                        {!notification.is_read && (
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default Notifications
