#!/usr/bin/env node
// Verify every track in src/data/tracks.json against YouTube's oEmbed endpoint and prune dead ones.
// 200 → keep. 401 (embedding disabled) / 404 (gone) / 400 / 403 → drop.
// Anything else (429, 5xx, network) is retried, then KEPT with a warning so a flaky network never empties the library.
// Usage: node scripts/verify-tracks.mjs [--dry] [--concurrency 6]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(root, 'src/data/tracks.json')
const args = process.argv.slice(2)
const dry = args.includes('--dry')
const ci = args.indexOf('--concurrency')
const concurrency = ci !== -1 ? Number(args[ci + 1]) || 6 : 6
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function check(id) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (track-verifier)' }, signal: AbortSignal.timeout(15000) })
      if (res.status === 200) return { status: 200, ok: true }
      if ([400, 401, 403, 404].includes(res.status)) return { status: res.status, ok: false }
      await sleep(1500 * (attempt + 1)) // 429 / 5xx: back off
    } catch {
      await sleep(1000 * (attempt + 1))
    }
  }
  return { status: 0, ok: null }
}

const tracks = JSON.parse(readFileSync(file, 'utf8'))
const results = new Map()
let cursor = 0
async function worker() {
  while (cursor < tracks.length) {
    const t = tracks[cursor++]
    results.set(t.id, await check(t.id))
    if (results.size % 50 === 0) console.log(`  …${results.size}/${tracks.length}`)
    await sleep(60)
  }
}
console.log(`verifying ${tracks.length} tracks (concurrency ${concurrency})…`)
await Promise.all(Array.from({ length: concurrency }, worker))

const dropped = tracks.filter((t) => results.get(t.id)?.ok === false)
const unknown = tracks.filter((t) => results.get(t.id)?.ok === null)
const kept = tracks.filter((t) => results.get(t.id)?.ok !== false)
for (const t of dropped) console.log(`  DROP ${results.get(t.id).status} ${t.id} ${t.title}`)
for (const t of unknown) console.log(`  WARN could not verify (kept): ${t.id} ${t.title}`)
console.log(`ok ${kept.length - unknown.length} · dropped ${dropped.length} · unverified ${unknown.length}`)
if (!dry && dropped.length) {
  writeFileSync(file, JSON.stringify(kept, null, 1) + '\n')
  console.log(`pruned → ${file}`)
}
if (unknown.length) process.exitCode = 2
