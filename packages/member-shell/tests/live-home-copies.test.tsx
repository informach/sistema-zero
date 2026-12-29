import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { LiveCatalogView } from '@sistemazero/core/live'
import { homeCopyItems } from '../src/components/live/live-home-copies'

/** Item 10: o projeto de casa aparece só nas vagas ativas de oficinas Kids com a criança escolhida. */
test('só vaga ativa, com criança, em oficina Kids', () => {
  const cohort = (id: string, audience: 'kids' | 'adult') => ({
    id,
    title: id,
    course: { id, slug: id, title: id, audience },
  })
  const catalog = {
    programs: [],
    sessions: [],
    cohorts: [cohort('kids', 'kids'), cohort('adulto', 'adult')],
    enrollments: [
      { id: 'a', cohortId: 'kids', learnerId: 'bia', status: 'active' },
      { id: 'b', cohortId: 'kids', learnerId: null, status: 'active' },
      { id: 'c', cohortId: 'kids', learnerId: 'leo', status: 'held' },
      { id: 'd', cohortId: 'adulto', learnerId: 'mae', status: 'active' },
    ],
  } as unknown as LiveCatalogView
  expect(homeCopyItems(catalog).map((item) => item.enrollment.id)).toEqual(['a'])
})

test('a família escolhe e aceita pelo Família (happy-dom em processo próprio)', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/live-home-copies.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 20_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out + err).toContain('2 pass')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 25_000)
