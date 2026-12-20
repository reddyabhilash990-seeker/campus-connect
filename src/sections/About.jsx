import { Eye, GraduationCap, ShieldCheck, Target, Zap } from 'lucide-react'
import { motion } from 'framer-motion'

const highlights = [
  {
    icon: ShieldCheck,
    label: 'Verified Only',
    value: '@vitapstudent.ac.in',
    color: 'text-emerald-300',
  },
  {
    icon: Zap,
    label: 'Live Sync',
    value: 'Supabase Realtime',
    color: 'text-cyan-300',
  },
  {
    icon: GraduationCap,
    label: 'Built For',
    value: 'Every Batch & Dept',
    color: 'text-violet-300',
  },
]

export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden border-t border-white/[0.07] px-6 py-24 md:px-10 md:py-28"
    >
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -left-24 top-1/2 h-[380px] w-[380px] -translate-y-1/2 rounded-full bg-violet-600/15 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-6xl"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Editorial left column */}
          <div className="lg:col-span-5">
            <span className="font-mono inline-block rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs uppercase tracking-[0.2em] text-violet-300">
              About Us
            </span>

            <h2 className="font-display mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              More than an app.
              <br />
              <span className="text-gradient-neon">Your campus pulse.</span>
            </h2>

            <p className="mt-5 text-base leading-relaxed text-slate-300/90">
              Campus Connect replaces scattered group chats, buried club
              posters, and lost-item spam with one fast, student-first space
              exclusively for VIT-AP.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {highlights.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-4 py-3.5 backdrop-blur-xl"
                  >
                    <Icon size={20} className={item.color} />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-white">
                        {item.value}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right glass card stack */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            <div className="glass-panel glass-card-hover rounded-[26px] p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                <Target size={24} />
              </div>

              <h3 className="font-display mt-6 text-2xl font-semibold text-white">
                Our Mission
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
                Bring students together through open collaboration, effortless
                knowledge sharing, and genuine interactions across every block
                and department.
              </p>
            </div>

            <div className="glass-panel glass-card-hover rounded-[26px] p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-400/15 text-fuchsia-300">
                <Eye size={24} />
              </div>

              <h3 className="font-display mt-6 text-2xl font-semibold text-white">
                Our Vision
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
                A connected university where no event goes missed, no study
                question goes unanswered, and every student feels part of the
                community from day one.
              </p>
            </div>

            {/* Campus banner */}
            <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-cyan-500/40 via-violet-500/40 to-fuchsia-500/40 p-[1px] sm:col-span-2">
              <div className="relative flex flex-col items-start justify-between gap-5 rounded-[25px] bg-[#090c18]/92 px-7 py-8 backdrop-blur-2xl sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-200 ring-1 ring-white/15">
                    <GraduationCap size={27} />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-white">
                      Built exclusively for VIT-AP Students
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-300/85">
                      Every account is email-verified with OTP so your campus
                      space stays trusted, relevant, and student-owned.
                    </p>
                  </div>
                </div>

                <span className="font-mono shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs text-cyan-200">
                  VIT-AP · 2026
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
