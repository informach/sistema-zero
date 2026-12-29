import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jogoDaAulaDoRealizador } from '../../../../../../packages/core/src/activity-games/realizador-basico'
import { CANGURU_S } from '../../../../visionario/matematica-olimpica/simulados/provas/canguru-s'
import { OBMEP_3_FASE_1 } from '../../../../visionario/matematica-olimpica/simulados/provas/obmep-3-fase-1'
import { OBMEP_3_FASE_2 } from '../../../../visionario/matematica-olimpica/simulados/provas/obmep-3-fase-2'
import type { ProvaDoVisionario } from '../../../../visionario/matematica-olimpica/simulados/provas/tipos'
import { AULA_DO_REALIZADOR_PELA_DO_VISIONARIO } from './olimpica-aulas'
import { OLIMPICA_CANGURU_S } from './olimpica-canguru-s'
import { OLIMPICA_OBMEP_3_FASE_1 } from './olimpica-obmep-3-fase-1'
import { OLIMPICA_OBMEP_3_FASE_2 } from './olimpica-obmep-3-fase-2'
import type { ProvaDoRealizador } from './tipos'

const AULAS_INTERATIVAS = fileURLToPath(new URL('../../../../', import.meta.url))

/** O título de cada aula da faixa, pelo número do manifesto (`NN-*.manifesto.json`). */
function titulosDasAulas(faixa: string): ReadonlyMap<number, string> {
  const pasta = join(AULAS_INTERATIVAS, faixa, 'matematica-olimpica', 'aulas')
  const titulos = new Map<number, string>()
  for (const nome of readdirSync(pasta)) {
    if (!nome.endsWith('.manifesto.json')) continue
    const { title } = JSON.parse(readFileSync(join(pasta, nome), 'utf8')) as { title: string }
    titulos.set(Number(nome.slice(0, 2)), title)
  }
  return titulos
}

test('toda aula do Visionário (1–42) vai para uma aula do Realizador (1–68) de mesmo título', () => {
  const visionario = titulosDasAulas('visionario')
  const realizador = titulosDasAulas('realizador')
  expect(visionario.size).toBe(42)
  expect(realizador.size).toBe(68)
  expect(Object.keys(AULA_DO_REALIZADOR_PELA_DO_VISIONARIO)).toHaveLength(42)
  const usadas = new Set<number>()
  for (let aula = 1; aula <= 42; aula += 1) {
    const doRealizador = AULA_DO_REALIZADOR_PELA_DO_VISIONARIO[aula] ?? 0
    expect(doRealizador >= 1 && doRealizador <= 68).toBe(true)
    expect([aula, realizador.get(doRealizador)]).toEqual([aula, visionario.get(aula)])
    expect(jogoDaAulaDoRealizador(doRealizador) !== null).toBe(true)
    usadas.add(doRealizador)
  }
  expect(usadas.size).toBe(42)
})

const PROVAS: ReadonlyArray<readonly [ProvaDoRealizador, ProvaDoVisionario, string]> = [
  [OLIMPICA_OBMEP_3_FASE_1, OBMEP_3_FASE_1, 'olimpica-obmep-3-fase-1'],
  [OLIMPICA_OBMEP_3_FASE_2, OBMEP_3_FASE_2, 'olimpica-obmep-3-fase-2'],
  [OLIMPICA_CANGURU_S, CANGURU_S, 'olimpica-canguru-s'],
]

test('no Canguru S, a conta por faixas vem antes do logaritmo, e a amostra e a distância, antes', () => {
  const lugar = (tema: string) => OLIMPICA_CANGURU_S.questoes.findIndex((q) => q.tema === tema) + 1
  expect([lugar('Função por partes'), lugar('Logaritmo e ordem de grandeza')]).toEqual([10, 11])
  expect([lugar('Gráficos e amostras'), lugar('Combinações')]).toEqual([17, 21])
  expect([lugar('Distância no espaço'), lugar('Restos por 3 e por 5')]).toEqual([18, 22])
  expect(new Set(OLIMPICA_CANGURU_S.questoes.map((q) => q.tema)).size).toBe(30)
})

test('as três provas olímpicas são as do Visionário na casca do Realizador', () => {
  for (const [realizador, visionario, arquivo] of PROVAS) {
    expect(realizador.arquivo).toBe(arquivo)
    expect(realizador.titulo).toBe(visionario.titulo)
    expect(realizador.pausas).toEqual(visionario.pausas)
    expect(realizador.questoes).toHaveLength(visionario.questoes.length)
    realizador.questoes.forEach((questao, i) => {
      const original = visionario.questoes.find((q) => q.tema === questao.tema)
      if (!original) throw new Error(`${arquivo}: questão ${i + 1} sem original`)
      const { aula, onde, treino, ...resto } = questao
      const { aula: aulaDoVisionario, treino: _, ...restoDoVisionario } = original
      // Tudo igual ao Visionário (enunciado, figura com o mesmo desenho, itens), menos a aula, o onde
      // e o jogo do “Treinar”, que é do mapa do Realizador. No Canguru, os pontos são do lugar.
      const doLugar = visionario.questoes[i]
      const pontos = doLugar && 'pontos' in doLugar ? { pontos: doLugar.pontos } : {}
      expect(resto).toEqual({ ...restoDoVisionario, ...pontos })
      expect(questao.figura.desenho).toBe(original.figura.desenho)
      const mudancas: Record<string, number> = {
        'olimpica-canguru-s-8': 65,
        'olimpica-canguru-s-13': 41,
        'olimpica-canguru-s-28': 57,
        'olimpica-obmep-3-fase-1-5': 44,
        'olimpica-obmep-3-fase-2-3': 57,
      }
      expect(aula).toBe(
        mudancas[`${arquivo}-${i + 1}`] ??
          AULA_DO_REALIZADOR_PELA_DO_VISIONARIO[aulaDoVisionario] ??
          -1,
      )
      expect([arquivo, i + 1, treino.caso.startsWith('mo.realizador.')]).toEqual([
        arquivo,
        i + 1,
        true,
      ])
      // O "Onde isso aparece": uma frase concreta, começando por "Ao", até 140 caracteres, sem travessão.
      expect([arquivo, i + 1, onde.startsWith('Ao ')]).toEqual([arquivo, i + 1, true])
      expect([arquivo, i + 1, onde.length <= 140]).toEqual([arquivo, i + 1, true])
      expect(onde.includes(String.fromCodePoint(0x2014))).toBe(false)
    })
  }
})
