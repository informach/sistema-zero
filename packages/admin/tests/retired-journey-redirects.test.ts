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
