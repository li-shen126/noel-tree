const TIME_ZONE = 'Asia/Shanghai'
const FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export function shanghaiParts(date = new Date()) {
  const parts = {}
  for (const part of FORMATTER.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  return parts
}

export function christmasAt(year) {
  return new Date(`${year}-12-25T00:00:00+08:00`)
}

export function upcomingChristmas(now = new Date()) {
  const { year } = shanghaiParts(now)
  const thisYear = christmasAt(year)
  return now.getTime() < thisYear.getTime() ? thisYear : christmasAt(year + 1)
}

export function revealAtForNewTree(now = new Date()) {
  return upcomingChristmas(now).toISOString()
}

export function isRevealed(tree, now = new Date()) {
  if (!tree?.revealAt) return false
  return now.getTime() >= new Date(tree.revealAt).getTime()
}

export function daysUntil(target, now = new Date()) {
  const ms = new Date(target).getTime() - now.getTime()
  return Math.max(0, Math.ceil(ms / 86_400_000))
}

export function formatReveal(iso) {
  const date = new Date(iso)
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

export function formatDate(iso, options = {}) {
  const date = new Date(iso)
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  }).format(date)
}

export function countdownParts(target, now = new Date()) {
  let ms = Math.max(0, new Date(target).getTime() - now.getTime())
  const days = Math.floor(ms / 86_400_000)
  ms -= days * 86_400_000
  const hours = Math.floor(ms / 3_600_000)
  ms -= hours * 3_600_000
  const minutes = Math.floor(ms / 60_000)
  ms -= minutes * 60_000
  const seconds = Math.floor(ms / 1000)
  return { days, hours, minutes, seconds, done: ms <= 0 }
}

export function revealCopy(tree, now = new Date()) {
  if (isRevealed(tree, now)) return '祝福已解封'
  const days = daysUntil(tree.revealAt, now)
  return days <= 1 ? '明日圣诞，祝福即将解封' : `距离解封还有 ${days} 天`
}

export function statusForTree(tree, now = new Date()) {
  const revealed = isRevealed(tree, now)
  return {
    revealed,
    days: daysUntil(tree.revealAt, now),
    revealText: formatReveal(tree.revealAt),
    isOpen: !revealed,
  }
}

export { TIME_ZONE }
