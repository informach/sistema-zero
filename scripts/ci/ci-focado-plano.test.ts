import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { planFocused } from './ci-focado-plano.mjs'

const ws = (
  dir: string,
  deps: string[] = [],
  scripts = { test: 'bun test', typecheck: 'tsc' },
) => ({
  dir,
  name: `@sistemazero/${dir}`,
  scripts,
  deps: deps.map((d) => `@sistemazero/${d}`),
})

describe('plano do CI focado', () => {
  const workspaces = [
    ws('core'),
    ws('members', ['core']),
    ws('member-shell', ['core']),
    ws('community', ['member-shell', 'core']),
    ws('studio', ['core']),
    ws('admin', ['core']),
  ]

  test('só o pacote mexido quando ninguém depende dele', () => {
    const plan = planFocused(workspaces, ['packages/members/src/a.ts', 'docs/x.md'])
    expect(plan.typecheck).toEqual(['@sistemazero/members'])
    expect(plan.tests).toEqual(['@sistemazero/members'])
    expect(plan.membersDb).toBe(true)
  })

  test('quem depende do mexido entra, de forma transitiva', () => {
    const plan = planFocused(workspaces, ['packages/member-shell/src/a.ts'])
    expect(plan.typecheck).toEqual(['@sistemazero/community', '@sistemazero/member-shell'])
    expect(plan.membersDb).toBe(false)
  })

  test('suíte com passo próprio fica para o CI completo e é listada', () => {
    const plan = planFocused(workspaces, ['packages/core/src/a.ts'])
    expect(plan.tests).not.toContain('@sistemazero/studio')
    expect(plan.skippedSeparate).toEqual(['@sistemazero/studio'])
    expect(plan.typecheck).toContain('@sistemazero/studio')
    expect(plan.membersDb).toBe(true)
  })

  test('arquivo fora de packages/ não seleciona pacote', () => {
    const plan = planFocused(workspaces, ['.github/workflows/ci.yml', 'README.md'])
    expect(plan.typecheck).toEqual([])
    expect(plan.tests).toEqual([])
  })
})

/** O passo do banco do members é o mesmo nos dois workflows (comando e variáveis). */
function membersDbStep(path: string) {
  const lines = readFileSync(path, 'utf8').split('\n')
  const start = lines.findIndex(
    (line) => line.trim() === '- name: Testes DB members (Postgres real)',
  )
  if (start < 0) throw new Error(`passo do banco do members ausente em ${path}`)
  const indent = lines[start]!.indexOf('-')
  const body: string[] = []
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim()
    const lead = line.length - line.trimStart().length
    if (trimmed && lead <= indent) break
    if (!trimmed || trimmed.startsWith('#')) continue
    body.push(trimmed)
  }
  return body
}

test('o CI focado roda o banco do members igual ao ci.yml', () => {
  const full = membersDbStep('.github/workflows/ci.yml')
  const focused = membersDbStep('.github/workflows/ci-focado.yml')
  expect(full.length).toBeGreaterThan(10)
  expect(focused).toEqual(full)
})

test('o CI focado cria os bancos que o ci.yml cria para o passo do members', () => {
  const fullText = readFileSync('.github/workflows/ci.yml', 'utf8')
  const focusedText = readFileSync('.github/workflows/ci-focado.yml', 'utf8')
  const databases = membersDbStep('.github/workflows/ci.yml')
    .map((line) => /:55432\/([a-z0-9_]+)\s*$/.exec(line)?.[1])
    .filter((name): name is string => Boolean(name))
  const createdByFull = [...new Set(databases)].filter((name) =>
    fullText.includes(`CREATE DATABASE ${name}"`),
  )
  expect(createdByFull.length).toBeGreaterThan(0)
  const focusedLoop = /for db in ([a-z0-9_ ]+); do/.exec(focusedText)?.[1]?.split(' ') ?? []
  expect([...focusedLoop].sort()).toEqual([...createdByFull].sort())
})
