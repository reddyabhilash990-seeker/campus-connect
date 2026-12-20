import { useCallback, useEffect, useState } from 'react'
import {
  CalendarDays,
  MapPin,
  Plus,
  Users,
  Clock,
  Loader2,
  X,
  Search,
  CalendarCheck,
  Eye,
  Info,
  Pencil,
  Trash2,
  UserRound,
  GraduationCap,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function StudentAvatar({ profile, size = 'w-10 h-10' }) {
  const displayName =
    profile?.full_name || profile?.username || 'Student'

  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={displayName}
        className={`${size} shrink-0 rounded-full border border-white/15 object-cover`}
      />
    )
  }

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

  return (
    <div
      className={`${size} shrink-0 flex items-center justify-center rounded-full border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/20 to-violet-500/20 text-sm font-semibold text-fuchsia-200`}
    >
      {initials || <UserRound size={18} />}
    </div>
  )
}

function OrganizerProfile({ creator, isOwner = false }) {
  const displayName =
    creator?.full_name || creator?.username || 'Campus Student'

  return (
    <div className="flex items-center gap-3 border-t border-white/[0.08] pt-3.5">
      <StudentAvatar profile={creator} size="w-10 h-10" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-white">
            {displayName}
          </p>

          {isOwner && (
            <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-400/15 px-2 py-0.5 text-[10px] font-medium text-fuchsia-200">
              You
            </span>
          )}
        </div>

        {creator?.username && (
          <p className="font-mono truncate text-[11px] text-cyan-300">
            @{creator.username}
          </p>
        )}

        {creator?.department && (
          <p className="truncate text-[11px] text-slate-500">
            {creator.department}
          </p>
        )}
      </div>

      <span className="font-mono shrink-0 text-[10px] uppercase tracking-wider text-slate-500">
        Organizer
      </span>
    </div>
  )
}

