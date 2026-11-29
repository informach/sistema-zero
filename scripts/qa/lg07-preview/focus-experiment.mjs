import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { createHash } from 'node:crypto'

export async function runFocusExperiment({
  engines,
  core,
  config,
  shellUrl,
  bytes,
  hostHtml,
  program,
  request,
}) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(bytes, core.buildClassicShellPage(config.origins))
  const timer = 'setTimeout(() => { if (cascaComFoco) focarJogo(); }, 0);'
  assert.equal(bytes.split(timer).length, 2, 'Canonical focus scheduling changed')
  const variants = [
    { name: 'published-network-control', body: null },
    { name: 'native-early-delegation', body: bytes, earlyDelegation: true },
    { name: 'native-early-synchronous-focus', body: bytes.replace(timer, 'if (cascaComFoco) focarJogo();'), earlyDelegation: true },
    { name: 'native-early-microtask-focus', body: bytes.replace(timer, 'queueMicrotask(() => { if (cascaComFoco) focarJogo(); });'), earlyDelegation: true },
    { name: 'same-origin-canonical-shell', body: bytes, sameOrigin: true },
    { name: 'fulfilled-unchanged-control', body: bytes },
    {
      name: 'dom-guard-same-timer',
      body: bytes.replace(
        timer,
        'setTimeout(() => { if (document.hasFocus() && document.activeElement !== frame) focarJogo(); }, 0);',
      ),
    },
    {
      name: 'animation-frame',
      body: bytes.replace(
        timer,
        'requestAnimationFrame(() => { if (cascaComFoco) focarJogo(); });',
      ),
    },
    {
      name: 'message-channel-task',
      body: bytes.replace(
        timer,
        'const task = new MessageChannel(); task.port1.onmessage = () => { task.port1.close(); task.port2.close(); if (cascaComFoco) focarJogo(); }; task.port2.postMessage(null);',
      ),
    },
    {
      name: 'capture-window-focus',
      body: bytes
        .replace(
          "addEventListener('focus', () => {",
          "addEventListener('focus', (event) => { if (event.target !== window) return;",
        )
        .replace(
          '  });\n  for (const origin of allowed)',
          '  }, true);\n  for (const origin of allowed)',
        ),
    },
  ]
  const browser = await engines.webkit.launch()
  const cases = []
  const parentOrigin = config.origins[0]
  const fixture = parentOrigin + '/__lg07_qa__/focus-experiment'
  try {
    for (const variant of variants) {
      const variantUrl = variant.sameOrigin ? parentOrigin + '/__lg07_qa__/same-origin-shell' : shellUrl
      let variantHost = hostHtml.replaceAll(JSON.stringify(shellUrl), JSON.stringify(variantUrl))
      if (variant.earlyDelegation) variantHost = variantHost.replace('window.lg07.load(pending.doc, pending.seq)', 'frame.focus(); window.lg07.load(pending.doc, pending.seq)')
      const context = await browser.newContext()
      const errors = []
      let page
      try {
        await context.route('**/*', async (route) => {
          const url = route.request().url()
          if (url === fixture)
            return route.fulfill({
              status: 200,
              contentType: 'text/html',
              headers: {
                'cross-origin-opener-policy': 'same-origin',
                'cache-control': 'no-store',
              },
              body: variantHost,
            })
          if (url === variantUrl)
            return variant.body === null
              ? route.continue()
              : route.fulfill({
                  status: 200,
                  headers: core.classicShellHeaders(config.origins),
                  body: variant.body,
                })
          return route.abort()
        })
        page = await context.newPage()
        page.setDefaultTimeout(5000)
        page.on('pageerror', (error) => errors.push(error.message))
        await page.goto(fixture)
        await page.bringToFront()
        await page.waitForFunction(() => window.lg07?.state.ready, null, { timeout: 15000 })
        await page.evaluate((doc) => {
          window.lg07.pending = { doc, seq: 1 }
        }, program(1))
        const started = Date.now()
        await page.getByRole('button', { name: 'Rodar LG07', exact: true }).click()
        await page.waitForFunction(
          () =>
            window.lg07.state.child.some((x) => x.seq === 1) &&
            window.lg07.state.loaded.includes(1),
          null,
          { timeout: 15000 },
        )
        const focused = await page
          .waitForFunction(() => window.lg07.state.focus.some((x) => x.seq === 1), null, {
            timeout: 3000,
          })
          .then(
            () => true,
            () => false,
          )
        const focusWaitMs = Date.now() - started
        await page.keyboard.press('ArrowUp')
        const key = await page
          .waitForFunction(
            () =>
              window.lg07.state.keys.some((x) => x.seq === 1 && x.key === 'ArrowUp' && x.trusted),
            null,
            { timeout: 1000 },
          )
          .then(
            () => true,
            () => false,
          )
        const state = await page.evaluate(() => window.lg07.state)
        assert.equal(state.child.find((x) => x.seq === 1)?.parentReadable, false)
        assert.deepEqual(state.forged, [])
        cases.push({
          variant: variant.name,
          interceptedShell: variant.body !== null,
          bodySha256: createHash('sha256')
            .update(variant.body ?? bytes)
            .digest('hex'),
          focused,
          focusWaitMs,
          nativeTrustedKey: key,
          state,
          errors,
        })
      } catch (error) {
        cases.push({ variant: variant.name, error: error.message, errors })
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
  const receipt = {
    at: new Date().toISOString(),
    status: 'FOCUS_EXPERIMENT_ONLY',
    workflow: Number(process.env.GITHUB_RUN_ID),
    source: process.env.GITHUB_SHA,
    candidate: request.candidateSource,
    browserName: 'webkit',
    parentOrigin,
    baselineSha256: createHash('sha256').update(bytes).digest('hex'),
    productionQualification: false,
    activationPerformed: false,
    browserProcessesClosed: true,
    cases,
  }
  await fs.writeFile(
    new URL('../../../.cache/lg07/public-staging-webkit-focus-experiment.json', import.meta.url),
    JSON.stringify(receipt, null, 2) + '\n',
  )
  console.log(
    JSON.stringify({
      status: receipt.status,
      cases: cases.map((x) => ({
        variant: x.variant,
        focused: x.focused,
        nativeTrustedKey: x.nativeTrustedKey,
        focusWaitMs: x.focusWaitMs,
        error: x.error,
      })),
    }),
  )
}
