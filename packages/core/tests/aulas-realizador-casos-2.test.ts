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
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { RR2_AULAS } from '../src/activity-games/explorador/rr2-aulas'
import { CASOS_RV2 } from '../src/activity-games/explorador/rv2-casos'
import { Y2_AULAS } from '../src/activity-games/explorador/y2-aulas'
import { Y3_AULAS } from '../src/activity-games/explorador/y3-aulas'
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
 * O módulo 2 do Realizador (aulas 7 a 12) com o caso próprio (`rv2-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa pela previsão e pela situação nova, os
 * erros típicos dão a fala exata, a previsão e a situação têm a forma certa, nada da solução vai
 * para a tela, nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta, o
 * `semAntecipar` da mediana e da balança muda só o Realizador, nenhum caso repete o de outra faixa,
 * de um protótipo ou de outra aula do Realizador, e os protótipos (`AULAS_REALIZADOR_BASE`)
 * continuam os mesmos.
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
  proximos?: readonly string[]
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

const AULAS = [7, 8, 9, 10, 11, 12] as const
const MECANICA: Readonly<Record<number, string>> = {
  7: 'aula_con_tabela',
  8: 'aula_rea_mediana',
  9: 'aula_rea_balanca',
  10: 'aula_rea_caminhos',
  11: 'aula_con_area',
  12: 'aula_con_ciclo',
}

/** As casas da tabela cheia, sem a do cadeado (`linha × molduras + coluna`). */
const cheia = (casas: number, proibida: number) =>
  Array.from({ length: casas }, (_, k) => k).filter((k) => k !== proibida)
const tabela1 = { casas: cheia(12, 8) }
const tabela2 = { casas: cheia(8, 3) }
const lido = { registro: [9], ordem: [1, 2, 0] }
const pronta1 = { fora: [2, 4, 5, 3] }
const pronta2 = { fora: [2, 8, 3, 9, 4, 10, 5, 11, 6, 12, 7, 13] }
const linha1 = { tocados: [0, 1, 2, 3, 4] }
const ciclo8 = { marcados: [0, 1, 2], blocos: 8, parou: true }
const ciclo15 = { blocos: 15, parou: true }

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // 2 símbolos × 6 molduras, o raio no triângulo proibido: 12 ao todo, 11 podem.
  '7-1': { ...tabela1, registro: [12, 11] },
  // 4 × 2, o coração no hexágono proibido: 7 podem.
  '7-2': { ...tabela2, registro: [7] },
  // Lê A = 9; a fila B (2), C (4), A (9); a mediana 4.
  '8-1': { ...lido, registro: [9, 4] },
  // 6, 11 e 4: a fila C, A, B; a mediana 6.
  '8-2': { ordem: [2, 0, 1], registro: [6] },
  // Tira os 2 kg dos dois lados: 10, cada caixa 5.
  '9-1': { ...pronta1, registro: [10, 5] },
  // 2 caixas e 6 kg contra 12: cada caixa 3 (de cabeça; a balança confere).
  '9-2': { registro: [3] },
  // Um caminho de 5 passos; 4, 6 e 10.
  '10-1': { caminho: 'RURUR', registro: [4, 6, 10] },
  // 5 → e 2 ↑: a linha 1 por toque; 3, 6, 10, 15 e 21.
  '10-2': { ...linha1, registro: [3, 6, 10, 15, 21] },
  // 6 por 9 = 54; sem o pedaço de 2 por 4, 46.
  '11-1': { tirou: true, registro: [54, 46] },
  // 5 por 8 = 40, sem um pedaço de 3 por 3: 31.
  '11-2': { tirou: true, registro: [31] },
  // Posição 24: 8 blocos de 3, sobra 0, o quadrado.
  '12-1': { ...ciclo8, registro: [0], figura: 'quadrado' },
  // Posição 46: 15 blocos de 3, sobra 1, a estrela.
  '12-2': { ...ciclo15, figura: 'estrela' },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '7-1': { previsao: 0, festa: 'Isso! 2 × 6 = 12 pares, cada um uma vez; tirando o proibido, 11.' },
  '7-2': {
    previsao: 2,
    festa:
      'Isso! 4 × 2 = 8 pares, menos o proibido: 7. Menos que antes: há mais símbolos, mas só 2 molduras.',
  },
  '8-1': { previsao: 1, festa: 'Isso! Em ordem, 2, 4 e 9: a mediana é 4, a medida do centro.' },
  '8-2': { previsao: 0, festa: 'Isso! Em ordem, 4, 6 e 11: a mediana é 6.' },
  '9-1': {
    previsao: 1,
    festa: 'Isso! Tirando 2 kg dos dois lados, sobram 10. 10 ÷ 2 = 5: cada caixa pesa 5 kg.',
  },
  '9-2': {
    previsao: 1,
    festa:
      'Isso! Tirando 6 kg dos dois lados, 2 caixas pesam 6. Cada caixa pesa 3 kg, menos que os 5 de antes.',
  },
  '10-1': {
    previsao: 1,
    festa: 'Isso! 10 caminhos chegam à estrela: 3 para a direita e 2 para cima.',
  },
  '10-2': {
    previsao: 1,
    festa:
      'Isso! 21 caminhos chegam à estrela: escolher os 2 passos para cima entre 7. Mais que o dobro dos 10 de antes.',
  },
  '11-1': {
    previsao: 1,
    festa: 'Isso! A área toda é 6 × 9 = 54. O pedaço tem 2 × 4 = 8: sobram 46 quadradinhos.',
  },
  '11-2': {
    previsao: 0,
    festa: 'Isso! 5 × 8 = 40, menos o pedaço de 3 × 3 = 9: sobram 31 quadradinhos.',
  },
  '12-1': {
    previsao: 1,
    festa: 'Isso! 24 = 8 blocos de 3 + 0. Sem sobra, o 24 fecha o bloco: quadrado.',
  },
  '12-2': {
    previsao: 1,
    festa:
      'Estrela! 46 = 3 × 15 + 1: sobra 1 depois do 15º bloco, e o 1º do bloco é a estrela. Do 24 ao 46 são 22 posições, que não é múltiplo de 3.',
  },
}

/** O caminho que usa a mesma matemática e a razão certa de cada situação (conferidos à mão). */
const SITUACAO: Readonly<Record<string, Readonly<{ metodo: number; certa: number }>>> = {
  '7-1': { metodo: 2, certa: 1 },
  '7-2': { metodo: 0, certa: 2 },
  '8-1': { metodo: 1, certa: 2 },
  '8-2': { metodo: 2, certa: 0 },
  '9-1': { metodo: 1, certa: 2 },
  '9-2': { metodo: 2, certa: 0 },
  '10-1': { metodo: 0, certa: 1 },
  '10-2': { metodo: 1, certa: 2 },
  '11-1': { metodo: 0, certa: 2 },
  '11-2': { metodo: 1, certa: 0 },
  '12-1': { metodo: 1, certa: 2 },
  '12-2': { metodo: 2, certa: 1 },
}

const CAMINHOS = 'Some as duas entradas: a de baixo e a da esquerda.'

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '7-1': [
    [{}, 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.'],
    [tabela1, 'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?'],
    [
      { ...tabela1, registro: [8] },
      '2 mais 6 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
    ],
    [
      { ...tabela1, registro: [11] },
      'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [{ ...tabela1, registro: [9] }, 'Conte as casas: uma linha por símbolo, uma casa por moldura.'],
    [{ ...tabela1, registro: [12] }, 'Isso, a tabela toda. Agora tire só o par proibido.'],
    [{ ...tabela1, registro: [12, 12] }, 'Esse número conta o proibido também. Tire ele.'],
    [{ ...tabela1, registro: [12, 10] }, 'Só um par é proibido. Tire só ele.'],
    [{ ...tabela1, registro: [12, 6] }, 'Só sai a casa do cadeado, não a linha inteira do raio.'],
    [{ ...tabela1, registro: [12, 5] }, 'Só sai a casa do cadeado, não a linha e a coluna dela.'],
    [{ ...tabela1, registro: [12, 7] }, 'Confira: a tabela toda menos o par proibido.'],
  ],
  '7-2': [
    [tabela2, 'Tabela pronta. Quantos pares podem ser feitos?'],
    [{ ...tabela2, registro: [8] }, 'Essa é a tabela toda. Um par é proibido.'],
    [
      { ...tabela2, registro: [6] },
      'Só sai a casa do cadeado: nem a linha inteira do coração, nem 4 mais 2 peças.',
    ],
    [{ ...tabela2, registro: [4] }, 'Só sai a casa do cadeado, não a coluna inteira do hexágono.'],
    [{ ...tabela2, registro: [3] }, 'Só sai a casa do cadeado, não a linha e a coluna dela.'],
    [{ ...tabela2, registro: [5] }, 'Conte os pares de cada linha e some.'],
  ],
  '8-1': [
    [
      { registro: [8] },
      'O topo da barra A não para numa linha da escala: fica entre duas. Leia o valor de cada uma.',
    ],
    // Com `semAntecipar`, a fila pronta não lista as medidas em ordem.
    [lido, 'Em ordem. Qual é a mediana? Olhe a barra do centro da fila e complete o registro.'],
    [{ ...lido, registro: [9, 5] }, '5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.'],
    [
      { ...lido, registro: [9, 6] },
      'Olhe a barra do centro da fila e leia o valor dela na escala.',
    ],
  ],
  '8-2': [
    [{ ordem: [2, 0, 1] }, 'Em ordem. Qual é a mediana? Leia o valor na escala.'],
    [
      { ordem: [2, 0, 1], registro: [7] },
      '7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.',
    ],
  ],
  '9-1': [
    [
      { fora: [2] },
      'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
    ],
    // Com `semAntecipar`, a balança pronta não diz os quilos que ficaram à direita.
    [
      pronta1,
      'Igual! Só as caixas contra os pesos da direita. Complete o registro: quanto ficou à direita?',
    ],
    [{ ...pronta1, registro: [14] }, 'Tiramos 2 kg: o total diminui, não aumenta.'],
    [{ ...pronta1, registro: [9] }, 'Conte os pesos que ficaram no prato da direita.'],
    [{ ...pronta1, registro: [10] }, 'Isso: as duas caixas pesam 10 kg. Agora reparta entre elas.'],
    [{ ...pronta1, registro: [10, 10] }, '10 kg é o peso das duas caixas juntas.'],
  ],
  '9-2': [
    [
      { fora: [2] },
      'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
    ],
    [pronta2, 'Igual! 2 caixas contra 6 kg. Quanto pesa cada caixa?'],
    [{ registro: [6] }, '6 kg é o peso das duas caixas juntas. Reparta entre elas.'],
    [
      { registro: [5] },
      'Esse era o peso com 2 kg junto às caixas. Agora são 6: tire os 6 dos dois lados.',
    ],
    [
      { registro: [4] },
      'Faltou tirar peso: saem dos dois lados todos os quilos que estão junto às caixas.',
    ],
    [{ ...pronta2, registro: [7] }, 'Confira: tire o mesmo dos dois lados e reparta.'],
  ],
  '10-1': [
    [
      { caminho: 'RRU' },
      'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
    ],
    [{ caminho: 'RURUR', registro: [5] }, CAMINHOS],
  ],
  '10-2': [
    [
      {},
      'Agora 5 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
    ],
    [{ ...linha1, registro: [2] }, '2 é só uma entrada. Some as duas: a de baixo e a da esquerda.'],
    [
      { ...linha1, registro: [3, 9] },
      'Multiplicar as entradas não conta caminhos: cada caminho chega por uma delas. Some.',
    ],
    [
      { ...linha1, registro: [3, 6, 24] },
      'Multiplicar as entradas não conta caminhos: cada caminho chega por uma delas. Some.',
    ],
    [{ ...linha1, registro: [3, 6, 10, 14] }, CAMINHOS],
    [
      { ...linha1, registro: [3, 6, 10, 15, 7] },
      '7 é o tamanho de um caminho: 5 + 2 passos. Aqui é quantos caminhos.',
    ],
    [
      { ...linha1, registro: [3, 6, 10, 15, 11] },
      'Um passo a mais não dá só um caminho a mais. Some as duas entradas da estrela.',
    ],
    [{ ...linha1, registro: [3, 6, 10, 15, 20] }, CAMINHOS],
  ],
  '11-1': [
    [{}, 'Quantos quadradinhos tem o retângulo todo, de 6 por 9?'],
    [
      { registro: [15] },
      'Somar os lados não conta os quadradinhos. Conte uma linha e quantas linhas iguais há.',
    ],
    [{ registro: [30] }, '30 é o contorno. A área conta os quadradinhos de dentro.'],
    [{ registro: [45] }, 'Conte os quadradinhos de uma linha e quantas linhas iguais a ela há.'],
    [
      { registro: [54] },
      'Isso, a área toda! Agora tire o pedaço: arraste para fora ou toque nele.',
    ],
    [
      { tirou: true, registro: [54] },
      'O pedaço saiu. Olhe o contorno: ainda 30. E a área: 54 − 8 dá quanto?',
    ],
    [
      { tirou: true, registro: [54, 48] },
      'Tirar 4 + 2 soma os lados do pedaço. Ele tem 2 linhas de 4 quadradinhos.',
    ],
    [{ tirou: true, registro: [54, 30] }, '30 é o contorno. A área conta os quadradinhos.'],
    [{ tirou: true, registro: [54, 54] }, '54 era antes de tirar.'],
    [{ tirou: true, registro: [54, 60] }, 'Tirar diminui. O pedaço saiu do retângulo.'],
    [{ tirou: true, registro: [54, 40] }, 'Confira: a área toda menos os quadradinhos do pedaço.'],
  ],
  '11-2': [
    [{}, 'Tire o pedaço: arraste para fora ou toque nele.'],
    [{ tirou: true }, 'O pedaço saiu. Quantos quadradinhos sobram?'],
    [{ tirou: true, registro: [40] }, '40 era antes de tirar.'],
    [{ tirou: true, registro: [26] }, '26 é o contorno. A área conta os quadradinhos.'],
    [
      { tirou: true, registro: [34] },
      'Tirar 3 + 3 soma os lados do pedaço. Ele tem 3 linhas de 3 quadradinhos.',
    ],
    [{ tirou: true, registro: [45] }, 'Tirar diminui.'],
    [{ tirou: true, registro: [20] }, 'Confira: a área toda, 5 linhas de 8, menos o pedaço.'],
  ],
  '12-1': [
    [
      { marcados: [0, 1, 2] },
      'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 24.',
    ],
    [ciclo8, '8 blocos chegam ao 24. Complete o registro: quanto sobra depois deles?'],
    [
      { ...ciclo8, registro: [3] },
      'Com mais 3 seria outro bloco, até o 27, depois do 24. Conte só o que fica depois dos blocos inteiros.',
    ],
    [
      { ...ciclo8, registro: [1] },
      'Compare onde termina o último bloco inteiro com o 24: sobra alguma posição?',
    ],
    [{ ...ciclo8, registro: [0] }, 'Sobra 0: o 8º bloco termina no 24. Qual símbolo fica no 24?'],
    [
      { ...ciclo8, registro: [0], figura: 'estrela' },
      'A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.',
    ],
    [
      { ...ciclo8, registro: [0], figura: 'circulo' },
      'O círculo fica no meio do bloco: seria sobra 2. Confira a sobra do registro.',
    ],
  ],
  '12-2': [
    [{ blocos: 3 }, 'Continue: pule blocos sem passar do 46.'],
    [ciclo15, '15 blocos chegam ao 45. Qual símbolo fica no 46?'],
    [
      { ...ciclo15, figura: 'circulo' },
      'O círculo fica no meio do bloco: seria sobra 2. Conte as posições depois do último bloco inteiro.',
    ],
    [
      { ...ciclo15, figura: 'quadrado' },
      'O quadrado fecha o bloco: seria sobra zero. Confira se sobra alguma posição depois dos blocos.',
    ],
  ],
}

/** Além das lacunas, o resultado que não é número: a figura do ciclo. */
const FIGURA: Readonly<Record<string, string>> = { '12-1': 'quadrado', '12-2': 'estrela' }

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
  'muda',
  'explica',
  'escolha',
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

/** As lacunas da solução, na ordem (`registro` ou `lacunas`, conforme a mecânica). */
const lacunasDe = (item: AulaFaiscaMomento) => sol(item).registro ?? sol(item).lacunas ?? []

describe('Realizador, módulo 2 (aulas 7 a 12): o caso próprio', () => {
  test('os seis casos estão no catálogo do Realizador, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV2).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const caso = CASOS_RV2[aula]?.[m - 1]
      if (caso?.prompt) expect(item.prompt).toBe(caso.prompt)
      if (caso?.hints) expect(item.hints).toEqual(caso.hints)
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
      expect({ chave, metodo: s.situacao.metodo, certa: s.situacao.certa }).toEqual({
        chave,
        ...SITUACAO[chave]!,
      })
      expect(s.situacao.falasMetodos).toHaveLength(3)
      // O caminho certo é o da mesma matemática da aula; os outros dizem por que não servem.
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toStartWith('É a mesma matemática da aula')
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        if (i !== s.situacao.metodo) expect(fala).not.toStartWith('É a mesma matemática')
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
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho certo não passa.
      expect(check(item, { ...jogada, situacaoRazao: s.certa }).result).toBe('not_yet')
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

  test('`semAntecipar` na mediana e na balança: só o momento 1 das aulas 8 e 9 liga; sem ele, a fala de antes', () => {
    const mediana = AULAS_REALIZADOR[8]?.[0]
    const balanca = AULAS_REALIZADOR[9]?.[0]
    if (!mediana || !balanca) throw new Error('Sem as aulas 8 e 9')
    for (const item of [mediana, balanca]) expect((item.config as Patch).semAntecipar).toBe(true)
    const sem = (item: AulaFaiscaMomento) => {
      const { semAntecipar: _s, ...antes } = item.config as Patch
      return { ...item, config: antes as never }
    }
    expect(check(sem(mediana), { ...lido, previsao: 1 }).feedback).toBe(
      'Em ordem: 2, 4 e 9. Qual é a mediana? Complete o registro.',
    )
    expect(check(sem(balanca), { ...pronta1, previsao: 1 }).feedback).toBe(
      'Igual! Só as caixas contra 10 kg. Complete o registro.',
    )
    // Os protótipos e os outros momentos dessas mecânicas não ligam o campo.
    for (const catalogo of [AULAS_REALIZADOR_BASE, AULAS_REALIZADOR])
      for (const [aula, par] of Object.entries(catalogo))
        for (const [i, m] of par.entries()) {
          if (m.config.mechanic !== 'aula_rea_mediana' && m.config.mechanic !== 'aula_rea_balanca')
            continue
          const liga = catalogo === AULAS_REALIZADOR && i === 0 && ['8', '9'].includes(aula)
          expect((m.config as Patch).semAntecipar).toBe(liga ? true : undefined)
        }
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = lacunasDe(item)
      const figura = FIGURA[chave]
      const todas: (number | string)[] = [
        ...lacunas.map((l) => l.certo),
        ...(figura ? [figura] : []),
      ]
      const confere = (texto: string, respostas: readonly (number | string)[]) => {
        for (const resposta of respostas)
          expect({ chave, texto, resposta, diz: diz(texto, resposta) }).toEqual({
            chave,
            texto,
            resposta,
            diz: false,
          })
      }
      // Antes de qualquer lacuna: o pedido, a dica, a previsão e o "No vídeo:" (o do core é conferido
      // depois que o coordenador copia o da fonte dos vídeos, `rever_no_core.py`; o `checar.py`
      // confere a fonte).
      for (const texto of [
        item.prompt,
        ...item.hints,
        cfg(item).previsao.pergunta,
        ...cfg(item).previsao.opcoes,
        ...(REVER_DO_REALIZADOR[aula] ? [item.rever] : []),
      ])
        confere(texto, todas)
      // O retorno de cada lacuna e a fala do passo seguinte: nem ela nem as que vêm depois. O número
      // que a pessoa digitou pode voltar na fala dela (“54 era antes de tirar”).
      for (const [i, l] of lacunas.entries()) {
        const daqui = [...lacunas.slice(i).map((x) => x.certo), ...(figura ? [figura] : [])]
        for (const erro of l.erros ?? [])
          confere(
            erro.fala,
            daqui.filter((r) => r !== erro.valor),
          )
        if (l.outro) confere(l.outro, daqui)
        const proximo = s.proximos?.[i]
        if (proximo) confere(proximo, daqui.slice(1))
      }
      // Os porquês das figuras erradas (com o registro já feito): não dizem a figura certa.
      for (const p of s.porques ?? []) confere(p.text, figura ? [figura] : [])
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
    const daMecanica = (mecanica: string, aulaAtual: number) => [
      ...Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      ),
      ...[AULAS_REALIZADOR, AULAS_REALIZADOR_BASE].flatMap((catalogo) =>
        Object.entries(catalogo)
          .filter(([aula]) => Number(aula) !== aulaAtual)
          .flatMap(([aula, momentos]) =>
            momentos
              .filter((m) => m.config.mechanic === mecanica)
              .map((m, i) => ({ onde: `realizador/${aula}/${i + 1}`, caso: caso(m) })),
          ),
      ),
    ]
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter((o) => o.caso === caso(item))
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
    const origem: Readonly<Record<number, unknown>> = {
      7: RR1_AULAS[7],
      8: Y3_AULAS[8],
      9: Y3_AULAS[9],
      10: Y2_AULAS[10],
      11: RR2_AULAS[11],
      12: RR1_AULAS[12],
    }
    for (const aula of AULAS) {
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(origem[aula] as never)
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    }
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(7, 1)).toMatchObject({ simbolos: ['estrela', 'lua'], proibido: [1, 2] })
    expect((base(7, 1).molduras as unknown[]).length).toBe(5)
    expect(base(7, 2)).toMatchObject({ simbolos: ['estrela', 'lua', 'coracao', 'gota'] })
    expect(base(8, 1)).toMatchObject({ medidas: [9, 2, 4], ler: 0 })
    expect(base(8, 1)).not.toHaveProperty('semAntecipar')
    expect(base(9, 1)).toMatchObject({ caixas: 2, junto: 2, direita: 12 })
    expect(base(9, 1)).not.toHaveProperty('semAntecipar')
    expect(base(9, 2)).toMatchObject({ caixas: 2, junto: 4, direita: 12 })
    expect(base(10, 2)).toMatchObject({ direita: 4, cima: 2 })
    expect(base(11, 1)).toMatchObject({ colunas: 7, linhas: 5 })
    expect(base(11, 2)).toMatchObject({ colunas: 7, linhas: 6 })
    expect(base(12, 1)).toMatchObject({ posicao: 24, sobraZero: true })
    expect(base(12, 2)).toMatchObject({ posicao: 30 })
    expect(base(9, 2)).not.toHaveProperty('comeco')
  })

  test('a balança do momento 2: a fala do começo é o pedido revisto (`comeco`)', () => {
    // Revisão do Faça você (22/12/2026): uma ação por vez; sem o campo, a mecânica voltaria ao
    // pedido montado pelos números (“Tire dos dois lados e digite quanto pesa cada caixa”).
    const item = AULAS_REALIZADOR[9]?.[1] as AulaFaiscaMomento
    expect(item.prompt).toBe('Agora 2 caixas e 6 kg contra 12 kg. Tire o mesmo dos dois lados.')
    expect(cfg(item) as unknown as Patch).toMatchObject({ comeco: item.prompt })
    expect(check(item, { previsao: PASSO['9-2']?.previsao }).feedback).toBe(item.prompt)
  })
})
