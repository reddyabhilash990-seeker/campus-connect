import { useEffect, useState } from 'react'
import { GraduationCap, Menu, X, ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
  { label: 'Community', href: '#community' },
]

export default function Navbar({ onLogin, onJoin }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 24)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        className={`mx-auto max-w-6xl rounded-2xl transition-all duration-300 ${
          scrolled || menuOpen
            ? 'glass-panel border-white/15 bg-[#070913]/80 shadow-[0_16px_50px_rgba(0,0,0,0.5)]'
            : 'border border-white/[0.07] bg-[#070913]/45 backdrop-blur-xl'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand */}
          <a
            href="#"
            className="group flex items-center gap-3 focus-visible:outline-none"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[1px] shadow-[0_0_24px_rgba(139,92,246,0.45)] transition-transform duration-300 group-hover:scale-105">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#070913]/90">
                <GraduationCap size={20} className="text-cyan-300" />
              </div>
            </div>

            <div className="leading-none">
              <span className="font-display block text-lg font-bold tracking-tight text-white">
                Campus<span className="text-gradient-neon">Connect</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                VIT-AP
              </span>
            </div>
          </a>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 sm:flex">
            <button
              type="button"
              onClick={onLogin}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/[0.07] hover:text-white"
            >
              Log in
            </button>

            <button
              type="button"
              onClick={onJoin}
              className="btn-neon inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Join Campus
              <ArrowUpRight size={15} />
            </button>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10 sm:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden border-t border-white/10 sm:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}

                <div className="mt-3 flex flex-col gap-2.5 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu()
                      onLogin?.()
                    }}
                    className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/[0.09]"
                  >
                    Log in
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      closeMenu()
                      onJoin?.()
                    }}
                    className="btn-neon w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    Join Campus
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  )
}
