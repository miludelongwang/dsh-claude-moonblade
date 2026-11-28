/**
 * Host half of dsh-claude-moonblade.
 *
 * Serves the two bundled animation files over a same-origin HTTP route the
 * browser half can hand to `<video>`. The route is read-only, accepts only
 * GET/HEAD, and implements single-range byte requests so Chromium can stream
 * and cache a 44 MB HEVC file without downloading it twice.
 */
import { createReadStream, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const MEDIA_PREFIX = '/dsh-claude-moonblade/media/'
// The webserver matches a prefix route by `pathname === path` or
// `pathname.startsWith(path + '/')`, so the registered route must not carry a
// trailing slash or the double slash would never match.
export const ROUTE_PREFIX = '/dsh-claude-moonblade/media'

const FILES = new Set(['intro.mp4', 'loop.mp4'])
const CONTENT_TYPE = 'video/mp4'
const CACHE_CONTROL = 'public, max-age=86400'

function sendPlain(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  })
  res.end(body)
}

function parseRange(value, size) {
  if (typeof value !== 'string') return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim())
  if (match === null) return null
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return null
  let start
  let end
  if (rawStart === '') {
    const suffix = Number(rawEnd)
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(rawStart)
    end = rawEnd === '' ? size - 1 : Number(rawEnd)
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return null
  if (start < 0 || start >= size || end < start) return null
  if (end > size - 1) end = size - 1
  return { start, end }
}

/**
 * Build the raw `node:http` handler for one assets directory.
 * Exported separately so the route can be smoke-tested outside a DSH process.
 */
export function createMediaHandler(assetsDir) {
  return function mediaHandler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendPlain(res, 405, 'method not allowed', { Allow: 'GET, HEAD' })
      return
    }

    let pathname
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
    } catch {
      sendPlain(res, 400, 'bad request')
      return
    }
    if (!pathname.startsWith(MEDIA_PREFIX)) {
      sendPlain(res, 404, 'not found')
      return
    }
    const name = pathname.slice(MEDIA_PREFIX.length)
    if (!FILES.has(name)) {
      sendPlain(res, 404, 'not found')
      return
    }

    const file = join(assetsDir, name)
    let stat
    try {
      stat = statSync(file)
    } catch {
      sendPlain(res, 404, 'not found')
      return
    }
    if (!stat.isFile()) {
      sendPlain(res, 404, 'not found')
      return
    }

    const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`
    const headers = {
      'Content-Type': CONTENT_TYPE,
      'Accept-Ranges': 'bytes',
      'Cache-Control': CACHE_CONTROL,
      ETag: etag,
      'Last-Modified': stat.mtime.toUTCString(),
      'Content-Disposition': `inline; filename="${name}"`,
      'X-Content-Type-Options': 'nosniff',
    }

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': CACHE_CONTROL })
      res.end()
      return
    }

    const rangeHeader = req.headers.range
    if (rangeHeader !== undefined) {
      const range = parseRange(rangeHeader, stat.size)
      if (range === null) {
        res.writeHead(416, {
          ...headers,
          'Content-Range': `bytes */${stat.size}`,
          'Content-Length': '0',
        })
        res.end()
        return
      }
      const length = range.end - range.start + 1
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
        'Content-Length': String(length),
      })
      if (req.method === 'HEAD') {
        res.end()
        return
      }
      stream(file, res, range)
      return
    }

    res.writeHead(200, {
      ...headers,
      'Content-Length': String(stat.size),
    })
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    stream(file, res, {})
  }
}

function stream(file, res, range) {
  const read = createReadStream(file, range)
  read.on('error', () => {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.destroy()
  })
  res.on('close', () => read.destroy())
  read.pipe(res)
}

export function apply(ctx) {
  const assetsDir = fileURLToPath(new URL('./assets/', import.meta.url))
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler: createMediaHandler(assetsDir) }),
    'claude-moonblade: media route',
  )
}

export const inject = ['webServer']
