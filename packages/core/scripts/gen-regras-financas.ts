/** Regerar com bun packages/core/scripts/gen-regras-financas.ts ao editar as cenas.
 * Uma tabela de regras sem as ilustrações, dicas, enunciados ou exemplos. Os
 * validadores são síncronos e também atendem ao servidor e ao editor. */
import { writeFileSync } from 'node:fs'
import {
  carregarEdicao,
  EDICOES,
  type EdicaoDeFinancas,
} from '../src/activity-games/edicoes-financas'

import avancado from '../src/activity-games/vila-avancado.json'
import basico from '../src/activity-games/vila-cenas.json'
import intermediario from '../src/activity-games/vila-intermediario.json'

export async function gerarRegras() {
  const regras: unknown[] = []
  const ids = new Map<string, number>()
  const edicoes: Partial<Record<EdicaoDeFinancas, [string, number[]][]>> = {}
  for (const tier of EDICOES) {
    const jogos = await carregarEdicao(tier)
    edicoes[tier] = jogos.map(({ title, rounds }) => [
      title,
      rounds.map((rodada) => {
        const { kind, init, bounds, visual, proof, testLimit, forecast } = rodada
        const regra = {
          kind,
          init,
          bounds,
          proof: proof ? true : undefined,
          testLimit,
          visual:
            kind === 'split' && typeof visual?.total === 'number'
              ? { total: visual.total }
              : undefined,
          forecast: forecast ? ['', ...forecast.slice(1)] : undefined,
        }
        const chave = JSON.stringify(regra)
        const id = ids.get(chave)
        if (id !== undefined) return id
        ids.set(chave, regras.length)
        return regras.push(regra) - 1
      }),
    ])
  }
  return { regras, edicoes }
}

export function regrasDaVila() {
  return Object.fromEntries(
    Object.entries({ basico, intermediario, avancado }).map(([nivel, missoes]) => [
      nivel,
      missoes.map(({ id, title, rounds }) => ({
        id,
        title,
        rounds: rounds.map(({ mode, p, opts }) => ({ mode, p, opts: opts.length })),
      })),
    ]),
  )
}
if (import.meta.main) {
  writeFileSync(
    new URL('../src/activity-games/regras-vila.generated.json', import.meta.url),
    JSON.stringify(regrasDaVila()) + '\n',
  )

  writeFileSync(
    new URL('../src/activity-games/regras-financas.generated.json', import.meta.url),
    JSON.stringify(await gerarRegras()) + '\n',
  )
}
