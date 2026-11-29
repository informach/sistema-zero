import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

assert.equal(
  process.env.GITHUB_ACTIONS,
  'true',
  'Browser qualification runs only in GitHub Actions',
)
const require = createRequire(new URL('../../../packages/studio/package.json', import.meta.url))
const engines = require('@playwright/test')
const core = await import('../../../.cache/lg07/operators/classic-shell.mjs')
const request = JSON.parse(await fs.readFile(new URL('./request.json', import.meta.url), 'utf8'))
const browserName = process.argv[2]
assert.ok(['chromium', 'firefox', 'webkit'].includes(browserName))
const target = request.target
assert.ok(['staging', 'production'].includes(target))
const config = request.environments[target]
const shellUrl = config.runtime + '/v1/classic-shell/1.html'
const response = await fetch(shellUrl, { signal: AbortSignal.timeout(15000), redirect: 'error' })
assert.equal(response.status, 200)
const bytes = await response.text()
assert.equal(
  bytes,
  core.buildClassicShellPage(config.origins),
  'Published shell differs from canonical Core',
)
for (const [key, value] of Object.entries(core.classicShellHeaders(config.origins)))
  assert.equal(response.headers.get(key), value, key)
const head = await fetch(shellUrl, { method: 'HEAD', signal: AbortSignal.timeout(15000) })
assert.equal(head.status, 200)
assert.equal(await head.text(), '')
const post = await fetch(shellUrl, { method: 'POST', signal: AbortSignal.timeout(15000) })
assert.equal(post.status, 405)
assert.equal(post.headers.get('allow'), 'GET, HEAD')
await post.arrayBuffer()

function bootstrap(url, permissions) {
  const frame = document.createElement('iframe')
  frame.title = 'Pré-visualização'
  frame.allow = permissions
  frame.width = '320'
  frame.height = '240'
  frame.style.border = '0'
  const origin = new URL(url).origin
  const state = { ready: false, loaded: [], child: [], input: [], keys: [], focus: [], forged: [] }
  window.lg07 = {
    state,
    load(document, seq) {
      frame.contentWindow.postMessage({ type: 'sz-shell:load', document, seq }, origin)
    },
    send(value) {
      frame.contentWindow.postMessage(value, origin)
    },
  }
  for (const label of ['Rodar LG07', 'Parar LG07']) {
    const button = document.createElement('button')
    button.textContent = label
    button.addEventListener('click', () => {
      const pending = window.lg07.pending
      if (!pending) throw Error('No requested document')
      window.lg07.load(pending.doc, pending.seq)
    })
    document.body.append(button)
  }
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || event.origin !== origin) return
    const data = event.data
    if (data?.type === 'sz-shell:ready') state.ready = true
    if (data?.type === 'sz-shell:loaded') {
      state.loaded.push(data.seq)
      frame.focus()
      if (data.seq === 999) state.forged.push(data)
    }
    if (data?.type === 'lg07:child') state.child.push(data)
    if (data?.type === 'lg07:input') state.input.push(data)
    if (data?.type === 'lg07:key') state.keys.push(data)
    if (data?.type === 'lg07:focus') state.focus.push(data)
  })
  frame.src = url
  document.body.append(frame)
}
function game(seq) {
  document.body.style.margin = '0'
  document.body.style.background = 'rgb(0, 128, 0)'
  document.body.style.minHeight = '100vh'
  let parentReadable = false
  try {
    parentReadable = Boolean(parent.document)
  } catch {}
  parent.postMessage({ type: 'sz-shell:loaded', seq: 999 }, '*')
  parent.postMessage(
    { type: 'lg07:child', seq, parentReadable, initiallyFocused: document.hasFocus() },
    '*',
  )
  addEventListener('message', (event) => {
    if (event.data?.type === 'lg07:input')
      parent.postMessage({ type: 'lg07:input', seq, value: event.data.value }, '*')
  })
  addEventListener('focus', () => parent.postMessage({ type: 'lg07:focus', seq }, '*'))
  addEventListener('keydown', (event) =>
    parent.postMessage({ type: 'lg07:key', seq, key: event.key, trusted: event.isTrusted }, '*'),
  )
}
function hostHtmlFor(address) {
  return (
    '<!doctype html><meta charset="utf-8"><title>LG07 fixture</title><body><script>(' +
    bootstrap.toString() +
    ')(' +
    JSON.stringify(address) +
    ',' +
    JSON.stringify(core.CLASSIC_GAME_FRAME_ALLOW) +
    ');</script></body>'
  )
}
const hostHtml = hostHtmlFor(shellUrl)
function program(seq) {
  return (
    '<!doctype html><meta charset="utf-8"><body><script>(' +
    game.toString() +
    ')(' +
    seq +
    ');</script></body>'
  )
}
async function pixel(page) {
  const box = await page.locator('iframe[title="Pré-visualização"]').boundingBox()
  assert.ok(box)
  const png = await page.screenshot({
    clip: { x: box.x + 160, y: box.y + 120, width: 1, height: 1 },
  })
  const rgb = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = data
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Canvas unavailable')
    ctx.drawImage(image, 0, 0)
    return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)
  }, 'data:image/png;base64,' + png.toString('base64'))
  return { rgb, sha256: createHash('sha256').update(png).digest('hex') }
}
if (request.focusExperiment) {
  const { runFocusExperiment } = await import('./focus-experiment.mjs')
  await runFocusExperiment({ engines, core, config, shellUrl, bytes, hostHtml, program, request })
  process.exit(0)
}

