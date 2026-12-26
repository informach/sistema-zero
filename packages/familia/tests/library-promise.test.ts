import { expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  LIBRARY_PROMISE,
  UNSUPPORTED_LEARNING_CLAIM,
} from '../src/components/familia/learn/libraries/library-promise'

/**
 * Jogo de Treino (#37 D): a copy das bibliotecas promete um treino organizado e nunca que a
 * criança "aprende mais" (estudo de 04/12/2026, seção 6; a comparação justa ainda não existe).
 */
const ROOT = join(import.meta.dir, '..', '..')
const LIBRARY_COPY = [
  'familia/src/app/(app)/aprender/bibliotecas',
  'familia/src/components/familia/learn/libraries',
  'familia/src/components/familia/account/subscribe/library-purchase-client.tsx',
  'community-kids/src/app/(app)/bibliotecas',
  'member-shell/src/components/activity-library',
]

/** Nome de jogo não é promessa: este é o de achar o menor caminho num mapa (Computação do Arquiteto). */
const GAME_TITLES = ["'O caminho mais rápido'"]
const copyOf = (file: string) =>
  GAME_TITLES.reduce((text, title) => text.replaceAll(title, ''), readFileSync(file, 'utf8'))

function files(path: string): string[] {
  const full = join(ROOT, path)
  if (!statSync(full).isDirectory()) return [full]
  return readdirSync(full, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.(tsx?|mdx?)$/.test(name))
    .map((name) => join(full, name))
}

test('a régua recusa as promessas de aprender mais e aceita a do treino organizado', () => {
  for (const claim of [
    'Seu filho aprende mais matemática',
    'aprendem melhor com jogos',
    'Aprender mais rápido',
    'garante o aprendizado',
  ])
    expect(UNSUPPORTED_LEARNING_CLAIM.test(claim)).toBe(true)
  expect(UNSUPPORTED_LEARNING_CLAIM.test(LIBRARY_PROMISE)).toBe(false)
  expect(LIBRARY_PROMISE.startsWith('Um treino organizado')).toBe(true)
})

test('a copy das bibliotecas não promete aprender mais e a aba mostra a promessa', () => {
  // O arquivo da régua cita o que ela recusa.
  const scanned = LIBRARY_COPY.flatMap(files).filter((file) => !file.endsWith('library-promise.ts'))
  expect(scanned.length > 10).toBe(true)
  const offending = scanned.filter((file) => UNSUPPORTED_LEARNING_CLAIM.test(copyOf(file)))
  expect(offending).toEqual([])
  const page = readFileSync(
    join(ROOT, 'familia/src/app/(app)/aprender/bibliotecas/page.tsx'),
    'utf8',
  )
  expect(page.includes('${LIBRARY_PROMISE}')).toBe(true)
})
