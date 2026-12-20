import {
  Bell,
  BookOpen,
  CalendarDays,
  Mail,
  MessageCircle,
  Search,
} from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: MessageCircle,
    title: 'Campus Feed',
    description:
      'Share updates, photos, and videos with the entire campus. React with likes, spark discussions in comments, and get real-time updates the moment someone posts.',
    tag: 'Social Stream',
    span: 'lg:col-span-2',
    accent: 'from-cyan-500/20 via-cyan-500/5 to-transparent',
    iconClass: 'border-cyan-400/30 bg-cyan-400/15 text-cyan-300',
    glowClass: 'bg-cyan-500/20',
    tagClass: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/20',
  },
  {
    icon: CalendarDays,
    title: 'Events & Clubs',
    description:
      'Discover tech talks, workshops, cultural nights, and club meetups. RSVP in one click and track registrations as an organizer.',
    tag: 'Happenings',
    span: 'lg:col-span-1',
    accent: 'from-fuchsia-500/20 via-fuchsia-500/5 to-transparent',
    iconClass: 'border-fuchsia-400/30 bg-fuchsia-400/15 text-fuchsia-300',
    glowClass: 'bg-fuchsia-500/20',
    tagClass: 'text-fuchsia-300 bg-fuchsia-400/10 border-fuchsia-400/20',
  },
  {
    icon: BookOpen,
    title: 'Study Circles',
    description:
      'Spin up subject-focused groups with live chat, message replies, emoji reactions, read receipts, and smooth ownership transfer.',
    tag: 'Collaborate',
    span: 'lg:col-span-1',
    accent: 'from-violet-500/25 via-violet-500/5 to-transparent',
    iconClass: 'border-violet-400/30 bg-violet-400/15 text-violet-300',
    glowClass: 'bg-violet-500/25',
    tagClass: 'text-violet-300 bg-violet-400/10 border-violet-400/20',
  },
  {
    icon: Search,
    title: 'Lost & Found',
    description:
      'Report misplaced electronics, ID cards, or books with photos and campus locations. Filter fast and mark items recovered when reunited.',
    tag: 'Campus Utility',
    span: 'lg:col-span-2',
    accent: 'from-amber-400/18 via-amber-400/5 to-transparent',
    iconClass: 'border-amber-300/30 bg-amber-400/15 text-amber-300',
    glowClass: 'bg-amber-400/20',
    tagClass: 'text-amber-200 bg-amber-400/10 border-amber-300/20',
  },
  {
    icon: Mail,
    title: 'Direct Messages',
    description:
      'Find any fellow student and jump into instant 1-to-1 conversations with live online presence indicators.',
    tag: 'Realtime DMs',
    span: 'lg:col-span-2',
    accent: 'from-emerald-400/18 via-emerald-400/5 to-transparent',
    iconClass: 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300',
    glowClass: 'bg-emerald-400/20',
    tagClass: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    description:
      'Instant popups for DMs, likes, comments, and study circle activity — with customizable preferences per category.',
    tag: 'Stay Synced',
    span: 'lg:col-span-1',
    accent: 'from-sky-400/18 via-sky-400/5 to-transparent',
    iconClass: 'border-sky-400/30 bg-sky-400/15 text-sky-300',
    glowClass: 'bg-sky-400/20',
    tagClass: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
  },
]

export default function Features() {
  return (
    <section
      id="features"
      className="relative px-6 py-24 md:px-10 md:py-28"
    >
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="font-mono inline-block rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs uppercase tracking-[0.2em] text-cyan-300">
            What We Offer
          </span>

          <h2 className="font-display mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Everything campus,
            <span className="text-gradient-neon"> engineered in one place.</span>
          </h2>

          <p className="mt-4 text-base text-slate-400 sm:text-lg">
            Six connected modules designed around how VIT-AP students actually
            study, hang out, and stay informed.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon

            return (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.55,
                  delay: (index % 3) * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`glass-panel glass-card-hover group relative overflow-hidden rounded-[26px] p-7 ${feature.span}`}
              >
                {/* Hover ambient glow */}
                <div
                  className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-40 blur-3xl transition-opacity duration-500 group-hover:opacity-80 ${feature.glowClass}`}
                />
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 ${feature.accent}`}
                />

                <div className="relative flex h-full flex-col">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${feature.iconClass}`}
                    >
                      <Icon size={23} />
                    </div>

                    <span
                      className={`font-mono rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.16em] ${feature.tagClass}`}
                    >
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="font-display mt-7 text-2xl font-semibold tracking-tight text-white">
                    {feature.title}
                  </h3>

                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-[15px]">
                    {feature.description}
                  </p>
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
