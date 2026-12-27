import { useState } from 'react'
import { GraduationCap, Menu, Moon, Sun, X } from 'lucide-react'
import { getCurrentTheme, toggleAppTheme } from '../lib/theme'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
  { label: 'Community', href: '#community' },
]

export default function Navbar({ onLogin, onJoin }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setTheme] = useState(getCurrentTheme)

  function closeMenu() {
    setMenuOpen(false)
  }

  function handleThemeToggle() {
    setTheme(toggleAppTheme())
  }

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4">
      <nav className="cc-glass-strong mx-auto max-w-6xl rounded-2xl">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand */}
          <a href="#" className="flex items-center gap-2.5">
            <div className="cc-btn-primary flex h-9 w-9 items-center justify-center rounded-xl">
              <GraduationCap size={18} />
            </div>
            <div className="leading-none">
              <span className="font-display cc-text block text-base font-bold tracking-tight sm:text-lg">
                Campus Connect
              </span>
              <span className="font-mono cc-text-muted text-[10px] uppercase tracking-[0.18em]">
                VIT-AP
              </span>
            </div>
          </a>

          {/* Desktop links */}
          <div className="hidden items-center gap-6 text-sm font-medium md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="cc-text-secondary transition hover:opacity-75"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleThemeToggle}
              className="cc-btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={onLogin}
                className="cc-text-secondary cc-hover-bg rounded-xl px-3.5 py-2 text-sm font-medium transition"
              >
                Log in
              </button>

              <button
                type="button"
                onClick={onJoin}
                className="cc-btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Join Campus
              </button>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="cc-btn-secondary flex h-9 w-9 items-center justify-center rounded-xl sm:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="cc-border border-t px-4 py-4 sm:hidden">
            <div className="space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="cc-text-secondary cc-hover-bg block rounded-xl px-3 py-2.5 text-sm font-medium"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="cc-border mt-3 flex flex-col gap-2 border-t pt-3">
              <button
                type="button"
                onClick={() => {
                  closeMenu()
                  onLogin?.()
                }}
                className="cc-btn-secondary w-full rounded-xl px-4 py-2.5 text-sm font-medium"
              >
                Log in
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenu()
                  onJoin?.()
                }}
                className="cc-btn-primary w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                Join Campus
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
