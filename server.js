import crypto from 'node:crypto'
import path from 'node:path'
import express from 'express'
import { fileURLToPath } from 'node:url'

import { data, flush, save } from './lib/db.js'
import {
  SESSION_COOKIE,
  clearSessionCookie,
  createSession,
  destroySession,
  findSession,
  findUserById,
  hashPassword,
  normalizeNickname,
  parseCookies,
  publicUser,
  sessionCookie,
  verifyPassword,
} from './lib/auth.js'
import {
  countdownParts,
  formatDate,
  formatReveal,
  isRevealed,
  revealAtForNewTree,
  revealCopy,
  statusForTree,
} from './lib/christmas.js'
import { THEMES, treeArt } from './lib/tree-art.js'
import { makeShareCard } from './lib/share-card.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)))
const PORT = Number(process.env.PORT) || 4380
const PREVIEW_MODE = process.env.NOEL_PREVIEW === '1'
const app = express()
const attempts = new Map()

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.set('view engine', 'ejs')
app.set('views', path.join(root, 'views'))
app.use(express.urlencoded({ extended: false, limit: '64kb' }))
app.use(express.json({ limit: '64kb' }))
app.use(express.static(path.join(root, 'public'), { maxAge: '1h', etag: true }))

function cleanText(value, max) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max)
}

function randomSlug(length = 8) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  let result = ''
  const bytes = crypto.randomBytes(length)
  for (let i = 0; i < length; i += 1) result += alphabet[bytes[i] % alphabet.length]
  return result
}

function uniqueSlug() {
  for (let i = 0; i < 20; i += 1) {
    const slug = randomSlug()
    if (!data.trees.some((tree) => tree.slug === slug)) return slug
  }
  return `${randomSlug(10)}${Date.now().toString(36).slice(-4)}`
}

function baseUrl(req) {
  const configured = String(process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '')
  if (configured) return configured
  const forwarded = String(req.get('x-forwarded-host') || '').split(',')[0].trim()
  const rawHost = forwarded || req.get('host') || 'localhost:4380'
  const host = /^[a-z0-9.-]+(?::\d+)?$/i.test(rawHost) ? rawHost : 'localhost:4380'
  return `${req.protocol}://${host}`
}

function treeUrl(req, tree) {
  return `${baseUrl(req)}/t/${tree.slug}`
}

function messageCount(treeId) {
  return data.messages.filter((message) => message.treeId === treeId).length
}

