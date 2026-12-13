import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, 'data')
const dbFile = path.join(dataDir, 'db.json')
const PREVIEW_MODE = process.env.NOEL_PREVIEW === '1'

const empty = () => ({ users: [], trees: [], messages: [], sessions: [] })

function ensureShape(raw) {
  const base = empty()
  if (!raw || typeof raw !== 'object') return base
  for (const key of Object.keys(base)) {
    if (Array.isArray(raw[key])) base[key] = raw[key]
  }
  return base
}

if (!PREVIEW_MODE) {
  fs.mkdirSync(dataDir, { recursive: true })
}

let data
if (fs.existsSync(dbFile)) {
  try {
    data = ensureShape(JSON.parse(fs.readFileSync(dbFile, 'utf8')))
  } catch (err) {
    console.error(`[db] Could not parse ${dbFile}`)
    if (!PREVIEW_MODE) {
      const backup = path.join(dataDir, `db.broken-${Date.now()}.json`)
      fs.copyFileSync(dbFile, backup)
      console.error(`[db] Copied unreadable snapshot to ${backup}`)
    }
    data = empty()
  }
} else {
  data = empty()
}

let saveTimer = null
function saveNow() {
  const tmp = `${dbFile}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
  fs.renameSync(tmp, dbFile)
}

export function save() {
  if (PREVIEW_MODE) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    saveNow()
  }, 15)
}

export function flush() {
  if (PREVIEW_MODE) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = null
  saveNow()
}

export { data, dbFile, root }
