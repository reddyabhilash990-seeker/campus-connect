import { Eye, GraduationCap, ShieldCheck, Target, Zap } from 'lucide-react'

const highlights = [
  {
    icon: ShieldCheck,
    label: 'Verified Access',
    value: '@vitapstudent.ac.in',
  },
  {
    icon: Zap,
    label: 'Realtime Sync',
    value: 'Live chat & notifications',
  },
  {
    icon: GraduationCap,
    label: 'Campus Wide',
    value: 'All batches & departments',
  },
]

export default function About() {
  return (
    <section id="about" className="cc-border border-t px-4 py-16 sm:px-6 sm:py-24 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-mono cc-accent-text text-xs font-semibold uppercase tracking-[0.18em]">
              About
            </p>

            <h2 className="font-display cc-text mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
              One trusted hub for VIT-AP students.
            </h2>

            <p className="cc-text-secondary mt-4 text-sm leading-relaxed sm:text-base">
              Campus Connect brings together campus announcements, club events,
              study groups, and lost-and-found reports in a single organized
              space.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {highlights.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.label}
                    className="cc-glass flex items-center gap-3.5 rounded-2xl px-4 py-3.5"
                  >
                    <div className="cc-muted-bg cc-text flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                      <Icon size={17} />
                    </div>
                    <div>
                      <p className="font-mono cc-text-muted text-[10px] uppercase tracking-wider">
                        {item.label}
                      </p>
                      <p className="cc-text text-sm font-semibold">
                        {item.value}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="cc-glass rounded-2xl p-6">
              <div className="cc-muted-bg cc-text flex h-11 w-11 items-center justify-center rounded-xl">
                <Target size={20} />
              </div>

              <h3 className="font-display cc-text mt-5 text-xl font-semibold">
                Our Mission
              </h3>

              <p className="cc-text-secondary mt-2 text-sm leading-relaxed">
                Make collaboration, knowledge sharing, and everyday student
                communication effortless across every block and department.
              </p>
            </div>

            <div className="cc-glass rounded-2xl p-6">
              <div className="cc-muted-bg cc-text flex h-11 w-11 items-center justify-center rounded-xl">
                <Eye size={20} />
              </div>

              <h3 className="font-display cc-text mt-5 text-xl font-semibold">
                Our Vision
              </h3>

              <p className="cc-text-secondary mt-2 text-sm leading-relaxed">
                A connected university where no club event goes missed, study
                partners are easy to find, and everyone feels part of the campus.
              </p>
            </div>

            <div className="cc-glass-strong flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:col-span-2 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="cc-muted-bg cc-text flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3 className="font-display cc-text text-lg font-semibold">
                    Built exclusively for VIT-AP
                  </h3>
                  <p className="cc-text-secondary mt-1 text-sm">
                    Every account is OTP-verified with a student email so the
                    space stays relevant and student-owned.
                  </p>
                </div>
              </div>

              <span className="font-mono cc-muted-bg cc-text-secondary shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium">
                VIT-AP · 2026
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
