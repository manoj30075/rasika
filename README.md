# Rasika — a listening room for Carnatic music

**Live:** https://manoj30075.github.io/rasika/

Rasika is a mobile-first web app for exploring and *listening* to Carnatic (South Indian classical) music: artists, ragas, composers, talas, the shape of a concert, and a guided listening journey — with a persistent player that keeps the music going while you browse.

## Features

- **Persistent player** — one YouTube IFrame player mounted at the app root (never unmounted on navigation), a glassy mini-player, and a full-screen *Now Playing* sheet with video, seek, shuffle, repeat, and a drag-to-reorder queue (play next / add to queue / remove). Queue, position, history and likes persist in `localStorage`. Media Session metadata and actions are set for lock-screen controls where the browser allows it.
- **Listening with the screen off** — *Play in YouTube* hands the queue (current track first, max 50) to YouTube via `watch_videos`, which on iPhone opens the YouTube app where Premium background play works; also *Open in YouTube Music*, *open at current position* and *copy queue link*. An opt-in, experimental **Background play** mode (Settings / Now Playing) adds an iOS coach-mark for the fullscreen → Picture-in-Picture → lock-screen trick and a near-silent audio keepalive with Media Session controls. See *Settings → Listening with the screen off*; `scripts/bgplay-test.mjs` tests it.
- **Artists** — filter by era and by vocal / melodic instrument / percussion; each profile has a bio, lineage, style notes, honours, signature pieces, a "Start here" pointer and a playable track list.
- **Ragas** — search and filter by type and mood; each raga shows its arohanam / avarohanam as swara chips, with a WebAudio scale player (just-intonation, adjustable Sa) and a tanpura drone.
- **Melakarta wheel** — all 72 parent scales in 12 chakras, generated from the rules (2 Ma × 6 Ri-Ga × 6 Dha-Ni), each one playable.
- **Composers** — the Trinity and the composers before and after them, with works and recordings.
- **Learn** — an animated tala counter (Adi, Rupakam, Misra Chapu, Khanda Chapu) with claps, waves, finger counts and an optional click; the kutcheri arc; instruments; a searchable glossary.
- **Listening Journey** — a guided multi-step path with saved progress; each step plays as a queue.
- **December Season** — a guide to Chennai's Margazhi music festival.
- **Search everything** — `⌘K` / `Ctrl K` / `/` opens a command palette across artists, ragas, composers, recordings, glossary and melakartas.
- **PWA** — installable ("Add to Home Screen"), offline app shell, dark and light themes.

## Stack

Vite · React · TypeScript · Tailwind CSS v4 · motion · react-router (HashRouter) · zustand · lucide-react · vite-plugin-pwa · self-hosted Fraunces + Inter via `@fontsource`.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173/rasika/
npm run build      # type-checks, then builds into ./site
npm run preview
```

## Data

| File | What |
| --- | --- |
| `src/data/data.json` | Researched content: artists, ragas, composers, talas, concepts, concert parts, journey, season. Every entry carries its source URLs. |
| `src/data/tracks.json` | Curated YouTube recordings: `{ id, title, artist_ids[], raga_id, composer_id, tala, type, channel, duration }`. |
| `scripts/curation/*.json` | The raw curated lists that are merged into `tracks.json`. |

```bash
npm run merge-tracks    # scripts/curation/*.json → src/data/tracks.json (dedupes, maps ids onto data.json)
npm run verify-tracks   # checks every id against YouTube oEmbed and prunes dead / non-embeddable videos
```

Every track id was found with `yt-dlp` search and verified with YouTube's oEmbed endpoint (HTTP 200 = exists and is embeddable). Videos can still disappear or have embedding switched off later; re-run `npm run verify-tracks` now and then. The player also skips a recording automatically if YouTube refuses to play it.

Other scripts: `scripts/make-icons.mjs` (PWA icons), `scripts/shots.mjs` (Playwright screenshots of every route), `scripts/e2e.mjs` (player smoke test).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes `./site` to GitHub Pages. The Vite `base` is `/rasika/`.

## Notes and limitations

- Audio and video are streamed from YouTube through its official embedded player; nothing is downloaded or re-hosted. Recordings belong to their respective owners.
- Mobile browsers pause embedded YouTube playback when the screen locks or the tab goes to the background; lock-screen controls therefore work only where the browser permits it.
- "Listen on Spotify / Apple Music" links are name searches, not verified artist profiles.
- Raga, composer and tala tags on recordings were assigned from video titles and standard repertoire knowledge; a few may be wrong.
- The scale player uses plain just-intonation pitches. Real ragas live in their gamakas, which no scale can show.
- **Visit counts.** The live site records anonymous page views (path, referrer host, campaign tags, a random session id in `sessionStorage`) so we can see traffic from X and how many people reach the Khamas app page. No cookies and no personal details. Browsers that send Do Not Track are skipped. A short note lives under Settings.
- **Khamas.** A "Get the Khamas app" link and a "Subscribe" button appear in the desktop sidebar, the mobile More sheet, and the footer. Both open the Khamas early-access form (`khamas.app/join/`), tagged `r=rasika` or `r=rasika-subscribe`. A quieter "What's in the app" link opens the in-site app page. The footer also has a small YouTube link.
