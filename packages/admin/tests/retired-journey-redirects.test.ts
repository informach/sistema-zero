import { describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Trilhas por faixa (U4): os editores da Jornada e a fila das Maestrias saíram do Admin. O endereço
 * guardado por alguém da equipe leva a Faixas e trilhas (308), e nenhuma página antiga sobrou.
 */

interface ConfigComRedirects {
  redirects?: () => Promise<{ source: string; destination: string; permanent: boolean }[]>
}

const RETIRED = [
  '/admin/professor/jornada',
  '/admin/professor/jornada-kids',
  '/admin/professor/jornada-adulta',
  '/admin/professor/maestrias',
]

describe('os endereços antigos da Jornada no Admin', () => {
  test('levam a Faixas e trilhas, com 308', async () => {
    const config = (await import('../next.config')).default as ConfigComRedirects
    const all = (await config.redirects?.()) ?? []
    expect(all.filter((entry) => RETIRED.includes(entry.source))).toEqual(
      RETIRED.map((source) => ({ source, destination: '/admin/faixas', permanent: true })),
    )
  })

  test('as páginas antigas não existem mais (o redirecionamento não esconde uma página viva)', () => {
    for (const source of RETIRED)
      expect(existsSync(join(import.meta.dir, '../src/app', source))).toBe(false)
    expect(existsSync(join(import.meta.dir, '../src/app/admin/faixas/page.tsx'))).toBe(true)
  })
})

/**
 * Lote FE: a tela antiga das trilhas (Cursos e trilhas › Trilhas, Lote 9) saiu. A Matriz de Faixas
 * e trilhas lista todas as trilhas, inclusive as livres, as dos pais e as "outras".
 */
describe('o endereço antigo das trilhas no Admin', () => {
  test('leva à Matriz de trilhas, com 308', async () => {
    const config = (await import('../next.config')).default as ConfigComRedirects
    const all = (await config.redirects?.()) ?? []
    expect(all.filter((entry) => entry.source === '/admin/membros/trilhas')).toEqual([
      { source: '/admin/membros/trilhas', destination: '/admin/faixas/matriz', permanent: true },
    ])
  })

  test('a página antiga e as rotas do BFF dela não existem mais', () => {
    for (const path of [
      'admin/membros/trilhas',
      'api/editorial/tracks',
      'api/editorial/track-order',
    ])
      expect(existsSync(join(import.meta.dir, '../src/app', path))).toBe(false)
    expect(existsSync(join(import.meta.dir, '../src/app/admin/faixas/matriz/page.tsx'))).toBe(true)
  })
})
