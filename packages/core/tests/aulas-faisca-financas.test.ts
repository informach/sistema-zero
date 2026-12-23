import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

// Referência independente dos JSONs de autoria. Os dois valores são os gestos consecutivos.
const aulas = [
  [
    ['loja', 3, 2],
    ['celular', 2, 3],
  ],
  [
    ['desenho', 1, 2],
    ['sobrou', 2, 2],
  ],
  [
    ['precos', 1, 2],
    ['caminho', 2, 2],
  ],
  [
    ['guardar', 1, 3],
    ['prazo', 1, 2],
  ],
  [
    ['devolver', 2, 1],
    ['governo', 2, 1],
  ],
  [
    ['valor', 2, 1],
    ['feira', 1, 2],
  ],
] as const

for (const [i, casos] of aulas.entries()) {
  test(`Educação financeira · Faísca · aula ${i + 1} · o servidor reconstrói os dois momentos`, () => {
    const file = `${import.meta.dir}/../../../docs/aulas-interativas/faisca/educacao-financeira/nativo/aula-${i + 1}.manifesto.json`
    const manifesto = JSON.parse(readFileSync(file, 'utf8'))
    expect(isLearningManifest(manifesto)).toBe(true)
    expect(manifesto.sections.at(-1).completion.blockIds).toEqual(['faca-voce'])
    expect(manifesto.retireBlockKeys).toEqual([
      'ponte-1',
      'ponte-2',
      ...(i === 0 ? ['consulta'] : []),
    ])
    expect(manifesto.blocks.map((block: { key: string }) => block.key)).toEqual([
      'video-1',
      'video-2',
      'faca-voce',
    ])
    const block = manifesto.blocks.at(-1).content
    if (!isInteractiveBlock(block) || block.activity.type !== 'faisca-game') throw Error(file)
    expect(block.required).toBe(true)
    expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
    expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('"solution"')
    expect(block.activity.momentos.length).toBe(2)
    const respostas: Record<string, string | number> = {}
    for (const [j, [cena, inicio, fim]] of casos.entries()) {
      const config = block.activity.momentos[j]!.interaction.config
      if (config.mechanic !== 'aula_financas' || config.cena !== cena) throw Error(cena)
      const state = createFaiscaGameState(config)
      const movidas = ['loja', 'celular', 'sobrou', 'caminho', 'guardar'].includes(cena)
        ? Array.from({ length: inicio }, (_, i) => i).reverse()
        : []
      const answer = (changes: Record<string, unknown>) =>
        JSON.stringify({ ...state, play: { ...state.play, inicio, fim, movidas, ...changes } })
      const testar = (changes: Record<string, unknown>) =>
        evaluateLearningNoServidor(block, {
          ...respostas,
          momento: j,
          [`estado${j}`]: answer(changes),
        })
      const parcial = testar({ fim: null })
      expect(parcial.passed).toBe(false)
      expect(parcial.momento?.marks).toContain('etapa-2')
      const errada = testar({
        fim: fim === 2 ? (cena === 'loja' || cena === 'caminho' ? 3 : 1) : 2,
      })
      expect(errada.momento?.result).toBe('not_yet')
      expect(errada.momento?.marks).toContain('ajustar')
      if (movidas.length) {
        expect(testar({ movidas: [] }).momento?.result).not.toBe('passed')
        expect(testar({ movidas: [0, 0] }).momento?.result).not.toBe('passed')
      } else expect(testar({ inicio: inicio === 1 ? 2 : 1 }).momento?.result).not.toBe('passed')
      expect(testar({ cena: 'desconhecida' }).momento?.result).not.toBe('passed')
      expect(testar({ cena: cena === 'loja' ? 'celular' : 'loja' }).momento?.result).not.toBe(
        'passed',
      )
      const certo = testar({})
      expect(certo.momento?.result).toBe('passed')
      expect(certo.passed).toBe(j === 1)
      respostas[`estado${j}`] = answer({})
    }
    expect(
      evaluateLearningNoServidor(block, { momento: 1, estado1: respostas.estado1! }).passed,
    ).toBe(false)
  })
}

test('aula 4 publicada antes da contagem continua aceitando a origem e as duas caixas abertas', () => {
  const file = `${import.meta.dir}/../../../docs/aulas-interativas/faisca/educacao-financeira/nativo/aula-4.manifesto.json`
  const manifesto = JSON.parse(readFileSync(file, 'utf8'))
  const block = manifesto.blocks.at(-1).content
  const [guardar, prazo] = block.activity.momentos.map(
    (m: { interaction: unknown }) => m.interaction,
  )
  delete guardar.config.versaoCaixas
  delete prazo.config.versaoCaixas
  guardar.solution.fim = [1]
  prazo.solution.fim = [1, 2]
  expect(isLearningManifest(manifesto)).toBe(true)
  expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
  const responder = (config: typeof guardar.config, movidas: number[], fim: number) => {
    const state = createFaiscaGameState(config)
    return JSON.stringify({ ...state, play: { ...state.play, inicio: 1, movidas, fim } })
  }
  const estado0 = responder(guardar.config, [0], 1)
  for (const fim of [1, 2]) {
    const estado1 = responder(prazo.config, [], fim)
    expect(evaluateLearningNoServidor(block, { momento: 1, estado0, estado1 }).passed).toBe(true)
  }
  prazo.config.versaoCaixas = 2
  expect(isFaiscaGameActivityCompleta(block.activity)).toBe(false)
})
