export const ORNAMENT_POSITIONS = [
  { x: 310, y: 148, r: 13 },
  { x: 275, y: 202, r: 10 },
  { x: 346, y: 210, r: 12 },
  { x: 245, y: 270, r: 11 },
  { x: 368, y: 278, r: 10 },
  { x: 302, y: 302, r: 13 },
  { x: 220, y: 342, r: 12 },
  { x: 397, y: 348, r: 11 },
  { x: 176, y: 400, r: 10 },
  { x: 303, y: 395, r: 14 },
  { x: 438, y: 408, r: 11 },
  { x: 148, y: 468, r: 12 },
  { x: 252, y: 456, r: 10 },
  { x: 363, y: 462, r: 12 },
  { x: 466, y: 472, r: 10 },
  { x: 118, y: 540, r: 11 },
  { x: 215, y: 524, r: 13 },
  { x: 322, y: 532, r: 10 },
  { x: 427, y: 526, r: 12 },
  { x: 514, y: 545, r: 10 },
  { x: 165, y: 602, r: 12 },
  { x: 274, y: 596, r: 10 },
  { x: 379, y: 604, r: 13 },
  { x: 486, y: 598, r: 11 },
  { x: 214, y: 660, r: 11 },
  { x: 408, y: 655, r: 12 },
]

export const THEMES = {
  classic: {
    name: '松林绿',
    deep: '#062822',
    mid: '#0e493b',
    light: '#2c8969',
    edge: '#5db995',
    ornament: ['#f3a6b9', '#f3cf91', '#f9eee1', '#cf8fa4'],
    star: '#f7d795',
    glow: '#e9b86d',
  },
  rose: {
    name: '暮色玫瑰',
    deep: '#25121d',
    mid: '#4c2134',
    light: '#8a3e57',
    edge: '#cf7f96',
    ornament: ['#f3b2c3', '#f4d39d', '#fbe9e4', '#b96f89'],
    star: '#f8dca9',
    glow: '#f1b474',
  },
  ice: {
    name: '极夜蓝',
    deep: '#071f2b',
    mid: '#0d4054',
    light: '#297793',
    edge: '#72bccc',
    ornament: ['#a9dfe7', '#f1d39c', '#f3fbf9', '#7fb5c8'],
    star: '#f6d99e',
    glow: '#9bdce8',
  },
  gold: {
    name: '香槟金',
    deep: '#221c0e',
    mid: '#51401d',
    light: '#927339',
    edge: '#c8a765',
    ornament: ['#f3d7a2', '#f8e8c7', '#fff8e8', '#c4a066'],
    star: '#ffe1a5',
    glow: '#f4c872',
  },
}

