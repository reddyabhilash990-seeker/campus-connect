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
        className={`${size} cc-border shrink-0 rounded-full border object-cover`}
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
      className={`${size} cc-muted-bg cc-text cc-border shrink-0 flex items-center justify-center rounded-full border text-sm font-semibold`}
    >
      {initials || <UserRound size={17} />}
    </div>
  )
}

function OrganizerProfile({ creator, isOwner = false }) {
  const displayName =
    creator?.full_name || creator?.username || 'Campus Student'

  return (
    <div className="cc-border flex items-center gap-3 border-t pt-3.5">
      <StudentAvatar profile={creator} size="w-10 h-10" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="cc-text truncate text-sm font-semibold">
            {displayName}
          </p>

          {isOwner && (
            <span className="cc-accent-pill rounded-full px-2 py-0.5 text-[10px] font-medium">
              You
            </span>
          )}
        </div>

        {creator?.username && (
          <p className="font-mono cc-accent-text truncate text-[11px]">
            @{creator.username}
          </p>
        )}

        {creator?.department && (
          <p className="cc-text-muted truncate text-[11px]">
            {creator.department}
          </p>
        )}
      </div>

      <span className="font-mono cc-text-muted shrink-0 text-[10px] uppercase tracking-wider">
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
        <Loader2 className="cc-text-secondary h-7 w-7 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="cc-text-secondary text-sm">
          Discover campus events, workshops, and student club meetups.
        </p>

        <button
          type="button"
          onClick={openCreateModal}
          className="cc-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <Plus size={16} />
          Create Event
        </button>
      </div>

      {message && (
        <div className="cc-accent-pill flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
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
            className="cc-text-muted pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
            size={17}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events..."
            className="cc-input w-full rounded-xl py-3 pl-10 pr-4 text-sm"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="cc-input rounded-xl px-4 py-3 text-sm sm:min-w-[185px]"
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
        <div className="cc-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="cc-text-secondary text-sm">Total Events</p>
            <div className="cc-muted-bg cc-text flex h-9 w-9 items-center justify-center rounded-xl">
              <CalendarDays size={17} />
            </div>
          </div>
          <p className="font-display cc-text mt-3 text-3xl font-bold">
            {events.length}
          </p>
        </div>

        <div className="cc-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="cc-text-secondary text-sm">Events Joined</p>
            <div className="cc-muted-bg flex h-9 w-9 items-center justify-center rounded-xl text-emerald-600 dark:text-emerald-300">
              <CalendarCheck size={17} />
            </div>
          </div>
          <p className="font-display cc-text mt-3 text-3xl font-bold">
            {joinedEvents.length}
          </p>
        </div>

        <div className="cc-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="cc-text-secondary text-sm">Total Registrations</p>
            <div className="cc-muted-bg cc-accent-text flex h-9 w-9 items-center justify-center rounded-xl">
              <Users size={17} />
            </div>
          </div>
          <p className="font-display cc-text mt-3 text-3xl font-bold">
            {Object.values(participants).reduce(
              (total, count) => total + count,
              0
            )}
          </p>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="cc-glass rounded-3xl py-16 text-center">
          <div className="cc-muted-bg cc-text mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
            <CalendarDays size={22} />
          </div>
          <h3 className="font-display cc-text text-lg font-semibold">
            No events found
          </h3>
          <p className="cc-text-secondary mt-1 text-sm">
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
                className="cc-glass cc-card-hover overflow-hidden rounded-3xl"
              >
                {event.image_url ? (
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="cc-border h-44 w-full border-b bg-black/5 object-cover dark:bg-black/30"
                  />
                ) : (
                  <div className="cc-border cc-muted-bg flex h-36 items-center justify-center border-b">
                    <CalendarDays size={36} className="cc-text-muted" />
                  </div>
                )}

                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono cc-accent-pill rounded-full px-3 py-0.5 text-[10px] font-medium uppercase tracking-wider">
                      {event.category}
                    </span>

                    {isPast && (
                      <span className="cc-muted-bg cc-text-muted rounded-full px-2.5 py-0.5 text-[11px]">
                        Completed
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display cc-text text-lg font-semibold">
                      {event.title}
                    </h3>
                    <p className="cc-text-secondary mt-1.5 line-clamp-3 text-sm leading-relaxed">
                      {event.description}
                    </p>
                  </div>

                  <div className="cc-text-secondary space-y-1.5 text-xs">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={14} className="shrink-0" />
                      {formatDate(event.event_date)}
                    </p>

                    <p className="flex items-center gap-2">
                      <Clock size={14} className="shrink-0" />
                      {formatTime(event.event_date)}
                    </p>

                    <p className="flex items-center gap-2">
                      <MapPin size={14} className="shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </p>

                    <p className="flex items-center gap-2">
                      <Users size={14} className="shrink-0" />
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
                    className="cc-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
                  >
                    <Eye size={15} />
                    View Details
                  </button>

                  {isOwner ? (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openParticipantsModal(event)}
                        className="cc-accent-pill flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition hover:opacity-85"
                      >
                        <Users size={15} />
                        View Participants ({participants[event.id] || 0})
                      </button>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(event)}
                          className="cc-btn-secondary flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingEvent(event)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                        >
                          <Trash2 size={14} />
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
                            ? 'cc-btn-secondary hover:border-rose-500/35 hover:text-rose-600 dark:hover:text-rose-300'
                            : 'cc-btn-primary'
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="cc-modal max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl"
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
                <div className="cc-muted-bg flex h-56 w-full items-center justify-center sm:h-64">
                  <CalendarDays size={56} className="cc-text-muted" />
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="cc-glass-strong cc-text absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full"
                aria-label="Close details"
              >
                <X size={18} />
              </button>

              <span className="font-mono cc-glass-strong cc-text absolute bottom-4 left-4 rounded-full px-3.5 py-1 text-[11px] font-medium uppercase tracking-wider">
                {selectedEvent.category}
              </span>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              <h2 className="font-display cc-text text-2xl font-bold sm:text-3xl">
                {selectedEvent.title}
              </h2>

              <OrganizerProfile
                creator={selectedEvent.creator}
                isOwner={selectedEvent.created_by === userId}
              />

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Info size={16} className="cc-accent-text" />
                  <h3 className="font-display cc-text font-semibold">
                    About this event
                  </h3>
                </div>

                <p className="cc-text-secondary whitespace-pre-wrap text-sm leading-7">
                  {selectedEvent.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="cc-subtle rounded-2xl p-4">
                  <CalendarDays className="cc-text-secondary mb-2" size={18} />
                  <p className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                    Event Date
                  </p>
                  <p className="cc-text mt-1 text-sm font-medium">
                    {formatDate(selectedEvent.event_date)}
                  </p>
                </div>

                <div className="cc-subtle rounded-2xl p-4">
                  <Clock className="cc-text-secondary mb-2" size={18} />
                  <p className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                    Event Time
                  </p>
                  <p className="cc-text mt-1 text-sm font-medium">
                    {formatTime(selectedEvent.event_date)}
                  </p>
                </div>

                <div className="cc-subtle rounded-2xl p-4">
                  <MapPin className="cc-text-secondary mb-2" size={18} />
                  <p className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                    Location
                  </p>
                  <p className="cc-text mt-1 text-sm font-medium">
                    {selectedEvent.location}
                  </p>
                </div>

                <div className="cc-subtle rounded-2xl p-4">
                  <Users className="cc-text-secondary mb-2" size={18} />
                  <p className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                    Participants
                  </p>
                  <p className="cc-text mt-1 text-sm font-medium">
                    {participants[selectedEvent.id] || 0} students joined
                  </p>
                </div>
              </div>

              {selectedEvent.created_by === userId ? (
                <div className="space-y-3">
                  <div className="cc-accent-pill rounded-xl p-3.5 text-center text-sm">
                    You are the organizer of this event.
                  </div>

                  <button
                    type="button"
                    onClick={() => openParticipantsModal(selectedEvent)}
                    className="cc-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium"
                  >
                    <Users size={16} />
                    View Participants ({participants[selectedEvent.id] || 0})
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedEvent)}
                      className="cc-btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
                    >
                      <Pencil size={15} />
                      Edit Event
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingEvent(selectedEvent)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      <Trash2 size={15} />
                      Delete Event
                    </button>
                  </div>
                </div>
              ) : new Date(selectedEvent.event_date) < new Date() ? (
                <div className="cc-subtle cc-text-secondary rounded-xl p-4 text-center text-sm">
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
                      ? 'cc-btn-secondary hover:border-rose-500/35 hover:text-rose-600 dark:hover:text-rose-300'
                      : 'cc-btn-primary'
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
                className="cc-btn-secondary w-full rounded-xl py-3 text-sm"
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
          className="fixed inset-0 z-[55] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => {
            setShowParticipantsEvent(null)
            setEventParticipants([])
          }}
        >
          <div
            className="cc-modal flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cc-border flex items-center justify-between border-b p-5">
              <div>
                <div className="flex items-center gap-2">
                  <Users size={18} className="cc-accent-text" />
                  <h2 className="font-display cc-text text-xl font-bold">
                    Event Participants
                  </h2>
                </div>
                <p className="cc-text-secondary mt-0.5 text-xs">
                  {showParticipantsEvent.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowParticipantsEvent(null)
                  setEventParticipants([])
                }}
                className="cc-text-secondary cc-hover-bg flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="cc-text-secondary text-xs">Students registered</p>
                <span className="font-mono cc-accent-pill rounded-full px-3 py-1 text-xs font-medium">
                  {eventParticipants.length} registered
                </span>
              </div>

              {loadingParticipants ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <Loader2 className="cc-text-secondary mb-3 h-7 w-7 animate-spin" />
                  <p className="cc-text-secondary text-sm">Loading participants...</p>
                </div>
              ) : eventParticipants.length === 0 ? (
                <div className="py-12 text-center">
                  <Users size={36} className="cc-text-muted mx-auto mb-3" />
                  <h3 className="font-display cc-text font-semibold">
                    No participants yet
                  </h3>
                  <p className="cc-text-secondary mt-1 text-xs">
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
                        className="cc-subtle flex items-center gap-3 rounded-2xl p-3.5"
                      >
                        <StudentAvatar profile={profile} size="w-11 h-11" />

                        <div className="min-w-0 flex-1">
                          <p className="cc-text truncate text-sm font-semibold">
                            {displayName}
                          </p>

                          {profile?.username && (
                            <p className="font-mono cc-accent-text truncate text-[11px]">
                              @{profile.username}
                            </p>
                          )}

                          <div className="cc-text-secondary mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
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

                        <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                          Joined
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="cc-border border-t p-4">
              <button
                type="button"
                onClick={() => {
                  setShowParticipantsEvent(null)
                  setEventParticipants([])
                }}
                className="cc-btn-secondary w-full rounded-xl py-2.5 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT EVENT MODAL */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div className="cc-modal max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display cc-text text-xl font-bold">
                {editingEvent ? 'Edit Campus Event' : 'Create Campus Event'}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setCreating(false)
                  setEditingEvent(null)
                  resetForm()
                }}
                className="cc-text-secondary cc-hover-bg rounded-xl p-2"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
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
                  className="cc-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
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
                  className="cc-input w-full resize-none rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="cc-input w-full rounded-xl px-4 py-3 text-sm"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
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
                    className="cc-input w-full rounded-xl px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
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
                  className="cc-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="cc-text-secondary mb-1.5 block text-xs font-semibold uppercase tracking-wider">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                  placeholder="https://example.com/event-image.jpg"
                  className="cc-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : editingEvent ? (
                  <Pencil size={16} />
                ) : (
                  <Plus size={16} />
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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div className="cc-modal w-full max-w-md rounded-3xl p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/12">
              <Trash2 size={20} className="text-rose-600 dark:text-rose-400" />
            </div>

            <h2 className="font-display cc-text text-xl font-bold">
              Delete Event?
            </h2>

            <p className="cc-text-secondary mt-2 text-sm leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="cc-text font-semibold">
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
                className="cc-btn-secondary flex-1 rounded-xl py-3 text-sm font-medium disabled:opacity-50"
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
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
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
