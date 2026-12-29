import { describe, expect, it } from 'bun:test'
import { cenaVivaExamples } from '../official-extensions/cena-viva/examples'
import { trainingGameExamples } from '../official-extensions/training-game/examples'
import { SERVER_EXAMPLES_INDEX } from './serverExamples'
import { buildServerExamplesIndex } from './serverExamplesBuilder'

describe('server-examples (índice distilado p/ o tutor)', () => {
  it('o gerado está em dia com os catálogos — senão rode `bun run gen:server-examples`', () => {
    expect(SERVER_EXAMPLES_INDEX).toEqual(buildServerExamplesIndex())
  })

  it('preserva os exemplos anteriores, inclui Jogo de Treino e mantém mecânicas pesquisáveis', () => {
    // 160 → 161 no lote 10 do review 3D ("Caça às Estrelas", Mundo 3D).
    // 161 → 163 no lote 12 ("Arena dos Cristais" e "Herói do Molda", Jogo 3D Avançado).
    // 163 → 164: "Noite das Fogueiras" (Jogo 3D Avançado, cobertura total dos blocos).
    // 164 → 183: 19 receitas executáveis fecham a cobertura dos blocos 2D.
    // 183 → 185: A Vila e a Floresta nos dois motores.
    // A extensão nova cresce pelo catálogo oficial, sem substituir exemplos anteriores.
    const newer = new Set(['jogo-de-treino', 'cena-viva'])
    expect(SERVER_EXAMPLES_INDEX.filter((entry) => !newer.has(entry.extension ?? '')).length).toBe(
      185,
    )
    expect(
      SERVER_EXAMPLES_INDEX.filter((entry) => entry.extension === 'cena-viva')
        .map((entry) => entry.key)
        .sort(),
    ).toEqual(cenaVivaExamples.map((example) => `cena-viva:${example.name}`).sort())
    expect(
      SERVER_EXAMPLES_INDEX.filter((entry) => entry.extension === 'jogo-de-treino')
        .map((entry) => entry.key)
        .sort(),
    ).toEqual(trainingGameExamples.map((example) => `jogo-de-treino:${example.name}`).sort())
    for (const entry of SERVER_EXAMPLES_INDEX) {
      expect(entry.promise.length).toBeGreaterThan(0)
      expect(entry.scenario.length).toBeGreaterThan(0)
      expect(entry.blockTypes.length).toBeGreaterThan(0)
    }
  })
})
