import { create } from 'zustand'

interface UIState {
  paletteOpen: boolean
  menu: { trackId: string; x: number; y: number } | null
  toast: { id: number; text: string } | null
  setPalette: (v: boolean) => void
  openMenu: (trackId: string, el: HTMLElement) => void
  closeMenu: () => void
  notify: (text: string) => void
}

let toastTimer: number | undefined

export const useUI = create<UIState>((set) => ({
  paletteOpen: false,
  menu: null,
  toast: null,
  setPalette: (v) => set({ paletteOpen: v }),
  openMenu: (trackId, el) => {
    const r = el.getBoundingClientRect()
    set({ menu: { trackId, x: r.right, y: r.bottom } })
  },
  closeMenu: () => set({ menu: null }),
  notify: (text) => {
    const id = Date.now()
    set({ toast: { id, text } })
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2200)
  },
}))
