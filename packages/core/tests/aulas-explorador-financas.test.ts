import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

// Expectativas independentes da produção editorial. Índices seguem a ordem visual de cada quadro.
const quadros: [number[], number][] = [
  [[3], 1],
  [[4], 2],
  [[0, 1, 0], 2],
  [[4], 1],
  [[1, 0], 0],
  [[5], 1],
  [[1], 0],
  [[2], 1],
  [[4], 2],
  [[2], 0],
  [[0, 2, 1], 1],
  [[1], 1],
  [[1], 2],
  [[1], 2],
  [[2], 0],
  [[0], 1],
  [[1], 2],
  [[0], 1],
  [[0, 1, 0], 1],
  [[1, 2, 0], 0],
  [[2], 0],
  [[1], 2],
  [[1, 2, 0], 1],
  [[1, 0, 2], 1],
  [[1], 2],
  [[1, 0, 0, 1], 2],
  [[0], 1],
  [[1, 0], 2],
  [[1], 1],
  [[1, 0, 1], 1],
  [[1, 0, 0], 1],
  [[0, 1, 0], 1],
  [[0], 2],
  [[0], 1],
  [[0, 1, 0], 2],
  [[1, 0], 0],
  [[1], 0],
  [[3], 1],
]
for (let i = 0; i < 19; i++) {
  const casos = quadros.slice(i * 2, i * 2 + 2)
  test(`Educação financeira · Explorador · aula ${i + 1} · o servidor reconstrói os dois momentos`, () => {
    const file = `${import.meta.dir}/../../../docs/aulas-interativas/explorador/educacao-financeira/nativo/aula-${i + 1}.manifesto.json`
    const manifesto = JSON.parse(readFileSync(file, 'utf8'))
    expect(isLearningManifest(manifesto)).toBe(true)
    expect(manifesto.sections.at(-1).completion.blockIds).toEqual(['faca-voce'])
    expect(manifesto.retireBlockKeys).toEqual(['ponte-1', 'ponte-2'])
    const block = manifesto.blocks.at(-1).content
    if (!isInteractiveBlock(block) || block.activity.type !== 'faisca-game') throw Error(file)
    expect(block.required).toBe(true)
    expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
    expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('"solution"')
    expect(block.activity.momentos.length).toBe(2)
    const respostas: Record<string, string | number> = {}
    for (const [j, [inicio, fim]] of casos.entries()) {
      const config = block.activity.momentos[j]!.interaction.config
      const cena = i * 2 + j + 1
      if (config.mechanic !== 'aula_exp_financas' || config.cena !== cena) throw Error(file)
      const state = createFaiscaGameState(config)
      const t = config.painel
      const coluna = t.tipo === 'quadro' ? t.colunas.length - 1 : 0
      const pecas =
        t.tipo === 'moedas'
          ? Array.from({ length: inicio[0]! }, (_, k) => t.total - k - 1)
          : t.tipo === 'pares'
            ? inicio
            : []
      const answer = (changes: Record<string, unknown>) =>
        JSON.stringify({
          ...state,
          play: { ...state.play, inicio, fim, pecas, coluna, ...changes },
        })
      const testar = (changes: Record<string, unknown>) =>
        evaluateLearningNoServidor(block, {
          ...respostas,
          momento: j,
          [`estado${j}`]: answer(changes),
        })
      const parcial = testar({ fim: null })
      expect(parcial.passed).toBe(false)
      expect(parcial.momento?.marks).toContain('etapa-2')

      expect(testar({ fim: fim === 0 ? 1 : 0 }).momento?.marks).toEqual(['etapa-2', 'ajustar'])
      const troca = inicio.map((v, k) => (k === 0 ? (v === 0 ? 1 : 0) : v))
      const erro = testar({ inicio: troca, pecas: t.tipo === 'pares' ? troca : [], fim: null })
      expect(erro.momento?.marks).toEqual(['ajustar'])
      expect(testar({ cena: cena === 1 ? 2 : 1 }).momento?.result).not.toBe('passed')
      expect(testar({ inicio: null }).momento?.result).not.toBe('passed')
      expect(testar({ pecas: [0, 0, 0, 0, 0] }).momento?.result).not.toBe('passed')
      if (t.tipo === 'quadro') expect(testar({ coluna: 0 }).momento?.result).not.toBe('passed')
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
