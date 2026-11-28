# Track curation brief (Rasika — Carnatic music web app)

Goal: find REAL YouTube videos of Carnatic music performances and write them as JSON. Never invent a video id. Every id must come from yt-dlp output you actually saw, and must pass the oEmbed check.

## How to search
```
export PATH=~/.local/bin:$PATH
yt-dlp --flat-playlist --print "%(id)s | %(title)s | %(channel)s | %(duration)s" "ytsearch8:<query>" 2>/dev/null
```
Run several searches per shell call (a for-loop over queries, `sleep 1` between) to be efficient. Typical queries: "<artist> <kriti name>", "<artist> <raga> ", "<artist> concert", "<artist> ragam tanam pallavi".

## Selection rules
- Title must clearly match BOTH the artist and the piece (or be clearly a concert by that artist). Skip misleading compilations, jukeboxes with 20 artists, film songs, covers by students, reaction/lesson/tutorial videos, karaoke, shorts (<90s), and "tribute" videos by other people.
- Prefer official artist channels and reputable uploaders (e.g. artist's own channel, Saregama Carnatic / Saregama Carnatic Classical, Charsur Digital Workstation, Carnatica, Kosmik Music, Amutham Music, MadRasana, First Edition Arts, Ragamalika TV / Arkay Convention, Music Academy Madras, Shaale, Rajshri Soul, INRECO, Sangeetha, Doordarshan/Prasar Bharati archives, Sruti magazine, Darbar, The Music of India / HMV, SPIC MACAY, Parivadini, Nadabrahmam...). Lesser-known archival uploaders are fine for legends when title is clearly correct.
- Prefer a mix: mostly single pieces (4–40 min), plus 1–2 full concerts per major artist where available. Duration is in seconds in yt-dlp output; drop anything > 4 hours.
- Only tag raga_id / composer_id when you are confident from the title or solid knowledge of the composition (e.g. "Endaro Mahanubhavulu" = sri / tyagaraja / Adi). If unsure, use null. Do not guess.
- No duplicates of the same video id.

## Verification (mandatory)
For every id: `curl -s -o /dev/null -w "%{http_code}" "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json"` — keep only 200. (401/404 = not embeddable/dead → drop.) Do it in a loop with small sleeps; if you see 429, back off and retry later.

## Output
Write a JSON array to the file named in your task (validate with `node -e "JSON.parse(require('fs').readFileSync(FILE,'utf8'))"`). Each item:
```
{"id":"<11-char YouTube id>","title":"<clean human title: piece name, no channel junk>","artist_ids":["..."],"raga_id":"<id or null>","composer_id":"<id or null>","tala":"<Adi|Rupakam|Misra Chapu|Khanda Chapu|... or null>","type":"kriti|varnam|RTP|tillana|padam|javali|viruttam|bhajan|abhang|alapana|tani|thillana|concert|instrumental|other","channel":"<uploader channel>","duration":<seconds or null>,"yt_title":"<original YouTube title>"}
```
For a full concert: type "concert", raga_id null, composer_id null. For ragamalika pieces use raga_id "ragamalika".

## Canonical ids (use EXACTLY these)
Raga ids: shankarabharanam, kalyani, todi, bhairavi, kharaharapriya, kambhoji, mohanam, hamsadhwani, saveri, begada, sahana, anandabhairavi, hindolam, abhogi, madhyamavati, sri, pantuvarali, keeravani, simhendramadhyamam, shanmukhapriya, harikambhoji, varali, nata, gaula, arabhi, charukesi, bilahari, reetigowla, kapi, behag, sindhubhairavi, natakurinji, yadukulakambhoji, mayamalavagowla, kanada, vasantha. Other ragas: lowercase, no spaces (e.g. latangi, purvikalyani, mukhari, dhanyasi, kedaragowla, surutti, khamas, atana, hamsanandi, ranjani, nalinakanthi, bahudari, desh, revati, kuntalavarali, subhapantuvarali, vachaspati, dharmavati, shubhapantuvarali, nattai=nata, ragamalika).

Composer ids: tyagaraja, muthuswami-dikshitar, syama-sastri, purandara-dasa, swati-tirunal, papanasam-sivan, mysore-vasudevachar, patnam-subramania-iyer, muthiah-bhagavathar, gopalakrishna-bharati, annamacharya, oothukadu-venkata-kavi, bhadrachala-ramadasu, subramania-bharati, gnb (G.N. Balasubramaniam), lalgudi-jayaraman, m-balamuralikrishna, arunachala-kavi, ramaswami-sivan (others: kebab-case of common name).

Artist ids:
Legends: ms-subbulakshmi, semmangudi-srinivasa-iyer, gn-balasubramaniam, madurai-mani-iyer, ariyakudi-ramanuja-iyengar, md-ramanathan, ml-vasanthakumari, dk-pattammal, m-balamuralikrishna, lalgudi-jayaraman, tn-krishnan, kv-narayanaswamy, maharajapuram-santhanam, t-brinda (T. Brinda / Brinda–Muktha), palghat-mani-iyer, tn-rajaratnam-pillai, emani-sankara-sastri, tr-mahalingam (flute Mali), voleti-venkateswarlu, s-ramanathan (Dr. S. Ramanathan)
Contemporary vocal: sanjay-subrahmanyan, tm-krishna, bombay-jayashri, sudha-ragunathan, aruna-sairam, abhishek-raghuram, ranjani-gayatri, sikkil-gurucharan, ramakrishnan-murthy, kunnakudi-balamuralikrishna, s-sowmya, vijay-siva, nithyasree-mahadevan, p-unnikrishnan, trichur-brothers, malladi-brothers, amrutha-venkatesh, vignesh-ishwar, bharat-sundar, sandeep-narayan
Instrumentalists: kunnakudi-vaidyanathan (violin), u-srinivas (mandolin), n-ravikiran (chitravina), umayalpuram-sivaraman (mridangam), karaikudi-mani (mridangam), tv-gopalakrishnan, kadri-gopalnath (saxophone), n-ramani (flute), shashank-subramanyam (flute), jayanthi-kumaresh (veena), mysore-brothers (Mysore Nagaraj & Manjunath, violin), vikku-vinayakram (ghatam), lalgudi-gjr-krishnan-vijayalakshmi (violin duo), akkarai-subbulakshmi (violin/vocal)
If an accompanist from this list is clearly named in the title (e.g. Palghat Mani Iyer on mridangam), add their id too.

## Final reply
Reply (under 150 words) with: file written, number of verified tracks, count per artist or per raga, and any artist/raga for which you could not find good material.
