import { GraduationCap } from 'lucide-react'

export default function Footer({ onLogin, onJoin }) {
  return (
    <footer className="cc-border cc-subtle border-t px-4 py-12 sm:px-6 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <a href="#" className="inline-flex items-center gap-2.5">
              <div className="cc-btn-primary flex h-9 w-9 items-center justify-center rounded-xl">
                <GraduationCap size={18} />
              </div>
              <span className="font-display cc-text text-lg font-bold">
                Campus Connect
              </span>
            </a>

            <p className="cc-text-secondary mt-3 max-w-sm text-sm leading-relaxed">
              A verified student community platform built for VIT-AP students to
              share updates, collaborate, and navigate campus life.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-mono cc-text-muted text-xs uppercase tracking-[0.18em]">
              Explore
            </h3>
            <ul className="cc-text-secondary mt-3 space-y-2 text-sm">
              <li>
                <a href="#features" className="transition hover:opacity-75">
                  Features
                </a>
              </li>
              <li>
                <a href="#about" className="transition hover:opacity-75">
                  About
                </a>
              </li>
              <li>
                <a href="#community" className="transition hover:opacity-75">
                  Community
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-mono cc-text-muted text-xs uppercase tracking-[0.18em]">
              Get Started
            </h3>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onJoin}
                className="cc-btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="cc-btn-secondary rounded-xl px-4 py-2 text-sm font-medium"
              >
                Log in
              </button>
            </div>
            <p className="font-mono cc-text-muted mt-3 text-[11px]">
              Requires @vitapstudent.ac.in email verification
            </p>
          </div>
        </div>

        <div className="cc-border cc-text-muted mt-10 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs sm:flex-row">
          <p>© 2026 Campus Connect. Built for VIT-AP students.</p>
          <p className="font-mono">VIT-AP Student Community</p>
        </div>
      </div>
    </footer>
  )
}
