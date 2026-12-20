import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Search,
  Send,
  MessageCircle,
  ArrowLeft,
  Loader2,
  Users,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

// Reusable student avatar
function StudentAvatar({
  profile,
  size = 'h-11 w-11',
  online = false,
}) {
  const initials =
    profile?.full_name?.trim()?.charAt(0)?.toUpperCase() || 'S'

  return (
    <div
      className={`relative flex ${size} shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 font-bold text-emerald-200`}
    >
      {profile?.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt={`${profile.full_name || 'Student'} avatar`}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        initials
      )}

      {online && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#080b16] bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
      )}
    </div>
  )
}

function Messages({
  userId,
  onlineUsers = [],
  targetConversationId,
  onConversationOpened,
}) {
  const [students, setStudents] = useState([])
  const [conversations, setConversations] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [currentProfile, setCurrentProfile] = useState(null)

  const [search, setSearch] = useState('')
  const [messageText, setMessageText] = useState('')

  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [startingChat, setStartingChat] = useState(false)

  const bottomRef = useRef(null)

  // Load current student's profile
  const fetchCurrentProfile = useCallback(async () => {
    if (!userId) return

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, department')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Current profile loading error:', error.message)
      return
    }

    setCurrentProfile(data)
  }, [userId])

  // Load students
  const fetchStudents = useCallback(async () => {
    if (!userId) return

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, department')
      .neq('id', userId)
      .order('full_name')

    if (error) {
      console.error('Student loading error:', error.message)
      return
    }

    setStudents(data || [])
  }, [userId])

  // Load conversations
  const fetchConversations = useCallback(async () => {
    if (!userId) return

    const { data: memberships, error } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', userId)

    if (error) {
      console.error('Conversation loading error:', error.message)
      return
    }

    const conversationIds = [
      ...new Set(
        (memberships || []).map((item) => item.conversation_id)
      ),
    ]

    if (!conversationIds.length) {
      setConversations([])
      return
    }

    const { data: allMembers, error: membersError } = await supabase
      .from('conversation_members')
      .select('conversation_id, user_id')
      .in('conversation_id', conversationIds)

    if (membersError) {
      console.error('Member loading error:', membersError.message)
      return
    }

    const otherUserIds = [
      ...new Set(
        (allMembers || [])
          .filter((member) => member.user_id !== userId)
          .map((member) => member.user_id)
      ),
    ]

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url')
      .in('id', otherUserIds)

    if (profilesError) {
      console.error('Profile loading error:', profilesError.message)
      return
    }

    const { data: recentMessages, error: recentError } = await supabase
      .from('messages')
      .select('conversation_id, content, created_at, sender_id')
      .in('conversation_id', conversationIds)
      .order('created_at', { ascending: false })

    if (recentError) {
      console.error('Recent messages error:', recentError.message)
      return
    }

    const conversationList = conversationIds.map((id) => {
      const member = (allMembers || []).find(
        (item) =>
          item.conversation_id === id && item.user_id !== userId
      )

      const otherStudent = (profiles || []).find(
        (profile) => profile.id === member?.user_id
      )

      const latestMessage = (recentMessages || []).find(
        (message) => message.conversation_id === id
      )

      return {
        id,
        student: otherStudent,
        lastMessage: latestMessage,
      }
    })

    conversationList.sort((a, b) => {
      const dateA = a.lastMessage?.created_at
        ? new Date(a.lastMessage.created_at).getTime()
        : 0

      const dateB = b.lastMessage?.created_at
        ? new Date(b.lastMessage.created_at).getTime()
        : 0

      return dateB - dateA
    })

    setConversations(
      conversationList.filter((conversation) => conversation.student)
    )
  }, [userId])

  // Load initial data
  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }

    async function loadData() {
      setLoading(true)

      await Promise.all([
        fetchCurrentProfile(),
        fetchStudents(),
        fetchConversations(),
      ])

      setLoading(false)
    }

    loadData()
  }, [
    userId,
    fetchCurrentProfile,
    fetchStudents,
    fetchConversations,
  ])

  // Open the exact conversation from a notification
  useEffect(() => {
    if (!targetConversationId || !conversations.length) return

    const target = conversations.find(
      (conversation) => conversation.id === targetConversationId
    )

    if (target) {
      setSelectedConversation(target)
      setSearch('')
      onConversationOpened?.()
    }
  }, [
    targetConversationId,
    conversations,
    onConversationOpened,
  ])

  // GLOBAL REALTIME LISTENER
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`all-user-messages-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations()
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Global messages Realtime subscription failed')
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchConversations])

  // Load messages for selected conversation
  const fetchMessages = useCallback(async (conversationId) => {
    if (!conversationId) return

    setMessagesLoading(true)

    const { data, error } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, content, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Message loading error:', error.message)
    } else {
      setMessages(data || [])
    }

    setMessagesLoading(false)
  }, [])

  // REALTIME LISTENER FOR THE OPEN CONVERSATION
  useEffect(() => {
    if (!selectedConversation) {
      setMessages([])
      return
    }

    fetchMessages(selectedConversation.id)

    const channel = supabase
      .channel(`messages-${selectedConversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConversation.id}`,
        },
        (payload) => {
          setMessages((current) => {
            if (current.some((item) => item.id === payload.new.id)) {
              return current
            }

            return [...current, payload.new]
          })
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Conversation Realtime subscription failed')
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [selectedConversation, fetchMessages])

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Start a private conversation
  async function startConversation(student) {
    if (startingChat) return

    setStartingChat(true)

    const { data, error } = await supabase.rpc(
      'create_conversation',
      { other_user_id: student.id }
    )

    if (error) {
      console.error('Conversation creation error:', error.message)
      alert(error.message)
      setStartingChat(false)
      return
    }

    const conversation = {
      id: data,
      student,
    }

    await fetchConversations()
    setSelectedConversation(conversation)
    setSearch('')
    setStartingChat(false)
  }

  // Send a message
  async function sendMessage(event) {
    event.preventDefault()

    const content = messageText.trim()

    if (!content || !selectedConversation || sending) return

    setSending(true)
    setMessageText('')

    const { error } = await supabase
      .from('messages')
      .insert({
        conversation_id: selectedConversation.id,
        sender_id: userId,
        content,
      })

    if (error) {
      console.error('Message sending error:', error.message)
      setMessageText(content)
      alert(error.message)
    } else {
      fetchConversations()
    }

    setSending(false)
  }

  const filteredStudents = students.filter((student) => {
    const value = search.toLowerCase()

    return (
      student.full_name?.toLowerCase().includes(value) ||
      student.username?.toLowerCase().includes(value) ||
      student.department?.toLowerCase().includes(value)
    )
  })

  function formatTime(date) {
    if (!date) return ''

    return new Date(date).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Check whether a student is online
  function isStudentOnline(studentId) {
    return onlineUsers.includes(studentId)
  }

  if (!userId) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-slate-400">
        Please log in to use messages.
      </div>
    )
  }

  return (
    <div className="glass-panel flex h-[calc(100vh-190px)] min-h-[520px] overflow-hidden rounded-[28px]">
      {/* Conversations Sidebar */}
      <aside
        className={`w-full flex-col border-r border-white/[0.09] bg-black/15 md:flex md:w-80 ${
          selectedConversation ? 'hidden' : 'flex'
        }`}
      >
        <div className="border-b border-white/[0.09] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/15 text-emerald-300">
                <MessageCircle size={18} />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Chats
              </h3>
            </div>
            <span className="font-mono inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {onlineUsers.length}
            </span>
          </div>

          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search students..."
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Search Results */}
          {search.trim() && (
            <div className="p-3.5">
              <p className="font-mono mb-2.5 px-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                Students
              </p>

              {filteredStudents.length === 0 ? (
                <p className="px-2 text-sm text-slate-500">
                  No students found.
                </p>
              ) : (
                filteredStudents.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    disabled={startingChat}
                    onClick={() => startConversation(student)}
                    className="mb-1.5 flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-white/[0.07] disabled:opacity-50"
                  >
                    <StudentAvatar
                      profile={student}
                      online={isStudentOnline(student.id)}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {student.full_name || 'VIT-AP Student'}
                      </p>

                      <p className="truncate text-xs text-slate-400">
                        @{student.username || 'student'}

                        {isStudentOnline(student.id) && (
                          <span className="ml-2 font-medium text-emerald-300">
                            Online
                          </span>
                        )}
                      </p>
                    </div>

                    {startingChat ? (
                      <Loader2 size={16} className="animate-spin text-emerald-300" />
                    ) : (
                      <MessageCircle
                        size={16}
                        className="text-emerald-300"
                      />
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Existing Conversations */}
          {!search.trim() && (
            <div className="p-3.5">
              <p className="font-mono mb-2.5 px-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                Recent conversations
              </p>

              {loading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-emerald-300" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-3 py-12 text-center">
                  <Users
                    size={32}
                    className="mx-auto mb-3 text-slate-600"
                  />

                  <p className="text-sm font-medium text-slate-300">
                    No conversations yet
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Search for a student to start chatting.
                  </p>
                </div>
              ) : (
                conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedConversation(conversation)}
                    className={`mb-1.5 flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selectedConversation?.id === conversation.id
                        ? 'border-cyan-400/30 bg-gradient-to-r from-cyan-400/15 to-violet-500/10'
                        : 'border-transparent hover:bg-white/[0.06]'
                    }`}
                  >
                    <StudentAvatar
                      profile={conversation.student}
                      online={isStudentOnline(conversation.student.id)}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {conversation.student.full_name || 'VIT-AP Student'}
                      </p>

                      <p className="truncate text-xs text-slate-400">
                        {conversation.lastMessage?.content ||
                          'Start a conversation'}
                      </p>
                    </div>

                    <span className="font-mono shrink-0 text-[10px] text-slate-500">
                      {formatTime(
                        conversation.lastMessage?.created_at
                      )}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Chat Area */}
      <section
        className={`min-w-0 flex-1 flex-col ${
          selectedConversation ? 'flex' : 'hidden md:flex'
        }`}
      >
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 border-b border-white/[0.09] bg-black/10 px-4 py-3.5 sm:px-5">
              <button
                type="button"
                onClick={() => setSelectedConversation(null)}
                className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white md:hidden"
                aria-label="Back to conversations"
              >
                <ArrowLeft size={20} />
              </button>

              <StudentAvatar
                profile={selectedConversation.student}
                size="h-10 w-10"
                online={isStudentOnline(
                  selectedConversation.student?.id
                )}
              />

              <div className="min-w-0">
                <h3 className="truncate font-semibold text-white">
                  {selectedConversation.student?.full_name ||
                    'VIT-AP Student'}
                </h3>

                <p
                  className={`text-xs ${
                    isStudentOnline(selectedConversation.student?.id)
                      ? 'text-emerald-300'
                      : 'font-mono text-slate-400'
                  }`}
                >
                  {isStudentOnline(selectedConversation.student?.id)
                    ? 'Online now'
                    : `@${selectedConversation.student?.username || 'student'}`}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {messagesLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-cyan-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
                    <MessageCircle size={26} />
                  </div>

                  <p className="font-display font-semibold text-white">
                    Start the conversation!
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    Send your first message below.
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.sender_id === userId

                  const senderProfile = isMine
                    ? currentProfile
                    : selectedConversation.student

                  return (
                    <div
                      key={message.id}
                      className={`flex items-end gap-2.5 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isMine && (
                        <StudentAvatar
                          profile={senderProfile}
                          size="h-8 w-8"
                        />
                      )}

                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                          isMine
                            ? 'rounded-br-sm bg-gradient-to-br from-cyan-500/85 via-violet-600/90 to-fuchsia-600/85 text-white shadow-[0_10px_28px_-12px_rgba(124,58,237,0.7)]'
                            : 'rounded-bl-sm border border-white/[0.1] bg-white/[0.06] text-slate-100'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {message.content}
                        </p>

                        <p
                          className={`font-mono mt-1.5 text-right text-[10px] ${
                            isMine
                              ? 'text-cyan-100/80'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatTime(message.created_at)}
                        </p>
                      </div>

                      {isMine && (
                        <StudentAvatar
                          profile={senderProfile}
                          size="h-8 w-8"
                        />
                      )}
                    </div>
                  )
                })
              )}

              <div ref={bottomRef} />
            </div>

            {/* Message Input */}
            <form
              onSubmit={sendMessage}
              className="flex items-center gap-3 border-t border-white/[0.09] bg-black/15 p-4"
            >
              <input
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                placeholder="Type a message..."
                maxLength={5000}
                className="glass-input min-w-0 flex-1 rounded-xl px-4 py-3 text-sm"
              />

              <button
                type="submit"
                disabled={!messageText.trim() || sending}
                className="btn-neon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <MessageCircle size={30} />
            </div>

            <h3 className="font-display text-xl font-semibold text-white">
              Your conversations
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-400">
              Select a conversation or search for a VIT-AP student
              to start chatting live.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default Messages
