import sharp from 'sharp'
import QRCode from 'qrcode'
import { treeArt, THEMES } from './tree-art.js'

const W = 1200
const H = 1600

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function wrapTitle(value, maxUnits = 11) {
  const chars = [...String(value || '我的圣诞树')]
  const lines = []
  let line = ''
  let units = 0
  for (const char of chars) {
    const weight = /[\x00-\x7F]/.test(char) ? 0.55 : 1
    if (units + weight > maxUnits && line) {
      lines.push(line)
      line = ''
      units = 0
    }
    line += char
    units += weight
  }
  if (line) lines.push(line)
  if (lines.length > 2) {
    lines.length = 2
    lines[1] = `${lines[1].slice(0, -1)}…`
  }
  return lines.length ? lines : ['我的圣诞树']
}

function seededDots(count, seed = 7) {
  let state = seed
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  return Array.from({ length: count }, (_, i) => {
    const x = random() * W
    const y = random() * H
    const r = 0.7 + random() * (i % 5 === 0 ? 2.2 : 1.2)
    const opacity = 0.22 + random() * 0.6
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff6de" opacity="${opacity.toFixed(2)}" />`
  }).join('')
}

export async function makeShareCard({ tree, count, url }) {
  const theme = THEMES[tree.theme] ?? THEMES.classic
  const qrBuffer = await QRCode.toBuffer(url, {
    type: 'png',
    width: 520,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: { dark: '#08211d', light: '#fffaf0' },
  })
  const qrData = `data:image/png;base64,${qrBuffer.toString('base64')}`
  const titleLines = wrapTitle(tree.title)
  const owner = String(tree.recipient || tree.ownerName || 'Yiban').slice(0, 18)
  const countText = count > 0 ? `树上已有 ${count} 份封存祝福` : '这棵树还在等待第一份祝福'
  const safeTitle = titleLines.map((line, i) => (
    `<text x="600" y="${225 + i * 76}" text-anchor="middle" font-family="'Noto Serif SC','Songti SC','SimSun',Georgia,serif" font-size="66" font-weight="600" fill="#fff6e7">${escapeXml(line)}</text>`
  )).join('')
  const treeMarkup = treeArt({
    count,
    theme: tree.theme,
    revealed: true,
    interactive: false,
    prefix: 'share',
  }).replace('<svg ', '<svg width="620" height="760" ')

  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bgAura" cx="52%" cy="30%" r="68%">
        <stop offset="0%" stop-color="${theme.light}" stop-opacity=".42" />
        <stop offset="44%" stop-color="${theme.mid}" stop-opacity=".22" />
        <stop offset="100%" stop-color="#041211" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="bottomAura" cx="50%" cy="72%" r="54%">
        <stop offset="0%" stop-color="${theme.glow}" stop-opacity=".16" />
        <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#071b19" />
        <stop offset="48%" stop-color="#051615" />
        <stop offset="100%" stop-color="#0c211f" />
      </linearGradient>
      <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${theme.star}" stop-opacity="0" />
        <stop offset="50%" stop-color="${theme.star}" stop-opacity=".72" />
        <stop offset="100%" stop-color="${theme.star}" stop-opacity="0" />
      </linearGradient>
      <filter id="qrShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="16" stdDeviation="22" flood-color="#000" flood-opacity=".35" />
      </filter>
    </defs>

    <rect width="${W}" height="${H}" fill="url(#cardBg)" />
    <rect width="${W}" height="${H}" fill="url(#bgAura)" />
    <rect width="${W}" height="${H}" fill="url(#bottomAura)" />
    ${seededDots(74)}

    <g opacity=".52">
      <path d="M88 98h24M100 86v24" stroke="${theme.star}" stroke-width="2" stroke-linecap="round" />
      <path d="M1104 170h18M1113 161v18" stroke="${theme.star}" stroke-width="1.6" stroke-linecap="round" />
      <path d="M1062 1018h16M1070 1010v16" stroke="${theme.ornament[0]}" stroke-width="1.6" stroke-linecap="round" />
    </g>

    <text x="600" y="112" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="18" letter-spacing="8" fill="${theme.star}" opacity=".85">A SEALED CHRISTMAS TREE</text>
    <path d="M470 146H730" stroke="url(#rule)" stroke-width="1.5" />
    ${safeTitle}
    <text x="600" y="${225 + titleLines.length * 76 - 32}" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="22" letter-spacing="3" fill="#a8c1b7">为 ${escapeXml(owner)} 而种下 · ${new Date(tree.createdAt).getFullYear()}</text>

    <g transform="translate(346 312) scale(.82)">
      ${treeMarkup}
    </g>

    <text x="600" y="1006" text-anchor="middle" font-family="'Noto Serif SC','Songti SC','SimSun',Georgia,serif" font-size="30" fill="#f4e6ce">${escapeXml(countText)}</text>
    <text x="600" y="1044" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="17" letter-spacing="2" fill="#89a99e">每一句悄悄写下的话，都会在圣诞夜被点亮</text>

    <g filter="url(#qrShadow)">
      <rect x="420" y="1090" width="360" height="360" rx="28" fill="#fffaf0" />
      <image x="462" y="1132" width="276" height="276" href="${qrData}" />
    </g>
    <text x="600" y="1502" text-anchor="middle" font-family="'Noto Serif SC','Songti SC','SimSun',Georgia,serif" font-size="26" fill="#f5e8d2">扫描二维码，为我挂一份祝福</text>
    <text x="600" y="1540" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="15" letter-spacing="2.5" fill="#7f9c92">OPEN UNTIL CHRISTMAS · SEALED UNTIL THE NIGHT</text>
    <text x="600" y="1580" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="13" letter-spacing="1.5" fill="#5f7a71">${escapeXml(url.replace(/^https?:\/\//, ''))}</text>
  </svg>`

  return sharp(Buffer.from(svg, 'utf8'), { density: 144 }).png({ compressionLevel: 9 }).toBuffer()
}