function messagesFor(treeId) {
  return data.messages
    .filter((message) => message.treeId === treeId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
}

function getTree(slug) {
  return data.trees.find((tree) => tree.slug === slug) ?? null
}

function viewTree(req, tree) {
  const user = req.user
  const owner = Boolean(user && tree.userId === user.id)
  const status = statusForTree(tree)
  const messages = owner && status.revealed ? messagesFor(tree.id) : []
  const count = messageCount(tree.id)
  return {
    tree,
    owner,
    count,
    messages,
    revealed: status.revealed,
    canRead: owner && status.revealed,
    canPost: !status.revealed,
    days: status.days,
    revealText: formatReveal(tree.revealAt),
    revealCopy: revealCopy(tree),
    countdown: countdownParts(tree.revealAt),
    shareUrl: treeUrl(req, tree),
    shareImage: `/t/${tree.slug}/share.png`,
    ogUrl: treeUrl(req, tree),
    ogImage: `${treeUrl(req, tree)}/share.png`,
    theme: THEMES[tree.theme] ?? THEMES.classic,
    status,
  }
}

function dashboardTrees(req) {
  return data.trees
    .filter((tree) => tree.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((tree) => ({
      ...tree,
      count: messageCount(tree.id),
      ...statusForTree(tree),
      url: `/t/${tree.slug}`,
      shareUrl: treeUrl(req, tree),
      shareImage: `/t/${tree.slug}/share.png`,
      revealText: formatReveal(tree.revealAt),
    }))
}

function previewTrees() {
  return data.trees
    .map((tree) => {
      const owner = findUserById(tree.userId)
      return {
        ...tree,
        ownerName: owner ? owner.nickname : '未知',
        count: messageCount(tree.id),
        revealed: isRevealed(tree),
        createdText: formatDate(tree.createdAt),
        revealText: formatReveal(tree.revealAt),
      }
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

function previewTreeView(tree) {
  const owner = findUserById(tree.userId)
  const messages = messagesFor(tree.id)
  return {
    tree,
    ownerName: owner ? owner.nickname : '未知',
    messages,
    count: messages.length,
    revealed: isRevealed(tree),
    createdText: formatDate(tree.createdAt),
    revealText: formatReveal(tree.revealAt),
    theme: THEMES[tree.theme] ?? THEMES.classic,
  }
}

app.use((req, res, next) => {
  req.cookies = parseCookies(req.headers.cookie)
  const session = findSession(req.cookies[SESSION_COOKIE])
  req.user = session ? findUserById(session.userId) : null
  res.locals.user = publicUser(req.user)
  res.locals.currentPath = req.path
  res.locals.year = new Date().getFullYear()
  res.locals.siteName = 'Noël'
  res.locals.assetVersion = '1'
  res.locals.previewMode = PREVIEW_MODE
  next()
})

app.use((req, res, next) => {
  if (PREVIEW_MODE && !['GET', 'HEAD'].includes(req.method)) {
    return res.status(403).type('text/plain').send('Local preview is read-only.')
  }
  next()
})

function render(res, view, locals = {}) {
  return res.render(view, {
    user: res.locals.user,
    currentPath: res.locals.currentPath,
    year: res.locals.year,
    siteName: res.locals.siteName,
    treeArt,
    themes: THEMES,
    formatDate,
    formatReveal,
    ...locals,
  })
}

function requireAuth(req, res, next) {
  if (!req.user) return res.redirect('/login')
  next()
}

function setSession(res, token) {
  res.setHeader('Set-Cookie', sessionCookie(token))
}

app.get('/preview', (req, res) => {
  if (!PREVIEW_MODE) return res.status(404).send('Not found')
  return render(res, 'preview', {
    title: '本地只读档案',
    description: '圣诞树祝福的本地只读预览，不连接公网，也不写入生产数据。',
    trees: previewTrees(),
    previewMode: true,
  })
})

app.get('/preview/t/:slug', (req, res, next) => {
  if (!PREVIEW_MODE) return next()
  const tree = getTree(req.params.slug)
  if (!tree) return res.status(404).send('Tree not found')
  return render(res, 'preview-tree', {
    title: `本地预览 · ${tree.title}`,
    description: '只在本机打开的圣诞树留言档案。',
    ...previewTreeView(tree),
    previewMode: true,
  })
})

app.get('/', (req, res) => {
  if (PREVIEW_MODE) return res.redirect('/preview')
  const recentTrees = data.trees
    .filter((tree) => tree.slug !== 'demo')
    .slice(-3)
    .reverse()
    .map((tree) => ({ title: tree.title, slug: tree.slug }))
  render(res, 'landing', {
    title: '把祝福挂上圣诞树',
    description: '写下只有圣诞夜才会被点亮的祝福。创建属于你的圣诞树，分享给朋友，让每一句话都被好好封存。',
    previewTree: treeArt({ count: 7, prefix: 'landing', className: 'landing-tree-art' }),
    recentTrees,
  })
})

app.get('/login', (req, res) => {
  if (req.user) return res.redirect('/dashboard')
  render(res, 'auth', { title: '登录', mode: 'login', error: null, values: {} })
})

app.post('/login', (req, res) => {
  if (req.user) return res.redirect('/dashboard')
  const nickname = normalizeNickname(req.body.nickname)
  const password = String(req.body.password ?? '')
  const user = data.users.find((item) => item.nicknameLower === nickname.toLocaleLowerCase())
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).render('auth', {
      title: '登录',
      mode: 'login',
      error: '昵称或密码不正确，请再试一次。',
      values: { nickname },
      user: null,
      currentPath: '/login',
      year: res.locals.year,
      siteName: res.locals.siteName,
      treeArt,
      themes: THEMES,
    })
  }
  const token = createSession(user.id)
  setSession(res, token)
  return res.redirect('/dashboard?welcome=1')
})

app.get('/register', (req, res) => {
  if (req.user) return res.redirect('/dashboard')
  render(res, 'auth', { title: '创建账号', mode: 'register', error: null, values: {} })
})

app.post('/register', (req, res) => {
  if (req.user) return res.redirect('/dashboard')
  const nickname = normalizeNickname(req.body.nickname)
  const password = String(req.body.password ?? '')
  const confirm = String(req.body.confirm ?? '')
  const fail = (message) => res.status(400).render('auth', {
    title: '创建账号',
    mode: 'register',
    error: message,
    values: { nickname },
    user: null,
    currentPath: '/register',
    year: res.locals.year,
    siteName: res.locals.siteName,
    treeArt,
    themes: THEMES,
  })

  if (nickname.length < 2 || nickname.length > 20) return fail('昵称需要 2 到 20 个字符。')
  if (/[\u0000-\u001F\u007F]/.test(nickname)) return fail('昵称里包含了不可用的字符。')
  if (password.length < 6 || password.length > 128) return fail('密码至少需要 6 位。')
  if (password !== confirm) return fail('两次输入的密码不一致。')
  if (data.users.some((user) => user.nicknameLower === nickname.toLocaleLowerCase())) {
    return fail('这个昵称已经被使用了，换一个试试。')
  }

  const user = {
    id: crypto.randomUUID(),
    nickname,
    nicknameLower: nickname.toLocaleLowerCase(),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  }
  data.users.push(user)
  save()
  const token = createSession(user.id)
  setSession(res, token)
  return res.redirect('/dashboard?welcome=1')
})

app.post('/logout', (req, res) => {
  destroySession(req.cookies[SESSION_COOKIE])
  res.setHeader('Set-Cookie', clearSessionCookie())
  res.redirect('/')
})

app.get('/dashboard', requireAuth, (req, res) => {
  render(res, 'dashboard', {
    title: '我的圣诞树',
    trees: dashboardTrees(req),
    created: req.query.created === '1',
    welcome: req.query.welcome === '1',
    error: typeof req.query.error === 'string' ? req.query.error : null,
  })
})

app.post('/trees', requireAuth, (req, res) => {
  const title = cleanText(req.body.title, 40)
  const recipient = cleanText(req.body.recipient, 18)
  const greeting = cleanText(req.body.greeting, 120)
  const theme = String(req.body.theme ?? 'classic')
  if (title.length < 2 || title.length > 40) {
    return res.redirect(`/dashboard?error=${encodeURIComponent('树的名字需要 2 到 40 个字符。')}`)
  }
  if (!Object.hasOwn(THEMES, theme)) {
    return res.redirect(`/dashboard?error=${encodeURIComponent('请选择一个树色。')}`)
  }
  const tree = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    slug: uniqueSlug(),
    title,
    recipient: recipient || req.user.nickname,
    greeting,
    theme,
    createdAt: new Date().toISOString(),
    revealAt: revealAtForNewTree(),
  }
  data.trees.push(tree)
  save()
  return res.redirect('/dashboard?created=1')
})

app.get('/t/:slug', (req, res, next) => {
  const tree = getTree(req.params.slug)
  if (!tree) return next()
  const view = viewTree(req, tree)
  return render(res, 'tree', {
    title: tree.title,
    description: `为 ${tree.recipient} 种下的一棵圣诞树。在圣诞夜之前，所有祝福都会被好好封存。`,
    ...view,
    sent: req.query.sent === '1',
    error: typeof req.query.error === 'string' ? req.query.error : null,
  })
})

app.post('/t/:slug/messages', (req, res, next) => {
  const tree = getTree(req.params.slug)
  if (!tree) return next()
  if (isRevealed(tree)) {
    return res.redirect(`/t/${tree.slug}?error=${encodeURIComponent('这棵树的祝福已经解封，暂停投递。')}`)
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown'
  const now = Date.now()
  const windowStart = now - 10 * 60 * 1000
  const history = (attempts.get(ip) ?? []).filter((stamp) => stamp > windowStart)
  if (history.length >= 8) {
    return res.redirect(`/t/${tree.slug}?error=${encodeURIComponent('你挂得有点太急了，休息十分钟再来吧。')}`)
  }

  const name = cleanText(req.body.name, 20)
  const content = cleanText(req.body.content, 300)
  if (name.length < 1 || name.length > 20) {
    return res.redirect(`/t/${tree.slug}?error=${encodeURIComponent('请留下一个称呼，最多 20 个字符。')}`)
  }
  if (content.length < 2 || content.length > 300) {
    return res.redirect(`/t/${tree.slug}?error=${encodeURIComponent('祝福需要 2 到 300 个字符。')}`)
  }

  history.push(now)
  attempts.set(ip, history)
  data.messages.push({
    id: crypto.randomUUID(),
    treeId: tree.id,
    name,
    content,
    createdAt: new Date().toISOString(),
    ipHash: crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16),
  })
  save()
  return res.redirect(`/t/${tree.slug}?sent=1#message-panel`)
})

app.get('/t/:slug/share.png', async (req, res, next) => {
  const tree = getTree(req.params.slug)
  if (!tree) return next()
  try {
    const count = messageCount(tree.id)
    const buffer = await makeShareCard({ tree, count, url: treeUrl(req, tree) })
    res.setHeader('Content-Type', 'image/png')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Disposition', `inline; filename="noel-${tree.slug}.png"`)
    res.setHeader('Content-Length', buffer.length)
    res.send(buffer)
  } catch (error) {
    next(error)
  }
})

app.get('/health', (req, res) => res.json({ ok: true, trees: data.trees.length, users: data.users.length }))

app.use((req, res) => {
  render(res, 'error', {
    title: '页面不存在',
    code: '404',
    message: '这棵树可能被雪藏了，或者地址写错了。',
  })
})

app.use((error, req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  res.status(500)
  render(res, 'error', {
    title: '出了点小状况',
    code: '500',
    message: '雪下得有点大，请稍后再试。',
  })
})

function seedDemo() {
  const demoNickname = 'demo'
  let user = data.users.find((item) => item.nicknameLower === demoNickname)
  if (!user) {
    user = {
      id: crypto.randomUUID(),
      nickname: 'Yiban',
      nicknameLower: demoNickname,
      passwordHash: hashPassword('demo1234'),
      createdAt: new Date().toISOString(),
    }
    data.users.push(user)
  }

  let tree = data.trees.find((item) => item.slug === 'demo')
  if (!tree) {
    tree = {
      id: crypto.randomUUID(),
      userId: user.id,
      slug: 'demo',
      title: '给 Yiban 的圣诞树',
      recipient: 'Yiban',
      greeting: '愿每一份悄悄写下的祝福，都在圣诞夜发光。',
      theme: 'rose',
      createdAt: '2026-12-01T20:30:00+08:00',
      revealAt: '2025-12-25T00:00:00+08:00',
    }
    data.trees.push(tree)
  }

  if (!data.messages.some((message) => message.treeId === tree.id)) {
    const seeded = [
      ['小满', '愿你今年的每一次熬夜，都能换来值得的清晨。圣诞快乐。', '2026-12-02T09:14:00+08:00'],
      ['阿柚', '谢谢你一直耐心回答我的问题。新的一岁，继续做喜欢的事吧。', '2026-12-03T21:08:00+08:00'],
      ['冬至', '路过你的网站很多次了，这次终于留下一点痕迹。冬天要好好吃饭。', '2026-12-05T13:40:00+08:00'],
      ['Lin', '愿你的代码永远没有莫名其妙的 bug，愿你的生活永远有小小的惊喜。', '2026-12-07T18:22:00+08:00'],
      ['小岛', '虽然没能见面，但希望这棵树下的话，能在圣诞夜被你读到。', '2026-12-09T11:05:00+08:00'],
      ['一位老朋友', '今年也辛苦了。记得给自己留一盏灯，和一份热红酒。', '2026-12-11T23:18:00+08:00'],
    ]
    for (const [name, content, createdAt] of seeded) {
      data.messages.push({
        id: crypto.randomUUID(),
        treeId: tree.id,
        name,
        content,
        createdAt,
        ipHash: 'demo',
      })
    }
  }
  save()
}

data.sessions = data.sessions.filter((session) => new Date(session.expiresAt).getTime() > Date.now())
seedDemo()
flush()

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Noël is running at http://localhost:${PORT}`)
  console.log(`Demo account: demo / demo1234`)
})

function shutdown() {
  flush()
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 1500).unref()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
