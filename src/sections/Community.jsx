import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  MessageCircle,
  Users,
} from 'lucide-react'

const communityFeatures = [
  {
    icon: Users,
    title: 'Find Classmates',
    description:
      'Discover peers across departments, clubs, and academic years in one directory.',
    badge: '01',
  },
  {
    icon: MessageCircle,
    title: 'Share Updates',
    description:
      'Post campus moments, project demos, or questions and discuss live.',
    badge: '02',
  },
  {
    icon: BookOpen,
    title: 'Study Together',
    description:
      'Join focused circles for exams, placements, and team projects.',
    badge: '03',
  },
  {
    icon: CalendarDays,
    title: 'Explore Events',
    description:
      'Keep up with workshops, fests, sports, and club launches on campus.',
    badge: '04',
  },
]

export default function Community({ onJoin, onLogin }) {
  return (
    <section id="community" className="cc-border border-t px-4 py-16 sm:px-6 sm:py-24 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono cc-accent-text text-xs font-semibold uppercase tracking-[0.18em]">
            Community
          </p>

          <h2 className="font-display cc-text mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Campus life works better together.
          </h2>

          <p className="cc-text-secondary mt-3 text-sm sm:text-base">
            One campus. Real conversations. Zero noise.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {communityFeatures.map((feature) => {
            const Icon = feature.icon

            return (
              <div
                key={feature.title}
                className="cc-glass cc-card-hover flex flex-col rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="cc-muted-bg cc-text flex h-10 w-10 items-center justify-center rounded-xl">
                    <Icon size={19} />
                  </div>
                  <span className="font-mono cc-text-muted text-xs">
                    {feature.badge}
                  </span>
                </div>

                <h3 className="font-display cc-text mt-5 text-lg font-semibold">
                  {feature.title}
                </h3>

                <p className="cc-text-secondary mt-2 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* Clean Glass CTA Card */}
        <div className="cc-glass-strong mt-14 rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-14">
          <h3 className="font-display cc-text text-2xl font-bold tracking-tight sm:text-4xl">
            Ready to join Campus Connect?
          </h3>

          <p className="cc-text-secondary mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
            Verify your <span className="font-mono cc-text font-medium">@vitapstudent.ac.in</span> email
            with a 6-digit code and jump right in.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onJoin}
              className="cc-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold sm:w-auto sm:text-base"
            >
              Create Account
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={onLogin}
              className="cc-btn-secondary inline-flex w-full items-center justify-center rounded-xl px-6 py-3.5 text-sm font-medium sm:w-auto sm:text-base"
            >
              Log in
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
