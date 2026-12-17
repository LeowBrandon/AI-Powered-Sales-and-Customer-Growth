// Zero-dependency Node.js HTTP dev & preview server for Float v2.
// Serves native ES modules, JSON, CSS, and public/ assets instantaneously (<20ms cold start).

import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'

const args = process.argv.slice(2)
const mode = args.includes('--dist') ? 'dist' : 'dev'
const hostIdx = args.indexOf('--host')
const portIdx = args.indexOf('--port')
const host = hostIdx > -1 && args[hostIdx + 1] ? args[hostIdx + 1] : '127.0.0.1'
const port = portIdx > -1 && args[portIdx + 1] ? Number(args[portIdx + 1]) : mode === 'dist' ? 4173 : 5173

const ROOT = resolve(process.cwd())
const DIST = join(ROOT, 'dist')
const PUBLIC = join(ROOT, 'public')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
}

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0])
  if (clean.includes('..')) return null
  const rel = clean === '/' ? '/index.html' : clean

  if (mode === 'dist') {
    const p = join(DIST, rel)
    try {
      if ((await stat(p)).isFile()) return p
    } catch {}
    return null
  }

  for (const base of [ROOT, PUBLIC]) {
    const p = join(base, rel)
    try {
      if ((await stat(p)).isFile()) return p
    } catch {}
  }
  return null
}

export function startServer(customHost = host, customPort = port) {
  return new Promise((resolvePromise, rejectPromise) => {
    const server = createServer(async (req, res) => {
      try {
        const filePath = await resolveFile(req.url || '/')
        if (!filePath) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Not found')
          return
        }
        const body = await readFile(filePath)
        const mime = MIME[extname(filePath)] || 'application/octet-stream'
        res.writeHead(200, {
          'Content-Type': mime,
          'Cache-Control': 'no-store',
        })
        res.end(body)
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Server error: ' + err.message)
      }
    })
    server.on('error', rejectPromise)
    server.listen(customPort, customHost, () => {
      resolvePromise({ server, url: `http://${customHost}:${customPort}/` })
    })
  })
}

// Run directly when executed from CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const { url } = await startServer()
  console.log(`Float v2 (${mode}) serving at ${url}`)
}
