#!/usr/bin/env node
// Merge curated track lists (scripts/curation/*.json) into src/data/tracks.json.
// - de-duplicates by YouTube id (merging artist ids / journey tags)
// - remaps artist / raga / composer ids onto the ids used by src/data/data.json (fuzzy name match)
// Run: node scripts/merge-tracks.mjs   (then: node scripts/verify-tracks.mjs)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const curDir = join(root, 'scripts/curation')
const dataPath = join(root, 'src/data/data.json')
const outPath = join(root, 'src/data/tracks.json')

const fold = (s) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ow|ou/g, 'au')
    .replace(/w/g, 'v')
    .replace(/sh/g, 's')
    .replace(/([tdkgbcpj])h/g, '$1')
    .replace(/z/g, 's')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
    .replace(/(am|a|ai|i)$/g, '')

const data = existsSync(dataPath) ? JSON.parse(readFileSync(dataPath, 'utf8')) : {}
const mkIndex = (items) => {
  const m = new Map()
  for (const it of items ?? []) {
    if (!it?.id) continue
    m.set(it.id, it.id)
    m.set(fold(it.id), it.id)
    if (it.name) m.set(fold(it.name), it.id)
  }
  return m
}
const artistIdx = mkIndex(data.artists)
const ragaIdx = mkIndex(data.ragas)
const composerIdx = mkIndex(data.composers)

// curated id → data.json id, where simple folding is not enough
const ARTIST_ALIASES = {
  't-brinda': ['t-brinda-t-muktha', 't-brinda-and-t-muktha', 'brinda-muktha', 't-brinda'],
  'tn-rajaratnam-pillai': ['tn-rajarathnam-pillai', 't-n-rajarathnam-pillai', 'rajaratnam-pillai'],
  'voleti-venkateswarlu': ['voleti-venkatesvarulu', 'voleti'],
  'kunnakudi-balamuralikrishna': ['kunnakudi-m-balamuralikrishna'],
  's-ramanathan': ['dr-s-ramanathan', 's-ramanathan'],
  'tr-mahalingam': ['t-r-mahalingam', 'tr-mahalingam-mali', 'mali'],
  'mysore-brothers': ['mysore-manjunath-nagaraj', 'mysore-nagaraj-manjunath', 'mysore-manjunath-and-nagaraj', 'mysore-nagaraj-and-manjunath', 'mysore-m-nagaraj-and-mysore-m-manjunath', 'mysore-manjunath'],
  'lalgudi-gjr-krishnan-vijayalakshmi': ['lalgudi-gjr-krishnan-and-vijayalakshmi', 'lalgudi-gjr-krishnan-lalgudi-vijayalakshmi', 'lalgudi-gjr-krishnan', 'lalgudi-g-j-r-krishnan-and-lalgudi-vijayalakshmi'],
  'n-ravikiran': ['chitravina-n-ravikiran', 'chitravina-ravikiran', 'ravikiran'],
  'p-unnikrishnan': ['unnikrishnan', 'p-unnikrishnan'],
  's-sowmya': ['sowmya', 's-sowmya'],
  'akkarai-subbulakshmi': ['akkarai-subhalakshmi', 'akkarai-s-subhalakshmi'],
  'm-balamuralikrishna': ['balamuralikrishna', 'm-balamuralikrishna', 'mangalampalli-balamuralikrishna'],
  'vikku-vinayakram': ['th-vinayakram', 't-h-vinayakram', 'vikku-vinayakram'],
  'umayalpuram-sivaraman': ['umayalpuram-k-sivaraman'],
  'karaikudi-mani': ['karaikudi-r-mani', 'guru-karaikudi-mani'],
  'ranjani-gayatri': ['ranjani-and-gayatri', 'ranjani-gayatri'],
  'ms-subbulakshmi': ['m-s-subbulakshmi'],
  'gn-balasubramaniam': ['g-n-balasubramaniam', 'gnb'],
  'ml-vasanthakumari': ['m-l-vasanthakumari'],
  'dk-pattammal': ['d-k-pattammal'],
  'md-ramanathan': ['m-d-ramanathan'],
  'kv-narayanaswamy': ['k-v-narayanaswamy'],
  'tn-krishnan': ['t-n-krishnan'],
  'tm-krishna': ['t-m-krishna'],
  'u-srinivas': ['mandolin-u-srinivas', 'u-shrinivas', 'mandolin-srinivas'],
  'tv-gopalakrishnan': ['t-v-gopalakrishnan'],
  'ariyakudi-ramanuja-iyengar': ['ariyakudi'],
  'semmangudi-srinivasa-iyer': ['semmangudi'],
}
const COMPOSER_ALIASES = {
  'pacchimiriam-adiyappa': ['pachimiriam-adiyappa'],
  'veena-kuppaiyer': ['veena-kuppayyar', 'veena-kuppier'],
  gnb: ['gn-balasubramaniam', 'g-n-balasubramaniam'],
  'subramania-bharati': ['subramania-bharathi', 'subramanya-bharati', 'subramaniya-bharathiyar', 'bharatiyar', 'subramania-bharatiyar'],
  'swati-tirunal': ['swathi-thirunal', 'swati-tirunal-rama-varma'],
  'oothukadu-venkata-kavi': ['oottukkadu-venkata-kavi', 'uthukkadu-venkata-kavi', 'oothukkadu-venkata-kavi'],
  'bhadrachala-ramadasu': ['bhadrachala-ramadas', 'ramadasu'],
  'patnam-subramania-iyer': ['patnam-subramanya-iyer'],
  'muthiah-bhagavathar': ['harikesanallur-muthiah-bhagavatar', 'muthiah-bhagavatar'],
  'gopalakrishna-bharati': ['gopalakrishna-bharathi'],
  'mysore-vasudevachar': ['mysore-vasudevacharya', 'mysore-vasudevachar'],
}
const RAGA_ALIASES = { nattai: 'nata', kaanada: 'kanada', thodi: 'todi', sankarabharanam: 'shankarabharanam', kamboji: 'kambhoji', reethigowla: 'reetigowla', hamsadhvani: 'hamsadhwani', subhapantuvarali: 'shubhapantuvarali', suddhadhanyasi: 'shuddhadhanyasi', dwijavanthi: 'dwijavanti', vagadeeshwari: 'vagadheeswari', brindavani: 'brindavanasaranga' }

