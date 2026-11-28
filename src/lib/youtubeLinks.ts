/**
 * Links that hand playback over to YouTube / YouTube Music.
 * On iPhone, youtube.com links open the YouTube app (universal links) when it is installed,
 * where YouTube Premium background play and lock-screen controls work reliably.
 */

/** YouTube's anonymous-playlist endpoint accepts at most 50 ids. */
export const WATCH_VIDEOS_MAX = 50

/**
 * Order the queue for handoff: the current track first, then the tracks after it,
 * then (wrapping around) the ones before it. De-duplicated, capped at 50.
 */
export function handoffOrder(queue: string[], index = 0): string[] {
  if (!queue.length) return []
  const i = Math.min(Math.max(0, index), queue.length - 1)
  const ordered = [...queue.slice(i), ...queue.slice(0, i)]
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of ordered) {
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length >= WATCH_VIDEOS_MAX) break
  }
  return out
}

/** https://www.youtube.com/watch_videos?video_ids=A,B,C → 303 to a temporary "Untitled list". */
export function watchVideosUrl(queue: string[], index = 0): string {
  const ids = handoffOrder(queue, index)
  return `https://www.youtube.com/watch_videos?video_ids=${ids.join(',')}`
}

/** A single video, optionally starting at a position (seconds). */
export function watchUrl(id: string, startSeconds = 0): string {
  const t = Math.floor(startSeconds)
  return `https://www.youtube.com/watch?v=${id}${t > 5 ? `&t=${t}s` : ''}`
}

export function musicUrl(id: string): string {
  return `https://music.youtube.com/watch?v=${id}`
}
