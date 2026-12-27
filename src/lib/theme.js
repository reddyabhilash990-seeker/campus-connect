export function getCurrentTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyTheme(theme) {
  const isDark = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark)
  localStorage.setItem('cc_theme', isDark ? 'dark' : 'light')
  return isDark ? 'dark' : 'light'
}

export function toggleAppTheme() {
  return applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark')
}
