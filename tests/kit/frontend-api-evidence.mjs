import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { text } from 'node:stream/consumers'

const [playwrightPath] = process.argv.slice(2)
assert.ok(playwrightPath, 'Pass a local playwright-core module path.')
const { chromium, errors } = await import(playwrightPath)

const value = 'sample-note'
const startedAt = performance.now()

/**
 * Send a JSON response.
 *
 * @param {object} input
 * @param {import('node:http').ServerResponse} input.response
 * @param {number} [input.status]
 * @param {object} input.payload
 */
function respond ({
  response,
  status = 200,
  payload,
}) {
  response.writeHead(status, { 'content-type': 'application/json' })
  response.end(JSON.stringify(payload))
}

/**
 * Listen on an ephemeral loopback port.
 *
 * @param {object} input
 * @param {import('node:http').Server} input.server
 * @returns {Promise<string>}
 */
async function listen ({
  server,
}) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')

  return `http://127.0.0.1:${server.address().port}`
}

/**
 * Render the browser fixture.
 *
 * @param {object} input
 * @param {string} input.endpoint
 * @param {boolean} input.brokenBinding
 * @param {boolean} input.missingSubmission
 * @returns {string}
 */
function formPage ({
  endpoint,
  brokenBinding,
  missingSubmission,
}) {
  const buttonType = missingSubmission
    ? 'button'
    : 'submit'
  const binding = brokenBinding
    ? "''"
    : "new FormData(form).get('note')"

  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<form><label>Note <input name="note"></label><button type="${buttonType}">Save</button></form>
<output></output>
<script type="module">
  const form = document.querySelector('form')
  const output = document.querySelector('output')
  const endpoint = ${JSON.stringify(endpoint)}
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const note = ${binding}
    const response = await fetch(endpoint, { method: 'POST', body: JSON.stringify({ note }) })
    output.textContent = response.ok ? 'Saved' : 'Rejected'
  })
  const response = await fetch(endpoint)
  const data = await response.json()
  output.textContent = data.note ?? 'No saved note'
