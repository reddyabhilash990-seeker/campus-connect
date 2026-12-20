import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Heart,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { motion } from 'framer-motion'

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function Hero({ onJoin, onLogin }) {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-36 sm:pt-44 md:px-10 md:pb-28">
      {/* Subtle architectural grid */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_55%_at_50%_20%,#000_35%,transparent_100%)]" />

      {/* Neon ambient aurora blobs */}
      <div className="animate-aurora-float pointer-events-none absolute -top-32 left-1/4 h-[460px] w-[460px] -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[130px]" />
      <div className="animate-aurora-drift pointer-events-none absolute right-0 top-10 h-[500px] w-[500px] rounded-full bg-violet-600/25 blur-[140px]" />
      <div className="pointer-events-none absolute left-1/2 top-52 h-[320px] w-[540px] -translate-x-1/2 rounded-full bg-fuchsia-500/15 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl">
        {/* Headline Block */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-4xl text-center"
        >
          <motion.div variants={item} className="mb-7 inline-flex">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-4 py-1.5 text-xs font-medium tracking-wide text-cyan-200 backdrop-blur-xl sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
              Exclusive to VIT-AP students · Verified campus network
              <Sparkles size={14} className="text-cyan-300" />
            </span>
          </motion.div>

          <motion.h1
            variants={item}
            className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl md:text-7xl"
          >
            Your campus life,
            <br />
            <span className="text-gradient-neon animate-shimmer">
              electric &amp; connected.
            </span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300/90 sm:text-lg"
          >
            One luminous hub for VIT-AP students — share campus moments, join
            real-time study circles, RSVP to club events, recover lost items,
            and message classmates directly.
          </motion.p>

          <motion.div
            variants={item}
            className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
          >
            <button
              type="button"
              onClick={onJoin}
              className="btn-neon group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-semibold sm:w-auto"
            >
              Join Campus Connect
              <ArrowRight
                size={18}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>

            <a
              href="#features"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-4 text-base font-medium text-white backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.09] sm:w-auto"
            >
              Explore Features
            </a>
          </motion.div>

          <motion.div
            variants={item}
            className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400 sm:text-sm"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-400" />
              @vitapstudent.ac.in OTP verified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={15} className="text-cyan-400" />
              Realtime chat &amp; presence
            </span>
            <button
              type="button"
              onClick={onLogin}
              className="text-slate-300 underline decoration-white/25 underline-offset-4 transition hover:text-cyan-300 hover:decoration-cyan-300"
            >
              Already a member? Log in
            </button>
          </motion.div>
        </motion.div>

        {/* Glassmorphic Bento Product Preview */}
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-14 max-w-5xl"
        >
          {/* Halo behind preview */}
          <div className="pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-[36px] bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 blur-3xl" />

          <div className="glass-panel relative overflow-hidden rounded-[28px] border-white/15 p-4 sm:p-6">
            {/* Fake window chrome */}
            <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="font-mono ml-3 hidden text-[11px] text-slate-400 sm:inline">
                  campus-connect.vitap / dashboard
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Live Campus Sync
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300">
                  <Bell size={14} />
                </div>
              </div>
            </div>

            {/* Bento preview grid */}
            <div className="grid gap-4 md:grid-cols-12">
              {/* Feed card */}
              <div className="rounded-2xl border border-white/[0.09] bg-white/[0.035] p-5 md:col-span-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-xs font-bold text-slate-950">
                      AR
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Campus Feed
                      </p>
                      <p className="text-xs text-slate-400">
                        Ananya · CSE Year 3 · Just now
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-cyan-400/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    Highlight
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-200">
                  Hackathon team demo night starts at 6 PM in AB-1 Auditorium!
                  Drop by to check out 18 student builds and grab free pizza.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-white/[0.07] pt-3.5 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-rose-300">
                    <Heart size={14} className="fill-rose-400 text-rose-400" />
                    48 likes
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-cyan-300">
                    <MessageCircle size={14} />
                    12 comments
                  </span>
                  <span className="ml-auto font-mono text-[11px] text-slate-500">
                    #VITAPBuilds
                  </span>
                </div>
              </div>

              {/* Study Circle card */}
              <div className="flex flex-col justify-between rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.14] to-fuchsia-500/[0.05] p-5 md:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200">
                      <BookOpen size={14} className="text-violet-300" />
                      Study Circles
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white">
                      <Users size={11} /> 14/20
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-lg font-semibold text-white">
                    DSA Placement Prep
                  </h3>
                  <div className="mt-3 space-y-2">
                    <div className="w-fit max-w-[90%] rounded-xl rounded-bl-sm bg-white/10 px-3 py-2 text-xs text-slate-100">
                      Anyone up for graphs &amp; DP revision at 8?
                    </div>
                    <div className="ml-auto w-fit max-w-[90%] rounded-xl rounded-br-sm bg-violet-500/80 px-3 py-2 text-xs text-white">
                      Count me in! Sharing notes now.
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-violet-200/80">
                  <span>🔥 4</span>
                  <span>👍 7</span>
                  <span className="ml-auto">Seen by 11</span>
                </div>
              </div>

              {/* Event card */}
              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4 md:col-span-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/15 text-fuchsia-300">
                  <CalendarDays size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-white">
                      Cloud &amp; AI Workshop
                    </p>
                    <span className="shrink-0 rounded-full bg-fuchsia-400/15 px-2 py-0.5 text-[10px] font-medium text-fuchsia-200">
                      Workshop
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <MapPin size={12} className="text-fuchsia-300" />
                    CB Seminar Hall · Sat, 10:30 AM
                  </p>
                </div>
              </div>

              {/* Lost & Found card */}
              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4 md:col-span-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/15 text-amber-300">
                  <Search size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-white">
                      Found: AirPods Case
                    </p>
                    <span className="shrink-0 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      FOUND
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <MapPin size={12} className="text-amber-300" />
                    Central Library 2nd Floor · 20m ago
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
