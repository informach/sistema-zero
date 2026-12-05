import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { multiplayerPythonExecutable } from '../tests/pythonToolchain'
import type {} from './fixtures/multiplayer-native-turtle/main'

const studio = fileURLToPath(new URL('../', import.meta.url))
let source: string, model: string
test.beforeAll(() => {
  source = execFileSync(
    'bun',
    [
      '--no-env-file',
      'build',
      fileURLToPath(new URL('./fixtures/multiplayer-native-turtle/main.ts', import.meta.url)),
      '--target',
      'browser',
      '--format',
      'iife',
    ],
    { cwd: studio, encoding: 'utf8', windowsHide: true },
  )
  const raw: unknown[] = JSON.parse(
    execFileSync(
      multiplayerPythonExecutable(),
      [
        '-I',
        '-B',
        '-X',
        'utf8',
        './src/runtime/python/multiplayer/__tests__/turtle_native_test.py',
        '--appearances',
      ],
      { cwd: studio, encoding: 'utf8', windowsHide: true },
    ),
  )
  model = JSON.stringify(raw[0])
})
test.beforeEach(async ({ page }) => {
  await page.setContent(
    '<!doctype html><html lang="pt-BR"><title>Prova nativa Turtle</title><body style="margin:0"><main aria-label="Jogo de prova"></main></body></html>',
  )
  await page.addScriptTag({ content: source })
  await page.evaluate(async (raw) => {
    window.turtleNativeQA.current = await window.turtleNativeQA.open(raw)
  }, model)
})
test.afterEach(async ({ page }) => {
  await page.evaluate(() => window.turtleNativeQA.current?.close())
})

// Actual CPython source geometry + real frame renderer/Canvas. This does not claim
// a Pyodide controller, room/network, editor approval or runtime release is installed.
test('the real source costume paints once in the confirmed position and is absent from the cover', async ({
  page,
}) => {
  const before = await page.evaluate(() => ({
    source: window.turtleNativeQA.current!.pixel(0, 0),
    frame: window.turtleNativeQA.current!.frames(),
  }))
  expect(before.source).toEqual([0, 0, 255, 255])
  const after = await page.evaluate(async () => {
    const proof = window.turtleNativeQA.current!
    proof.adopt()
    return {
      original: proof.pixel(0, 0),
      native: proof.pixel(80, -40),
      frame: proof.frames(),
      snapshot: await proof.snapshot(),
    }
  })
  expect(after.original).toEqual([255, 255, 255, 255])
  expect(after.native).toEqual([0, 0, 255, 255])
  expect(after.frame).toBe(before.frame)
  expect(after.snapshot.blue).toBe(0)
  expect(after.snapshot.green).toBeGreaterThan(0)
})

test('an actual empty compound removes the native costume without adding a synthetic character', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const proof = window.turtleNativeQA.current!
    proof.adopt()
    await proof.emptyCostume()
    return { original: proof.pixel(0, 0), native: proof.pixel(80, -40) }
  })
  expect(result.original).toEqual([255, 255, 255, 255])
  expect(result.native).toEqual([255, 255, 255, 255])
})

test('source item clicks are removed after adoption while canvas clicks stay available', async ({
  page,
}) => {
  await page.evaluate(() => window.turtleNativeQA.current!.adopt())
  await page.locator('canvas').click({ position: { x: 320, y: 240 } })
  const result = await page.evaluate(() => window.turtleNativeQA.current!.clicks())
  expect(result.events.some((event) => event.type === 'click')).toBe(true)
  expect(result.events.some((event) => event.item !== undefined)).toBe(false)
})

test('one hundred native adoptions and disposals leave no DOM canvas', async ({ page }) => {
  await page.evaluate(() => {
    window.turtleNativeQA.current!.close()
    delete window.turtleNativeQA.current
  })
  const counts = await page.evaluate(async (raw) => {
    const counts: number[] = []
    for (let cycle = 0; cycle < 100; cycle++) {
      const proof = await window.turtleNativeQA.open(raw)
      proof.adopt()
      if (proof.pixel(80, -40).join(',') !== '0,0,255,255')
        throw new Error('Native costume is missing')
      proof.close()
      counts.push(document.querySelectorAll('canvas').length)
    }
    return counts
  }, model)
  expect(counts).toEqual(Array(100).fill(0))
})
