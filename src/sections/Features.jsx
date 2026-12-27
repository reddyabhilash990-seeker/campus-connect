import {
  Bell,
  BookOpen,
  CalendarDays,
  Mail,
  MessageCircle,
  Search,
} from 'lucide-react'

const features = [
  {
    icon: MessageCircle,
    title: 'Campus Feed',
    tag: 'Social Stream',
    description:
      'Share updates, photos, and videos with the entire campus. React with likes, discuss in comments, and get real-time updates.',
    span: 'lg:col-span-2',
  },
  {
    icon: CalendarDays,
    title: 'Events & Clubs',
    tag: 'Calendar',
    description:
      'Discover tech talks, workshops, cultural nights, and club meetups. RSVP in one tap and view participant lists as an organizer.',
    span: 'lg:col-span-1',
  },
  {
    icon: BookOpen,
    title: 'Study Circles',
    tag: 'Groups',
    description:
      'Create subject-focused study rooms with live chat, replies, emoji reactions, read receipts, and ownership transfer.',
    span: 'lg:col-span-1',
  },
  {
    icon: Search,
    title: 'Lost & Found',
    tag: 'Campus Utility',
    description:
      'Report misplaced electronics, ID cards, or books with photos and campus locations. Filter quickly and mark items recovered.',
    span: 'lg:col-span-2',
  },
  {
    icon: Mail,
    title: 'Direct Messages',
    tag: 'Messaging',
    description:
      'Search any VIT-AP student and start 1-to-1 conversations with optional live online availability status.',
    span: 'lg:col-span-2',
  },
  {
    icon: Bell,
    title: 'Notifications',
    tag: 'Updates',
    description:
      'Stay in sync across likes, comments, direct messages, event cancellations, and study circle activity with granular toggles.',
    span: 'lg:col-span-1',
  },
]

export default function Features() {
  return (
    <section id="features" className="cc-border border-t px-4 py-16 sm:px-6 sm:py-24 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono cc-accent-text text-xs font-semibold uppercase tracking-[0.18em]">
            Features
          </p>

          <h2 className="font-display cc-text mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Six modules built for daily campus life.
          </h2>

          <p className="cc-text-secondary mt-3 text-sm sm:text-base">
            Designed to work smoothly across phones and laptops without clutter.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon

            return (
              <article
                key={feature.title}
                className={`cc-glass cc-card-hover rounded-2xl p-6 ${feature.span}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="cc-muted-bg cc-text flex h-11 w-11 items-center justify-center rounded-xl">
                    <Icon size={20} />
                  </div>
                  <span className="font-mono cc-text-muted text-[11px] uppercase tracking-wider">
                    {feature.tag}
                  </span>
                </div>

                <h3 className="font-display cc-text mt-5 text-xl font-semibold">
                  {feature.title}
                </h3>

                <p className="cc-text-secondary mt-2 max-w-xl text-sm leading-relaxed">
                  {feature.description}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
