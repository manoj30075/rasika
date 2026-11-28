// Generates PWA icons from an inline SVG. Run: node scripts/make-icons.mjs
import sharp from 'sharp'
const petals = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a})" d="M0 0C7-9 7-18 0-24C-7-18-7-9 0 0Z"/>`).join('')
const svg = (scale, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d59a"/><stop offset=".5" stop-color="#e3b563"/><stop offset="1" stop-color="#f2913d"/></linearGradient><radialGradient id="b" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#2a1f5c"/><stop offset="1" stop-color="#0f0c1f"/></radialGradient></defs><rect width="64" height="64" rx="${radius}" fill="url(#b)"/><g transform="translate(32 32) scale(${scale})"><g fill="none" stroke="url(#g)" stroke-width="2.2">${petals}</g><circle r="3.4" fill="#d2364b"/></g></svg>`
const make = (file, size, scale, radius) => sharp(Buffer.from(svg(scale, radius)), { density: 600 }).resize(size, size).png().toFile(`public/${file}`)
await make('pwa-192.png', 192, 1, 14)
await make('pwa-512.png', 512, 1, 14)
await make('pwa-maskable-512.png', 512, 0.72, 0)
await make('apple-touch-icon.png', 180, 0.9, 0)
console.log('icons written')
