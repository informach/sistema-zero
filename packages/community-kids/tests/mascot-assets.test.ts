import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, resolve } from 'node:path'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DIALOGUE_POSES } from '../../admin/src/lib/types'
import { KidsMascot, type MascotExpression, ZAPPY_SRC } from '../src/components/kids/mascot'

test('a decorative loading pose renders without preloading a discarded fallback', () => {
  const html = renderToStaticMarkup(createElement(KidsMascot, { expression: 'thinking' }))
  expect(html).toContain('<img')
  expect(html).toContain(ZAPPY_SRC.thinking)
  expect(html).not.toContain('rel="preload"')
})

test('a pose parada é o desenho flat 2D, igual no Kids e no que vai aos outros apps', async () => {
  for (const pose of Object.keys(ZAPPY_SRC) as MascotExpression[]) {
    expect(ZAPPY_SRC[pose]).toBe(`/zappy/${pose}.webp`)
    const [kids, comum] = await Promise.all([
      readFile(resolve(import.meta.dir, '../public', `zappy/${pose}.webp`)),
      readFile(resolve(import.meta.dir, '../../member-shell/assets/lesson', `zappy-${pose}.webp`)),
    ])
    expect(kids.equals(comum)).toBe(true)
  }
  for (const pose of DIALOGUE_POSES) expect(ZAPPY_SRC[pose]).toBeTruthy()
})

test('the same verified media can be installed in Admin, Kids and adult public roots', async () => {
  const prefix = resolve(tmpdir(), 'sz-edisvg-public-')
  const temporary = await mkdtemp(prefix)
  try {
    const script = resolve(import.meta.dir, '../../edisvg/scripts/sync-assets.ts')
    for (const app of ['admin', 'kids', 'adulto']) {
      const publicRoot = resolve(temporary, app)
      execFileSync(process.execPath, [script, publicRoot], { stdio: 'pipe', windowsHide: true })
      for (const pose of DIALOGUE_POSES) {
        const bytes = await readFile(
          resolve(publicRoot, 'edisvg', basename(BUILTIN_ART[pose].poster.url)),
        )
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(
          BUILTIN_ART[pose].poster.sha256,
        )
      }
    }
  } finally {
    expect(temporary.startsWith(prefix)).toBe(true)
    await rm(temporary, { recursive: true, force: true })
  }
})
