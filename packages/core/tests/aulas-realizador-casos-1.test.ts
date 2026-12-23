import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { CON_CASAS_PORQUE } from '../src/activity-games/explorador/k1'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { CASOS_RV1 } from '../src/activity-games/explorador/rv1-casos'
import { CASOS_RV2 } from '../src/activity-games/explorador/rv2-casos'
import { Y1_AULAS } from '../src/activity-games/explorador/y1-aulas'
import { Y2_AULAS } from '../src/activity-games/explorador/y2-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * O módulo 1 do Realizador (aulas 1 a 6) com o caso próprio (`rv1-casos.ts`, revisão de 22/12/2026):
 * cada momento é válido, a jogada certa passa pela previsão e pela situação nova, os erros típicos dão
 * a fala exata, a previsão e a situação têm a forma certa (a fala da razão certa é a festa), nada da
 * solução vai para a tela, nenhuma dica, retorno, fala fixa ou previsão diz uma resposta ainda não
 * dada, nenhum caso repete o de outra faixa, de um protótipo ou de outra aula do Realizador, e os
 * protótipos (`AULAS_REALIZADOR_BASE`) continuam os mesmos.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
  somar?: string
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly { valor: number; fala: string }[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  lacunas?: readonly Lacuna[]
  porques?: readonly { figura: string; text: string }[]
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const lacunasDe = (item: AulaFaiscaMomento) => sol(item).registro ?? sol(item).lacunas ?? []

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const AULAS = [1, 2, 3, 4, 5, 6] as const
const MECANICA: Readonly<Record<number, string>> = {
  1: 'aula_con_casas',
  2: 'aula_con_ciclo',
  3: 'aula_rea_vistas',
  4: 'aula_rea_barras',
  5: 'aula_rea_fios',
  6: 'aula_rea_caminhos',
}

const ciclo1 = { marcados: [0, 1, 2], blocos: 13, parou: true }
const ciclo2 = { blocos: 18, parou: true }
const vistas1 = { vista: 'frente', viuFrente: true, contadas: [0, 1, 2] }
const barras1 = { desenho: [0, 1, 3], fora: 3 }
const barras2 = { desenho: [0, 1, 4], fora: 4 }
const passa = { marcou: true, multiplicou: true }

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // 0, 5 e 7 (cartões [5, 0, 7]): 7 na centena, 5 na dezena, 0 na unidade.
  '1-1': { casas: [2, 0, 1], registro: [750] },
  // 0, 6 e 7 (cartões [6, 7, 0]): 7, 6, 0.
  '1-2': { casas: [1, 0, 2] },
  // Posição 41 com o bloco quadrado, círculo, estrela: 13 blocos, sobra 2, o círculo.
  '2-1': { ...ciclo1, registro: [2], figura: 'circulo' },
  // Posição 54 com o bloco círculo, quadrado, estrela: 18 blocos, sobra zero, a estrela.
  '2-2': { ...ciclo2, figura: 'estrela' },
  // Colunas de 3, 5 e 2, contadas de frente: 10.
  '3-1': { ...vistas1, registro: [10] },
  // Colunas de 4, 6 e 3: o teclado já pede o total, 13.
  '3-2': { registro: [13] },
  // 2 peças e o bloco de 2 (o 3º do banco); sai o bloco: 12 − 2 = 10 e 10 ÷ 2 = 5.
  '4-1': { ...barras1, registro: [10, 5] },
  // 2 peças e o bloco de 4 (o 5º do banco); sai o bloco: cada peça vale 3.
  '4-2': { ...barras2, registro: [3] },
  // 2 m = 200 cm; alinhados, sobram 35.
  '5-1': { trocados: [0, 1], alinhado: true, registro: [200, 35] },
  // 4 m e 432 cm: sobram 32.
  '5-2': { trocados: [0, 1, 2, 3], alinhado: true, registro: [32] },
  // (0,0) a (3,2) pelo (1,1): 2 até ele, 3 depois, 2 × 3 = 6 passam, 10 ao todo, 4 evitam.
  '6-1': { ...passa, registro: [2, 3, 6, 10, 4] },
  // 4 → e 2 ↑: a linha 1 por toque, a de cima pelo teclado: 3, 6, 10 e a estrela, 15.
  '6-2': { tocados: [0, 1, 2, 3], registro: [3, 6, 10, 15] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '1-1': {
    previsao: 0,
    festa:
      'Isso! 7 × 100 + 5 × 10 + 0 = 750, o maior número com 0, 5 e 7: o maior cartão rende mais na casa que vale mais.',
  },
  '1-2': {
    previsao: 1,
    festa: '760 é o maior. O 5 da dezena virou 6, e o número subiu só 10: a dezena vale 10.',
  },
  '2-1': { previsao: 1, festa: 'Isso! 41 = 3 × 13 + 2. Sobra 2: o 2º do bloco é o círculo.' },
  '2-2': {
    previsao: 0,
    festa: 'Estrela! 54 = 3 × 18 + 0: o 54 fecha o 18º bloco, e este bloco termina na estrela.',
  },
  '3-1': {
    previsao: 0,
    festa:
      'Isso! 3 + 5 + 2 = 10 cubinhos: cada coluna conta com a sua altura, e nenhum cubinho entra duas vezes.',
  },
  '3-2': {
    previsao: 1,
    festa:
      '4 + 6 + 3 = 13 cubinhos, contando os que a vista de cima esconde: 3 a mais que antes, um por coluna.',
  },
  '4-1': {
    previsao: 1,
    festa: 'Isso! Tirando 2 do total, sobram 10 para as 2 peças. 10 ÷ 2 = 5.',
  },
  '4-2': {
    previsao: 1,
    festa: 'Isso! Tirando 4 do total, sobram 6. Cada peça vale 3: 3 + 3 + 4 = 10.',
  },
  '5-1': { previsao: 1, festa: 'Isso! 2 m são 200 cm. De 200 até 235 sobram 35 cm.' },
  '5-2': {
    previsao: 2,
    festa:
      'Isso! 4 m são 400 cm. De 400 até 432 sobram 32 cm: menos que antes, mesmo com mais metros.',
  },
  '6-1': {
    previsao: 1,
    festa: 'Isso! 2 × 3 = 6 caminhos passam por (1,1), de 10 ao todo: 4 o evitam.',
  },
  '6-2': { previsao: 1, festa: 'Isso! 15 caminhos de 6 passos chegam à estrela.' },
}

/** O caminho que usa a matemática da aula e a razão certa de cada situação (conferidos à mão). */
const SITUACAO: Readonly<Record<string, Readonly<{ metodo: number; certa: number }>>> = {
  '1-1': { metodo: 1, certa: 1 },
  '1-2': { metodo: 1, certa: 2 },
  '2-1': { metodo: 1, certa: 1 },
  '2-2': { metodo: 1, certa: 1 },
  '3-1': { metodo: 1, certa: 2 },
  '3-2': { metodo: 0, certa: 1 },
  '4-1': { metodo: 0, certa: 1 },
  '4-2': { metodo: 2, certa: 0 },
  '5-1': { metodo: 1, certa: 2 },
  '5-2': { metodo: 2, certa: 0 },
  '6-1': { metodo: 1, certa: 1 },
  '6-2': { metodo: 0, certa: 2 },
}

/** O resultado do caminho certo de cada situação, conferido à mão (a fala dele termina nele). */
const RESULTADO_DA_SITUACAO: Readonly<Record<string, string>> = {
  '1-1': 'Dá 630.',
  '1-2': 'São 10 reais a mais.',
  '2-1': 'Sobra 2: estoque.',
  '2-2': 'Fecha o bloco: a sala.',
  '3-1': '8 + 6 + 9 = 23 sacos',
  '3-2': 'São 48 livros.',
  '4-1': 'Cada marmita custou R$ 20.',
  '4-2': 'O colega ganhou R$ 150.',
  '5-1': 'Sobram 24 cm de folga.',
  '5-2': 'Cabem 6 réguas.',
  '6-1': 'Evitam 8.',
  '6-2': 'São 15 maneiras.',
}

const LEIA = 'Leia na ordem das casas: centena, dezena, unidade.'

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '1-1': [
    [{ casas: [0, null, null] }, CON_CASAS_PORQUE[0]],
    [
      { casas: [2, 0, 1], registro: [12] },
      'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
    ],
    [{ casas: [2, 0, 1], registro: [705] }, LEIA],
    [{ casas: [2, 0, 1], registro: [57] }, LEIA],
    [
      { casas: [2, 0, 1], registro: [123] },
      'Leia o número que você montou, casa por casa, da esquerda para a direita.',
    ],
  ],
  '1-2': [
    // Com `semAntecipar`, a centena certa não entrega o cartão da dezena.
    [
      { casas: [1, 2, 0] },
      '706 não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.',
    ],
    [
      { casas: [0, 1, 2] },
      '670 não é o maior. A casa das centenas vale mais: ponha nela o maior cartão.',
    ],
  ],
  '2-1': [
    [{ ...ciclo1, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 42, depois do 41.'],
    [
      { ...ciclo1, registro: [1] },
      'Com sobra 1, a posição seria a 40. Confira até onde chegam os blocos.',
    ],
    [
      { ...ciclo1, registro: [0] },
      'Os blocos inteiros não passam da posição perguntada. Conte o que fica depois deles.',
    ],
    [
      { ...ciclo1, registro: [2], figura: 'quadrado' },
      'O quadrado abre o bloco: seria sobra 1. Confira a sobra do registro.',
    ],
    [
      { ...ciclo1, registro: [2], figura: 'estrela' },
      'A estrela fecha o bloco: seria sobra zero. Confira a sobra do registro.',
    ],
  ],
  '2-2': [
    [
      { ...ciclo2, figura: 'circulo' },
      'O círculo abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
    ],
    [
      { ...ciclo2, figura: 'quadrado' },
      'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
    ],
  ],
  '3-1': [
    [
      { ...vistas1, registro: [3] },
      '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
    ],
    [{ ...vistas1, registro: [5] }, '5 é só a coluna mais alta. As outras também têm cubinhos.'],
    [
      { ...vistas1, registro: [15] },
      'Nem toda coluna tem 5: os tracejados não existem. Conte cada coluna como ela é.',
    ],
    [
      { ...vistas1, registro: [30] },
      'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
    ],
    [{ ...vistas1, registro: [8] }, 'Confira o registro: a soma das três alturas.'],
  ],
  '3-2': [
    [{ registro: [6] }, '6 é só a coluna mais alta. As outras também têm cubinhos.'],
    [
      { registro: [18] },
      'Nem toda coluna tem 6: os tracejados não existem. Conte cada coluna como ela é.',
    ],
    [{ registro: [10] }, '10 era o total de antes. Cada coluna ganhou cubinhos: olhe de frente.'],
    [
      { registro: [72] },
      'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
    ],
    [{ registro: [14] }, 'Olhe de frente e some a altura de cada coluna.'],
  ],
  '4-1': [
    [{ ...barras1, registro: [14] }, 'Tiramos 2: o total diminui, não aumenta.'],
    [{ ...barras1, registro: [10, 8] }, 'Repartir em 2 não é tirar 2: são 2 partes iguais.'],
  ],
  '4-2': [
    [{ ...barras2, registro: [6] }, 'Esse é o valor das 2 peças juntas. Reparta em 2.'],
    [
      { ...barras2, registro: [5] },
      '10 ÷ 2 reparte as unidades junto. Elas já saíram: reparta só o que sobrou.',
    ],
    [
      { ...barras2, registro: [14] },
      'De trás para frente, as unidades saem do total: o total diminui, não aumenta.',
    ],
    [
      { ...barras2, registro: [4] },
      'Essas são as unidades a mais da pergunta, não o valor de uma peça.',
    ],
    [{ ...barras2, registro: [7] }, 'Tire as unidades do total e reparta o resto em 2.'],
  ],
  '5-1': [
    [{ trocados: [0, 1], registro: [20] }, '1 m tem 100 cm, não 10. Some os dois blocos.'],
    [
      { trocados: [0, 1], alinhado: true, registro: [200, 233] },
      '235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.',
    ],
  ],
  '5-2': [
    [
      { trocados: [0, 1, 2, 3], alinhado: true, registro: [428] },
      '432 está em cm e 4 em metros: misturou unidades. Passe os metros para cm.',
    ],
    [
      { trocados: [0, 1, 2, 3], alinhado: true, registro: [832] },
      'Isso soma os dois fios. A diferença é só a sobra além do fio A.',
    ],
    [
      { trocados: [0, 1, 2, 3], alinhado: true, registro: [400] },
      '400 é a medida de um fio. A pergunta é a diferença entre eles.',
    ],
    [
      { trocados: [0, 1, 2, 3], alinhado: true, registro: [35] },
      'Passe 4 m para cm e veja quanto o fio B passa do fio A.',
    ],
  ],
  '6-1': [
    [
      { marcou: true, registro: [1] },
      '1 é só uma entrada. Ao (1,1) se chega por baixo e pela esquerda: some as duas.',
    ],
    [
      { marcou: true, registro: [2, 10] },
      'Esse número conta desde a partida. Aqui é só de (1,1) até a estrela: o (1,1) vale 1.',
    ],
    [
      { marcou: true, registro: [2, 2] },
      '2 são os caminhos até (1,1). Depois dele, conte de novo, com o (1,1) valendo 1.',
    ],
    [
      { ...passa, registro: [2, 3, 5] },
      'Isso soma os trechos. Cada trecho até (1,1) segue por cada trecho depois: multiplique.',
    ],
    [
      { ...passa, registro: [2, 3, 6, 4] },
      'Essa é só a entrada de baixo. Some as duas: a de baixo e a da esquerda.',
    ],
    [
      { ...passa, registro: [2, 3, 6, 24] },
      'Multiplicar as entradas não conta caminhos: cada caminho chega por uma entrada só. Some.',
    ],
    [
      { ...passa, registro: [2, 3, 6, 10, 16] },
      'Isso junta o total e os que passam: os que passam já estão dentro do total. Tire.',
    ],
    [
      { ...passa, registro: [2, 3, 6, 10, 0] },
      '0 seria se todos passassem por (1,1). Há caminhos pela borda, como →→→↑↑.',
    ],
  ],
  '6-2': [
    [
      { tocados: [0, 1, 2, 3], registro: [2] },
      '2 é só uma entrada. Some as duas: a de baixo e a da esquerda.',
    ],
  ],
}

/** As respostas de cada lacuna, na ordem, e a figura (quando há). */
const RESPOSTAS: Readonly<Record<string, readonly (number | string)[]>> = {
  '1-1': [750],
  '1-2': [760],
  '2-1': [2, 'círculo'],
  '2-2': ['estrela'],
  '3-1': [10],
  '3-2': [13],
  '4-1': [10, 5],
  '4-2': [3],
  '5-1': [200, 35],
  '5-2': [32],
  '6-1': [2, 3, 6, 10, 4],
  '6-2': [3, 6, 10, 15],
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_REALIZADOR[aula]
    if (!par) throw new Error(`Sem aula: ${aula}`)
    return par.map((item, i) => ({ aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item }))
  })

/** A jogada certa com a previsão que acontece (a comparação é `previsao-certa`). */
const pronto = (chave: string): Patch => ({ ...VENCE[chave], previsao: PASSO[chave]?.previsao })

/** O caso de um momento: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'situacao',
  'porque',
  'momento',
  'semAntecipar',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

/** O número (ou a palavra) dito por inteiro no texto. */
const diz = (texto: string, resposta: number | string) =>
  typeof resposta === 'number'
    ? new RegExp(`(?<![\\d.,])${resposta}(?![\\d.,]\\d|\\d)`).test(texto)
    : texto.toLowerCase().includes(resposta)

describe('Realizador, módulo 1 (aulas 1 a 6): o caso próprio', () => {
  test('os casos estão no catálogo do Realizador, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV1).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const caso = CASOS_RV1[aula]?.[m - 1]
      const base = AULAS_REALIZADOR_BASE[aula]?.[m - 1]
      expect(item.prompt).toBe((caso?.prompt ?? base?.prompt) as string)
      expect(item.hints).toEqual((caso?.hints ?? base?.hints) as readonly string[])
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect({ chave, issue: faiscaGameSolutionIssue(config, solution) }).toEqual({
        chave,
        issue: null,
      })
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(sol(item).explanation).toBe(PASSO[chave]?.festa as string)
      const learner = JSON.stringify(
        toLearnerActivityInteraction(
          ActivityInteractionDefinitionSchema.parse({
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: item.prompt,
            hints: item.hints,
            config: item.config,
            solution: item.solution,
          }),
        ),
      )
      expect(learner).not.toContain('"solution"')
      for (const privado of ['explanation', 'falas', 'falasMetodos', 'certa', 'certo'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(JSON.stringify(sol(item).explanation))
      for (const fala of [...sol(item).situacao.falasMetodos, ...sol(item).situacao.falas])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(cfg(item).previsao.pergunta))
      expect(learner).toContain(JSON.stringify(cfg(item).situacao.contexto))
    }
  })

  test('a previsão e a situação têm a forma certa; a fala da razão certa é a festa', () => {
    for (const { chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.situacao.metodos).toHaveLength(3)
      expect(c.situacao.razoes).toHaveLength(3)
      expect(s.situacao.metodo).toBe(SITUACAO[chave]?.metodo as number)
      expect(s.situacao.certa).toBe(SITUACAO[chave]?.certa as number)
      expect(s.situacao.falasMetodos).toHaveLength(3)
      // O caminho certo usa a mesma matemática da aula e diz o resultado da situação.
      const certo = s.situacao.falasMetodos[s.situacao.metodo] as string
      expect(certo).toStartWith('É a mesma matemática da aula')
      expect(certo).toContain(RESULTADO_DA_SITUACAO[chave] as string)
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        if (i !== s.situacao.metodo) expect(fala.startsWith('É a mesma matemática')).toBe(false)
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      for (const [i, fala] of s.situacao.falas.entries())
        if (i !== s.situacao.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      expect(c.plano.length).toBeGreaterThan(1)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a situação nova', () => {
    for (const { chave, item } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, VENCE[chave] ?? {}).marks).toEqual(['previsao'])
      expect(check(item, pronto(chave))).toEqual({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = PASSO[chave]?.previsao === 0 ? 1 : 0
      expect(check(item, { ...VENCE[chave], previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('a situação: cada caminho dá a sua fala, o certo pede a razão, a razão certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item).situacao
      const jogada = pronto(chave)
      for (const [i, fala] of s.falasMetodos.entries()) {
        if (i === s.metodo) continue
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: s.metodo }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.falasMetodos[s.metodo] as string,
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.certa))
        expect(check(item, { ...achou, situacaoRazao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.falas[i],
        })
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a situação', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: PASSO[chave]?.previsao })
        expect({ chave, patch, result: result.result, fala: result.feedback }).toEqual({
          chave,
          patch,
          result: 'not_yet',
          fala,
        })
        expect(result.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('`semAntecipar` no momento 2 da aula 1: sem ele, a fala de antes (o protótipo não muda)', () => {
    const item = AULAS_REALIZADOR[1]?.[1]
    if (!item) throw new Error('Sem a aula 1')
    expect((item.config as Patch).semAntecipar).toBe(true)
    const { semAntecipar: _s, ...antes } = item.config as Patch
    const semOCampo = { ...item, config: antes as never }
    expect(check(semOCampo, { casas: [1, 2, 0], previsao: 1 }).feedback).toBe(
      '706 não é o maior. A dezena vale mais que a unidade: o 6 rende mais nas dezenas.',
    )
    expect(check(item, { casas: [1, 2, 0], previsao: 1 }).feedback).not.toContain('6 rende')
    expect((AULAS_REALIZADOR_BASE[1]?.[1]?.config as Patch).semAntecipar).toBeUndefined()
  })

  test('nas mecânicas próprias com o pedido revisto, a fala do começo é o pedido (`comeco`)', () => {
    // Revisão do Faça você (22/12/2026): o pedido curto vai também na config, para a mecânica não
    // voltar ao pedido montado pelos números (que listava as alturas e o enunciado inteiro).
    for (const chave of ['3-2', '4-1', '4-2', '5-1', '5-2']) {
      const [aula, m] = chave.split('-').map(Number) as [number, number]
      const item = AULAS_REALIZADOR[aula]?.[m - 1] as AulaFaiscaMomento
      expect((item.config as unknown as Patch).comeco).toBe(item.prompt)
      expect(check(item, { previsao: PASSO[chave]?.previsao }).feedback).toBe(item.prompt)
      expect(item.prompt.length).toBeLessThanOrEqual(90)
    }
    // Sem o campo, a fala do começo é a de antes (o protótipo não muda).
    const base = AULAS_REALIZADOR_BASE[3]?.[1] as AulaFaiscaMomento
    expect(check(base, { previsao: 0 }).feedback).toBe(base.prompt)
    expect(base.prompt).toContain('4, 5 e 6')
  })

  test('a aula 6: a soma dos trechos é recusada sem dizer quantos passam', () => {
    const item = AULAS_REALIZADOR[6]?.[0]
    if (!item) throw new Error('Sem a aula 6')
    const somar = cfg(item).somar as string
    for (const resposta of [6, 10, 4]) expect(diz(somar, resposta)).toBe(false)
    // Só a coordenada do ponto tem algarismo.
    expect(somar.replaceAll('(1,1)', '')).not.toMatch(/\d/)
    // Com 2 e 3 trechos, somar (5) e multiplicar (6) dão números diferentes.
    expect(check(item, { ...passa, registro: [2, 3, 5], previsao: 1 }).result).toBe('not_yet')
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const respostas = RESPOSTAS[chave] ?? []
      const numeros = respostas.filter((r): r is number => typeof r === 'number')
      const palavras = respostas.filter((r): r is string => typeof r === 'string')
      // O pedido, as dicas, a previsão e o "No vídeo:" (antes de qualquer lacuna): nenhuma resposta.
      const antes = [
        item.prompt,
        ...item.hints,
        cfg(item).previsao.pergunta,
        ...cfg(item).previsao.opcoes,
        ...(cfg(item).somar ? [cfg(item).somar as string] : []),
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o core
        // (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py` confere a fonte.
        ...(REVER_DO_REALIZADOR[aula] ? [item.rever] : []),
      ]
      for (const resposta of respostas)
        for (const texto of antes)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
      // O retorno de cada lacuna não diz a resposta dela nem a das seguintes (as de antes já foram dadas).
      for (const [i, lacuna] of lacunasDe(item).entries()) {
        const textos = [
          ...(lacuna.erros ?? []).map((e) => e.fala),
          ...(lacuna.outro ? [lacuna.outro] : []),
        ]
        for (const resposta of [...numeros.slice(i), ...palavras])
          for (const texto of textos)
            expect({ chave, i, texto, diz: diz(texto, resposta) }).toEqual({
              chave,
              i,
              texto,
              diz: false,
            })
      }
      // O porquê de uma figura errada não diz a figura certa.
      for (const p of s.porques ?? [])
        for (const resposta of palavras) expect(diz(p.text, resposta)).toBe(false)
    }
  })

  test('o caso de cada momento não repete o de nenhum momento das outras faixas, dos protótipos nem de outra aula do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
        visionario: AULAS_VISIONARIO,
        'visionario-prototipo': AULAS_VISIONARIO_BASE,
      }
    // Os protótipos do Realizador não entram (como no `registros/repetidos.ts`): nas mecânicas
    // `aula_rea_*` o protótipo é o próprio caso do Realizador, e os outros já estão nas outras faixas.
    const doRealizador = { realizador: AULAS_REALIZADOR }
    const daMecanica = (mecanica: string, aulaAtual: number) => [
      ...Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      ),
      ...Object.entries(doRealizador).flatMap(([faixa, aulas]) =>
        Object.entries(aulas)
          .filter(([aula]) => Number(aula) !== aulaAtual)
          .flatMap(([aula, momentos]) =>
            momentos
              .filter((m) => m.config.mechanic === mecanica)
              .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
          ),
      ),
    ]
    // O momento 2 da aula 6 é hoje o mesmo da aula 10 (e o do protótipo dela): quem troca é o módulo 2
    // (`rv2-casos.ts`). Enquanto a aula 10 não tiver o caso próprio, essa repetição fica de fora.
    const aula10Pendente = !CASOS_RV2[10]?.[1]
    const tolerada = (chave: string, onde: string) =>
      chave === '6-2' && aula10Pendente && onde === 'realizador/10/2'
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula)
        .filter((o) => o.caso === caso(item))
        .filter((o) => !tolerada(chave, o.onde))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    // Os dois momentos de cada aula também são casos diferentes entre si.
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_REALIZADOR[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of [1, 2]) expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR1_AULAS[aula] as never)
    for (const aula of [3, 4, 5]) expect(AULAS_REALIZADOR_BASE[aula]).toBe(Y1_AULAS[aula] as never)
    expect(AULAS_REALIZADOR_BASE[6]).toBe(Y2_AULAS[6] as never)
    for (const aula of [1, 2, 3, 6])
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(1, 1)).toMatchObject({ cartas: [3, 0, 4] })
    expect(base(1, 2)).toMatchObject({ cartas: [4, 0, 5] })
    expect(base(2, 1)).toMatchObject({ posicao: 23, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(2, 2)).toMatchObject({ posicao: 30, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(3, 1)).toMatchObject({ alturas: [2, 3, 4] })
    expect(base(3, 2)).toMatchObject({ alturas: [4, 5, 6] })
    expect(base(4, 2)).toMatchObject({ total: 12, unidades: 4 })
    expect(base(5, 2)).toMatchObject({ metros: 4, centimetros: 435 })
    expect(base(6, 1)).toMatchObject({ direita: 2, cima: 2, passaPor: [1, 1] })
    // O momento 1 da aula 4 só muda no que a revisão do Faça você diz: o pedido (sem o enunciado
    // que a tela mostra embaixo do desenho, também na fala do começo) e o retorno do repartir (sem a
    // conta pronta “10 em 2”).
    const barras = AULAS_REALIZADOR_BASE[4]?.[0] as AulaFaiscaMomento
    const registroDeAntes = (barras.solution as unknown as Sol).registro ?? []
    expect(AULAS_REALIZADOR[4]?.[0]).toEqual({
      ...barras,
      prompt: 'Monte o desenho da relação: leve os blocos para baixo do total.',
      config: {
        ...barras.config,
        comeco: 'Monte o desenho da relação: leve os blocos para baixo do total.',
      } as never,
      solution: {
        ...barras.solution,
        registro: [
          registroDeAntes[0],
          {
            ...registroDeAntes[1],
            outro: 'Reparta o que sobrou em 2 partes iguais: uma para cada peça.',
          },
        ],
      } as never,
      rever: AULAS_REALIZADOR[4]?.[0]?.rever as string,
    })
    expect(AULAS_REALIZADOR[5]?.[0]?.config).toMatchObject({ metros: 2, centimetros: 235 })
  })
})