const unresolved = { artist: new Map(), raga: new Map(), composer: new Map() }
const bump = (m, k) => m.set(k, (m.get(k) ?? 0) + 1)

function resolve(id, idx, aliases, kind) {
  if (!id) return null
  if (!idx.size) return id // no research data yet: keep curated ids
  const direct = idx.get(id) ?? idx.get(fold(id))
  if (direct) return direct
  for (const alt of aliases?.[id] ?? []) {
    const hit = idx.get(alt) ?? idx.get(fold(alt))
    if (hit) return hit
  }
  bump(unresolved[kind], id)
  return id
}

const files = readdirSync(curDir).filter((f) => f.endsWith('.json')).sort()
const byId = new Map()
let seen = 0
for (const f of files) {
  let list
  try {
    list = JSON.parse(readFileSync(join(curDir, f), 'utf8'))
  } catch (e) {
    console.error(`! skipping ${f}: ${e.message}`)
    continue
  }
  if (!Array.isArray(list)) continue
  for (const t of list) {
    if (!t || typeof t.id !== 'string' || !/^[\w-]{11}$/.test(t.id)) continue
    seen++
    const artist_ids = [...new Set((t.artist_ids ?? []).map((a) => resolve(a, artistIdx, ARTIST_ALIASES, 'artist')).filter(Boolean))]
    let raga = t.raga_id ? String(t.raga_id).toLowerCase() : null
    if (raga && RAGA_ALIASES[raga]) raga = RAGA_ALIASES[raga]
    const rec = {
      id: t.id,
      title: String(t.title ?? t.yt_title ?? 'Untitled').trim(),
      artist_ids,
      raga_id: raga === 'ragamalika' ? 'ragamalika' : resolve(raga, ragaIdx, null, 'raga'),
      composer_id: resolve(t.composer_id ?? null, composerIdx, COMPOSER_ALIASES, 'composer'),
      tala: t.tala ?? null,
      type: (t.type ?? 'kriti') === 'thillana' ? 'tillana' : (t.type ?? 'kriti'),
      channel: t.channel ?? null,
      duration: typeof t.duration === 'number' ? Math.round(t.duration) : Number(t.duration) > 0 ? Math.round(Number(t.duration)) : null,
      ...(t.journey?.length ? { journey: t.journey } : {}),
    }
    const prev = byId.get(t.id)
    if (!prev) byId.set(t.id, rec)
    else {
      prev.artist_ids = [...new Set([...prev.artist_ids, ...rec.artist_ids])]
      prev.raga_id ??= rec.raga_id
      prev.composer_id ??= rec.composer_id
      prev.tala ??= rec.tala
      prev.duration ??= rec.duration
      if (rec.journey) prev.journey = [...new Set([...(prev.journey ?? []), ...rec.journey])]
    }
  }
}

const out = [...byId.values()]
writeFileSync(outPath, JSON.stringify(out, null, 1) + '\n')
console.log(`merged ${files.length} files: ${seen} entries → ${out.length} unique tracks → ${outPath}`)
for (const kind of ['artist', 'composer', 'raga']) {
  const m = unresolved[kind]
  if (m.size && (kind !== 'raga')) console.log(`  ${kind} ids not in data.json:`, [...m.entries()].map(([k, n]) => `${k}(${n})`).join(', '))
  if (m.size && kind === 'raga') console.log(`  ragas without a page (${m.size}):`, [...m.keys()].join(', '))
}
