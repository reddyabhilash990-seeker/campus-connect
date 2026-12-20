import { GraduationCap } from 'lucide-react'

export default function Footer({ onLogin, onJoin }) {
  return (
    <footer className="relative border-t border-white/[0.08] bg-[#04050a] px-6 py-14 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <a href="#" className="inline-flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px]">
                <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#06070f]">
                  <GraduationCap size={20} className="text-cyan-300" />
                </div>
              </div>
              <span className="font-display text-xl font-bold text-white">
                Campus<span className="text-gradient-neon">Connect</span>
              </span>
            </a>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              A verified student community platform built exclusively for VIT-AP
              students to share updates, collaborate, and navigate campus life.
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <a href="#features" className="transition hover:text-cyan-300">
                  Features
                </a>
              </li>
              <li>
                <a href="#about" className="transition hover:text-cyan-300">
                  About Us
                </a>
              </li>
              <li>
                <a href="#community" className="transition hover:text-cyan-300">
                  Community
                </a>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="md:col-span-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">
              Get Started
            </h3>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onJoin}
                className="btn-neon rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.09] hover:text-white"
              >
                Log in
              </button>
            </div>
            <p className="font-mono mt-4 text-xs text-slate-500">
              Requires @vitapstudent.ac.in email verification
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© 2026 Campus Connect. Built for VIT-AP students.</p>
          <p className="font-mono">Powered by React · Vite · Supabase</p>
        </div>
      </div>
    </footer>
  )
}
