import { ArrowRight, BookOpen, CalendarDays, MessageCircle, Search } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Hero({ onJoin, onLogin }) {
  return (
    <section className="px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 md:px-10">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="font-mono cc-accent-text text-xs font-semibold uppercase tracking-[0.18em]">
            VIT-AP Student Community
          </p>

          <h1 className="font-display cc-text mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Everything happening on campus, in one clear space.
          </h1>

          <p className="cc-text-secondary mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
            Share updates on the campus feed, collaborate in study circles, RSVP
            to club events, recover lost items, and message classmates directly.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onJoin}
              className="cc-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold sm:w-auto sm:text-base"
            >
              Create Student Account
              <ArrowRight size={17} />
            </button>

            <a
              href="#features"
              className="cc-btn-secondary inline-flex w-full items-center justify-center rounded-xl px-6 py-3.5 text-sm font-medium sm:w-auto sm:text-base"
            >
              Explore Features
            </a>
          </div>

          <p className="cc-text-muted mt-5 text-xs sm:text-sm">
            Verified exclusively for <span className="font-mono">@vitapstudent.ac.in</span> accounts ·{' '}
            <button
              type="button"
              onClick={onLogin}
              className="cc-accent-text font-medium underline underline-offset-4 hover:opacity-80"
            >
              Log in
            </button>
          </p>
        </motion.div>

        {/* Clean Glass Bento Overview Cards */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: MessageCircle,
              label: 'Campus Feed',
              title: 'Posts & discussions',
              desc: 'Share photos, videos, and campus announcements with comments.',
            },
            {
              icon: BookOpen,
              label: 'Study Circles',
              title: 'Live subject groups',
              desc: 'Collaborate on coursework and placement prep in group chats.',
            },
            {
              icon: CalendarDays,
              label: 'Events & Clubs',
              title: 'Campus calendar',
              desc: 'Discover student workshops, cultural nights, and RSVP fast.',
            },
            {
              icon: Search,
              label: 'Lost & Found',
              title: 'Item recovery',
              desc: 'Report misplaced belongings with location tags and photos.',
            },
          ].map((card) => {
            const Icon = card.icon

            return (
              <div
                key={card.label}
                className="cc-glass cc-card-hover rounded-2xl p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono cc-text-muted text-[11px] uppercase tracking-wider">
                    {card.label}
                  </span>
                  <div className="cc-muted-bg cc-text flex h-9 w-9 items-center justify-center rounded-xl">
                    <Icon size={17} />
                  </div>
                </div>
                <h2 className="font-display cc-text mt-4 text-base font-semibold">
                  {card.title}
                </h2>
                <p className="cc-text-secondary mt-1.5 text-sm leading-relaxed">
                  {card.desc}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