const browser = await engines[browserName].launch(
  browserName === 'firefox'
    ? { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } }
    : browserName === 'chromium'
      ? { channel: 'chromium' }
      : {},
)
const cases = []
try {
  for (const parentOrigin of config.origins) {
    const fixtureUrl = parentOrigin + '/__lg07_qa__/preview'
    const frameUrl =
      browserName === 'webkit' ? parentOrigin + core.CLASSIC_SHELL_HOST_PATH : shellUrl
    let hostDocument = null
    if (!request.hostShellFixture) {
      const agent =
        browserName === 'webkit'
          ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15'
          : browserName === 'firefox'
            ? 'Mozilla/5.0 (X11; Linux x86_64; rv:142.0) Gecko/20100101 Firefox/142.0'
            : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36'
      const root = await fetch(parentOrigin + '/login', {
        headers: { 'user-agent': agent },
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      })
      assert.equal(root.status, 200)
      const html = await root.text()
      const delivered = browserName === 'webkit' ? core.CLASSIC_SHELL_HOST_PATH : shellUrl
      const marker = '"previewShellUrl":' + JSON.stringify(delivered)
      assert.ok(
        html.includes(marker) || html.includes(JSON.stringify(marker).slice(1, -1)),
        'Published layout chose the wrong shell for ' + browserName,
      )
      const sources = [...new Set([...html.matchAll(/[?&]dpl=([a-f0-9]{40})/g)].map((x) => x[1]))]
      assert.deepEqual(
        sources,
        [config.functionalSource],
        'Host HTML/assets differ from the qualified source',
      )
      hostDocument = {
        path: '/login',
        status: root.status,
        serializedShell: delivered,
        deploymentId: sources[0],
        anonymous: true,
      }
    }
    if (browserName === 'webkit' && !request.hostShellFixture) {
      const actual = await fetch(frameUrl, {
        signal: AbortSignal.timeout(15000),
        redirect: 'error',
      })
      assert.equal(actual.status, 200)
      assert.equal(
        await actual.text(),
        core.buildClassicShellPage([parentOrigin]),
        'Host shell differs from canonical Core',
      )
      for (const [key, value] of Object.entries(core.classicShellHostHeaders()))
        assert.equal(actual.headers.get(key), value, 'Host ' + key)
      const hostHead = await fetch(frameUrl, { method: 'HEAD', signal: AbortSignal.timeout(15000) })
      assert.equal(hostHead.status, 200)
      assert.equal(await hostHead.text(), '')
      const hostPost = await fetch(frameUrl, { method: 'POST', signal: AbortSignal.timeout(15000) })
      assert.equal(hostPost.status, 405)
      assert.equal(hostPost.headers.get('allow'), 'GET, HEAD')
      await hostPost.arrayBuffer()
    }
    const context = await browser.newContext()
    if (request.focusDiagnostic) {
      await context.addInitScript(() => {
        window.__lg07FocusEvents = []
        window.__lg07CoreListeners = []
        window.__lg07Timers = []
        if (location.hostname.endsWith('workers.dev')) {
          const listen = window.addEventListener.bind(window)
          window.addEventListener = (type, callback, options) => {
            if ((type === 'focus' || type === 'blur') && typeof callback === 'function') {
              const entry = {
                type,
                registeredAt: Date.now(),
                source: String(callback).slice(0, 180),
                calls: [],
              }
              window.__lg07CoreListeners.push(entry)
              return listen(
                type,
                function (event) {
                  entry.calls.push({
                    at: Date.now(),
                    phase: event.eventPhase,
                    targetWindow: event.target === window,
                  })
                  return callback.call(this, event)
                },
                options,
              )
            }
            return listen(type, callback, options)
          }
          const timeout = window.setTimeout.bind(window)
          window.setTimeout = (callback, delay, ...args) => {
            if (typeof callback !== 'function') return timeout(callback, delay, ...args)
            const entry = {
              at: Date.now(),
              delay,
              firedAt: null,
              source: String(callback).slice(0, 180),
            }
            if (window.__lg07Timers.length < 30) window.__lg07Timers.push(entry)
            return timeout(
              function (...passed) {
                entry.firedAt = Date.now()
                return callback.apply(this, passed)
              },
              delay,
              ...args,
            )
          }
        }
        for (const type of ['focus', 'blur']) {
          addEventListener(
            type,
            (event) => {
              if (window.__lg07FocusEvents.length >= 50) return
              window.__lg07FocusEvents.push({
                type,
                at: Date.now(),
                trusted: event.isTrusted,
                windowTarget: event.target === window,
                phase: event.eventPhase,
                target: event.target?.tagName ?? 'window',
                ready: document.readyState,
                hasFocus: document.hasFocus(),
                active: document.activeElement?.tagName,
                activeTitle: document.activeElement?.getAttribute('title'),
              })
            },
            true,
          )
        }
      })
    }
    let page
    const errors = []
    const consoleMessages = []
    try {
      await context.route('**/*', async (route) => {
        const url = route.request().url()
        if (url === fixtureUrl)
          return route.fulfill({
            status: 200,
            contentType: 'text/html',
            headers: {
              'cross-origin-opener-policy': 'same-origin',
              'cache-control': 'no-store',
            },
            body: hostHtmlFor(frameUrl),
          })
        if (url === frameUrl) {
          if (browserName !== 'webkit' || !request.hostShellFixture) return route.continue()
          assert.equal(target, 'staging', 'Fixture cannot qualify production')
          const answer = core.classicShellHostResponse(
            new Request(frameUrl, { method: route.request().method() }),
            { STUDIO_CLASSIC_SHELL_ENABLED: '1', STUDIO_PRO_RUNTIME_URL: config.runtime },
          )
          return route.fulfill({
            status: answer.status,
            headers: Object.fromEntries(answer.headers),
            body: await answer.text(),
          })
        }
        return route.abort()
      })
      page = await context.newPage()
      page.on('console', (message) => {
        if (consoleMessages.length < 25)
          consoleMessages.push({ type: message.type(), text: message.text() })
      })
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(fixtureUrl)
      await page.bringToFront()
      await page.waitForFunction(() => window.lg07?.state.ready, null, { timeout: 15000 })
      const captures = []
      for (const seq of [1, 3]) {
        await page.evaluate(
          ({ doc, seq }) => {
            window.lg07.pending = { doc, seq }
          },
          {
            doc: program(seq),
            seq,
          },
        )
        await page.getByRole('button', { name: 'Rodar LG07', exact: true }).click()
        await page.waitForFunction(
          (seq) =>
            window.lg07.state.child.some((x) => x.seq === seq) &&
            window.lg07.state.loaded.includes(seq),
          seq,
          { timeout: 15000 },
        )
        const state = await page.evaluate(() => window.lg07.state)
        assert.equal(
          state.child.find((x) => x.seq === seq).parentReadable,
          false,
          'Inner sandbox lost',
        )
        assert.deepEqual(state.forged, [], 'Child forged shell lifecycle')
        await page.evaluate(
          (seq) => window.lg07.send({ type: 'lg07:input', value: 'Lia-' + seq }),
          seq,
        )
        await page.waitForFunction(
          (seq) => window.lg07.state.input.some((x) => x.seq === seq && x.value === 'Lia-' + seq),
          seq,
          { timeout: 15000 },
        )
        if (browserName !== 'firefox') {
          await page.waitForFunction(
            (seq) => window.lg07.state.focus.some((x) => x.seq === seq),
            seq,
            { timeout: 15000 },
          )
          await page.keyboard.press('ArrowUp')
          await page.waitForFunction(
            (seq) =>
              window.lg07.state.keys.some((x) => x.seq === seq && x.key === 'ArrowUp' && x.trusted),
            seq,
            { timeout: 15000 },
          )
        }
        const capture = await pixel(page)
        assert.deepEqual(capture.rgb, [0, 128, 0])
        captures.push({ seq, ...capture })
        if (seq === 1) {
          await page.evaluate(() => {
            window.lg07.pending = {
              doc: '<!doctype html><body style="background:white"></body>',
              seq: 2,
            }
          })
          await page.getByRole('button', { name: 'Parar LG07', exact: true }).click()
          await page.waitForFunction(() => window.lg07.state.loaded.includes(2), null, {
            timeout: 15000,
          })
          const stopped = await pixel(page)
          assert.deepEqual(stopped.rgb, [255, 255, 255])
          captures.push({ seq: 2, ...stopped })
        }
      }
      assert.deepEqual(errors, [])
      cases.push({
        parentOrigin,
        frameUrl,
        hostDocument,
        canonicalHostDelivery: browserName === 'webkit',
        shellResponseIntercepted: browserName === 'webkit' && Boolean(request.hostShellFixture),
        renderStopRestart: true,
        inputRoundTrip: true,
        opaqueSandbox: true,
        forgedLifecycleRefused: true,
        captures,
        nativeKeyboardHere: browserName !== 'firefox',
        firefoxNativeKeyboardProof:
          browserName === 'firefox' ? 'preview-shell.spec.ts WebDriver case' : null,
      })
    } catch (error) {
      const frames = []
      for (const frame of page?.frames() ?? []) {
        const info = await frame
          .evaluate(() => ({
            url: location.href,
            hasFocus: document.hasFocus(),
            ready: document.readyState,
            events: window.__lg07FocusEvents,
            coreListeners: window.__lg07CoreListeners,
            timers: window.__lg07Timers,
            active: {
              tag: document.activeElement?.tagName,
              title: document.activeElement?.getAttribute('title'),
            },
            userActivation: navigator.userActivation
              ? {
                  active: navigator.userActivation.isActive,
                  had: navigator.userActivation.hasBeenActive,
                }
              : null,
            children: Array.from(document.querySelectorAll('iframe')).map((x) => ({
              title: x.title,
              allow: x.allow,
              sandbox: x.getAttribute('sandbox'),
            })),
          }))
          .catch((error) => ({ unavailable: error.message }))
        frames.push(info)
      }
      const probes = []
      if (request.focusDiagnostic && browserName === 'webkit' && page) {
        try {
          const shellFrame = page.frames().find((x) => x.url() === shellUrl)
          if (shellFrame) {
            await shellFrame.evaluate(() => {
              const frame = document.querySelector('iframe')
              if (document.activeElement === frame) frame?.blur()
              frame?.focus()
            })
            await page.waitForTimeout(100)
            probes.push({
              action: 'call-existing-inner-focus-directly',
              state: await page.evaluate(() => window.lg07.state),
            })
            await page.keyboard.press('ArrowUp')
            await page.waitForTimeout(100)
            probes.push({
              action: 'native-key-after-direct-focus',
              state: await page.evaluate(() => window.lg07.state),
            })
            await page
              .locator('iframe[title="Pré-visualização"]')
              .click({ position: { x: 160, y: 120 }, timeout: 3000 })
            await page.keyboard.press('ArrowDown')
            await page.waitForTimeout(100)
            probes.push({
              action: 'native-click-on-game-and-key',
              state: await page.evaluate(() => window.lg07.state),
            })
          }
        } catch (diagnosticError) {
          probes.push({ diagnosticError: diagnosticError.message })
        }
      }
      const state = await page
        ?.evaluate(() => ({
          state: window.lg07?.state,
          hasFocus: document.hasFocus(),
          active: {
            tag: document.activeElement?.tagName,
            title: document.activeElement?.getAttribute('title'),
          },
        }))
        .catch(() => null)
      await fs.writeFile(
        new URL(
          '../../../.cache/lg07/public-' + target + '-' + browserName + '-failure.json',
          import.meta.url,
        ),
        JSON.stringify(
          {
            at: new Date().toISOString(),
            parentOrigin,
            browserName,
            error: error.message,
            frames,
            probes,
            state,
            errors,
            consoleMessages,
          },
          null,
          2,
        ) + '\n',
      )
      throw error
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
const receipt = {
  at: new Date().toISOString(),
  status:
    browserName === 'webkit' && request.hostShellFixture
      ? 'HOST_SHELL_FIXTURE_PASSED'
      : 'PUBLIC_SHELL_PASSED',
  target,
  browserName,
  workflow: Number(process.env.GITHUB_RUN_ID),
  workflowSource: process.env.GITHUB_SHA,
  candidateSource: request.candidateSource,
  localFunctionalQualificationRun:
    request.localQualificationRuns?.[browserName] ??
    request.localQualificationRun ??
    Number(process.env.GITHUB_RUN_ID),
  mode: request.mode,
  functionalSource: config.functionalSource,
  shellSha256: createHash('sha256').update(bytes).digest('hex'),
  exactCorePage: true,
  exactHeaders: true,
  postRefused: true,
  headPassed: true,
  cases,
  hostFixtureIntercepted: true,
  hostedShellQualifiedHere: !(browserName === 'webkit' && request.hostShellFixture),
  hostedLoggedAppQualifiedHere: false,
  realCoursesChanged: false,
  remoteProjectMutation: false,
  browserProcessesClosed: true,
  localHeavyExecution: false,
}
const output = fileURLToPath(
  new URL('../../../.cache/lg07/public-' + target + '-' + browserName + '.json', import.meta.url),
)
await fs.writeFile(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' })
console.log(JSON.stringify({ status: receipt.status, target, browserName, parents: cases.length }))
