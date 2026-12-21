import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

// Expectativas independentes da produção editorial. Índices seguem a ordem visual de cada quadro.

const quadros: [number[], number, number, number][] = [
  [[0, 1], 1, 25320, 2],
  [[1, 3], 0, 40450, 0],
  [[2, 1, 0], 1, 1000, 1],
  [[1, 2, 3, 0], 1, 15000, 1],
  [[2, 0, 3, 1], 0, 9000, 2],
  [[1, 2, 0], 1, 16000, 0],
  [[2, 1, 0], 0, 2400, 1],
  [[2, 3, 0], 1, 2800, 2],
  [[2, 1, 0], 1, 93200, 1],
  [[1, 0, 2], 1, 69458, 0],
  [[1, 3, 2], 0, 15720, 2],
  [[2, 1, 0], 1, 250, 0],
  [[2, 1, 0], 0, 1667, 1],
  [[2, 0, 1], 2, 1875000, 0],
  [[0, 1, 2, 3], 1, 400, 2],
  [[1, 2, 0], 2, 400, 0],
  [[1, 2, 0], 1, 920, 1],
  [[2, 0, 1], 1, 1000, 2],
  [[2, 0, 1], 0, 500, 1],
  [[2, 1, 3, 0], 1, 15000, 0],
  [[1, 2, 0], 1, 4500, 1],
  [[2, 0, 1], 1, 25000, 2],
  [[0, 2, 3, 4], 2, 600, 0],
  [[2, 3, 1, 0], 1, 400, 2],
  [[2, 0, 1], 0, 185, 1],
  [[1, 0, 2], 2, 63000, 0],
  [[0, 1, 3, 4], 1, 3200, 1],
  [[1, 2, 0], 2, 60000, 1],
]
for (let i = 0; i < 14; i++) {
  const casos = quadros.slice(i * 2, i * 2 + 2)
  test(`Educação financeira · Visionário · aula ${i + 1} · o servidor reconstrói os dois momentos`, () => {
    const file = `${import.meta.dir}/../../../docs/aulas-interativas/visionario/educacao-financeira/nativo/aula-${i + 1}.manifesto.json`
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
    for (const [j, [inicio, previsao, revisao, fim]] of casos.entries()) {
      const config = block.activity.momentos[j]!.interaction.config
      const cena = i * 2 + j + 1
      if (config.mechanic !== 'aula_ct_financas' || config.cena !== cena) throw Error(file)
      const state = createFaiscaGameState(config)
      const t = config.painel
      const pecas = inicio
      if (!config.previsao) throw Error(file)
      if (!config.revisao || !('unidade' in config.revisao)) throw Error(file)
      expect(previsao).toBeGreaterThanOrEqual(0)
      const outra = Number(!previsao)
      const answer = (changes: Record<string, unknown>) =>
        JSON.stringify({
          ...state,
          play: { ...state.play, confirmou: true, previsao, revisao, fim, pecas, ...changes },
        })
      const testar = (changes: Record<string, unknown>) =>
        evaluateLearningNoServidor(block, {
          ...respostas,
          momento: j,
          [`estado${j}`]: answer(changes),
        })
      const inicial = testar({ revisao: null, fim: null })
      expect(inicial.momento?.marks).toContain('revisar')
      expect(inicial.momento?.feedback).toBe(config.revisao.pergunta)
      for (const valor of [
        null,
        undefined,
        Number(!revisao),
        -1,
        100_000_000,
        revisao / 100,
        revisao + 0.5,
        String(revisao),
      ]) {
        expect(testar({ revisao: valor }).momento?.result).not.toBe('passed')
      }
      const mudou = testar({ revisao: Number(!revisao), fim: null }).momento
      expect(mudou?.marks).toContain('ajustar')
      expect(mudou?.feedback).not.toEqual(testar({ fim: Number(!fim) }).momento?.feedback)
      expect(testar({ fim: Number(!fim) }).momento?.feedback).toEqual(
        block.activity.momentos[j]!.interaction.hints[2],
      )
      const parcial = testar({ fim: null })
      expect(parcial.passed).toBe(false)
      expect(parcial.momento?.marks).toEqual([
        'etapa-2',
        'previsao-certa',
        `observado-${previsao}`,
        'revisada',
      ])
      const outraPrevisao = testar({ fim: null, previsao: outra })
      expect(outraPrevisao.momento?.marks).toEqual([
        'etapa-2',
        'previsao-diferente',
        `observado-${previsao}`,
        'revisada',
      ])
      const diferente = testar({ previsao: outra }).momento
      expect(diferente?.result).toBe('passed')
      expect(diferente?.marks).toContain('previsao-diferente')
      expect(diferente?.marks).toContain(`observado-${previsao}`)
      for (const valor of [null, undefined, -1, config.previsao.opcoes.length])
        expect(testar({ previsao: valor }).momento?.result).not.toBe('passed')

      expect(testar({ fim: fim === 0 ? 1 : 0 }).momento?.marks).toContain('ajustar')
      const erro = testar({
        pecas: t.tipo === 'extrato' ? [0] : [pecas[1], pecas[0], ...pecas.slice(2)],
        fim: null,
      })
      expect(erro.momento?.marks).toEqual(['ajustar'])
      expect(testar({ cena: cena === 1 ? 2 : 1 }).momento?.result).not.toBe('passed')
      expect(testar({ confirmou: false }).momento?.result).not.toBe('passed')
      expect(testar({ pecas: [0, 0] }).momento?.result).not.toBe('passed')
      expect(testar({ pecas: [-1] }).momento?.result).not.toBe('passed')
      if (t.tipo === 'extrato')
        expect(testar({ pecas: pecas.slice().reverse() }).momento?.result).toBe('passed')
      if (cena === 1) expect(testar({ pecas: [2, 0] }).momento?.result).toBe('passed')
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