function Events({ userId }) {
  const [events, setEvents] = useState([])
  const [participants, setParticipants] = useState({})
  const [joinedEvents, setJoinedEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [deletingEvent, setDeletingEvent] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)

  const [showParticipantsEvent, setShowParticipantsEvent] = useState(null)
  const [eventParticipants, setEventParticipants] = useState([])
  const [loadingParticipants, setLoadingParticipants] = useState(false)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'General',
    location: '',
    event_date: '',
    image_url: '',
  })

  const categories = [
    'General',
    'Technical',
    'Cultural',
    'Sports',
    'Workshop',
    'Club',
  ]

  const fetchEvents = useCallback(async () => {
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        creator:profiles!events_created_by_fkey (
          full_name,
          username,
          avatar_url,
          department,
          year_of_study
        )
      `)
      .order('event_date', { ascending: true })

    if (error) {
      console.error('Fetch events error:', error)
      setMessage('Unable to load events.')
      setLoading(false)
      return
    }

    setEvents(data || [])
    setLoading(false)
  }, [])

  const fetchParticipants = useCallback(async () => {
    const { data, error } = await supabase
      .from('event_participants')
      .select('event_id, user_id')

    if (error) {
      console.error('Fetch participants error:', error)
      return
    }

    const counts = {}
    const joined = []

    data.forEach((participant) => {
      counts[participant.event_id] =
        (counts[participant.event_id] || 0) + 1

      if (participant.user_id === userId) {
        joined.push(participant.event_id)
      }
    })

    setParticipants(counts)
    setJoinedEvents(joined)
  }, [userId])

  async function fetchEventParticipants(eventId) {
    setLoadingParticipants(true)
    setEventParticipants([])
    setMessage('')

    const { data: registrations, error: registrationsError } =
      await supabase
        .from('event_participants')
        .select('user_id, joined_at')
        .eq('event_id', eventId)
        .order('joined_at', { ascending: true })

    if (registrationsError) {
      console.error(
        'Fetch event participants error:',
        registrationsError
      )
      setMessage('Unable to load event participants.')
      setLoadingParticipants(false)
      return
    }

    if (!registrations || registrations.length === 0) {
      setEventParticipants([])
      setLoadingParticipants(false)
      return
    }

    const userIds = registrations.map((item) => item.user_id)

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select(
        'id, full_name, username, avatar_url, department, year_of_study'
      )
      .in('id', userIds)

    if (profilesError) {
      console.error(
        'Fetch participant profiles error:',
        profilesError
      )
      setMessage('Unable to load participant profiles.')
      setLoadingParticipants(false)
      return
    }

    const profileMap = Object.fromEntries(
      (profiles || []).map((profile) => [profile.id, profile])
    )

    setEventParticipants(
      registrations.map((registration) => ({
        ...registration,
        profile: profileMap[registration.user_id] || null,
      }))
    )

    setLoadingParticipants(false)
  }

  function openParticipantsModal(event) {
    if (event.created_by !== userId) return

    setShowParticipantsEvent(event)
    fetchEventParticipants(event.id)
  }

  useEffect(() => {
    fetchEvents()
    fetchParticipants()

    const channel = supabase
      .channel('events-page-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events',
        },
        () => fetchEvents()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants',
        },
        () => fetchParticipants()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchEvents, fetchParticipants])

  function resetForm() {
    setForm({
      title: '',
      description: '',
      category: 'General',
      location: '',
      event_date: '',
      image_url: '',
    })
  }

  function openCreateModal() {
    resetForm()
    setEditingEvent(null)
    setCreating(true)
  }

  function openEditModal(event) {
    if (event.created_by !== userId) return

    const localDate = new Date(
      new Date(event.event_date).getTime() -
        new Date(event.event_date).getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16)

    setForm({
      title: event.title || '',
      description: event.description || '',
      category: event.category || 'General',
      location: event.location || '',
      event_date: localDate,
      image_url: event.image_url || '',
    })

    setEditingEvent(event)
    setCreating(true)
  }

  async function handleCreateEvent(e) {
    e.preventDefault()

    if (!userId) return

    setSubmitting(true)
    setMessage('')

    const eventData = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      location: form.location.trim(),
      event_date: new Date(form.event_date).toISOString(),
      image_url: form.image_url.trim() || null,
    }

    let error

    if (editingEvent) {
      if (editingEvent.created_by !== userId) {
        setMessage('You can only edit your own events.')
        setSubmitting(false)
        return
      }

      const result = await supabase
        .from('events')
        .update(eventData)
        .eq('id', editingEvent.id)
        .eq('created_by', userId)

      error = result.error

      if (!error) {
        setMessage('Event updated successfully!')
        setSelectedEvent((previous) =>
          previous?.id === editingEvent.id
            ? { ...previous, ...eventData }
            : previous
        )
      }
    } else {
      const result = await supabase.from('events').insert({
        ...eventData,
        created_by: userId,
      })

      error = result.error

      if (!error) {
        setMessage('Event published successfully!')
      }
    }

    if (error) {
      console.error('Save event error:', error)
      setMessage(error.message || 'Unable to save event.')
      setSubmitting(false)
      return
    }

    resetForm()
    setCreating(false)
    setEditingEvent(null)
    setSubmitting(false)
    fetchEvents()
  }

  async function handleDeleteEvent() {
    if (!deletingEvent || deletingEvent.created_by !== userId) {
      return
    }

    setDeleting(true)
    setMessage('')

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', deletingEvent.id)
      .eq('created_by', userId)

    if (error) {
      console.error('Delete event error:', error)
      setMessage(error.message || 'Unable to delete event.')
      setDeleting(false)
      setDeletingEvent(null)
      return
    }

    const deletedId = deletingEvent.id

    setEvents((previous) =>
      previous.filter((event) => event.id !== deletedId)
    )

    setJoinedEvents((previous) =>
      previous.filter((id) => id !== deletedId)
    )

    setParticipants((previous) => {
      const updated = { ...previous }
      delete updated[deletedId]
      return updated
    })

    if (selectedEvent?.id === deletedId) {
      setSelectedEvent(null)
    }

    if (showParticipantsEvent?.id === deletedId) {
      setShowParticipantsEvent(null)
      setEventParticipants([])
    }

    setDeletingEvent(null)
    setDeleting(false)
    setMessage('Event deleted successfully!')

    fetchEvents()
    fetchParticipants()
  }

  async function handleJoinEvent(eventId) {
    if (!userId) return

    const { error } = await supabase
      .from('event_participants')
      .insert({
        event_id: eventId,
        user_id: userId,
      })

    if (error) {
      console.error('Join event error:', error)
      setMessage(
        error.code === '23505'
          ? 'You have already joined this event.'
          : 'Unable to join this event.'
      )
      return
    }

    setJoinedEvents((previous) => [...previous, eventId])

    setParticipants((previous) => ({
      ...previous,
      [eventId]: (previous[eventId] || 0) + 1,
    }))
  }

  async function handleLeaveEvent(eventId) {
    const { error } = await supabase
      .from('event_participants')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', userId)

    if (error) {
      console.error('Leave event error:', error)
      setMessage('Unable to leave this event.')
      return
    }

    setJoinedEvents((previous) =>
      previous.filter((id) => id !== eventId)
    )

    setParticipants((previous) => ({
      ...previous,
      [eventId]: Math.max((previous[eventId] || 0) - 1, 0),
    }))
  }

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(search.toLowerCase()) ||
      event.description.toLowerCase().includes(search.toLowerCase()) ||
      event.location.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || event.category === filter

    return matchesSearch && matchesFilter
  })

  function formatDate(date) {
    return new Date(date).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-7 w-7 animate-spin text-fuchsia-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-400">
          Discover campus events, workshops, and student club meetups.
        </p>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-neon inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <Plus size={17} />
          Create Event
        </button>
      </div>

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/10 px-4 py-3 text-sm text-fuchsia-100">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            className="text-fuchsia-200 transition hover:text-white"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events..."
            className="glass-input w-full rounded-xl py-3 pl-11 pr-4 text-sm"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="glass-input rounded-xl px-4 py-3 text-sm sm:min-w-[185px]"
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Events</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/15 text-fuchsia-300">
              <CalendarDays size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">
            {events.length}
          </p>
        </div>

        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Events Joined</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/15 text-emerald-300">
              <CalendarCheck size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">
            {joinedEvents.length}
          </p>
        </div>

        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Registrations</p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/15 text-cyan-300">
              <Users size={18} />
            </div>
          </div>
          <p className="font-display mt-3 text-3xl font-bold text-white">
            {Object.values(participants).reduce(
              (total, count) => total + count,
              0
            )}
          </p>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="glass-panel rounded-[26px] py-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/10 text-fuchsia-300">
            <CalendarDays size={26} />
          </div>
          <h3 className="font-display text-lg font-semibold text-white">
            No events found
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Try another search or create a new campus event.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredEvents.map((event) => {
            const isJoined = joinedEvents.includes(event.id)
            const isPast = new Date(event.event_date) < new Date()
            const isOwner = event.created_by === userId

            return (
              <div
                key={event.id}
                className="glass-panel glass-card-hover overflow-hidden rounded-[26px] hover:border-fuchsia-400/35"
              >
                {event.image_url ? (
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="h-44 w-full border-b border-white/[0.08] bg-[#05060b] object-cover"
                  />
                ) : (
                  <div className="relative flex h-36 items-center justify-center overflow-hidden border-b border-white/[0.08] bg-gradient-to-br from-fuchsia-600/25 via-violet-600/20 to-cyan-500/15">
                    <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-40" />
                    <CalendarDays size={40} className="relative text-fuchsia-200" />
                  </div>
                )}

                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono rounded-full border border-fuchsia-400/25 bg-fuchsia-400/12 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-fuchsia-200">
                      {event.category}
                    </span>

                    {isPast && (
                      <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-slate-400">
                        Completed
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {event.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300/90">
                      {event.description}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-300">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={14} className="shrink-0 text-fuchsia-300" />
                      {formatDate(event.event_date)}
                    </p>

                    <p className="flex items-center gap-2">
                      <Clock size={14} className="shrink-0 text-cyan-300" />
                      {formatTime(event.event_date)}
                    </p>

                    <p className="flex items-center gap-2">
                      <MapPin size={14} className="shrink-0 text-amber-300" />
                      <span className="truncate">{event.location}</span>
                    </p>

                    <p className="flex items-center gap-2">
                      <Users size={14} className="shrink-0 text-emerald-300" />
                      {participants[event.id] || 0} participants
                    </p>
                  </div>

                  <OrganizerProfile
                    creator={event.creator}
                    isOwner={isOwner}
                  />

                  <button
                    type="button"
                    onClick={() => setSelectedEvent(event)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] py-2.5 text-sm font-medium text-slate-100 transition hover:border-fuchsia-400/40 hover:bg-fuchsia-400/10"
                  >
                    <Eye size={16} />
                    View Details
                  </button>

                  {isOwner ? (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openParticipantsModal(event)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-2.5 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
                      >
                        <Users size={16} />
                        View Participants ({participants[event.id] || 0})
                      </button>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(event)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/15 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/25"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingEvent(event)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    !isPast && (
                      <button
                        type="button"
                        onClick={() =>
                          isJoined
                            ? handleLeaveEvent(event.id)
                            : handleJoinEvent(event.id)
                        }
                        className={`w-full rounded-xl py-2.5 text-sm font-semibold transition ${
                          isJoined
                            ? 'border border-white/12 bg-white/[0.06] text-slate-200 hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-200'
                            : 'btn-neon'
                        }`}
                      >
                        {isJoined ? 'Leave Event' : 'Join Event'}
                      </button>
                    )
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* EVENT DETAILS MODAL */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="glass-modal max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              {selectedEvent.image_url ? (
                <img
                  src={selectedEvent.image_url}
                  alt={selectedEvent.title}
                  className="h-56 w-full object-cover sm:h-72"
                />
              ) : (
                <div className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-fuchsia-600/30 via-violet-600/25 to-cyan-500/20 sm:h-64">
                  <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-40" />
                  <CalendarDays size={60} className="relative text-fuchsia-200" />
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-xl transition hover:bg-black/80"
                aria-label="Close details"
              >
                <X size={20} />
              </button>

              <span className="font-mono absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/60 px-4 py-1.5 text-[11px] font-medium uppercase tracking-wider text-fuchsia-200 backdrop-blur-xl">
                {selectedEvent.category}
              </span>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {selectedEvent.title}
              </h2>

              <OrganizerProfile
                creator={selectedEvent.creator}
                isOwner={selectedEvent.created_by === userId}
              />

              <div>
                <div className="mb-2.5 flex items-center gap-2">
                  <Info size={17} className="text-fuchsia-300" />
                  <h3 className="font-display font-semibold text-white">
                    About this event
                  </h3>
                </div>

                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {selectedEvent.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <CalendarDays className="mb-2.5 text-fuchsia-300" size={19} />
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Event Date
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {formatDate(selectedEvent.event_date)}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <Clock className="mb-2.5 text-cyan-300" size={19} />
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Event Time
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {formatTime(selectedEvent.event_date)}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <MapPin className="mb-2.5 text-amber-300" size={19} />
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Location
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {selectedEvent.location}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <Users className="mb-2.5 text-emerald-300" size={19} />
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Participants
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {participants[selectedEvent.id] || 0} students joined
                  </p>
                </div>
              </div>

              {selectedEvent.created_by === userId ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/10 p-3.5 text-center text-sm text-fuchsia-200">
                    You are the organizer of this event.
                  </div>

                  <button
                    type="button"
                    onClick={() => openParticipantsModal(selectedEvent)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-3 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
                  >
                    <Users size={17} />
                    View Participants ({participants[selectedEvent.id] || 0})
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedEvent)}
                      className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
                    >
                      <Pencil size={16} />
                      Edit Event
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingEvent(selectedEvent)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20"
                    >
                      <Trash2 size={16} />
                      Delete Event
                    </button>
                  </div>
                </div>
              ) : new Date(selectedEvent.event_date) < new Date() ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center text-sm text-slate-400">
                  This event has already been completed.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    joinedEvents.includes(selectedEvent.id)
                      ? handleLeaveEvent(selectedEvent.id)
                      : handleJoinEvent(selectedEvent.id)
                  }
                  className={`w-full rounded-xl py-3.5 text-sm font-semibold transition ${
                    joinedEvents.includes(selectedEvent.id)
                      ? 'border border-white/12 bg-white/[0.06] text-slate-200 hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-200'
                      : 'btn-neon'
                  }`}
                >
                  {joinedEvents.includes(selectedEvent.id)
                    ? 'Leave Event'
                    : 'Join This Event'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
              >
                Back to Events
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW PARTICIPANTS MODAL */}
      {showParticipantsEvent && (
        <div
          className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => {
            setShowParticipantsEvent(null)
            setEventParticipants([])
          }}
        >
          <div
            className="glass-modal flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.09] p-5">
              <div>
                <div className="flex items-center gap-2">
                  <Users size={19} className="text-cyan-300" />
                  <h2 className="font-display text-xl font-bold text-white">
                    Event Participants
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {showParticipantsEvent.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowParticipantsEvent(null)
                  setEventParticipants([])
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs text-slate-400">Students registered</p>
                <span className="font-mono rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
                  {eventParticipants.length} registered
                </span>
              </div>

              {loadingParticipants ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <Loader2 className="mb-3 h-7 w-7 animate-spin text-cyan-400" />
                  <p className="text-sm text-slate-400">Loading participants...</p>
                </div>
              ) : eventParticipants.length === 0 ? (
                <div className="py-12 text-center">
                  <Users size={38} className="mx-auto mb-3 text-slate-600" />
                  <h3 className="font-display font-semibold text-white">
                    No participants yet
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Students who join this event will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {eventParticipants.map((registration) => {
                    const profile = registration.profile
                    const displayName =
                      profile?.full_name ||
                      profile?.username ||
                      'Campus Student'

                    return (
                      <div
                        key={registration.user_id}
                        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5"
                      >
                        <StudentAvatar profile={profile} size="w-11 h-11" />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {displayName}
                          </p>

                          {profile?.username && (
                            <p className="font-mono truncate text-[11px] text-cyan-300">
                              @{profile.username}
                            </p>
                          )}

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                            {profile?.department && (
                              <span className="inline-flex items-center gap-1">
                                <GraduationCap size={12} />
                                {profile.department}
                              </span>
                            )}

                            {profile?.year_of_study && (
                              <span className="inline-flex items-center gap-1">
                                <UserRound size={12} />
                                Year {profile.year_of_study}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300">
                          Joined
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-white/[0.09] p-4">
              <button
                type="button"
                onClick={() => {
                  setShowParticipantsEvent(null)
                  setEventParticipants([])
                }}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.09] hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT EVENT MODAL */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="glass-modal max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {editingEvent ? 'Edit Campus Event' : 'Create Campus Event'}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setCreating(false)
                  setEditingEvent(null)
                  resetForm()
                }}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Event Title
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="Enter event title"
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Description
                </label>
                <textarea
                  required
                  maxLength={2000}
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe your event..."
                  className="glass-input w-full resize-none rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Location
                  </label>
                  <input
                    required
                    maxLength={150}
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="e.g. Auditorium, Block 1"
                    className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Date and Time
                </label>
                <input
                  required
                  type="datetime-local"
                  min={new Date(
                    Date.now() - new Date().getTimezoneOffset() * 60000
                  )
                    .toISOString()
                    .slice(0, 16)}
                  value={form.event_date}
                  onChange={(e) =>
                    setForm({ ...form, event_date: e.target.value })
                  }
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                  placeholder="https://example.com/event-image.jpg"
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
              >
                {submitting ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : editingEvent ? (
                  <Pencil size={17} />
                ) : (
                  <Plus size={17} />
                )}

                {submitting
                  ? editingEvent
                    ? 'Saving Changes...'
                    : 'Publishing...'
                  : editingEvent
                    ? 'Save Changes'
                    : 'Publish Event'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="glass-modal w-full max-w-md rounded-[28px] border-rose-500/25 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15">
              <Trash2 size={22} className="text-rose-400" />
            </div>

            <h2 className="font-display text-xl font-bold text-white">
              Delete Event?
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-white">
                {deletingEvent.title}
              </span>
              ? This action cannot be undone. All registrations for this event
              will also be removed.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingEvent(null)}
                className="flex-1 rounded-xl border border-white/12 bg-white/[0.04] py-3 text-sm text-slate-200 transition hover:bg-white/[0.09] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteEvent}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                {deleting ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Events
