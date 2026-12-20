import { useEffect, useRef, useState } from 'react'
import {
  Image,
  Video,
  Send,
  Loader2,
  MessageCircle,
  Heart,
  Pencil,
  Trash2,
  X,
  User,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function CampusFeed({ targetPostId }) {
  const [posts, setPosts] = useState([])
  const [content, setContent] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [message, setMessage] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [likingPost, setLikingPost] = useState(null)

  // Notification navigation states
  const [highlightedPostId, setHighlightedPostId] = useState(null)
  const handledTargetPost = useRef(null)

  // Comment states
  const [commentDrafts, setCommentDrafts] = useState({})
  const [commentLoading, setCommentLoading] = useState(null)
  const [editingCommentId, setEditingCommentId] = useState(null)
  const [editCommentContent, setEditCommentContent] = useState('')
  const [commentActionLoading, setCommentActionLoading] = useState(null)
  const [expandedComments, setExpandedComments] = useState({})

  // Post edit and delete states
  const [editingPostId, setEditingPostId] = useState(null)
  const [editPostContent, setEditPostContent] = useState('')
  const [postActionLoading, setPostActionLoading] = useState(null)

  // Initialize feed
  useEffect(() => {
    initializeFeed()
  }, [])

  // Real-time updates for posts, likes and comments
  useEffect(() => {
    if (!currentUser?.id) return

    const refreshFeed = () => {
      fetchPosts(currentUser.id, false)
    }

    const channel = supabase
      .channel('campus-feed-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
        },
        refreshFeed
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_likes',
        },
        refreshFeed
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_comments',
        },
        refreshFeed
      )
      .subscribe((status) => {
        console.log('Campus Feed Realtime:', status)
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [currentUser?.id])

  // Navigate to and highlight a post opened from a notification
  useEffect(() => {
    if (
      !targetPostId ||
      fetching ||
      handledTargetPost.current === targetPostId
    ) {
      return
    }

    const targetPost = posts.find(
      (post) => post.id === targetPostId
    )

    if (!targetPost) return

    handledTargetPost.current = targetPostId
    setHighlightedPostId(targetPostId)

    const scrollTimer = setTimeout(() => {
      const element = document.getElementById(
        `campus-post-${targetPostId}`
      )

      element?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 150)

    const highlightTimer = setTimeout(() => {
      setHighlightedPostId(null)
    }, 3500)

    return () => {
      clearTimeout(scrollTimer)
      clearTimeout(highlightTimer)
    }
  }, [targetPostId, fetching, posts])

  async function initializeFeed() {
    const { data, error } = await supabase.auth.getUser()

    if (error || !data.user) {
      setMessage('Please login to view the campus feed.')
      setFetching(false)
      return
    }

    setCurrentUser(data.user)
    await fetchPosts(data.user.id)
  }

  async function fetchPosts(
    userId = currentUser?.id,
    showLoader = true
  ) {
    if (showLoader) {
      setFetching(true)
      setMessage('')
    }

    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles (
            full_name,
            username,
            avatar_url
          ),
          post_likes (
            user_id
          ),
          post_comments (
            id,
            post_id,
            user_id,
            content,
            created_at,
            updated_at,
            profiles (
              full_name,
              username,
              avatar_url
            )
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      const postsWithMedia = await Promise.all(
        (data || []).map(async (post) => {
          let signedUrl = null

          if (post.media_url) {
            const { data: mediaData, error: mediaError } =
              await supabase.storage
                .from('campus-media')
                .createSignedUrl(post.media_url, 3600)

            if (!mediaError) {
              signedUrl = mediaData.signedUrl
            }
          }

          const comments = (post.post_comments || []).sort(
            (a, b) =>
              new Date(a.created_at) - new Date(b.created_at)
          )

          return {
            ...post,
            signedUrl,
            likesCount: post.post_likes?.length || 0,
            isLiked:
              post.post_likes?.some(
                (like) => like.user_id === userId
              ) || false,
            comments,
            commentsCount: comments.length,
          }
        })
      )

      setPosts(postsWithMedia)
    } catch (error) {
      console.error('Feed error:', error.message)

      if (showLoader) {
        setMessage('Unable to load posts. Please try again.')
      }
    } finally {
      if (showLoader) {
        setFetching(false)
      }
    }
  }

  // Create a post
  async function handleCreatePost(e) {
    e.preventDefault()
    setMessage('')

    if (!content.trim() && !file) {
      setMessage('Write something or select a photo/video.')
      return
    }

    setLoading(true)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError || !userData.user) {
        throw new Error('Please login to create a post.')
      }

      const user = userData.user
      let mediaPath = null
      let mediaType = null

      if (file) {
        const fileExtension = file.name.split('.').pop()
        const filePath = `${user.id}/${crypto.randomUUID()}.${fileExtension}`

        const { data: uploadData, error: uploadError } =
          await supabase.storage
            .from('campus-media')
            .upload(filePath, file, {
              contentType: file.type,
              upsert: false,
            })

        if (uploadError) throw uploadError

        mediaPath = uploadData.path
        mediaType = file.type.startsWith('image/') ? 'image' : 'video'
      }

      const { error: postError } = await supabase
        .from('posts')
        .insert({
          user_id: user.id,
          content: content.trim(),
          media_url: mediaPath,
          media_type: mediaType,
        })

      if (postError) {
        if (mediaPath) {
          await supabase.storage
            .from('campus-media')
            .remove([mediaPath])
        }

        throw postError
      }

      setContent('')
      setFile(null)

      const fileInput = document.getElementById('campus-media-input')
      if (fileInput) fileInput.value = ''

      await fetchPosts(user.id)
    } catch (error) {
      console.error('Create post error:', error.message)
      setMessage(error.message || 'Could not create your post.')
    } finally {
      setLoading(false)
    }
  }

  // Start editing a post
  function startEditingPost(post) {
    setEditingPostId(post.id)
    setEditPostContent(post.content || '')
    setMessage('')
  }

  // Cancel post editing
  function cancelEditingPost() {
    setEditingPostId(null)
    setEditPostContent('')
  }

  // Save edited post
  async function handleEditPost(post) {
    if (!editPostContent.trim() && !post.media_url) {
      setMessage('Post cannot be empty.')
      return
    }

    if (!currentUser) return

    setPostActionLoading(post.id)
    setMessage('')

    try {
      const { error } = await supabase
        .from('posts')
        .update({
          content: editPostContent.trim(),
        })
        .eq('id', post.id)
        .eq('user_id', currentUser.id)

      if (error) throw error

      cancelEditingPost()
      await fetchPosts(currentUser.id)
    } catch (error) {
      console.error('Edit post error:', error.message)
      setMessage('Could not update your post. Please try again.')
    } finally {
      setPostActionLoading(null)
    }
  }

  // Delete a post
  async function handleDeletePost(post) {
    if (!currentUser || post.user_id !== currentUser.id) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this post? This action cannot be undone.'
    )

    if (!confirmed) return

    setPostActionLoading(post.id)
    setMessage('')

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id)
        .eq('user_id', currentUser.id)

      if (error) throw error

      let mediaCleanupFailed = false

      if (post.media_url) {
        const { error: storageError } = await supabase.storage
          .from('campus-media')
          .remove([post.media_url])

        if (storageError) {
          console.error('Media cleanup error:', storageError.message)
          mediaCleanupFailed = true
        }
      }

      if (editingPostId === post.id) {
        cancelEditingPost()
      }

      setPosts((previousPosts) =>
        previousPosts.filter((item) => item.id !== post.id)
      )

      if (mediaCleanupFailed) {
        setMessage(
          'Post deleted, but its media could not be removed from Storage.'
        )
      }
    } catch (error) {
      console.error('Delete post error:', error.message)
      setMessage('Could not delete your post. Please try again.')
    } finally {
      setPostActionLoading(null)
    }
  }

  // Like and Unlike
  async function handleLike(post) {
    if (!currentUser || likingPost === post.id) return

    setLikingPost(post.id)

    setPosts((previousPosts) =>
      previousPosts.map((item) =>
        item.id === post.id
          ? {
              ...item,
              isLiked: !item.isLiked,
              likesCount: item.likesCount + (item.isLiked ? -1 : 1),
            }
          : item
      )
    )

    try {
      if (post.isLiked) {
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', currentUser.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('post_likes')
          .insert({
            post_id: post.id,
            user_id: currentUser.id,
          })

        if (error) throw error
      }
    } catch (error) {
      console.error('Like error:', error.message)
      await fetchPosts(currentUser.id)
      setMessage('Could not update your like. Please try again.')
    } finally {
      setLikingPost(null)
    }
  }

  // Add a comment
  async function handleAddComment(e, postId) {
    e.preventDefault()

    const comment = commentDrafts[postId]?.trim()

    if (!comment) return

    if (!currentUser) {
      setMessage('Please login to comment.')
      return
    }

    setCommentLoading(postId)

    try {
      const { error } = await supabase
        .from('post_comments')
        .insert({
          post_id: postId,
          user_id: currentUser.id,
          content: comment,
        })

      if (error) throw error

      setCommentDrafts((previous) => ({
        ...previous,
        [postId]: '',
      }))

      setExpandedComments((previous) => ({
        ...previous,
        [postId]: true,
      }))

      await fetchPosts(currentUser.id)
    } catch (error) {
      console.error('Add comment error:', error.message)
      setMessage('Could not add your comment. Please try again.')
    } finally {
      setCommentLoading(null)
    }
  }

  // Start editing a comment
  function startEditingComment(comment) {
    setEditingCommentId(comment.id)
    setEditCommentContent(comment.content)
  }

  // Save edited comment
  async function handleEditComment(commentId) {
    if (!editCommentContent.trim()) {
      setMessage('Comment cannot be empty.')
      return
    }

    setCommentActionLoading(commentId)

    try {
      const { error } = await supabase
        .from('post_comments')
        .update({
          content: editCommentContent.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', commentId)
        .eq('user_id', currentUser.id)

      if (error) throw error

      setEditingCommentId(null)
      setEditCommentContent('')
      await fetchPosts(currentUser.id)
    } catch (error) {
      console.error('Edit comment error:', error.message)
      setMessage('Could not update your comment.')
    } finally {
      setCommentActionLoading(null)
    }
  }

  // Delete a comment
  async function handleDeleteComment(commentId) {
    setCommentActionLoading(commentId)

    try {
      const { error } = await supabase
        .from('post_comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', currentUser.id)

      if (error) throw error

      await fetchPosts(currentUser.id)
    } catch (error) {
      console.error('Delete comment error:', error.message)
      setMessage('Could not delete your comment.')
    } finally {
      setCommentActionLoading(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Create Post */}
      <form
        onSubmit={handleCreatePost}
        className="glass-panel rounded-[26px] p-5 sm:p-6"
      >
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's happening on campus?"
          rows="4"
          className="glass-input w-full resize-none rounded-2xl p-4 text-sm leading-relaxed"
        />

        {file && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2.5">
            <span className="truncate text-sm text-cyan-100">
              {file.name}
            </span>

            <button
              type="button"
              onClick={() => {
                setFile(null)
                document.getElementById('campus-media-input').value = ''
              }}
              className="ml-3 shrink-0 text-xs font-medium text-rose-300 transition hover:text-rose-200"
            >
              Remove
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2 text-sm font-medium text-cyan-200 transition hover:border-cyan-400/45 hover:bg-cyan-400/18">
              <Image size={17} />
              Photo / Video

              <input
                id="campus-media-input"
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files[0] || null)}
              />
            </label>

            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Video size={15} className="text-slate-500" />
              Images &amp; videos supported
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-neon inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={17} />
            )}

            {loading ? 'Posting...' : 'Post'}
          </button>
        </div>

        {message && (
          <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            {message}
          </p>
        )}
      </form>

      {/* Campus Posts */}
      <div className="space-y-5">
        {fetching ? (
          <div className="glass-panel flex flex-col items-center justify-center rounded-[26px] py-14">
            <Loader2 size={28} className="animate-spin text-cyan-400" />
            <p className="mt-3 text-sm text-slate-400">Loading campus posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="glass-panel rounded-[26px] py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
              <MessageCircle size={26} />
            </div>

            <p className="font-display text-lg font-semibold text-white">
              No posts yet
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Be the first to share something with VIT-AP!
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <article
              id={`campus-post-${post.id}`}
              key={post.id}
              className={`glass-panel rounded-[26px] p-5 transition-all duration-500 sm:p-6 ${
                highlightedPostId === post.id
                  ? 'border-cyan-400/70 bg-cyan-400/[0.08] ring-2 ring-cyan-400/40 shadow-[0_0_40px_rgba(34,211,238,0.2)]'
                  : 'hover:border-white/18'
              }`}
            >
              {/* Post Author and Actions */}
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-violet-500/20">
                    {post.profiles?.avatar_url ? (
                      <img
                        src={post.profiles.avatar_url}
                        alt="Student avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cyan-200">
                        <User size={20} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      {post.profiles?.full_name || 'VIT-AP Student'}
                    </p>

                    <p className="font-mono truncate text-[11px] text-slate-400">
                      @{post.profiles?.username || 'student'} ·{' '}
                      {new Date(post.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {post.user_id === currentUser?.id &&
                  editingPostId !== post.id && (
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditingPost(post)}
                        disabled={postActionLoading === post.id}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-cyan-300 disabled:opacity-50"
                        title="Edit post"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        disabled={postActionLoading === post.id}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50"
                        title="Delete post"
                      >
                        {postActionLoading === post.id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </div>
                  )}
              </div>

              {/* Edit Post Form */}
              {editingPostId === post.id ? (
                <div className="space-y-3">
                  <textarea
                    value={editPostContent}
                    onChange={(e) => setEditPostContent(e.target.value)}
                    rows="4"
                    placeholder="Edit your post..."
                    className="glass-input w-full resize-none rounded-2xl p-4 text-sm"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditPost(post)}
                      disabled={postActionLoading === post.id}
                      className="btn-neon inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
                    >
                      {postActionLoading === post.id ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          Saving...
                        </>
                      ) : (
                        'Save Changes'
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditingPost}
                      disabled={postActionLoading === post.id}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                    >
                      <X size={15} />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Post Content */}
                  {post.content && (
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-100">
                      {post.content}
                    </p>
                  )}

                  {/* Post Image */}
                  {post.signedUrl && post.media_type === 'image' && (
                    <img
                      src={post.signedUrl}
                      alt="Campus post"
                      className="mt-4 max-h-[460px] w-full rounded-2xl border border-white/10 bg-[#05060b] object-contain"
                    />
                  )}

                  {/* Post Video */}
                  {post.signedUrl && post.media_type === 'video' && (
                    <video
                      src={post.signedUrl}
                      controls
                      className="mt-4 max-h-[460px] w-full rounded-2xl border border-white/10 bg-[#05060b]"
                    />
                  )}

                  {/* Like and Comment Counts */}
                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-4">
                    <button
                      type="button"
                      onClick={() => handleLike(post)}
                      disabled={likingPost === post.id}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                        post.isLiked
                          ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                          : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-rose-400/35 hover:bg-rose-500/10 hover:text-rose-200'
                      }`}
                    >
                      <Heart
                        size={17}
                        fill={post.isLiked ? 'currentColor' : 'none'}
                      />
                      <span>
                        {post.likesCount} {post.likesCount === 1 ? 'Like' : 'Likes'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedComments((previous) => ({
                          ...previous,
                          [post.id]: !previous[post.id],
                        }))
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                        expandedComments[post.id]
                          ? 'border-cyan-400/35 bg-cyan-400/15 text-cyan-200'
                          : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-cyan-400/35 hover:bg-cyan-400/10 hover:text-cyan-200'
                      }`}
                    >
                      <MessageCircle size={17} />
                      <span>
                        {post.commentsCount}{' '}
                        {post.commentsCount === 1 ? 'Comment' : 'Comments'}
                      </span>
                    </button>
                  </div>

                  {/* Expandable Comments Section */}
                  {expandedComments[post.id] && (
                    <div className="mt-4 border-t border-white/[0.08] pt-4">
                      <h3 className="font-mono mb-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                        Comments
                      </h3>

                      {/* Existing Comments */}
                      <div className="space-y-3">
                        {post.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-cyan-400/25 bg-cyan-500/15">
                                  {comment.profiles?.avatar_url ? (
                                    <img
                                      src={comment.profiles.avatar_url}
                                      alt="Comment author avatar"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-cyan-200">
                                      <User size={15} />
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-white">
                                    {comment.profiles?.full_name || 'VIT-AP Student'}
                                  </p>

                                  <p className="font-mono text-[10px] text-slate-500">
                                    @{comment.profiles?.username || 'student'} ·{' '}
                                    {new Date(comment.created_at).toLocaleString()}
                                  </p>
                                </div>
                              </div>

                              {comment.user_id === currentUser?.id &&
                                editingCommentId !== comment.id && (
                                  <div className="flex shrink-0 gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditingComment(comment)}
                                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-cyan-300"
                                      title="Edit comment"
                                    >
                                      <Pencil size={14} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(comment.id)}
                                      disabled={commentActionLoading === comment.id}
                                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50"
                                      title="Delete comment"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                )}
                            </div>

                            {editingCommentId === comment.id ? (
                              <div className="mt-3 space-y-2">
                                <textarea
                                  value={editCommentContent}
                                  onChange={(e) =>
                                    setEditCommentContent(e.target.value)
                                  }
                                  rows="2"
                                  className="glass-input w-full resize-none rounded-xl p-3 text-sm"
                                />

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditComment(comment.id)}
                                    disabled={commentActionLoading === comment.id}
                                    className="btn-neon rounded-lg px-3 py-1.5 text-xs font-semibold"
                                  >
                                    {commentActionLoading === comment.id
                                      ? 'Saving...'
                                      : 'Save'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(null)
                                      setEditCommentContent('')
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
                                  >
                                    <X size={13} />
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                                {comment.content}
                              </p>
                            )}
                          </div>
                        ))}

                        {post.comments.length === 0 && (
                          <p className="text-sm text-slate-500">
                            No comments yet. Start the conversation!
                          </p>
                        )}
                      </div>

                      {/* Add Comment */}
                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="mt-4 flex items-center gap-2.5"
                      >
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((previous) => ({
                              ...previous,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Write a comment..."
                          className="glass-input min-w-0 flex-1 rounded-xl px-4 py-2.5 text-sm"
                        />

                        <button
                          type="submit"
                          disabled={
                            !commentDrafts[post.id]?.trim() ||
                            commentLoading === post.id
                          }
                          className="btn-neon inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                        >
                          {commentLoading === post.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Send size={16} />
                          )}

                          <span className="hidden sm:inline">Send</span>
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  )
}

export default CampusFeed