function escapeAttr(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function ornamentMarkup(position, index, palette, { revealed, interactive }) {
  const fill = palette.ornament[index % palette.ornament.length]
  const body = `
    <circle cx="${position.x}" cy="${position.y}" r="${position.r}" fill="${fill}" />
    <circle cx="${position.x - position.r * 0.3}" cy="${position.y - position.r * 0.34}" r="${position.r * 0.3}" fill="#fffaf1" opacity=".58" />
    <circle cx="${position.x}" cy="${position.y}" r="${position.r - 1.2}" fill="none" stroke="#fff8eb" stroke-opacity=".32" stroke-width="1" />`
  const lock = revealed
    ? `<path d="M${position.x - 4} ${position.y + 1} v-4 a4 4 0 0 1 8 0 v4" fill="none" stroke="#29473c" stroke-width="1.7" stroke-linecap="round" opacity=".58" /><rect x="${position.x - 5.5}" y="${position.y + 1}" width="11" height="8" rx="2" fill="#29473c" opacity=".58" />`
    : `<path d="M${position.x - 3.5} ${position.y} v-3.8 a3.5 3.5 0 0 1 7 0 v3.8" fill="none" stroke="#17352d" stroke-width="1.5" stroke-linecap="round" opacity=".5" /><rect x="${position.x - 4.8}" y="${position.y}" width="9.6" height="7" rx="1.8" fill="#17352d" opacity=".5" />`
  const className = `tree-ornament ${revealed ? 'is-revealed' : 'is-sealed'} ${interactive ? 'is-interactive' : ''}`
  const tab = interactive ? ' tabindex="0" role="button"' : ''
  return `<g class="${className}" data-ornament="${index}"${tab} transform="rotate(${(index % 5) - 2} ${position.x} ${position.y})">
    <title>${revealed ? `第 ${index + 1} 份祝福` : '封存的祝福'}</title>
    ${body}
    ${lock}
  </g>`
}

export function treeArt({
  count = 0,
  theme = 'classic',
  revealed = false,
  interactive = false,
  prefix = 'tree',
  className = '',
} = {}) {
  const palette = THEMES[theme] ?? THEMES.classic
  const safePrefix = String(prefix).replace(/[^a-zA-Z0-9_-]/g, '')
  const visible = Math.min(Math.max(0, Number(count) || 0), ORNAMENT_POSITIONS.length)
  const extra = Math.max(0, Number(count) - visible)
  const ornaments = ORNAMENT_POSITIONS.slice(0, visible)
    .map((position, index) => ornamentMarkup(position, index, palette, { revealed, interactive }))
    .join('')
  const lights = [
    [220, 196, 2.4], [390, 208, 1.8], [268, 240, 1.6], [334, 264, 2.1],
    [174, 326, 1.7], [436, 336, 2.2], [238, 382, 1.8], [372, 416, 1.5],
    [126, 510, 2.1], [490, 504, 1.6], [292, 558, 1.8], [402, 580, 2.2],
    [92, 618, 1.6], [522, 620, 2.0], [304, 680, 1.5], [340, 700, 1.7],
  ]
    .map(([x, y, r], i) => `<circle class="tree-light" style="animation-delay:${(i % 5) * 0.55}s" cx="${x}" cy="${y}" r="${r}" fill="${i % 3 === 0 ? palette.star : palette.ornament[0]}" />`)
    .join('')

  return `<svg class="tree-art ${className}" data-theme="${escapeAttr(theme)}" viewBox="0 0 620 760" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一棵挂着封存祝福的圣诞树">
    <defs>
      <radialGradient id="${safePrefix}-aura" cx="50%" cy="46%" r="58%">
        <stop offset="0%" stop-color="${palette.glow}" stop-opacity=".2" />
        <stop offset="55%" stop-color="${palette.glow}" stop-opacity=".055" />
        <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="${safePrefix}-green" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.light}" />
        <stop offset="52%" stop-color="${palette.mid}" />
        <stop offset="100%" stop-color="${palette.deep}" />
      </linearGradient>
      <linearGradient id="${safePrefix}-green-soft" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${palette.light}" stop-opacity=".92" />
        <stop offset="100%" stop-color="${palette.mid}" stop-opacity=".96" />
      </linearGradient>
      <linearGradient id="${safePrefix}-trunk" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#4b2f1e" />
        <stop offset="45%" stop-color="#7c4d2c" />
        <stop offset="100%" stop-color="#3a2417" />
      </linearGradient>
      <linearGradient id="${safePrefix}-star" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff4d2" />
        <stop offset="48%" stop-color="${palette.star}" />
        <stop offset="100%" stop-color="${palette.glow}" />
      </linearGradient>
      <filter id="${safePrefix}-blur" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="13" />
      </filter>
      <filter id="${safePrefix}-soft" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#001b16" flood-opacity=".45" />
      </filter>
      <filter id="${safePrefix}-spark" x="-150%" y="-150%" width="400%" height="400%">
        <feGaussianBlur stdDeviation="3.2" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>

    <ellipse cx="310" cy="474" rx="254" ry="270" fill="url(#${safePrefix}-aura)" />
    <ellipse cx="310" cy="710" rx="216" ry="26" fill="#001a14" opacity=".55" />
    <ellipse cx="310" cy="706" rx="140" ry="15" fill="${palette.glow}" opacity=".12" />

    <g class="tree-sway">
      <rect x="286" y="604" width="48" height="108" rx="9" fill="url(#${safePrefix}-trunk)" />
      <path d="M292 631c-17 15-28 35-33 55M332 631c18 14 29 34 34 55" fill="none" stroke="#2d1b11" stroke-width="4" stroke-linecap="round" opacity=".6" />

      <path d="M310 74 C 301 114 257 235 197 336 C 268 347 352 347 423 336 C 363 235 319 114 310 74Z" fill="url(#${safePrefix}-green)" stroke="${palette.edge}" stroke-opacity=".33" stroke-width="1.5" filter="url(#${safePrefix}-soft)" />
      <path d="M310 207 C 298 263 232 416 129 517 C 232 530 388 530 491 517 C 388 416 322 263 310 207Z" fill="url(#${safePrefix}-green-soft)" stroke="${palette.edge}" stroke-opacity=".27" stroke-width="1.5" />
      <path d="M310 346 C 296 415 214 584 62 689 C 202 705 418 705 558 689 C 406 584 324 415 310 346Z" fill="url(#${safePrefix}-green)" stroke="${palette.edge}" stroke-opacity=".24" stroke-width="1.5" />

      <path d="M207 332c45 13 161 13 208 0" fill="none" stroke="#d8f7e5" stroke-opacity=".3" stroke-width="5" stroke-linecap="round" />
      <path d="M143 514c81 15 253 15 334 0" fill="none" stroke="#d8f7e5" stroke-opacity=".22" stroke-width="5" stroke-linecap="round" />
      <path d="M82 685c88 14 368 14 456 0" fill="none" stroke="#d8f7e5" stroke-opacity=".2" stroke-width="5" stroke-linecap="round" />

      <path d="M210 288 Q310 330 410 288" fill="none" stroke="${palette.star}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 15" opacity=".8" />
      <path d="M150 472 Q310 526 470 472" fill="none" stroke="${palette.star}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 16" opacity=".7" />
      <path d="M104 635 Q310 690 516 635" fill="none" stroke="${palette.ornament[0]}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 18" opacity=".5" />

      ${ornaments}
      ${lights}

      ${extra ? `<g class="tree-extra"><circle cx="524" cy="676" r="24" fill="${palette.deep}" stroke="${palette.star}" stroke-opacity=".65" /><text x="524" y="682" text-anchor="middle" fill="${palette.star}" font-size="16" font-family="Georgia,serif">+${extra}</text></g>` : ''}

      <g class="tree-star">
        <path d="M310 8 L326 52 L373 54 L336 82 L348 128 L310 101 L272 128 L284 82 L247 54 L294 52Z" fill="url(#${safePrefix}-star)" filter="url(#${safePrefix}-spark)" />
        <path d="M310 24 L319 53 L349 55 L325 73 L333 102 L310 85 L287 102 L295 73 L271 55 L301 53Z" fill="#fff8df" opacity=".42" />
      </g>
    </g>

    <g class="tree-ground-glow" opacity=".55">
      <ellipse cx="310" cy="703" rx="90" ry="8" fill="${palette.ornament[1]}" filter="url(#${safePrefix}-blur)" />
    </g>
  </svg>`
}
