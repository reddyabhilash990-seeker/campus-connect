
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Users,
  Plus,
  Search,
  Loader2,
  X,
  LogOut,
  UserRound,
  GraduationCap,
  RefreshCw,
  ArrowLeft,
  CalendarDays,
  MessageCircle,
  Send,
  Reply,
  Trash2,
  Pencil,
  Check,
  Crown,
  ArrowRightLeft,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const REACTION_OPTIONS = ['❤️', '👍', '😂', '🔥', '🎉', '👏']

function StudentAvatar({ profile, size = 'h-8 w-8' }) {
  return profile?.avatar_url ? (
    <img
      src={profile.avatar_url}
      alt=""
      className={`${size} shrink-0 rounded-full border border-white/15 object-cover`}
    />
  ) : (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/15`}
    >
      <UserRound size={15} className="text-violet-200" />
    </div>
  )
}

function StudyCircles({ userId, targetCircleId, onCircleOpened }) {
  const [circles, setCircles] = useState([])
  const [memberships, setMemberships] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [joiningId, setJoiningId] = useState(null)
  const [selectedCircle, setSelectedCircle] = useState(null)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Group management states
  const [deletingCircleId, setDeletingCircleId] = useState(null)
  const [transferringCircleId, setTransferringCircleId] = useState(null)
  const [newOwnerId, setNewOwnerId] = useState('')

  // Group chat states
  const [messages, setMessages] = useState([])
  const [messageText, setMessageText] = useState('')
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [messageSending, setMessageSending] = useState(false)
  const [messageError, setMessageError] = useState('')
  const [replyingTo, setReplyingTo] = useState(null)
  const [deletingMessageId, setDeletingMessageId] = useState(null)

  // Message editing states
  const [editingMessageId, setEditingMessageId] = useState(null)
  const [editingMessageText, setEditingMessageText] = useState('')
  const [updatingMessageId, setUpdatingMessageId] = useState(null)

  // Message reaction states
  const [reactions, setReactions] = useState([])
  const [reactingMessageId, setReactingMessageId] = useState(null)

  // Message read receipt states
  const [readReceipts, setReadReceipts] = useState([])

  const messagesEndRef = useRef(null)
  const messageInputRef = useRef(null)
  const editInputRef = useRef(null)
  const messagesRef = useRef([])

  const [form, setForm] = useState({
    name: '',
    description: '',
    subject: '',
    max_members: '20',
  })

  const fetchCircles = useCallback(async () => {
    if (!userId) return

    const { data: circleData, error: circleError } = await supabase
      .from('study_circles')
      .select('*')
      .order('created_at', { ascending: false })

    if (circleError) {
      console.error('Error fetching circles:', circleError.message)
      setError('Unable to load study circles.')
      setLoading(false)
      return
    }

    const { data: memberData, error: memberError } = await supabase
      .from('study_circle_members')
      .select('id, circle_id, user_id, joined_at')

    if (memberError) {
      console.error('Error fetching members:', memberError.message)
      setError('Unable to load circle members.')
      setLoading(false)
      return
    }

    const allMembers = memberData || []

    const userIds = [
      ...new Set([
        ...(circleData || []).map(circle => circle.created_by),
        ...allMembers.map(member => member.user_id),
      ]),
    ]

    let profileData = []

    if (userIds.length > 0) {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, department, year_of_study')
        .in('id', userIds)

      if (!profileError) profileData = data || []
    }

    setCircles(circleData || [])
    setMemberships(allMembers)
    setProfiles(profileData)
    setError('')
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return

    fetchCircles()

    const channel = supabase
      .channel(`study-circles-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'study_circles' },
        () => fetchCircles()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'study_circle_members' },
        () => fetchCircles()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchCircles])

    // Automatically open a Study Circle from a notification
  useEffect(() => {
    if (!targetCircleId || loading) return

    const circle = circles.find(
      item => item.id === targetCircleId
    )

    if (!circle) {
      setError('This Study Circle is no longer available.')
      onCircleOpened?.()
      return
    }

    const userIsMember = memberships.some(
      member =>
        member.circle_id === targetCircleId &&
        member.user_id === userId
    )

    if (!userIsMember) {
      setError('You are no longer a member of this Study Circle.')
      onCircleOpened?.()
      return
    }

    // Open the exact circle
    setSelectedCircle(circle)

    // Reset previous chat interaction state
    setError('')
    setSuccess('')
    setMessageError('')
    setReplyingTo(null)
    setEditingMessageId(null)
    setEditingMessageText('')
    setNewOwnerId('')

    // Tell Dashboard the navigation request is complete
    onCircleOpened?.()
  }, [
    targetCircleId,
    loading,
    circles,
    memberships,
    userId,
    onCircleOpened,
  ])
  // Keep the latest message list available to realtime listeners
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  // Load chat history, reactions, read receipts and listen for live changes
  useEffect(() => {
    if (!selectedCircle?.id || !userId) {
      setMessages([])
      setReactions([])
      setReadReceipts([])
      setMessageText('')
      setMessageError('')
      setReplyingTo(null)
      setDeletingMessageId(null)
      setEditingMessageId(null)
      setEditingMessageText('')
      setUpdatingMessageId(null)
      setReactingMessageId(null)
      messagesRef.current = []
      return
    }

    const circleId = selectedCircle.id
    let isActive = true

    const loadMessages = async () => {
      setMessagesLoading(true)
      setMessageError('')

      const { data, error: fetchError } = await supabase
        .from('study_circle_messages')
        .select('id, circle_id, user_id, message, created_at, reply_to_id')
        .eq('circle_id', circleId)
        .order('created_at', { ascending: true })

      if (!isActive) return

      if (fetchError) {
        console.error('Error loading circle messages:', fetchError.message)
        setMessageError('Unable to load messages. Please try again.')
        setMessagesLoading(false)
        return
      }

      const loadedMessages = data || []

      setMessages(loadedMessages)
      messagesRef.current = loadedMessages

      if (loadedMessages.length > 0) {
        const messageIds = loadedMessages.map(message => message.id)

        const { data: reactionData, error: reactionError } = await supabase
          .from('study_circle_message_reactions')
          .select('id, message_id, user_id, reaction, created_at')
          .in('message_id', messageIds)

        if (!isActive) return

        if (reactionError) {
          console.error('Error loading reactions:', reactionError.message)
          setMessageError('Messages loaded, but reactions could not be loaded.')
        } else {
          setReactions(reactionData || [])
        }

        const unreadMessages = loadedMessages
          .filter(message => message.user_id !== userId)
          .map(message => ({
            message_id: message.id,
            user_id: userId,
          }))

        if (unreadMessages.length > 0) {
          const { error: markReadError } = await supabase
            .from('study_circle_message_reads')
            .insert(unreadMessages, {
              onConflict: 'message_id,user_id',
              ignoreDuplicates: true,
            })

          if (markReadError) {
            console.error('Error marking messages as read:', markReadError.message)
          }
        }

        if (!isActive) return

        const { data: receiptData, error: receiptError } = await supabase
          .from('study_circle_message_reads')
          .select('id, message_id, user_id, read_at')
          .in('message_id', messageIds)

        if (!isActive) return

        if (receiptError) {
          console.error('Error loading read receipts:', receiptError.message)
        } else {
          setReadReceipts(receiptData || [])
        }
      } else {
        setReactions([])
        setReadReceipts([])
      }

      setMessagesLoading(false)
    }

    loadMessages()

    const channel = supabase
      .channel(`circle-chat-${circleId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'study_circle_messages',
          filter: `circle_id=eq.${circleId}`,
        },
        async payload => {
          if (!isActive) return

          const newMessage = payload.new

          setMessages(previous => {
            if (previous.some(item => item.id === newMessage.id)) {
              return previous
            }

            return [...previous, newMessage].sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
            )
          })

          if (newMessage.user_id !== userId) {
            const { data, error: readError } = await supabase
              .from('study_circle_message_reads')
              .insert(
                {
                  message_id: newMessage.id,
                  user_id: userId,
                },
                {
                  onConflict: 'message_id,user_id',
                  ignoreDuplicates: true,
                }
              )
              .select('id, message_id, user_id, read_at')

            if (!isActive) return

            if (readError) {
              console.error('Error marking incoming message as read:', readError.message)
            } else if (data?.length > 0) {
              setReadReceipts(previous => {
                const exists = previous.some(item => item.id === data[0].id)
                return exists ? previous : [...previous, ...data]
              })
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'study_circle_messages',
          filter: `circle_id=eq.${circleId}`,
        },
        payload => {
          if (!isActive) return

          const updatedMessage = payload.new

          setMessages(previous =>
            previous.map(item =>
              item.id === updatedMessage.id ? updatedMessage : item
            )
          )

          setReplyingTo(previous =>
            previous?.id === updatedMessage.id ? updatedMessage : previous
          )

          setEditingMessageId(previous =>
            previous === updatedMessage.id ? null : previous
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'study_circle_messages',
        },
        payload => {
          if (!isActive) return

          const deletedId = payload.old?.id
          if (!deletedId) return

          setMessages(previous =>
            previous.filter(item => item.id !== deletedId)
          )

          setReactions(previous =>
            previous.filter(item => item.message_id !== deletedId)
          )

          setReadReceipts(previous =>
            previous.filter(item => item.message_id !== deletedId)
          )

          setReplyingTo(previous =>
            previous?.id === deletedId ? null : previous
          )

          setEditingMessageId(previous =>
            previous === deletedId ? null : previous
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'study_circle_message_reads',
        },
        payload => {
          if (!isActive) return

          const newReceipt = payload.new
          const belongsToCircle = messagesRef.current.some(
            message => message.id === newReceipt.message_id
          )

          if (!belongsToCircle) return

          setReadReceipts(previous => {
            if (previous.some(item => item.id === newReceipt.id)) {
              return previous
            }

            return [...previous, newReceipt]
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'study_circle_message_reactions',
        },
        payload => {
          if (!isActive) return

          const newReaction = payload.new

          setReactions(previous => {
            if (previous.some(item => item.id === newReaction.id)) {
              return previous
            }

            return [...previous, newReaction]
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'study_circle_message_reactions',
        },
        payload => {
          if (!isActive) return

          const updatedReaction = payload.new

          setReactions(previous =>
            previous.map(item =>
              item.id === updatedReaction.id ? updatedReaction : item
            )
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'study_circle_message_reactions',
        },
        async () => {
          if (!isActive) return

          const messageIds = messagesRef.current.map(message => message.id)

          if (messageIds.length === 0) {
            setReactions([])
            return
          }

          const { data, error: refreshError } = await supabase
            .from('study_circle_message_reactions')
            .select('id, message_id, user_id, reaction, created_at')
            .in('message_id', messageIds)

          if (!isActive) return

          if (!refreshError) setReactions(data || [])
        }
      )
      .subscribe()

    return () => {
      isActive = false
      supabase.removeChannel(channel)
    }
  }, [selectedCircle?.id, userId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [messages])

  useEffect(() => {
    if (editingMessageId) {
      editInputRef.current?.focus()
    }
  }, [editingMessageId])

  const getProfile = id => profiles.find(profile => profile.id === id)

  const getMemberCount = circleId =>
    memberships.filter(member => member.circle_id === circleId).length

  const getCircleMembers = circleId =>
    memberships.filter(member => member.circle_id === circleId)

  const isMember = circleId =>
    memberships.some(
      member => member.circle_id === circleId && member.user_id === userId
    )

  const isCreator = circle => circle.created_by === userId

  const getMessageReactions = messageId =>
    reactions.filter(item => item.message_id === messageId)

  const getReactionSummary = messageId =>
    REACTION_OPTIONS.map(emoji => {
      const matching = getMessageReactions(messageId).filter(
        item => item.reaction === emoji
      )

      return {
        emoji,
        count: matching.length,
        selected: matching.some(item => item.user_id === userId),
      }
    }).filter(item => item.count > 0)

  // Delete a complete study circle. Related rows are removed by database CASCADE.
  const handleDeleteCircle = async circle => {
    if (!circle || !isCreator(circle) || deletingCircleId) return

    const confirmed = window.confirm(
      `Delete "${circle.name}" permanently?\n\nAll group messages, members, reactions and read receipts will also be deleted. This cannot be undone.`
    )

    if (!confirmed) return

    setDeletingCircleId(circle.id)
    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('study_circles')
      .delete()
      .eq('id', circle.id)
      .eq('created_by', userId)

    if (deleteError) {
      console.error('Error deleting study circle:', deleteError.message)
      setError(deleteError.message || 'Unable to delete this study circle.')
      setDeletingCircleId(null)
      return
    }

    setSelectedCircle(null)
    setMessages([])
    setReactions([])
    setReadReceipts([])
    setMessageText('')
    setReplyingTo(null)
    setNewOwnerId('')
    setSuccess(`"${circle.name}" has been deleted.`)
    setDeletingCircleId(null)

    await fetchCircles()
  }

  // Transfer creator rights to an existing member using a secure Supabase RPC.
  const handleTransferOwnership = async circle => {
    if (
      !circle ||
      !isCreator(circle) ||
      !newOwnerId ||
      transferringCircleId
    ) {
      return
    }

    const newOwner = getProfile(newOwnerId)
    const newOwnerName =
      newOwner?.full_name || newOwner?.username || 'this member'

    const confirmed = window.confirm(
      `Transfer ownership of "${circle.name}" to ${newOwnerName}?\n\nYou will remain a member, but only the new creator will be able to manage or delete this group.`
    )

    if (!confirmed) return

    setTransferringCircleId(circle.id)
    setError('')
    setSuccess('')

    const { error: transferError } = await supabase.rpc(
      'transfer_study_circle_ownership',
      {
        p_circle_id: circle.id,
        p_new_owner_id: newOwnerId,
      }
    )

    if (transferError) {
      console.error('Error transferring ownership:', transferError.message)
      setError(
        transferError.message || 'Unable to transfer group ownership.'
      )
      setTransferringCircleId(null)
      return
    }

    setNewOwnerId('')
    setSuccess(`Ownership successfully transferred to ${newOwnerName}.`)
    setTransferringCircleId(null)

    await fetchCircles()
  }

  const handleReaction = async (message, emoji) => {
    if (!message || !userId || reactingMessageId) return

    setReactingMessageId(message.id)
    setMessageError('')

    const existingReaction = reactions.find(
      item =>
        item.message_id === message.id &&
        item.user_id === userId
    )

    if (existingReaction?.reaction === emoji) {
      const { error: deleteError } = await supabase
        .from('study_circle_message_reactions')
        .delete()
        .eq('id', existingReaction.id)
        .eq('user_id', userId)

      if (deleteError) {
        console.error('Error removing reaction:', deleteError.message)
        setMessageError('Could not remove reaction. Please try again.')
      } else {
        setReactions(previous =>
          previous.filter(item => item.id !== existingReaction.id)
        )
      }
    } else if (existingReaction) {
      const { data, error: updateError } = await supabase
        .from('study_circle_message_reactions')
        .update({ reaction: emoji })
        .eq('id', existingReaction.id)
        .eq('user_id', userId)
        .select('id, message_id, user_id, reaction, created_at')
        .single()

      if (updateError) {
        console.error('Error changing reaction:', updateError.message)
        setMessageError('Could not change reaction. Please try again.')
      } else if (data) {
        setReactions(previous =>
          previous.map(item => item.id === data.id ? data : item)
        )
      }
    } else {
      const { data, error: insertError } = await supabase
        .from('study_circle_message_reactions')
        .insert({
          message_id: message.id,
          user_id: userId,
          reaction: emoji,
        })
        .select('id, message_id, user_id, reaction, created_at')
        .single()

      if (insertError) {
        console.error('Error adding reaction:', insertError.message)
        setMessageError('Could not add reaction. Please try again.')
      } else if (data) {
        setReactions(previous => {
          if (previous.some(item => item.id === data.id)) return previous
          return [...previous, data]
        })
      }
    }

    setReactingMessageId(null)
  }

  const handleCreate = async e => {
    e.preventDefault()
    if (!userId) return

    setError('')
    setSuccess('')

    const name = form.name.trim()
    const description = form.description.trim()
    const subject = form.subject.trim()
    const maxMembers = Number(form.max_members)

    if (!name || !description || !subject) {
      setError('Please fill in all required fields.')
      return
    }

    if (!Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 100) {
      setError('Maximum members must be between 2 and 100.')
      return
    }

    setSubmitting(true)

    const { data: newCircle, error: createError } = await supabase
      .from('study_circles')
      .insert({
        created_by: userId,
        name,
        description,
        subject,
        max_members: maxMembers,
      })
      .select()
      .single()

    if (createError) {
      console.error('Error creating circle:', createError.message)
      setError(createError.message)
      setSubmitting(false)
      return
    }

    const { error: memberError } = await supabase
      .from('study_circle_members')
      .insert({
        circle_id: newCircle.id,
        user_id: userId,
      })

    if (memberError) {
      console.error('Error registering creator:', memberError.message)
      setError(
        'Circle created, but automatic membership failed. Please try joining it.'
      )
    } else {
      setSuccess('Your study circle has been created!')
    }

    setForm({
      name: '',
      description: '',
      subject: '',
      max_members: '20',
    })

    setCreating(false)
    setSubmitting(false)
    await fetchCircles()
  }

  const handleJoin = async circle => {
    if (!userId) return

    setError('')
    setSuccess('')
    setJoiningId(circle.id)

    const currentCount = getMemberCount(circle.id)

    if (currentCount >= circle.max_members) {
      setError('This study circle is already full.')
      setJoiningId(null)
      return
    }

    const { error: joinError } = await supabase
      .from('study_circle_members')
      .insert({
        circle_id: circle.id,
        user_id: userId,
      })

    if (joinError) {
      if (joinError.code === '23505') {
        setError('You have already joined this study circle.')
      } else {
        console.error('Error joining circle:', joinError.message)
        setError(joinError.message)
      }
    } else {
      setSuccess(`You joined "${circle.name}" successfully!`)
    }

    setJoiningId(null)
    await fetchCircles()
  }

  const handleLeave = async circle => {
    if (!userId) return

    setError('')
    setSuccess('')
    setJoiningId(circle.id)

    const { error: leaveError } = await supabase
      .from('study_circle_members')
      .delete()
      .eq('circle_id', circle.id)
      .eq('user_id', userId)

    if (leaveError) {
      console.error('Error leaving circle:', leaveError.message)
      setError(leaveError.message)
    } else {
      setSuccess(`You left "${circle.name}".`)

      if (selectedCircle?.id === circle.id) {
        setSelectedCircle(null)
      }
    }

    setJoiningId(null)
    await fetchCircles()
  }

  const handleReply = message => {
    setEditingMessageId(null)
    setEditingMessageText('')
    setReplyingTo(message)
    messageInputRef.current?.focus()
  }

  const cancelReply = () => setReplyingTo(null)

  const handleStartEdit = message => {
    if (!message || message.user_id !== userId) return

    setReplyingTo(null)
    setEditingMessageId(message.id)
    setEditingMessageText(message.message)
    setMessageError('')
  }

  const handleCancelEdit = () => {
    setEditingMessageId(null)
    setEditingMessageText('')
    setUpdatingMessageId(null)
  }

  const handleUpdateMessage = async message => {
    if (
      !message ||
      message.user_id !== userId ||
      updatingMessageId ||
      editingMessageId !== message.id
    ) {
      return
    }

    const updatedText = editingMessageText.trim()

    if (!updatedText) {
      setMessageError('Message cannot be empty.')
      return
    }

    if (updatedText.length > 2000) {
      setMessageError('Message cannot exceed 2000 characters.')
      return
    }

    if (updatedText === message.message) {
      handleCancelEdit()
      return
    }

    setUpdatingMessageId(message.id)
    setMessageError('')

    const { data, error: updateError } = await supabase
      .from('study_circle_messages')
      .update({ message: updatedText })
      .eq('id', message.id)
      .eq('user_id', userId)
      .select('id, circle_id, user_id, message, created_at, reply_to_id')
      .single()

    if (updateError) {
      console.error('Error updating circle message:', updateError.message)
      setMessageError('Message could not be edited. Please try again.')
      setUpdatingMessageId(null)
      return
    }

    if (data) {
      setMessages(previous =>
        previous.map(item => (item.id === data.id ? data : item))
      )

      setReplyingTo(previous =>
        previous?.id === data.id ? data : previous
      )
    }

    setEditingMessageId(null)
    setEditingMessageText('')
    setUpdatingMessageId(null)
  }

  const handleDeleteMessage = async message => {
    if (!message || message.user_id !== userId || deletingMessageId) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this message? This action cannot be undone.'
    )

    if (!confirmed) return

    setDeletingMessageId(message.id)
    setMessageError('')

    const { error: deleteError } = await supabase
      .from('study_circle_messages')
      .delete()
      .eq('id', message.id)
      .eq('user_id', userId)

    if (deleteError) {
      console.error('Error deleting circle message:', deleteError.message)
      setMessageError('Message could not be deleted. Please try again.')
    } else {
      setMessages(previous =>
        previous.filter(item => item.id !== message.id)
      )

      setReactions(previous =>
        previous.filter(item => item.message_id !== message.id)
      )

      setReadReceipts(previous =>
        previous.filter(item => item.message_id !== message.id)
      )

      setReplyingTo(previous =>
        previous?.id === message.id ? null : previous
      )

      if (editingMessageId === message.id) {
        handleCancelEdit()
      }
    }

    setDeletingMessageId(null)
  }

  const handleSendMessage = async e => {
    e.preventDefault()

    const message = messageText.trim()

    if (!message || !selectedCircle?.id || !userId || messageSending) return

    setMessageSending(true)
    setMessageError('')
    setMessageText('')

    const replyId = replyingTo?.id || null

    const { data, error: sendError } = await supabase
      .from('study_circle_messages')
      .insert({
        circle_id: selectedCircle.id,
        user_id: userId,
        message,
        reply_to_id: replyId,
      })
      .select('id, circle_id, user_id, message, created_at, reply_to_id')
      .single()

    if (sendError) {
      console.error('Error sending circle message:', sendError.message)
      setMessageError('Message could not be sent. Please try again.')
      setMessageText(message)
    } else if (data) {
      setMessages(previous => {
        if (previous.some(item => item.id === data.id)) return previous
        return [...previous, data]
      })

      setReplyingTo(null)
    }

    setMessageSending(false)
  }

  const subjects = [
    'All',
    ...new Set(circles.map(circle => circle.subject).filter(Boolean)),
  ]

  const filteredCircles = circles.filter(circle => {
    const matchesSearch =
      circle.name.toLowerCase().includes(search.toLowerCase()) ||
      circle.subject.toLowerCase().includes(search.toLowerCase()) ||
      circle.description.toLowerCase().includes(search.toLowerCase())

    const matchesSubject =
      subjectFilter === 'All' || circle.subject === subjectFilter

    return matchesSearch && matchesSubject
  })

  const myCircles = circles.filter(circle => isMember(circle.id))

  if (!userId) return null

  // Dedicated Circle View
  if (selectedCircle) {
    const circle = circles.find(item => item.id === selectedCircle.id)

    if (!circle || !isMember(circle.id)) {
      return (
        <div className="space-y-4 text-white">
          <button
            onClick={() => setSelectedCircle(null)}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={18} />
            Back to Study Circles
          </button>

          <p className="text-gray-400">
            This circle is no longer available to you.
          </p>
        </div>
      )
    }

    const creator = getProfile(circle.created_by)
    const circleMembers = getCircleMembers(circle.id)
    const transferableMembers = circleMembers.filter(
      member => member.user_id !== circle.created_by
    )

    return (
      <div className="space-y-6 text-white">
        <button
          onClick={() => {
            setSelectedCircle(null)
            setError('')
            setSuccess('')
            handleCancelEdit()
          }}
          className="flex items-center gap-2 rounded-lg text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={19} />
          Back to Study Circles
        </button>

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <p>{error}</p>
            <button onClick={() => setError('')} aria-label="Dismiss error">
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-300">
            <p>{success}</p>
            <button onClick={() => setSuccess('')} aria-label="Dismiss success">
              <X size={17} />
            </button>
          </div>
        )}

        {/* Circle Header */}
        <div className="glass-panel relative overflow-hidden rounded-[28px] border-violet-400/20 p-6">
          <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-violet-500/20 blur-[80px]" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15">
              <BookOpen size={26} className="text-violet-300" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="font-mono rounded-full border border-violet-400/25 bg-violet-400/12 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-violet-200">
                {circle.subject}
              </span>

              <h1 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
                {circle.name}
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-300/90">
                {circle.description}
              </p>
            </div>
          </div>

          <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
              <Users size={18} className="text-violet-300" />
              <p className="font-display mt-2 text-2xl font-bold text-white">{circleMembers.length}</p>
              <p className="text-xs text-slate-400">Members</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
              <GraduationCap size={18} className="text-cyan-300" />
              <p className="font-display mt-2 text-2xl font-bold text-white">{circle.max_members}</p>
              <p className="text-xs text-slate-400">Maximum Members</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
              <CalendarDays size={18} className="text-emerald-300" />
              <p className="font-mono mt-2.5 text-sm font-semibold text-white">
                {new Date(circle.created_at).toLocaleDateString()}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Created On</p>
            </div>
          </div>

          <div className="relative mt-5 flex items-center gap-3 border-t border-white/[0.08] pt-5">
            <StudentAvatar profile={creator} size="h-10 w-10" />

            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Circle Creator</p>
              <p className="text-sm font-semibold text-white">
                {creator?.full_name || creator?.username || 'Student'}
              </p>
            </div>
          </div>
        </div>

        {/* Members */}
        <div className="glass-panel rounded-[26px] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Circle Members</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Students learning together
              </p>
            </div>

            <div className="font-mono flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/12 px-3 py-1.5 text-xs text-violet-200">
              <Users size={14} />
              {circleMembers.length}
            </div>
          </div>

          {circleMembers.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No members found.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {circleMembers.map(member => {
                const profile = getProfile(member.user_id)
                const memberIsCreator = member.user_id === circle.created_by

                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                  >
                    <StudentAvatar profile={profile} size="h-10 w-10" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {profile?.full_name || profile?.username || 'Student'}
                      </p>

                      <p className="truncate text-xs text-slate-400">
                        {profile?.department || 'VIT-AP Student'}
                        {profile?.year_of_study
                          ? ` • Year ${profile.year_of_study}`
                          : ''}
                      </p>
                    </div>

                    {memberIsCreator && (
                      <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-medium text-violet-200">
                        Creator
                      </span>
                    )}

                    {member.user_id === userId && (
                      <span className="rounded-full border border-emerald-400/25 bg-emerald-400/12 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        You
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Creator Management */}
        {isCreator(circle) && (
          <div className="glass-panel rounded-[26px] border-violet-400/20 p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15">
                <Crown size={20} className="text-violet-300" />
              </div>

              <div>
                <h2 className="font-display font-semibold text-white">Group Management</h2>
                <p className="text-xs text-slate-400">
                  Manage ownership and group settings
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Transfer Ownership */}
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft size={17} className="text-violet-300" />
                  <h3 className="text-sm font-semibold text-white">Transfer Ownership</h3>
                </div>

                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Choose an existing member to become the new creator. You will
                  remain in the group as a regular member.
                </p>

                {transferableMembers.length > 0 ? (
                  <>
                    <select
                      value={newOwnerId}
                      onChange={e => setNewOwnerId(e.target.value)}
                      disabled={transferringCircleId === circle.id}
                      className="glass-input mt-4 w-full rounded-xl px-4 py-2.5 text-sm disabled:opacity-50"
                    >
                      <option value="">Select a group member</option>
                      {transferableMembers.map(member => {
                        const profile = getProfile(member.user_id)

                        return (
                          <option key={member.user_id} value={member.user_id}>
                            {profile?.full_name ||
                              profile?.username ||
                              'Student'}
                          </option>
                        )
                      })}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleTransferOwnership(circle)}
                      disabled={
                        !newOwnerId ||
                        transferringCircleId === circle.id
                      }
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/35 bg-violet-500/15 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {transferringCircleId === circle.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <ArrowRightLeft size={16} />
                      )}
                      {transferringCircleId === circle.id
                        ? 'Transferring...'
                        : 'Transfer Ownership'}
                    </button>
                  </>
                ) : (
                  <p className="mt-3 rounded-xl bg-white/[0.04] p-3 text-xs text-slate-400">
                    You need at least one other group member to transfer
                    ownership.
                  </p>
                )}
              </div>

              {/* Delete Group */}
              <div className="flex flex-col justify-between rounded-2xl border border-rose-500/25 bg-rose-500/[0.05] p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Trash2 size={17} className="text-rose-400" />
                    <h3 className="text-sm font-semibold text-rose-200">
                      Delete Study Circle
                    </h3>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Permanently delete this group, including its members, messages,
                    reactions and read receipts. This action cannot be undone.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteCircle(circle)}
                  disabled={deletingCircleId === circle.id}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingCircleId === circle.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  {deletingCircleId === circle.id
                    ? 'Deleting Group...'
                    : 'Delete Group Permanently'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Real-time Group Chat */}
        <div className="glass-panel overflow-hidden rounded-[28px] border-violet-400/20">
          <div className="flex items-center gap-3 border-b border-white/[0.09] bg-black/15 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15">
              <MessageCircle size={20} className="text-violet-300" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="font-display font-semibold text-white">Circle Group Chat</h2>
              <p className="text-xs text-slate-400">
                Chat with {circleMembers.length} circle members
              </p>
            </div>

            <span className="font-mono flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              Live
            </span>
          </div>

          <div className="h-[380px] space-y-4 overflow-y-auto p-4 sm:p-5">
            {messagesLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 size={27} className="animate-spin text-violet-300" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/25 bg-violet-500/12">
                  <MessageCircle size={26} className="text-violet-300" />
                </div>

                <h3 className="font-medium text-gray-200">
                  Start the conversation!
                </h3>

                <p className="mt-2 max-w-xs text-sm text-gray-500">
                  No messages yet. Send the first message to your study circle.
                </p>
              </div>
            ) : (
              messages.map(message => {
                const ownMessage = message.user_id === userId
                const sender = getProfile(message.user_id)
                const isEditing = editingMessageId === message.id

                const originalMessage = message.reply_to_id
                  ? messages.find(item => item.id === message.reply_to_id)
                  : null

                const originalSender = originalMessage
                  ? getProfile(originalMessage.user_id)
                  : null

                const messageReactions = getReactionSummary(message.id)

                const seenCount = readReceipts.filter(
                  receipt =>
                    receipt.message_id === message.id &&
                    receipt.user_id !== userId
                ).length

                return (
                  <div
                    key={message.id}
                    className={`flex items-end gap-2 ${
                      ownMessage ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!ownMessage && (
                      <StudentAvatar profile={sender} />
                    )}

                    <div
                      className={`flex max-w-[80%] flex-col ${
                        ownMessage ? 'items-end' : 'items-start'
                      }`}
                    >
                      {!ownMessage && (
                        <p className="mb-1 ml-1 text-[11px] font-medium text-cyan-300">
                          {sender?.full_name || sender?.username || 'Student'}
                        </p>
                      )}

                      <div
                        className={`rounded-2xl px-4 py-3 ${
                          ownMessage
                            ? 'rounded-br-sm bg-gradient-to-br from-violet-600/95 via-fuchsia-600/85 to-cyan-500/80 text-white shadow-[0_10px_28px_-14px_rgba(139,92,246,0.75)]'
                            : 'rounded-bl-sm border border-white/[0.09] bg-white/[0.055] text-slate-100'
                        }`}
                      >
                        {message.reply_to_id && (
                          <div
                            className={`mb-2 flex items-start gap-2 rounded-lg border-l-2 px-3 py-2 ${
                              ownMessage
                                ? 'border-cyan-200/80 bg-black/20'
                                : 'border-cyan-400/60 bg-cyan-400/10'
                            }`}
                          >
                            {originalMessage && (
                              <StudentAvatar
                                profile={originalSender}
                                size="h-7 w-7"
                              />
                            )}

                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-[11px] font-semibold ${
                                  ownMessage
                                    ? 'text-cyan-100'
                                    : 'text-cyan-300'
                                }`}
                              >
                                {originalMessage
                                  ? originalSender?.full_name ||
                                    originalSender?.username ||
                                    (originalMessage.user_id === userId
                                      ? 'You'
                                      : 'Student')
                                  : 'Original message'}
                              </p>

                              <p className="mt-1 break-words text-xs text-gray-200/80">
                                {originalMessage
                                  ? originalMessage.message
                                  : 'This message is no longer available.'}
                              </p>
                            </div>
                          </div>
                        )}

                        {isEditing ? (
                          <div className="w-full min-w-[220px] space-y-2">
                            <textarea
                              ref={editInputRef}
                              value={editingMessageText}
                              onChange={e =>
                                setEditingMessageText(e.target.value)
                              }
                              maxLength={2000}
                              rows={3}
                              disabled={updatingMessageId === message.id}
                              className="w-full resize-y rounded-xl border border-white/25 bg-black/25 px-3 py-2 text-sm text-white outline-none placeholder:text-white/50 focus:border-white/60 disabled:opacity-50"
                              onKeyDown={e => {
                                if (e.key === 'Escape') {
                                  handleCancelEdit()
                                }

                                if (
                                  e.key === 'Enter' &&
                                  !e.shiftKey &&
                                  !e.nativeEvent.isComposing
                                ) {
                                  e.preventDefault()
                                  handleUpdateMessage(message)
                                }
                              }}
                            />

                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-white/75">
                                {editingMessageText.length}/2000
                              </span>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  disabled={updatingMessageId === message.id}
                                  className="rounded-lg px-2 py-1 text-xs text-white/80 transition hover:bg-white/15 disabled:opacity-50"
                                >
                                  Cancel
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleUpdateMessage(message)}
                                  disabled={
                                    !editingMessageText.trim() ||
                                    updatingMessageId === message.id
                                  }
                                  className="flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {updatingMessageId === message.id ? (
                                    <Loader2
                                      size={13}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Check size={13} />
                                  )}
                                  Save
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">
                            {message.message}
                          </p>
                        )}
                      </div>

                      {messageReactions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {messageReactions.map(item => (
                            <button
                              key={item.emoji}
                              type="button"
                              onClick={() =>
                                handleReaction(message, item.emoji)
                              }
                              disabled={reactingMessageId === message.id}
                              title={`${item.count} reaction(s)`}
                              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition ${
                                item.selected
                                  ? 'border-cyan-400/55 bg-cyan-400/18 text-white'
                                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-400/40 hover:bg-cyan-400/10'
                              } disabled:opacity-50`}
                            >
                              <span>{item.emoji}</span>
                              <span>{item.count}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-3 px-1">
                        <span className="text-[10px] text-gray-500">
                          {new Date(message.created_at).toLocaleTimeString(
                            [],
                            { hour: '2-digit', minute: '2-digit' }
                          )}
                        </span>

                        {ownMessage && !isEditing && (
                          <span
                            className={`text-[10px] ${
                              seenCount > 0
                                ? 'text-cyan-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {seenCount > 0
                              ? `Seen by ${seenCount}`
                              : 'Sent'}
                          </span>
                        )}

                        {!isEditing && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleReply(message)}
                              className="flex items-center gap-1 text-[10px] text-slate-400 transition hover:text-cyan-300"
                              title="Reply to message"
                            >
                              <Reply size={12} />
                              Reply
                            </button>

                            <div className="flex items-center gap-1">
                              {REACTION_OPTIONS.map(emoji => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleReaction(message, emoji)}
                                  disabled={reactingMessageId === message.id}
                                  title={`React with ${emoji}`}
                                  className={`rounded-md p-1 text-sm transition hover:scale-125 hover:bg-white/10 disabled:opacity-40 ${
                                    reactions.some(
                                      item =>
                                        item.message_id === message.id &&
                                        item.user_id === userId &&
                                        item.reaction === emoji
                                    )
                                      ? 'bg-cyan-400/20'
                                      : ''
                                  }`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </>
                        )}

                        {ownMessage && !isEditing && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(message)}
                              disabled={
                                Boolean(editingMessageId) ||
                                Boolean(updatingMessageId) ||
                                deletingMessageId === message.id
                              }
                              className="flex items-center gap-1 text-[10px] text-slate-400 transition hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                              title="Edit your message"
                            >
                              <Pencil size={12} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(message)}
                              disabled={
                                deletingMessageId === message.id ||
                                updatingMessageId === message.id
                              }
                              className="flex items-center gap-1 text-[10px] text-gray-500 transition hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                              title="Delete your message"
                            >
                              {deletingMessageId === message.id ? (
                                <Loader2
                                  size={12}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={12} />
                              )}
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {ownMessage && (
                      <StudentAvatar profile={sender} />
                    )}
                  </div>
                )
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {messageError && (
            <div className="mx-4 mb-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {messageError}
            </div>
          )}

          {replyingTo && (
            <div className="mx-3 flex items-center gap-3 rounded-t-2xl border border-b-0 border-cyan-400/25 bg-cyan-400/10 px-4 py-3 backdrop-blur-xl">
              <div className="h-9 w-1 shrink-0 rounded-full bg-gradient-to-b from-cyan-400 to-violet-500" />

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-cyan-200">
                  Replying to{' '}
                  {replyingTo.user_id === userId
                    ? 'yourself'
                    : getProfile(replyingTo.user_id)?.full_name ||
                      getProfile(replyingTo.user_id)?.username ||
                      'Student'}
                </p>

                <p className="mt-1 truncate text-xs text-gray-300">
                  {replyingTo.message}
                </p>
              </div>

              <button
                type="button"
                onClick={cancelReply}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Cancel reply"
                title="Cancel reply"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2.5 border-t border-white/[0.09] bg-black/20 p-3.5 sm:p-4"
          >
            <input
              ref={messageInputRef}
              type="text"
              value={messageText}
              onChange={e => setMessageText(e.target.value)}
              placeholder={
                replyingTo ? 'Write your reply...' : 'Write a message...'
              }
              maxLength={2000}
              disabled={messageSending}
              className="glass-input min-w-0 flex-1 rounded-xl px-4 py-3 text-sm disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!messageText.trim() || messageSending}
              className="btn-neon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              aria-label="Send message"
            >
              {messageSending ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </form>
        </div>

        {/* Leave Circle */}
        <button
          onClick={() => handleLeave(circle)}
          disabled={isCreator(circle) || joiningId === circle.id}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-sm text-gray-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {joiningId === circle.id ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <LogOut size={17} />
          )}
          {isCreator(circle) ? 'You are the Circle Creator' : 'Leave Circle'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-400">
          Learn together in subject-focused live study groups.
        </p>

        <button
          onClick={() => {
            setCreating(true)
            setError('')
            setSuccess('')
          }}
          className="btn-neon inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <Plus size={17} />
          Create Study Circle
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <p>{error}</p>
          <button onClick={() => setError('')} aria-label="Dismiss error">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          <p>{success}</p>
          <button onClick={() => setSuccess('')} aria-label="Dismiss success">
            <X size={17} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Circles</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-300">
              <BookOpen size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">{circles.length}</p>
        </div>

        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">My Circles</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/15 text-cyan-300">
              <Users size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">{myCircles.length}</p>
        </div>

        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Available Circles</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/15 text-emerald-300">
              <GraduationCap size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">
            {circles.filter(
              circle => getMemberCount(circle.id) < circle.max_members
            ).length}
          </p>
        </div>
      </div>

      {/* Create Circle Form */}
      {creating && (
        <div className="glass-panel rounded-[26px] border-violet-400/25 p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Create a Study Circle</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Bring students together around a common subject.
              </p>
            </div>

            <button
              onClick={() => setCreating(false)}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Circle Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e =>
                    setForm(previous => ({ ...previous, name: e.target.value }))
                  }
                  placeholder="Example: DSA Preparation Group"
                  maxLength={80}
                  required
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Subject *
                </label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={e =>
                    setForm(previous => ({ ...previous, subject: e.target.value }))
                  }
                  placeholder="Example: Data Structures, Java, React"
                  maxLength={60}
                  required
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                Description *
              </label>
              <textarea
                value={form.description}
                onChange={e =>
                  setForm(previous => ({
                    ...previous,
                    description: e.target.value,
                  }))
                }
                placeholder="What will students learn or discuss in this circle?"
                rows={4}
                maxLength={500}
                required
                className="glass-input w-full resize-none rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                Maximum Members
              </label>
              <input
                type="number"
                min="2"
                max="100"
                value={form.max_members}
                onChange={e =>
                  setForm(previous => ({
                    ...previous,
                    max_members: e.target.value,
                  }))
                }
                required
                className="glass-input w-full rounded-xl px-4 py-3 text-sm sm:max-w-[200px]"
              />
              <p className="mt-1 text-xs text-slate-500">
                Choose between 2 and 100 students.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold sm:w-auto sm:px-8"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Create Circle
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search circles, subjects..."
            className="glass-input w-full rounded-xl py-3 pl-11 pr-4 text-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {subjects.map(subject => (
            <button
              key={subject}
              onClick={() => setSubjectFilter(subject)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                subjectFilter === subject
                  ? 'btn-neon'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {subject}
            </button>
          ))}
        </div>
      </div>

      {/* Circle List Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Explore Study Circles</h2>
          <p className="font-mono mt-0.5 text-[11px] text-slate-400">
            {filteredCircles.length} {filteredCircles.length === 1 ? 'circle' : 'circles'} found
          </p>
        </div>

        <button
          onClick={fetchCircles}
          className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          title="Refresh circles"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Loading and Circle Cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={30} className="animate-spin text-violet-400" />
        </div>
      ) : filteredCircles.length === 0 ? (
        <div className="glass-panel rounded-[26px] px-5 py-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/25 bg-violet-500/10 text-violet-300">
            <BookOpen size={26} />
          </div>

          <h3 className="font-display text-lg font-semibold text-white">
            {circles.length === 0
              ? 'No study circles yet'
              : 'No matching circles found'}
          </h3>

          <p className="mt-1.5 text-sm text-slate-400">
            {circles.length === 0
              ? 'Create the first study circle and invite other students!'
              : 'Try another search term or subject.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredCircles.map(circle => {
            const creator = getProfile(circle.created_by)
            const count = getMemberCount(circle.id)
            const joined = isMember(circle.id)
            const creatorIsCurrentUser = isCreator(circle)
            const isFull = count >= circle.max_members
            const isBusy = joiningId === circle.id

            return (
              <div
                key={circle.id}
                className="glass-panel glass-card-hover rounded-[26px] p-5 hover:border-violet-400/35 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15">
                    <BookOpen size={22} className="text-violet-300" />
                  </div>

                  {creatorIsCurrentUser && (
                    <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-[11px] font-medium text-violet-200">
                      Created by you
                    </span>
                  )}

                  {!creatorIsCurrentUser && joined && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/12 px-3 py-1 text-[11px] font-medium text-emerald-300">
                      Joined
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <span className="font-mono rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-cyan-200">
                    {circle.subject}
                  </span>

                  <h3 className="font-display mt-3 text-xl font-semibold text-white">
                    {circle.name}
                  </h3>

                  <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-300/90">
                    {circle.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-white/[0.08] pt-4">
                  <StudentAvatar profile={creator} size="h-9 w-9" />

                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Created by</p>
                    <p className="truncate text-sm font-semibold text-white">
                      {creator?.full_name || creator?.username || 'Student'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Users size={15} className="text-violet-300" />
                    <span className="font-mono">
                      {count} / {circle.max_members} members
                    </span>
                  </div>

                  {isFull && (
                    <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                      Full
                    </span>
                  )}
                </div>

                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500 transition-all"
                    style={{
                      width: `${Math.min(
                        (count / circle.max_members) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-5 space-y-2.5">
                  {joined ? (
                    <>
                      <button
                        onClick={() => {
                          setSelectedCircle(circle)
                          setError('')
                          setSuccess('')
                          setMessageError('')
                          setReplyingTo(null)
                          setEditingMessageId(null)
                          setEditingMessageText('')
                          setNewOwnerId('')
                        }}
                        className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
                      >
                        <BookOpen size={16} />
                        Open Circle
                      </button>

                      <button
                        onClick={() => handleLeave(circle)}
                        disabled={isBusy || creatorIsCurrentUser}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm font-medium text-slate-300 transition hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isBusy ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <LogOut size={16} />
                        )}
                        {creatorIsCurrentUser ? 'Circle Creator' : 'Leave Circle'}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleJoin(circle)}
                      disabled={isBusy || isFull}
                      className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
                    >
                      {isBusy ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Plus size={16} />
                      )}
                      {isFull ? 'Circle Full' : 'Join Study Circle'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default StudyCircles
