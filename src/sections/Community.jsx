import { motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  MessageCircle,
  Sparkles,
  Users,
} from 'lucide-react'

const communityFeatures = [
  {
    icon: Users,
    title: 'Find Your People',
    description:
      'Discover classmates across departments, clubs, and academic years in one searchable directory.',
    badge: '01',
    accent: 'text-cyan-300 bg-cyan-400/15 border-cyan-400/25',
  },
  {
    icon: MessageCircle,
    title: 'Share & Spark Ideas',
    description:
      'Post updates, project demos, or campus moments and keep conversations flowing live.',
    badge: '02',
    accent: 'text-violet-300 bg-violet-400/15 border-violet-400/25',
  },
  {
    icon: BookOpen,
    title: 'Study Together',
    description:
      'Build focused circles for exams, placements, and hackathons with real-time group messaging.',
    badge: '03',
    accent: 'text-fuchsia-300 bg-fuchsia-400/15 border-fuchsia-400/25',
  },
  {
    icon: CalendarDays,
    title: 'Never Miss a Moment',
    description:
      'Keep up with workshops, fests, sports, and club launches happening right around campus.',
    badge: '04',
    accent: 'text-emerald-300 bg-emerald-400/15 border-emerald-400/25',
  },
]

export default function Community({ onJoin, onLogin }) {
  return (
    <section
      id="community"
      className="relative overflow-hidden border-t border-white/[0.07] px-6 py-24 md:px-10 md:py-28"
    >
      <div className="pointer-events-none absolute right-0 top-20 h-[420px] w-[420px] rounded-full bg-cyan-500/12 blur-[140px]" />

      <div className="relative mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="font-mono inline-block rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs uppercase tracking-[0.2em] text-fuchsia-300">
            Our Community
          </span>

          <h2 className="font-display mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Campus life hits different
            <span className="text-gradient-neon"> together.</span>
          </h2>

          <p className="mt-4 text-base text-slate-300/90 sm:text-lg">
            One campus. Many connections. Zero noise.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {communityFeatures.map((feature, index) => {
            const Icon = feature.icon

            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.55,
                  delay: index * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="glass-panel glass-card-hover flex flex-col rounded-[24px] p-6"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${feature.accent}`}
                  >
                    <Icon size={21} />
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {feature.badge}
                  </span>
                </div>

                <h3 className="font-display mt-6 text-lg font-semibold text-white">
                  {feature.title}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </motion.div>
            )
          })}
        </div>

        {/* High-impact final CTA banner */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-20 overflow-hidden rounded-[32px] bg-gradient-to-r from-cyan-400/50 via-violet-500/55 to-fuchsia-500/50 p-[1px]"
        >
          <div className="relative overflow-hidden rounded-[31px] bg-[#070914]/95 px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_65%_65%_at_50%_50%,#000_25%,transparent_100%)]" />
            <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-violet-500/25 blur-[100px]" />

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-cyan-200">
                <Sparkles size={13} />
                Free for all VIT-AP students
              </span>

              <h3 className="font-display mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Ready to step into your
                <span className="text-gradient-neon"> campus hub?</span>
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-slate-300/90 sm:text-base">
                Verify your <span className="font-mono text-cyan-200">@vitapstudent.ac.in</span> email
                in under a minute and join posts, study circles, and events live.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onJoin}
                  className="btn-neon group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-semibold sm:w-auto"
                >
                  Create Your Account
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </button>

                <button
                  type="button"
                  onClick={onLogin}
                  className="inline-flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-8 py-4 text-base font-medium text-white transition hover:border-white/25 hover:bg-white/[0.09] sm:w-auto"
                >
                  Login to Account
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
