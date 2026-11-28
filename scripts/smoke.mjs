/**
 * Isolated smoke test for the Host media route.
 * Starts a throwaway HTTP server around createMediaHandler and exercises the
 * byte-range behaviour Chromium's <video> relies on. Does not touch DSH.
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { createMediaHandler, MEDIA_PREFIX } from '../index.js'

const assetsDir = fileURLToPath(new URL('../assets/', import.meta.url))
const handler = createMediaHandler(assetsDir)
const server = createServer(handler)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const { port } = server.address()
const base = `http://127.0.0.1:${port}`
const introPath = MEDIA_PREFIX + 'intro.mp4'
const loopPath = MEDIA_PREFIX + 'loop.mp4'

async function request(path, init) {
  return fetch(base + path, init)
}

let failures = 0
async function check(name, fn) {
  try {
    await fn()
    console.log('PASS', name)
  } catch (error) {
    failures += 1
    console.log('FAIL', name, '-', error && error.message ? error.message : error)
  }
}

const head = await request(introPath, { method: 'HEAD' })
const fullSize = Number(head.headers.get('content-length'))

await check('HEAD intro returns 200 with the full size', async () => {
  assert.equal(head.status, 200)
  assert.equal(head.headers.get('content-type'), 'video/mp4')
  assert.equal(head.headers.get('accept-ranges'), 'bytes')
  assert.ok(Number.isSafeInteger(fullSize) && fullSize > 40_000_000)
})

await check('HEAD loop returns 200', async () => {
  const res = await request(loopPath, { method: 'HEAD' })
  assert.equal(res.status, 200)
  assert.ok(Number(res.headers.get('content-length')) > 8_000_000)
})

await check('range 0-1023 returns 206 with 1024 bytes', async () => {
  const res = await request(introPath, { headers: { Range: 'bytes=0-1023' } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-length'), '1024')
  assert.equal(res.headers.get('content-range'), `bytes 0-1023/${fullSize}`)
  const bytes = Buffer.from(await res.arrayBuffer())
  assert.equal(bytes.length, 1024)
  assert.equal(bytes[4], 0x66) // 'f' in ftyp
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp')
})

await check('suffix range returns the tail', async () => {
  const res = await request(introPath, { headers: { Range: 'bytes=-1000' } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-length'), '1000')
  assert.equal(res.headers.get('content-range'), `bytes ${fullSize - 1000}-${fullSize - 1}/${fullSize}`)
})

await check('open-ended range returns the remainder', async () => {
  const res = await request(introPath, { headers: { Range: `bytes=${fullSize - 10}-` } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-length'), '10')
})

await check('unsatisfiable range returns 416', async () => {
  const res = await request(introPath, { headers: { Range: `bytes=${fullSize + 10}-` } })
  assert.equal(res.status, 416)
  assert.equal(res.headers.get('content-range'), `bytes */${fullSize}`)
})

await check('multi-range is rejected with 416', async () => {
  const res = await request(introPath, { headers: { Range: 'bytes=0-1,4-5' } })
  assert.equal(res.status, 416)
})

await check('HEAD with Range has headers and no body', async () => {
  const res = await request(introPath, { method: 'HEAD', headers: { Range: 'bytes=0-99' } })
  assert.equal(res.status, 206)
  assert.equal(res.headers.get('content-length'), '100')
  assert.equal((await res.arrayBuffer()).byteLength, 0)
})

await check('ETag revalidation returns 304', async () => {
  const etag = head.headers.get('etag')
  assert.ok(etag)
  const res = await request(introPath, { headers: { 'If-None-Match': etag } })
  assert.equal(res.status, 304)
})

await check('unknown file returns 404', async () => {
  const res = await request(MEDIA_PREFIX + 'nope.mp4')
  assert.equal(res.status, 404)
})

await check('path traversal returns 404', async () => {
  const res = await request(MEDIA_PREFIX + '..%2Fpackage.json')
  assert.equal(res.status, 404)
})

await check('POST returns 405', async () => {
  const res = await request(introPath, { method: 'POST' })
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'GET, HEAD')
})

await check('route outside the prefix returns 404', async () => {
  const res = await request('/elsewhere')
  assert.equal(res.status, 404)
})

server.close()
if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exitCode = 1
} else {
  console.log('\nall checks passed')
}
