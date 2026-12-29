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
import { invParidadeFala, invRestosFala } from '../src/activity-games/explorador/n1'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { CASOS_RV4 } from '../src/activity-games/explorador/rv4-casos'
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
 * O módulo 4 do Realizador (aulas 19 a 24) com o caso próprio (`rv4-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa pela previsão e pela situação nova, os
 * erros típicos dão a fala exata, a previsão e a situação têm a forma certa, nada da solução vai
 * para a tela, nenhuma dica, retorno, fala fixa ou previsão diz a resposta, nenhum caso repete o de
 * outra faixa, de um protótipo ou de outra aula do Realizador, e os protótipos
 * (`AULAS_REALIZADOR_BASE`) continuam os mesmos.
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
type Escolha = Readonly<{ certa: string; erros: readonly { valor: string; fala: string }[] }>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  medida?: Lacuna
  conclusao?: Escolha
  desenho?: Escolha
  dica?: string
  grande?: string
  voltas?: string
  toques?: Readonly<Record<string, string>>
  falas?: readonly string[]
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

const AULAS = [19, 20, 21, 22, 23, 24] as const
const MECANICA: Readonly<Record<number, string>> = {
  19: 'aula_con_pistas',
  20: 'aula_con_porcento',
  21: 'aula_con_escala',
  22: 'aula_inv_restos',
  23: 'aula_inv_paridade',
  24: 'aula_inv_sinais',
}

const escala = { regua: true, medida: 4, tocados: [0, 1, 2, 3] }
const leu = { leu: true, olhou: true }
const porcento1 = { novas: 2, nova: true, tirado: 0 }
const porcento2 = { novas: 3, nova: true, tirado: 0 }
const dominos = {
  dominos: [
    { r: 0, c: 0, d: 'h' },
    { r: 0, c: 2, d: 'h' },
    { r: 0, c: 4, d: 'h' },
  ],
  contou: true,
}
const juntos = { grupos: [[0, 1, 2]] }
const cartao = (forma: string, pintura: string) => ({ forma, pintura })

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // Todo círculo é listrado; o cartão é círculo: listrado, e o desenho listrado na lacuna.
  '19-1': { ...leu, conclusao: 'listrado', desenho: 'listrado' },
  // Todo triângulo é liso: um quadrado liso respeita a regra (o contraexemplo da volta).
  '19-2': { cartoes: [cartao('triangulo', 'liso'), cartao('quadrado', 'liso')] },
  // 650: +20% = 130, 780; um quarto de 780 = 195; 585.
  '20-1': { ...porcento1, registro: [130, 780, 195, 585] },
  // 360: +30% = 468; um quarto de 468 = 117; 351.
  '20-2': { ...porcento2, registro: [351] },
  // 4 cm em 1 : 6000.
  '21-1': { ...escala, registro: [24000, 240] },
  // 4 cm em 1 : 1500.
  '21-2': { ...escala, registro: [60] },
  // 20 peças em grupos de 6: 3 grupos e sobram 2.
  '22-1': { grupos: 3, viuSobra: true, registro: [3, 2] },
  // Cartões 8 e 14 na máquina × 4 + 1: 33 e 57, resto 3 por 6.
  '22-2': { testes: [0, 1], registro: [3, 3, 3] },
  // 5 + 11 + 13 = 29, ímpar; o 2º trio (3, 7, 9), ímpar.
  '23-1': { ...juntos, registro: [29], paridade: ['impar', 'impar'], trio: 1 },
  // O tabuleiro 7×7: sobra 1.
  '23-2': { ...dominos, registro: [1] },
  // 15 e 25 s: A até 75 (o 3º toque pelo registro), B até 75.
  '24-1': { A: 5, B: 3, registro: [45, 75] },
  // 24 e 32 s: A até 96, B até 96.
  '24-2': { A: 4, B: 3, registro: [96] },
}

/** O que acontece de fato em cada previsão, a festa e o caminho e a razão certos da situação. */
const PASSO: Readonly<
  Record<string, Readonly<{ previsao: number; festa: string; metodo: number; certa: number }>>
> = {
  '19-1': {
    previsao: 0,
    festa: 'Isso! A regra vale para todo círculo: esse cartão é listrado.',
    metodo: 2,
    certa: 1,
  },
  '19-2': {
    previsao: 1,
    festa: 'Não precisa! Um liso pode ser de outra forma e respeitar a regra.',
    metodo: 0,
    certa: 2,
  },
  '20-1': {
    previsao: 2,
    festa: 'Isso! 650 virou 780, e 25% de 780 é 195: sobram 585.',
    metodo: 1,
    certa: 0,
  },
  '20-2': {
    previsao: 1,
    festa: 'Isso! 360 virou 468, e um quarto de 468 é 117: fica 351, abaixo de 360.',
    metodo: 0,
    certa: 2,
  },
  '21-1': {
    previsao: 0,
    festa: 'Isso! 4 × 6000 cm = 24000 cm, que são 240 m.',
    metodo: 2,
    certa: 1,
  },
  '21-2': {
    previsao: 2,
    festa:
      'Isso! 4 × 1500 cm = 6000 cm, que são 60 m: um quarto dos 240 m, como 1500 é um quarto de 6000.',
    metodo: 0,
    certa: 2,
  },
  '22-1': {
    previsao: 0,
    festa: 'Isso! 20 = 6 × 3 + 2. O resto, 2, é menor que 6.',
    metodo: 1,
    certa: 0,
  },
  '22-2': {
    previsao: 0,
    festa: 'O resto é sempre 3: n = 6q + 2 dá 4n + 1 = 6(4q + 1) + 3.',
    metodo: 2,
    certa: 1,
  },
  '23-1': {
    previsao: 1,
    festa: 'Isso! 5 + 11 + 13 = 29, ímpar. E 3 + 7 + 9 = 19, ímpar também.',
    metodo: 1,
    certa: 0,
  },
  '23-2': {
    previsao: 1,
    festa: 'Não dá: 49 casas é ímpar, e dominós cobrem sempre um número par de casas. Sobra 1.',
    metodo: 2,
    certa: 1,
  },
  '24-1': {
    previsao: 1,
    festa: 'Isso! 75 está nas duas listas: 15 = 3 × 5 e 25 = 5², e o MMC é 3 × 5² = 75.',
    metodo: 2,
    certa: 0,
  },
  '24-2': {
    previsao: 1,
    festa: '96 s! 24 = 2³ × 3 e 32 = 2⁵: cada primo com o maior expoente, 2⁵ × 3 = 96.',
    metodo: 0,
    certa: 1,
  },
}

const METROS = 'Cada 100 cm é 1 m. Divida os centímetros por 100.'

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '19-1': [
    [{ leu: true }, 'A regra: todo círculo é listrado. Agora toque no cartão.'],
    [
      { ...leu, conclusao: 'liso' },
      'Liso contradiz a regra: ela vale para todo círculo, sem exceção.',
    ],
    [
      { ...leu, conclusao: 'nao' },
      'Dá para saber, sim: o cartão é círculo, e a regra não deixa nenhum círculo de fora.',
    ],
    [
      { ...leu, conclusao: 'listrado', desenho: 'liso' },
      'Liso contradiz a regra: o cartão é círculo, e ela vale para todo círculo.',
    ],
  ],
  '19-2': [
    [{ cartoes: [cartao('triangulo', 'listrado')] }, 'Quebra a regra: todo triângulo é liso.'],
    [{ cartoes: [cartao('triangulo', 'liso')] }, 'Respeita a regra: é triângulo e liso.'],
    [
      {
        cartoes: [
          cartao('triangulo', 'liso'),
          cartao('triangulo', 'listrado'),
          cartao('quadrado', 'listrado'),
        ],
      },
      'Respeita a regra: ela só fala de triângulos. Teste outras formas lisas.',
    ],
  ],
  '20-1': [
    [{ novas: 2, registro: [65] }, '65 é 10%, uma coluna só. 20% são duas colunas.'],
    [{ novas: 2, registro: [99] }, 'Cada coluna é 10% de 650. Quanto valem duas?'],
    [{ novas: 2, registro: [130, 670] }, 'Somou 20, mas o aumento é 20% de 650, em reais.'],
    [{ novas: 2, registro: [130, 520] }, 'Isso tira 20%. A barra ganhou colunas: some o aumento.'],
    [
      { novas: 2, registro: [130, 700] },
      'Confira: some ao valor de antes o aumento que você achou.',
    ],
    [
      { ...porcento1, registro: [130, 780, 130] },
      'Esse é o aumento. Agora os 25% são do novo valor, a barra nova.',
    ],
    [
      { ...porcento1, registro: [130, 780, 162] },
      '25% é um quarto: reparta o novo valor em 4 partes iguais.',
    ],
    [{ ...porcento1, registro: [130, 780, 195, 650] }, 'Aumentar 20% e tirar 25% não se anulam.'],
    [
      { ...porcento1, registro: [130, 780, 195, 455] },
      'Tire o quarto do novo valor, não da base de antes.',
    ],
    [
      { ...porcento1, registro: [130, 780, 195, 600] },
      'Confira: o novo valor menos o quarto que saiu.',
    ],
  ],
  '20-2': [
    [{ ...porcento2, registro: [270] }, 'Faltou o aumento: os 25% saem do novo valor, não de 360.'],
    [{ ...porcento2, registro: [378] }, 'Os 25% são do novo valor, a barra nova, não de 360.'],
    [{ ...porcento2, registro: [360] }, 'Aumentar 30% e tirar 25% não se anulam.'],
    [{ ...porcento2, registro: [468] }, 'Esse é depois do aumento. Falta tirar 25%.'],
    [
      { ...porcento2, registro: [400] },
      'Confira: 30% de 360 a mais, depois tire um quarto do novo valor.',
    ],
  ],
  '21-1': [
    [{ regua: true, medida: 3 }, 'O segmento passa do 3. Olhe na régua onde ele termina.'],
    [{ regua: true, medida: 5 }, 'O segmento termina antes do 5. Olhe na régua.'],
    [
      { ...escala, registro: [2400] },
      'Faltou um zero? Confira quanto vale cada um dos cm do segmento.',
    ],
    [
      { ...escala, registro: [123] },
      'Olhe o contador: quanto vale, de verdade, cada cm do segmento?',
    ],
    [{ ...escala, registro: [24000, 24000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala, registro: [24000, 2400] }, '1 m tem 100 cm, não 10.'],
    [{ ...escala, registro: [24000, 24] }, '1 m tem 100 cm, não 1000.'],
    [{ ...escala, registro: [24000, 777] }, METROS],
  ],
  '21-2': [
    [{ ...escala, registro: [6000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala, registro: [600] }, '1 m tem 100 cm, não 10.'],
    [{ ...escala, registro: [6] }, '1 m tem 100 cm, não 1000.'],
    [
      { ...escala, registro: [240] },
      'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
    ],
    [{ ...escala, registro: [777] }, METROS],
  ],
  '22-1': [
    [{ grupos: 2 }, '2 grupos. Continue.'],
    [{ grupos: 3 }, 'Ainda cabe outro? Tente mais um grupo de 6.'],
    [
      { grupos: 3, viuSobra: true },
      'Não cabe outro grupo de 6. Complete o registro: quantos grupos você fez?',
    ],
    [{ grupos: 3, viuSobra: true, registro: [2] }, 'Com 8 sobrando, ainda cabe um grupo de 6.'],
    [{ grupos: 3, viuSobra: true, registro: [4] }, '4 grupos de 6 pedem 24 peças, e só há 20.'],
    [{ grupos: 3, viuSobra: true, registro: [1] }, 'Conte as bandejas cheias.'],
    [
      { grupos: 3, viuSobra: true, registro: [3, 0] },
      'Ainda tem peça fora das bandejas. Olhe a sobra.',
    ],
    [
      { grupos: 3, viuSobra: true, registro: [3, 7] },
      'O resto é sempre menor que 6. Com 7 soltas, ainda cabe um grupo.',
    ],
    [
      { grupos: 3, viuSobra: true, registro: [3, 1] },
      'Conte as peças que ficaram fora das bandejas.',
    ],
  ],
  '22-2': [
    [
      { testes: [0], registro: [9] },
      '9 é 4 × 2 + 1, mas o resto por 6 nunca passa de 5. Olhe onde o ponteiro parou.',
    ],
    [{ testes: [0], registro: [5] }, '5 são as voltas completas. O resto é onde o ponteiro parou.'],
    [{ testes: [0], registro: [7] }, 'O resto por 6 vai de 0 a 5.'],
    [{ testes: [0], registro: [1] }, 'Olhe a casa onde o ponteiro parou.'],
    [{ testes: [0], registro: [3] }, 'Isso. Será sorte? Teste outro cartão.'],
    [
      { testes: [0, 1], registro: [3, 3] },
      'De novo a mesma casa! Conclua: o resto é sempre quanto?',
    ],
    [
      { testes: [0, 1], registro: [3, 3, 4] },
      'Nos dois testes o ponteiro parou na mesma casa. Qual?',
    ],
  ],
  '23-1': [
    [{ ...juntos }, 'Os três juntos. Olhe a bolinha sozinha e complete a soma.'],
    [{ ...juntos, registro: [16] }, '16 é a soma de só dois cartões. Falta o terceiro.'],
    [{ ...juntos, registro: [18] }, '18 é a soma de só dois cartões. Falta o terceiro.'],
    [{ ...juntos, registro: [24] }, '24 é a soma de só dois cartões. Falta o terceiro.'],
    [{ ...juntos, registro: [27] }, 'Some os três cartões: junte dois e depois o terceiro.'],
    [
      { ...juntos, registro: [29], paridade: ['par'] },
      'Olhe a bolinha sozinha: em 29, uma fica sem par.',
    ],
    [
      { ...juntos, registro: [29], paridade: ['impar'] },
      '29 é ímpar. Será sorte? Teste outro trio.',
    ],
    [
      { ...juntos, registro: [29], paridade: ['impar'], trio: 1 },
      invParidadeFala.outroTrio(
        AULAS_REALIZADOR[23]?.[0]?.config as Parameters<typeof invParidadeFala.outroTrio>[0],
      ),
    ],
    [
      { ...juntos, registro: [29], paridade: ['impar', 'par'], trio: 1 },
      'Junte as sozinhas: duas fazem par, e a terceira fica sem par.',
    ],
  ],
  '23-2': [
    [{ dominos: dominos.dominos }, invParidadeFala.dominos],
    [{ ...dominos }, invParidadeFala.contar(7)],
    [{ ...dominos, registro: [0] }, '49 é ímpar: de 2 em 2, não fecha. Olhe a casa 49.'],
    [
      { ...dominos, registro: [24] },
      '24 são os dominós que cabem. A pergunta é quantas casas sobram.',
    ],
    [{ ...dominos, registro: [3] }, 'Se sobram 3, ainda cabe mais um dominó.'],
  ],
  '24-1': [
    [{ A: 2, registro: [55] }, '55 é 30 + 25, o passo de B. A toca a cada 15 s.'],
    [{ A: 2, registro: [50] }, 'Os toques de A vão de 15 em 15. Siga a trilha de A.'],
    [{ A: 5, B: 3, registro: [45, 375] }, '15 × 25 também é um encontro, mas não o primeiro.'],
    [{ A: 5, B: 3, registro: [45, 5] }, '5 divide os dois. A pergunta é quando tocam juntos.'],
    [{ A: 5, B: 3, registro: [45, 40] }, 'Somar não dá o encontro: 40 não é múltiplo de 15.'],
    [{ A: 5, B: 3, registro: [45, 30] }, 'Aos 30 s só o sino A toca.'],
    [{ A: 5, B: 3, registro: [45, 50] }, 'Aos 50 s só o apito B toca.'],
    [{ A: 5, B: 3, registro: [45, 150] }, '150 também é encontro, mas antes já tocaram juntos.'],
    [{ A: 5, B: 3, registro: [45, 77] }, 'Procure a primeira marca que brilha nas duas trilhas.'],
  ],
  '24-2': [
    [{ A: 2, B: 2, registro: [768] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [8] }, 'Aos 8 s nenhum sinal toca.'],
    [{ A: 2, B: 2, registro: [32] }, 'A toca aos 24, 48, 72: não toca aos 32.'],
    [{ A: 2, B: 2, registro: [56] }, 'Somar não dá o encontro: A não toca aos 56.'],
    [
      { A: 2, B: 2, registro: [48] },
      'A toca aos 48, mas B não: confira os toques de B, de 32 em 32.',
    ],
    [
      { A: 2, B: 2, registro: [64] },
      'B toca aos 64, mas A não: confira os toques de A, de 24 em 24.',
    ],
    [{ A: 2, B: 2, registro: [192] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [77] }, 'Compare as marcas: quando as duas trilhas tocam juntas?'],
  ],
}

/** As respostas de cada momento: os números certos das lacunas, o resultado e a pintura. */
const RESPOSTAS: Readonly<Record<string, readonly (number | string)[]>> = {
  '19-1': ['listrado'],
  '19-2': [],
  '20-1': [130, 780, 195, 585],
  '20-2': [351, 468, 117],
  '21-1': [4, 24000, 240],
  '21-2': [4, 60],
  '22-1': [3, 2],
  '22-2': [3],
  '23-1': [29],
  '23-2': [1],
  '24-1': [45, 75],
  '24-2': [96],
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

describe('Realizador, módulo 4 (aulas 19 a 24): o caso próprio', () => {
  test('os seis casos estão no catálogo do Realizador, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV4).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const caso = CASOS_RV4[aula]?.[m - 1]
      expect(item.prompt).toBe(
        caso?.prompt ?? (AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.prompt as string),
      )
      expect(item.hints).toEqual(caso?.hints as readonly string[])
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
      for (const privado of ['explanation', 'falasMetodos', 'certa', 'certo'])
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
      expect(s.situacao.metodo).toBe(PASSO[chave]?.metodo as number)
      expect(s.situacao.certa).toBe(PASSO[chave]?.certa as number)
      expect(s.situacao.falasMetodos).toHaveLength(3)
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toMatch(
        /^É a mesma (matemática|dedução|ideia|lógica) da aula/,
      )
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      for (const [i, fala] of s.situacao.falas.entries())
        if (i !== s.situacao.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      expect(c.plano.length).toBeGreaterThan(1)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, abre a situação', () => {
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
      // A razão certa sem o caminho não passa.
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

  test('`semAntecipar` nas aulas 22 e 23: sem ele, a fala de antes (as outras faixas não mudam)', () => {
    const restos = AULAS_REALIZADOR[22]?.[0]
    const paridade = AULAS_REALIZADOR[23]?.[0]
    if (!restos || !paridade) throw new Error('Sem as aulas 22 e 23')
    for (const item of [restos, AULAS_REALIZADOR[22]?.[1], paridade, AULAS_REALIZADOR[23]?.[1]])
      expect((item?.config as Patch).semAntecipar).toBe(true)
    const sem = (item: AulaFaiscaMomento) => {
      const { semAntecipar: _s, ...antes } = item.config as Patch
      return { ...item, config: antes as never }
    }
    const config = sem(restos).config as Parameters<typeof invRestosFala.sobra>[0]
    expect(invRestosFala.sobra(config)).toBe(
      'Só sobra 2: não cabe outro grupo de 6. Complete o registro: quantos grupos?',
    )
    expect(check(sem(restos), { grupos: 3, viuSobra: true, previsao: 0 }).feedback).toBe(
      invRestosFala.sobra(config),
    )
    expect(check(restos, { grupos: 3, viuSobra: true, previsao: 0 }).feedback).not.toContain(
      'sobra 2',
    )
    expect(check(sem(paridade), { ...juntos, previsao: 1 }).feedback).toBe(
      '29: ímpar. Uma bolinha ficou sem par. Complete: 5 + 11 + 13 = ?',
    )
    expect(check(paridade, { ...juntos, previsao: 1 }).feedback).not.toContain('29')
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.medida ? [s.medida] : []), ...(s.registro ?? [])]
      const escolhas = [...(s.conclusao ? [s.conclusao] : []), ...(s.desenho ? [s.desenho] : [])]
      const textos = [
        item.prompt,
        ...item.hints,
        ...lacunas.flatMap((l) => [
          ...(l.erros ?? []).map((e) => e.fala),
          ...(l.outro ? [l.outro] : []),
        ]),
        ...escolhas.flatMap((e) => e.erros.map((erro) => erro.fala)),
        ...(s.dica ? [s.dica] : []),
        ...(s.grande ? [s.grande] : []),
        ...(s.voltas ? [s.voltas] : []),
        ...Object.values(s.toques ?? {}),
        cfg(item).previsao.pergunta,
        ...cfg(item).previsao.opcoes,
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o core
        // (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py` confere a fonte.
        ...(REVER_DO_REALIZADOR[aula] ? [item.rever] : []),
      ]
      for (const resposta of RESPOSTAS[chave] ?? [])
        for (const texto of textos)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
    // As falas fixas da porcentagem e da escala: a fala do passo k só aparece com os passos de
    // antes feitos; não diz o que ainda falta.
    const passos: Readonly<Record<string, readonly (number | null)[]>> = {
      '20-1': [null, 130, 780, null, null, 195, 585],
      '20-2': [null, null, null, 351],
      '21-1': [null, 4, null, 24000, 240],
      '21-2': [null, 4, null, 60],
    }
    for (const [chave, respostas] of Object.entries(passos)) {
      const [aula, m] = chave.split('-').map(Number) as [number, number]
      const item = AULAS_REALIZADOR[aula]?.[m - 1]
      if (!item) throw new Error(`Sem ${chave}`)
      const falas = sol(item).falas ?? []
      expect(falas).toHaveLength(respostas.length)
      for (const [k, fala] of falas.entries())
        for (const resposta of respostas.slice(k))
          if (resposta != null)
            expect({ chave, fala, diz: diz(fala, resposta) }).toEqual({ chave, fala, diz: false })
    }
  })

  test('o caso de cada momento não repete o de nenhuma outra faixa, protótipo ou aula do Realizador', () => {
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
        'realizador-prototipo': AULAS_REALIZADOR_BASE,
      }
    const daMecanica = (mecanica: string, aulaAtual: number) => [
      ...Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      ),
      ...Object.entries(AULAS_REALIZADOR)
        .filter(([aula]) => Number(aula) !== aulaAtual)
        .flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `realizador/${aula}/${i + 1}`, caso: caso(m) })),
        ),
    ]
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter((o) => o.caso === caso(item))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_REALIZADOR[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    for (const aula of AULAS) expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    expect(base(19, 1)).toMatchObject({
      regra: { forma: 'triangulo', pintura: 'listrado' },
      cartao: 'triangulo',
    })
    expect(base(19, 2)).toMatchObject({ regra: { forma: 'triangulo', pintura: 'listrado' } })
    expect(base(20, 1)).toMatchObject({ base: 200, aumento: 20, lacunas: [2, 3, 2, 3] })
    expect(base(20, 2)).toMatchObject({ base: 400, aumento: 20, lacunas: [3] })
    expect(base(21, 1)).toMatchObject({ escala: 2000, cm: 3 })
    expect(base(21, 2)).toMatchObject({ escala: 4000, cm: 3 })
    expect(base(22, 1)).toMatchObject({ divisor: 3, pecas: 16 })
    expect(base(22, 1)).not.toHaveProperty('semAntecipar')
    expect(base(22, 2)).toMatchObject({ divisor: 5, cartoes: [7, 12, 17], vezes: 3, mais: 1 })
    expect(base(23, 1)).toMatchObject({
      trios: [
        [3, 5, 7],
        [1, 9, 11],
      ],
    })
    expect(base(23, 2)).toMatchObject({ lado: 5 })
    expect(base(23, 2)).not.toHaveProperty('semAntecipar')
    expect(base(24, 1)).toMatchObject({ a: 12, b: 18 })
    expect(base(24, 2)).toMatchObject({ a: 16, b: 24 })
    expect(AULAS_REALIZADOR_BASE[19]?.[1]?.prompt).toBe(
      'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    )
  })
})
