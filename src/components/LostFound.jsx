import { useEffect, useState } from 'react'
import {
  Search,
  Plus,
  MapPin,
  Clock,
  ImagePlus,
  X,
  Loader2,
  CheckCircle2,
  UserRound,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function LostFound() {
  const [items, setItems] = useState([])
  const [profiles, setProfiles] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [currentUserId, setCurrentUserId] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    type: 'lost',
    location: '',
  })

  const [image, setImage] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('lost_found')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching items:', error.message)
      setMessage('Unable to load listings.')
      setLoading(false)
      return
    }

    const fetchedItems = data || []
    setItems(fetchedItems)

    // Fetch the profiles of students who created these reports.
    const userIds = [
      ...new Set(fetchedItems.map((item) => item.user_id).filter(Boolean)),
    ]

    if (userIds.length > 0) {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, department, year_of_study')
        .in('id', userIds)

      if (profileError) {
        console.error('Error fetching student profiles:', profileError.message)
      } else {
        const profileMap = {}

        ;(profileData || []).forEach((profile) => {
          profileMap[profile.id] = profile
        })

        setProfiles(profileMap)
      }
    } else {
      setProfiles({})
    }

    setLoading(false)
  }

  useEffect(() => {
    let mounted = true

    const initialize = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser()

      console.log('ACTIVE SUPABASE USER:', {
        id: user?.id,
        email: user?.email,
      })

      if (mounted) {
        if (error) {
          console.error('Error getting logged-in user:', error.message)
        }

        setCurrentUserId(user?.id ?? null)
      }

      await fetchItems()
    }

    initialize()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        const activeUser = session?.user

        console.log('AUTH STATE CHANGED:', {
          id: activeUser?.id,
          email: activeUser?.email,
        })

        setCurrentUserId(activeUser?.id ?? null)
      }
    })

    const channel = supabase
      .channel('lost-found-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lost_found',
        },
        () => fetchItems()
      )
      .subscribe()

    return () => {
      mounted = false
      subscription.unsubscribe()
      supabase.removeChannel(channel)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setMessage('')

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setMessage('Please log in to report an item.')
      setSubmitting(false)
      return
    }

    let imageUrl = null

    if (image) {
      if (image.size > 5 * 1024 * 1024) {
        setMessage('Image must be smaller than 5 MB.')
        setSubmitting(false)
        return
      }

      const filePath = `${user.id}/${Date.now()}-${image.name}`

      const { error: uploadError } = await supabase.storage
        .from('lost-found')
        .upload(filePath, image)

      if (uploadError) {
        setMessage(uploadError.message)
        setSubmitting(false)
        return
      }

      const { data } = supabase.storage
        .from('lost-found')
        .getPublicUrl(filePath)

      imageUrl = data.publicUrl
    }

    const { error } = await supabase
      .from('lost_found')
      .insert({
        user_id: user.id,
        ...form,
        image_url: imageUrl,
      })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Report posted successfully!')

      setForm({
        title: '',
        description: '',
        category: 'Electronics',
        type: 'lost',
        location: '',
      })

      setImage(null)
      setShowForm(false)
      await fetchItems()
    }

    setSubmitting(false)
  }

  const markRecovered = async (item) => {
    if (
      !currentUserId ||
      item.user_id !== currentUserId ||
      item.status !== 'active'
    ) {
      setMessage('You can only update your own reports.')
      return
    }

    setUpdatingId(item.id)
    setMessage('')

    const { data, error } = await supabase
      .from('lost_found')
      .update({ status: 'recovered' })
      .eq('id', item.id)
      .eq('user_id', currentUserId)
      .select('id')

    if (error) {
      setMessage(error.message)
    } else if (!data || data.length === 0) {
      setMessage('You are not authorized to update this report.')
    } else {
      setItems((previous) =>
        previous.map((existing) =>
          existing.id === item.id
            ? { ...existing, status: 'recovered' }
            : existing
        )
      )

      setMessage('Item successfully marked as recovered!')
    }

    setUpdatingId(null)
  }

  const filteredItems = items.filter((item) => {
    const matchesType =
      filter === 'all' ||
      filter === 'recovered' ||
      item.type === filter

    const matchesStatus =
      filter !== 'recovered' || item.status === 'recovered'

    const matchesSearch =
      `${item.title} ${item.description} ${item.location} ${item.category}`
        .toLowerCase()
        .includes(search.toLowerCase())

    return matchesType && matchesStatus && matchesSearch
  })

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-400">
          Help fellow students recover missing campus belongings.
        </p>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-neon inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? 'Close Form' : 'Report an Item'}
        </button>
      </div>

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            className="text-cyan-200 transition hover:text-white"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel space-y-4 rounded-[26px] p-5 sm:p-6"
        >
          <h3 className="font-display text-lg font-semibold text-white">
            Create a Report
          </h3>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <input
              required
              placeholder="Item title"
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              className="glass-input rounded-xl px-4 py-3 text-sm"
            />

            <select
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
              className="glass-input rounded-xl px-4 py-3 text-sm"
            >
              <option value="lost">I lost something</option>
              <option value="found">I found something</option>
            </select>

            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
              className="glass-input rounded-xl px-4 py-3 text-sm"
            >
              <option>Electronics</option>
              <option>Books & Notes</option>
              <option>ID Cards</option>
              <option>Accessories</option>
              <option>Clothing</option>
              <option>Other</option>
            </select>

            <input
              required
              placeholder="Last seen / found location"
              value={form.location}
              onChange={(e) =>
                setForm({ ...form, location: e.target.value })
              }
              className="glass-input rounded-xl px-4 py-3 text-sm"
            />
          </div>

          <textarea
            required
            placeholder="Describe the item..."
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            className="glass-input w-full resize-none rounded-xl px-4 py-3 text-sm"
          />

          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-4 text-sm text-slate-300 transition hover:border-amber-300/60 hover:bg-amber-400/10 hover:text-amber-100">
            <ImagePlus size={19} className="text-amber-300" />
            <span className="truncate">
              {image ? image.name : 'Upload item photo (optional, max 5 MB)'}
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) =>
                setImage(e.target.files?.[0] || null)
              }
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="btn-neon inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
          >
            {submitting && (
              <Loader2 size={17} className="animate-spin" />
            )}

            {submitting ? 'Posting...' : 'Publish Report'}
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items or locations..."
            className="glass-input w-full rounded-xl py-3 pl-11 pr-4 text-sm"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="glass-input rounded-xl px-4 py-3 text-sm sm:min-w-[180px]"
        >
          <option value="all">All Reports</option>
          <option value="lost">Lost Items</option>
          <option value="found">Found Items</option>
          <option value="recovered">Recovered Items</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-amber-300" size={28} />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="glass-panel rounded-[26px] py-16 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
            <Search size={24} />
          </div>

          <p className="font-display text-lg font-semibold text-white">
            No reports found
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Try another search or create a report.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const isRecovered = item.status === 'recovered'
            const isOwner =
              Boolean(currentUserId) &&
              item.user_id === currentUserId

            const student = profiles[item.user_id]

            return (
              <article
                key={item.id}
                className={`glass-panel overflow-hidden rounded-[26px] transition-all duration-300 ${
                  isRecovered
                    ? 'opacity-65'
                    : 'glass-card-hover hover:border-amber-300/35'
                }`}
              >
                {item.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className={`h-48 w-full border-b border-white/[0.08] bg-[#05060b] object-cover ${
                      isRecovered ? 'grayscale' : ''
                    }`}
                  />
                )}

                <div className="space-y-3.5 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                        item.type === 'lost'
                          ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                          : 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300'
                      }`}
                    >
                      {item.type}
                    </span>

                    {isRecovered ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 size={14} />
                        Recovered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                        Active
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-300/90">
                    {item.description}
                  </p>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <MapPin size={14} className="shrink-0 text-amber-300" />
                    <span className="truncate">{item.location}</span>
                  </div>

                  {/* Student profile and selected avatar */}
                  <div className="flex items-center gap-3 border-t border-white/[0.08] pt-3.5">
                    {student?.avatar_url ? (
                      <img
                        src={student.avatar_url}
                        alt={student.full_name || 'Student'}
                        className="h-10 w-10 shrink-0 rounded-full border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06]">
                        <UserRound size={17} className="text-slate-300" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {student?.full_name || 'VIT-AP Student'}
                      </p>

                      {student?.username && (
                        <p className="font-mono truncate text-[11px] text-cyan-300">
                          @{student.username}
                        </p>
                      )}

                      {student?.department && (
                        <p className="truncate text-[11px] text-slate-500">
                          {student.department}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs text-slate-400">
                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300">
                      {item.category}
                    </span>

                    <span className="font-mono inline-flex items-center gap-1.5 text-[11px]">
                      <Clock size={12} />
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {isOwner && !isRecovered && (
                    <button
                      type="button"
                      onClick={() => markRecovered(item)}
                      disabled={updatingId === item.id}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-400/10 py-2.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-400/20 disabled:opacity-50"
                    >
                      {updatingId === item.id ? (
                        <Loader2
                          size={16}
                          className="animate-spin"
                        />
                      ) : (
                        <CheckCircle2 size={16} />
                      )}

                      {updatingId === item.id
                        ? 'Updating...'
                        : 'Mark as Recovered'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default LostFound