</script>`
}

const stub = createServer((request, response) => {
  respond({ response, payload: { source: 'stub-note', note: 'Stub note' } })
})

const savedNotes = new Map()
const actual = createServer(async (request, response) => {
  response.setHeader('access-control-allow-origin', '*')
  const session = request.headers.cookie?.match(/(?:^|; )session=(\d+)/u)?.[1]
  if (request.method === 'GET') {
    respond({ response, payload: { source: 'actual-note', note: savedNotes.get(session) ?? null } })

    return
  }

  const body = await text(request)
  const { note } = JSON.parse(body)
  if (note !== value) {
    respond({ response, status: 422, payload: { source: 'actual-note' } })

    return
  }

  const nextSession = String(savedNotes.size + 1)
  savedNotes.set(nextSession, note)
  response.setHeader('set-cookie', `session=${nextSession}; HttpOnly; SameSite=Lax; Path=/`)
  respond({ response, status: 201, payload: { source: 'actual-note', note } })
})

const browser = await chromium.launch()
const actualOrigin = await listen({ server: actual })
const stubOrigin = await listen({ server: stub })
const frontend = createServer(async (request, response) => {
  if (request.url !== '/notes' && request.url !== '/stub-notes') {
    const endpoints = {
      '/cross-origin': `${actualOrigin}/notes`,
      '/stub-only': '/stub-notes',
    }
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(formPage({
      endpoint: endpoints[request.url] ?? '/notes',
      brokenBinding: request.url === '/broken-binding',
      missingSubmission: request.url === '/missing-submission',
    }))

    return
  }

  const upstreamOrigin = request.url === '/stub-notes'
    ? stubOrigin
    : actualOrigin
  const requestBody = await text(request)
  const upstream = await fetch(`${upstreamOrigin}/notes`, {
    method: request.method,
    headers: { cookie: request.headers.cookie ?? '' },
    body: requestBody.length > 0
      ? requestBody
      : null,
  })
  response.writeHead(upstream.status, Object.fromEntries(upstream.headers))
  response.end(await upstream.text())
})

const frontendOrigin = await listen({ server: frontend })

/**
 * Verify the isolated stub sentinel.
 *
 * @param {object} input
 * @param {string} input.targetOrigin
 */
async function checkStub ({
  targetOrigin,
}) {
  const response = await fetch(`${targetOrigin}/notes`)
  const payload = await response.json()
  assert.equal(payload.source, 'stub-note', 'Wrong stub-only sentinel')
}

/**
 * Verify the stub-backed page at one viewport width.
 *
 * @param {object} input
 * @param {number} input.width
 */
async function checkStubPage ({
  width,
}) {
  const page = await browser.newPage({ viewport: { width, height: 720 } })

  try {
    const [response] = await Promise.all([
      page.waitForResponse(`${frontendOrigin}/stub-notes`),
      page.goto(`${frontendOrigin}/stub-only`),
    ])
    assert.equal(response.status(), 200)
    assert.deepEqual(await response.json(), { source: 'stub-note', note: 'Stub note' })
    await page.locator('output')
      .getByText('Stub note')
      .waitFor()

    const layout = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      contentWidth: document.documentElement.scrollWidth,
    }))
    assert.equal(layout.viewportWidth, width)
    assert.ok(layout.contentWidth <= width, `Page overflows at ${width}px`)
    process.stdout.write(`Checkpoint 15 stub page verified at ${width}px\n`)
  } finally {
    await page.context()
      .close()
  }
}

/**
 * Verify submission and the saved note after reload.
 *
 * @param {object} input
 * @param {string} input.path
 * @param {boolean} [input.loseSession]
 */
async function checkForm ({
  path,
  loseSession = false,
}) {
  const page = await browser.newPage()

  try {
    await page.goto(`${frontendOrigin}${path}`)
    await page.getByLabel('Note')
      .fill(value)
    const responseOptions = path === '/missing-submission'
      ? { timeout: 2_000 }
      : {}
    const [response] = await Promise.all([
      page.waitForResponse(candidate => candidate.request()
        .method() === 'POST', responseOptions)
        .catch(error => {
          if (error instanceof errors.TimeoutError) {
            return null
          }

          throw error
        }),
      page.getByRole('button', { name: 'Save' })
        .click(),
    ])
    assert.ok(response, 'Missing submission evidence')
    const request = response.request()
    assert.equal(new URL(request.url()).origin, frontendOrigin, 'Wrong request origin')
    assert.deepEqual(request.postDataJSON(), { note: value }, 'Lost form binding')
    assert.equal(response.status(), 201)
    assert.deepEqual(await response.json(), { source: 'actual-note', note: value })

    const context = page.context()
    await (loseSession
      ? context.clearCookies()
      : Promise.resolve())
    const [reloaded] = await Promise.all([
      page.waitForResponse(`${frontendOrigin}/notes`),
      page.reload(),
    ])
    assert.deepEqual(await reloaded.json(), { source: 'actual-note', note: value }, 'Lost session on reload')
    await page.locator('output')
      .getByText(value)
      .waitFor()
  } finally {
    await page.context()
      .close()
  }
}

/**
 * Simulate a checkpoint advancing only after evidence passes.
 *
 * @param {object} input
 * @param {() => Promise<void>} input.check
 * @returns {Promise<string>}
 */
async function checkGate ({
  check,
}) {
  await check()

  return '[x]'
}

/**
 * Verify the failure leaves an unchecked fixture record.
 *
 * @param {object} input
 * @param {() => Promise<void>} input.check
 * @param {RegExp} input.failure
 */
async function checkOpenGate ({
  check,
  failure,
}) {
  const checkedBoxes = []
  await assert.rejects(async () => {
    checkedBoxes.push(await checkGate({ check }))
  }, failure)
  assert.deepEqual(checkedBoxes, [])
  process.stdout.write(`[ ] ${failure.source}\n`)
}

try {
  await checkOpenGate({ check: () => checkStub({ targetOrigin: actualOrigin }), failure: /Wrong stub-only sentinel/u })
  assert.equal(await checkGate({ check: () => checkStub({ targetOrigin: stubOrigin }) }), '[x]')
  assert.equal(await checkGate({
    check: async () => {
      await checkStubPage({ width: 375 })
      await checkStubPage({ width: 1280 })
    },
  }), '[x]')
  await checkOpenGate({
    check: () => checkForm({ path: '/missing-submission' }),
    failure: /Missing submission evidence/u,
  })
  assert.equal(savedNotes.size, 0)
  await checkOpenGate({ check: () => checkForm({ path: '/broken-binding' }), failure: /Lost form binding/u })
  assert.equal(savedNotes.size, 0)
  await checkOpenGate({ check: () => checkForm({ path: '/cross-origin' }), failure: /Wrong request origin/u })
  await checkOpenGate({ check: () => checkForm({ path: '/', loseSession: true }), failure: /Lost session on reload/u })
  assert.equal(await checkGate({ check: () => checkForm({ path: '/' }) }), '[x]')
} finally {
  await browser.close()
  await Promise.all([frontend, actual, stub].map(server => new Promise(resolve => {
    server.close(resolve)
  })))
}

process.stdout.write(`Eight fixture cases in ${Math.round(performance.now() - startedAt)} ms. One Node process, one browser launch, three ephemeral listeners.\n`)
