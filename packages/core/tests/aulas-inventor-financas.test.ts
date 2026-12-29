import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

// Expectativas independentes da produção editorial. Índices seguem a ordem visual de cada quadro.
const quadros: [number[], number, string][] = [
  [[0, 1, 2], 2, 'As duas'],
  [[1, 2], 0, 'Não'],
  [[1, 2, 0], 1, 'Pode esperar'],
  [[0, 2, 3], 2, 'Sim'],
  [[1, 2, 0], 1, 'Loja B'],
  [[2, 1, 3], 0, 'Não'],
  [[1, 2, 0], 2, 'Sim'],
  [[2, 0, 1], 1, 'Fica abaixo'],
  [[2, 1, 0], 0, 'Não'],
  [[2, 0, 1], 2, 'R$ 2'],
  [[3, 1, 2], 1, 'R$ 80'],
  [[3, 0, 2], 0, 'Não cobre'],
  [[2, 3, 0], 2, 'Sim'],
  [[1, 3], 0, 'R$ 240'],
  [[0, 2, 3], 1, 'Mais'],
  [[1, 2, 0], 2, 'A'],
  [[1, 2, 0], 0, 'Contrato A'],
  [[3, 2, 0], 1, 'Sim'],
  [[2, 1, 0], 2, '8 de junho'],
  [[2, 0, 1], 1, 'Sim'],
  [[3, 2, 1], 0, 'Ação'],
  [[2, 1, 0], 2, 'R$ 15 mil'],
  [[0, 2, 3], 1, 'Positivo'],
  [[3, 1, 2, 0], 0, 'Nem sempre'],
  [[0, 2, 3], 2, 'Loja B'],
  [[2, 0, 3], 0, '15%'],
]
for (let i = 0; i < 13; i++) {
  const casos = quadros.slice(i * 2, i * 2 + 2)
  test(`Educação financeira · Inventor · aula ${i + 1} · o servidor reconstrói os dois momentos`, () => {
    const file = `${import.meta.dir}/../../../docs/aulas-interativas/inventor/educacao-financeira/nativo/aula-${i + 1}.manifesto.json`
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
    for (const [j, [inicio, fim, resultado]] of casos.entries()) {
      const config = block.activity.momentos[j]!.interaction.config
      const cena = i * 2 + j + 1
      if (config.mechanic !== 'aula_ct_financas' || config.cena !== cena) throw Error(file)
      const state = createFaiscaGameState(config)
      const t = config.painel
      const pecas = inicio
      if (!config.previsao) throw Error(file)
      const previsao = config.previsao.opcoes.indexOf(resultado)
      expect(previsao).toBeGreaterThanOrEqual(0)
      const outra = Number(!previsao)
      const answer = (changes: Record<string, unknown>) =>
        JSON.stringify({
          ...state,
          play: { ...state.play, confirmou: true, previsao, fim, pecas, ...changes },
        })
      const testar = (changes: Record<string, unknown>) =>
        evaluateLearningNoServidor(block, {
          ...respostas,
          momento: j,
          [`estado${j}`]: answer(changes),
        })
      const parcial = testar({ fim: null })
      expect(parcial.passed).toBe(false)
      expect(parcial.momento?.marks).toEqual(['etapa-2', 'previsao-certa', `observado-${previsao}`])
      const revisao = testar({ fim: null, previsao: outra })
      expect(revisao.momento?.marks).toEqual([
        'etapa-2',
        'previsao-diferente',
        `observado-${previsao}`,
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
      if (cena === 1) expect(testar({ pecas: [3, 0, 1] }).momento?.result).toBe('passed')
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
