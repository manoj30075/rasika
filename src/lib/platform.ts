/** Platform sniffing used only to decide which guidance to show — never to gate core playback. */

/** iPhone / iPod / iPad, including iPadOS 13+ which reports a desktop Mac user agent. */
export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/iPad|iPhone|iPod/.test(ua)) return true
  // iPadOS "Request Desktop Website" (default on iPad): Macintosh UA + a touch screen.
  return /Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1
}

/** Running as an installed home-screen web app (iOS `navigator.standalone` or display-mode). */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  if (nav.standalone) return true
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches
  } catch {
    return false
  }
}
