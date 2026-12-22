import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaVisionario } from '../src/activity-games/explorador/wr-comum'
import { WR2_AULAS } from '../src/activity-games/explorador/wr2-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

type Patch = Record<string, unknown>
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

type Cfg = Readonly<{
  mechanic: string
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const D = '#7036a7' // aulas 13–16
const E = '#b5470a' // aulas 17–20
const F = '#0b6e8a' // aulas 21–24

/** Aula do Visionário → a mecânica, o tema do módulo e a aula do Arquiteto de onde vem o brinquedo. */
const AULAS: Readonly<
  Record<number, Readonly<{ mechanic: string; tema: string; arquiteto: number }>>
> = {
  14: { mechanic: 'aula_con_diagonais', tema: D, arquiteto: 17 },
  15: { mechanic: 'aula_arq_semelhanca', tema: D, arquiteto: 15 },
  16: { mechanic: 'aula_arq_pitagoras', tema: D, arquiteto: 16 },
  17: { mechanic: 'aula_inv_malha', tema: E, arquiteto: 14 },
  18: { mechanic: 'aula_inv_piramide', tema: E, arquiteto: 18 },
  21: { mechanic: 'aula_con_pistas', tema: F, arquiteto: 21 },
  22: { mechanic: 'aula_inv_invariante', tema: F, arquiteto: 22 },
  23: { mechanic: 'aula_inv_invariante', tema: F, arquiteto: 22 },
}
/** O momento do Arquiteto de onde vem o brinquedo (na V23, os momentos da A22 trocados). */
const baseDe = (aula: number, m: 1 | 2) => {
  const a = AULAS[aula]
  const mBase = aula === 23 ? 3 - m : m
  const base = a ? AULAS_ARQUITETO_BASE[a.arquiteto]?.[mBase - 1] : undefined
  if (!base) throw new Error(`Sem base: ${aula}-${m}`)
  return base
}

// As jogadas do brinquedo que chegam ao fim, com os números do protótipo.
const todos4 = [true, true, true, true]
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const VENCE: Readonly<Record<string, Patch>> = {
  '14-1': { diagonais: [2, 3], registro: [3, 540] },
  '14-2': { diagonais: [4, 2, 3], registro: [720] },
  '15-1': { pares: [0, 1, 2], cobertos: todos4, registro: [4, 24] },
  '15-2': { pares: [0, 2, 1], registro: [48] },
  '16-1': { hipotenusa: true, registro: [576, 24] },
  '16-2': { hipotenusa: true, registro: [48] },
  '17-1': { caminho: 'xxxyyyy', registro: [400, 20] },
  '17-2': { caminho: 'xxxyyyy', registro: [40] },
  '18-1': { camadas: 2, despejos: 3, registro: [60, 20] },
  '18-2': { camadas: 2, despejos: 3, registro: [32] },
  '21-1': { leu: true, olhou: true, conclusao: 'listrado', desenho: 'listrado' },
  '21-2': {
    cartoes: [
      cartao('triangulo', 'liso'),
      cartao('triangulo', 'listrado'),
      cartao('circulo', 'liso'),
      cartao('quadrado', 'listrado'),
    ],
  },
  '22-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  '22-2': { jogadas: [1, 1, 1], registro: [12, 13] },
  '23-1': { jogadas: [1, 1, 1], registro: [12, 13] },
  '23-2': { jogadas: [1, 1, -1, 1], registro: [1] },
}

/** Erros do brinquedo de cada momento (os da SPEC, do Arquiteto): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '14-1': [
    [
      { diagonais: [2, 3], registro: [3, 900] },
      '5 × 180 conta um triângulo por lado; de um canto saem 3.',
    ],
  ],
  '14-2': [
    [
      { diagonais: [4, 2, 3], registro: [1080] },
      '6 × 180 conta um por lado. De um canto saem 4 triângulos.',
    ],
  ],
  '15-1': [
    [
      { pares: [0, 1, 2], cobertos: todos4, registro: [2] },
      'O lado é que dobrou. Conte as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: todos4, registro: [4, 12] },
      '12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.',
    ],
  ],
  '15-2': [
    [
      { pares: [0, 2, 1], registro: [24] },
      '24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
    ],
    [{ pares: [0, 2, 1], registro: [36] }, '36 = 12 × 3: três cópias ainda não cobrem o maior.'],
  ],
  '16-1': [
    [{ hipotenusa: true, registro: [16] }, 'Isso tira os lados. Aqui são os quadrados: 676 − 100.'],
    [{ hipotenusa: true, registro: [576, 36] }, 'Um cateto é menor que a hipotenusa 26.'],
  ],
  '16-2': [
    [
      { hipotenusa: true, registro: [32] },
      '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
    ],
  ],
  '17-1': [
    [
      { caminho: 'xxxyyyy', registro: [28] },
      '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
    ],
    [{ caminho: 'xxxyyyy', registro: [400, 28] }, 'Pela malha são 28. AB é a reta, mais curta.'],
  ],
  '17-2': [
    [{ caminho: 'xxxyyyy', registro: [56] }, 'Pela malha são 56. AB é a reta.'],
    [{ caminho: 'xxxyyyy', registro: [1600] }, '1600 é AB vezes AB.'],
  ],
  '18-1': [
    [{ camadas: 2, registro: [32] }, '30 + 2 soma. São 2 camadas de 30: 30 × 2.'],
    [{ camadas: 2, despejos: 3, registro: [60, 30] }, '30 é a área da base.'],
  ],
  '18-2': [
    [{ camadas: 2, despejos: 3, registro: [96] }, '96 é o prisma inteiro.'],
    [{ camadas: 2, despejos: 3, registro: [16] }, 'Um terço de 96, e não de 48.'],
  ],
  '21-1': [
    [
      { leu: true, olhou: true, conclusao: 'liso' },
      'Liso não pode: a regra vale para todo triângulo.',
    ],
    [
      { leu: true, olhou: true, conclusao: 'nao' },
      'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
    ],
  ],
  '21-2': [
    [{ cartoes: [cartao('triangulo', 'liso')] }, 'Quebra a regra: todo triângulo é listrado.'],
  ],
  '22-1': [
    [{ jogadas: [1, 1, -1, 1], registro: [2, null] }, '2 são os pares. A sobra é a peça sem par.'],
    [
      { jogadas: [1, 1, -1, 1], registro: [1, 0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
  ],
  '22-2': [
    [{ jogadas: [1, 1, 1], registro: [27, null] }, 'Aqui é somar, não multiplicar: 3 mais 9.'],
    [{ jogadas: [1, 1, 1], registro: [12, 40] }, 'Aqui é somar, não multiplicar: 5 mais 8.'],
  ],
  '23-1': [
    [{ jogadas: [1, 1, 1], registro: [27, null] }, 'Aqui é somar, não multiplicar: 3 mais 9.'],
    [{ jogadas: [1, 1, 1], registro: [13, null] }, 'Some as duas quantidades da 1ª dupla: 3 e 9.'],
    [{ jogadas: [1, 1, 1], registro: [12, 12] }, '5 + 8 não dá 12. Conte de novo: 5 mais 8.'],
    [{ jogadas: [1, 1, 1], registro: [12, 40] }, 'Aqui é somar, não multiplicar: 5 mais 8.'],
  ],
  '23-2': [
    [
      { jogadas: [1, 1, -1, 1], registro: [0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [3] },
      'Os 2 que entram formam um par novo: a sobra não muda.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [5] },
      'A jogada mexe só em pares: a sobra continua a de antes.',
    ],
  ],
}

/**
 * Cada momento como no protótipo (`vNN.py`): a 1ª fala depois da previsão, a dica, o "No vídeo:",
 * o plano e a festa; a previsão (pergunta, opções e a que acontece); a fronteira (afirmação, casos,
 * a fala exata de cada caso, o caso que testa, a pergunta, as condições, a certa e o porquê exato
 * de cada condição errada).
 */
const PROTO: Readonly<
  Record<
    string,
    Readonly<{
      prompt: string
      dica: string
      rever: string
      plano: readonly string[]
      festa: string
      prever: string
      opcoes: readonly string[]
      previsao: number
      afirmacao: string
      casos: readonly string[]
      falasCasos: readonly string[]
      caso: number
      pergunta: string
      condicoes: readonly string[]
      certa: number
      porques: Readonly<Record<number, string>>
    }>
  >
> = {
  '14-1': {
    prompt: 'Quanto somam os ângulos do pentágono? Do canto amarelo, trace as diagonais.',
    dica: 'Do canto amarelo, toque nos cantos que não são vizinhos.',
    rever: 'No vídeo: de um vértice, dividimos o pentágono em 3 triângulos: 540°.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    festa: 'Isso! 3 triângulos de 180°: 3 × 180 = 540°.',
    prever: 'Quantos triângulos saem de um canto do pentágono?',
    opcoes: ['5, um por lado', 'Menos de 5'],
    previsao: 1,
    afirmacao: 'De qualquer canto, as diagonais ficam dentro do polígono.',
    casos: ['Triângulo', 'Pentágono regular', 'Seta: um canto para dentro'],
    falasCasos: [
      'O triângulo não tem diagonal: nem testa a afirmação.',
      'Do canto amarelo, as 2 diagonais ficam dentro. Este caso só confirma.',
      'Na seta, a diagonal entre as duas pontas de trás passa por fora. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, como precisa ser o polígono?',
    condicoes: [
      'Com um número par de lados.',
      'Sem nenhum canto para dentro (convexo).',
      'Desenhado bem grande.',
    ],
    certa: 1,
    porques: {
      0: 'A seta tem 4 lados, par, e a diagonal sai para fora.',
      2: 'Ampliar a seta não adianta: a diagonal continua por fora.',
    },
  },
  '14-2': {
    prompt: 'Agora o hexágono, 6 lados. Trace as diagonais do canto amarelo e ache a soma.',
    dica: 'Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.',
    rever: 'No vídeo: de um canto, o polígono vira triângulos de 180° cada.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    festa: 'Isso! 4 triângulos de 180°: 720°.',
    prever: 'Um lado a mais (6 lados). A soma cresce quanto?',
    opcoes: ['Mais 180°', 'Mais 360°', 'Não muda'],
    previsao: 0,
    afirmacao: 'Num hexágono, cada ângulo interno mede 120°.',
    casos: ['Hexágono regular', 'Hexágono em forma de L', 'Pentágono regular'],
    falasCasos: [
      'Os 6 ângulos são iguais: 720 ÷ 6 = 120°. Este caso só confirma.',
      'O L tem cantos de 90° e um de 270°: soma 720, mas nenhum mede 120°. A afirmação cai!',
      'O pentágono tem 5 lados: nem testa a afirmação sobre o hexágono.',
    ],
    caso: 1,
    pergunta: 'Quando cada ângulo mede mesmo 120°?',
    condicoes: [
      'Quando a soma dá 720°.',
      'Quando o hexágono tem 6 cantos.',
      'Quando os 6 ângulos são iguais entre si.',
    ],
    certa: 2,
    porques: {
      0: 'O L soma 720° e tem cantos de 90° e de 270°.',
      1: 'O L tem 6 cantos e nenhum deles mede 120°.',
    },
  },
  '15-1': {
    prompt:
      'O maior é o menor ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior.',
    dica: 'Ligue cada lado do menor ao lado do maior que é o dobro dele.',
    rever: 'No vídeo: razão 2, área do menor 6. A razão das áreas é 2 × 2 = 4: área 24.',
    plano: ['Ligar os lados', 'Cobrir com cópias', 'Área do maior'],
    festa: 'Isso! Área 24: o lado dobrou e a área ficou 4 vezes maior.',
    prever: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
    opcoes: ['2 cópias', '4 cópias', '8 cópias'],
    previsao: 1,
    afirmacao: 'Dobrar os lados dobra qualquer medida da figura.',
    casos: ['Um lado: 3 vira 6', 'Perímetro: 12 vira 24', 'Área do triângulo de 6'],
    falasCasos: [
      'Um lado é comprimento: 3 vira 6, dobra. Este caso só confirma.',
      'O perímetro soma os lados: 12 vira 24, dobra. Também só confirma.',
      'No maior cabem 4 cópias: a área vai de 6 a 24, não 12. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, que medida pode ser?',
    condicoes: [
      'Só medidas de triângulos.',
      'Só comprimentos: lados e perímetro.',
      'Só figuras com ângulo reto.',
    ],
    certa: 1,
    porques: {
      0: 'O 3-4-5 é triângulo, e a área foi de 6 a 24, não 12.',
      2: 'O 3-4-5 tem ângulo reto, e a área foi de 6 a 24, não 12.',
    },
  },
  '15-2': {
    prompt: 'Agora o menor tem área 12. Ligue cada lado do menor ao lado correspondente do maior.',
    dica: 'O lado dobrou. Quantas cópias do menor cobrem o maior?',
    rever: 'No vídeo: razão 2 e área 9 → 36. A área multiplica por 4, não por 2.',
    plano: ['Ligar os lados', 'Área do maior'],
    festa: 'Área 48: o lado dobrou e cabem 4 cópias de área 12.',
    prever: 'Agora o menor tem área 12. O número de cópias muda?',
    opcoes: ['Continua 4', 'Vira 8'],
    previsao: 0,
    afirmacao: 'Se um lado dobra, a área fica 4 vezes maior.',
    casos: ['Quadrado de lado 3 → 6', 'Retângulo 2 × 3 → 4 × 3', 'Triângulo de área 12'],
    falasCasos: [
      'Os 2 lados dobram: 9 vira 36, 4 vezes. Este caso só confirma.',
      'Só a base dobra: 6 vira 12, só 2 vezes. A afirmação cai!',
      'Todos os lados dobram: 12 vira 48, 4 vezes. Também só confirma.',
    ],
    caso: 1,
    pergunta: 'Quando dobrar o lado multiplica a área por 4?',
    condicoes: [
      'Quando a figura é um retângulo.',
      'Quando o lado que dobra é a base.',
      'Quando todos os lados dobram: a mesma forma.',
    ],
    certa: 2,
    porques: {
      0: '2 × 3 virou 4 × 3, é retângulo, e a área só dobrou: 12.',
      1: 'No 2 × 3 a base dobrou, e a área foi de 6 a 12, não 24.',
    },
  },
  '16-1': {
    prompt:
      'Um retângulo tem lado 10 e diagonal 26. Qual é o outro lado? Toque primeiro na hipotenusa.',
    dica: 'A hipotenusa fica de frente para o ângulo reto: é a diagonal.',
    rever: 'No vídeo: lado 10 e diagonal 26. 676 − 100 = 576; o outro lado é 24.',
    plano: ['Achar a hipotenusa', 'Tirar os quadrados', 'O outro lado'],
    festa: 'Isso! O outro lado é 24: 24 × 24 = 576 = 676 − 100.',
    prever: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
    opcoes: ['Mais que 16', 'Exatamente 16', 'Menos que 16'],
    previsao: 0,
    afirmacao: 'Em todo triângulo, a² + b² = c² (c é o maior lado).',
    casos: ['Retângulo 10 × 24', 'Lados 1, 2 e 5', 'Lados 5, 5 e 5'],
    falasCasos: [
      'Diagonal 26: 100 + 576 = 676 = 26². Este caso só confirma.',
      'Com 1, 2 e 5 nem dá triângulo: 1 + 2 é menos que 5. Nem testa.',
      '25 + 25 = 50, não 25: sem ângulo reto não vale. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, o que o triângulo precisa ter?',
    condicoes: [
      'Um ângulo reto, com c de frente para ele.',
      'Lados inteiros.',
      'Dois lados iguais.',
    ],
    certa: 0,
    porques: {
      1: '5, 5 e 5 são inteiros, e 25 + 25 = 50, não 25.',
      2: '5, 5 e 5 tem lados iguais, e 25 + 25 = 50, não 25.',
    },
  },
  '16-2': {
    prompt: 'Agora lado 20 e diagonal 52. Toque na hipotenusa.',
    dica: 'Tire os quadrados, não os lados: 2704 − 400.',
    rever: 'No vídeo: lado 15 e diagonal 39. 1521 − 225 = 1296; o outro lado é 36.',
    plano: ['Achar a hipotenusa', 'O outro lado'],
    festa: 'O outro lado é 48: 2704 − 400 = 2304 = 48 × 48.',
    prever: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
    opcoes: ['Dobra', 'Não dobra'],
    previsao: 0,
    afirmacao: 'No triângulo retângulo, o lado que falta é √(maior² − menor²).',
    casos: ['Lado 20, diagonal 52', 'Catetos 15 e 20', 'Lados 6, 8 e 10'],
    falasCasos: [
      '√(2704 − 400) = √2304 = 48. Este caso só confirma.',
      'Tirando dá √175, mas a hipotenusa é √(225 + 400) = 25. A afirmação cai!',
      'Aqui nenhum lado falta: nem testa a afirmação.',
    ],
    caso: 1,
    pergunta: 'Quando tirar os quadrados acha o lado que falta?',
    condicoes: [
      'Quando os lados dados são inteiros.',
      'Quando o maior lado dado é a hipotenusa.',
      'Quando o lado que falta é o maior.',
    ],
    certa: 1,
    porques: {
      0: '15 e 20 são inteiros, e tirar dá √175, não 25.',
      2: 'Se falta o maior, a hipotenusa, os quadrados se somam: 225 + 400.',
    },
  },
  '17-1': {
    prompt: 'A está em (0, 0). Leve o ponto até B = (12, 16). Cada quadrado vale 4.',
    dica: 'Primeiro x: para a direita até 12. Depois y: para cima até 16.',
    rever: 'No vídeo: A = (0, 0) e B = (12, 16). 144 + 256 = 400, e 20 × 20 = 400: AB = 20.',
    plano: ['Andar até B', 'Os dois lados', 'A reta AB'],
    festa: 'Isso! AB = 20. A reta é mais curta que os 28 pela malha.',
    prever: 'A reta AB é menor que 12 + 16?',
    opcoes: ['Menor', 'Igual', 'Maior'],
    previsao: 0,
    afirmacao: 'A reta AB é sempre mais curta que o caminho pela malha.',
    casos: ['B = (12, 16)', 'B = (12, 0)', 'B = (−12, 16)'],
    falasCasos: [
      'AB = 20 e o caminho é 12 + 16 = 28. Este caso só confirma.',
      'AB = 12 e o caminho é 12 + 0 = 12: empatou. A afirmação cai!',
      'Os lados ainda medem 12 e 16: AB = 20, menos que 28. Só confirma.',
    ],
    caso: 1,
    pergunta: 'Quando a reta é mais curta de verdade?',
    condicoes: [
      'Quando B está longe de A.',
      'Quando x e y de B são números pares.',
      'Quando x e y de B são, os dois, diferentes de 0.',
    ],
    certa: 2,
    porques: {
      0: '(12, 0) está a 12 de A, e a reta empata com o caminho.',
      1: '12 e 0 são pares, e em (12, 0) a reta empata com o caminho.',
    },
  },
  '17-2': {
    prompt: 'Agora cada quadrado vale 8. Leve o ponto até B = (24, 32) e ache AB.',
    dica: 'Cada quadrado vale 8. O triângulo é o de antes, ampliado.',
    rever: 'No vídeo: de (1, 2) a (7, 10), os lados são 6 e 8: √(36 + 64) = 10.',
    plano: ['Andar até B', 'A reta AB'],
    festa: 'AB = 40: o triângulo dobrou, e a distância também dobrou.',
    prever: 'Os dois lados dobraram (24 e 32). E a distância?',
    opcoes: ['Dobra', 'Quadruplica', 'Fica igual'],
    previsao: 0,
    afirmacao: 'Se AB = 40, então B tem de ser (24, 32).',
    casos: ['B = (32, 24)', 'B = (24, 32)', 'B = (12, 16)'],
    falasCasos: [
      '32 × 32 + 24 × 24 = 1024 + 576 = 1600 = 40 × 40. A afirmação cai!',
      'É o B do brinquedo: AB = 40. Este caso só confirma.',
      'Aqui AB = 20, e não 40: este caso nem testa a afirmação.',
    ],
    caso: 0,
    pergunta: 'Que dado a mais garante que B é (24, 32)?',
    condicoes: ['B tem x e y positivos.', 'B tem x = 24 e y positivo.', 'AB é um número inteiro.'],
    certa: 1,
    porques: {
      0: '(32, 24) tem x e y positivos e também dá AB = 40.',
      2: '40 é inteiro, e (32, 24) também dá AB = 40.',
    },
  },
  '18-1': {
    prompt: 'Monte o prisma de base 30 e altura 2, uma camada por vez.',
    dica: 'Monte o prisma camada por camada. Depois despeje a pirâmide até encher.',
    rever: 'No vídeo: a pirâmide tem base 30 e altura 2. V = 30 × 2 ÷ 3 = 20.',
    plano: ['O prisma', 'Encher com a pirâmide', 'O volume'],
    festa: 'Isso! O prisma tem 60, e a pirâmide enche um terço: 20.',
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    opcoes: ['2 vezes', '3 vezes', '4 vezes'],
    previsao: 1,
    afirmacao: 'Uma pirâmide de base 30 é sempre um terço do prisma de 60.',
    casos: ['Pirâmide de altura 2', 'Pirâmide de altura 1', 'Pirâmide de base 48'],
    falasCasos: [
      '30 × 2 ÷ 3 = 20, um terço de 60. Este caso só confirma.',
      '30 × 1 ÷ 3 = 10: só um sexto do prisma de 60. A afirmação cai!',
      'A afirmação fala da base 30: este caso nem testa a afirmação.',
    ],
    caso: 1,
    pergunta: 'Para a afirmação valer, o que a pirâmide precisa ter?',
    condicoes: [
      'A mesma altura do prisma: 2.',
      'A base 30, igual à do prisma.',
      'Uma ponta só, bem no alto.',
    ],
    certa: 0,
    porques: {
      1: 'A de altura 1 tem base 30 e dá 10, e não 20.',
      2: 'A de altura 1 também tem uma ponta só, e dá 10.',
    },
  },
  '18-2': {
    prompt: 'Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma.',
    dica: 'Primeiro o prisma inteiro. A pirâmide enche que parte dele?',
    rever: 'No vídeo: o volume da pirâmide é a base vezes a altura, dividido por 3.',
    plano: ['O prisma', 'Encher', 'O volume'],
    festa: 'A pirâmide tem 32: um terço do prisma de 96.',
    prever: 'Base maior (48), mesma altura. O volume passa de 20?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Base maior que 30 sempre dá volume maior que 20.',
    casos: ['Base 30 e altura 4', 'Base 48 e altura 2', 'Base 48 e altura 1'],
    falasCasos: [
      'A base é 30, não maior que 30: o 40 nem testa a afirmação.',
      '48 × 2 ÷ 3 = 32, mais que 20. Este caso só confirma.',
      '48 × 1 ÷ 3 = 16, menos que 20. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Quando a base maior garante volume maior?',
    condicoes: [
      'Quando a base passa de 40.',
      'Quando a base é um número par.',
      'Quando a altura fica igual ou cresce.',
    ],
    certa: 2,
    porques: {
      0: '48 passa de 40, mas com altura 1 dá 16, menos que 20.',
      1: '48 é par, e com altura 1 dá 16, menos que 20.',
    },
  },
  '21-1': {
    prompt: 'Comece pelo plano: toque na placa e leia a regra.',
    dica: 'Leia a regra: ela fala de todo triângulo.',
    rever: 'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
    plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
    festa: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
    prever: 'A regra fala de todo triângulo. Ela diz algo dos quadrados?',
    opcoes: ['Diz', 'Não diz'],
    previsao: 1,
    afirmacao: 'Pela regra, um cartão que não é triângulo é liso.',
    casos: ['Círculo liso', 'Triângulo listrado', 'Círculo listrado'],
    falasCasos: [
      'Não é triângulo e é liso: este caso só confirma.',
      'É triângulo: a afirmação fala dos outros. Este caso nem testa.',
      'Não é triângulo, é listrado e respeita a regra. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Para a afirmação valer, o que a regra teria de dizer?',
    condicoes: [
      'Só os triângulos são listrados.',
      'Todos os triângulos são listrados.',
      'Há pelo menos um triângulo na mesa.',
    ],
    certa: 0,
    porques: {
      1: 'Essa é a regra de agora, e o círculo listrado a respeita.',
      2: 'Com triângulos na mesa, o círculo listrado ainda respeita a regra.',
    },
  },
  '21-2': {
    prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
    dica: 'Monte cartões listrados de várias formas e veja a tabela.',
    rever: 'No vídeo: confira cada pista sem trocar possível por necessário.',
    plano: ['Montar cartões', 'Conferir a regra', 'Concluir'],
    festa: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
    prever: 'Um cartão listrado precisa ser triângulo?',
    opcoes: ['Precisa', 'Não precisa'],
    previsao: 1,
    afirmacao: 'Para negar "todo triângulo é listrado", diga "nenhum é listrado".',
    casos: ['1 triângulo liso, 1 listrado', '2 triângulos listrados', '2 triângulos lisos'],
    falasCasos: [
      'A regra falha, e "nenhum é listrado" também: há 1 listrado. A afirmação cai!',
      'A regra vale e "nenhum é listrado" falha. Este caso só confirma.',
      'A regra falha e "nenhum é listrado" vale. Também só confirma.',
    ],
    caso: 0,
    pergunta: 'Quando "nenhum é listrado" nega a regra de verdade?',
    condicoes: [
      'Quando há triângulos na mesa.',
      'Quando todos os cartões são triângulos.',
      'Quando há um só triângulo na mesa.',
    ],
    certa: 2,
    porques: {
      0: 'Com 1 liso e 1 listrado há triângulos, e "nenhum" não nega a regra.',
      1: '1 liso e 1 listrado são todos triângulos, e "nenhum" não nega.',
    },
  },
  '22-1': {
    prompt: 'Comece com 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 12.',
    dica: 'Jogue e olhe o histórico: o que todos os números têm em comum?',
    rever: 'No vídeo: começa com 5 e cada jogada põe ou tira 2. Todos ficam ímpares; 12 é par.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! A sobra é sempre 1: todo número do jogo é ímpar. 12 é par: não dá.',
    prever: 'Começando em 5, com +2 e −2, dá para chegar a 12?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    afirmacao: 'Com +2 e −2, o monte nunca chega a um número par.',
    casos: ['Começar com 5, alvo 12', 'Começar com 6, alvo 12', 'Começar com 7, alvo 9'],
    falasCasos: [
      '5, 7, 9, 11, 13…: o 12 nunca aparece. Este caso só confirma.',
      '6, 8, 10, 12: chegou a um par. A afirmação cai!',
      'O 9 é ímpar: este caso nem testa a afirmação.',
    ],
    caso: 1,
    pergunta: 'Para a afirmação valer, como o monte precisa começar?',
    condicoes: [
      'Com um número ímpar de peças.',
      'Com mais de 4 peças.',
      'Só usando o +2, sem o −2.',
    ],
    certa: 0,
    porques: {
      1: '6 é mais que 4, e de 6 se chega a 12: 6, 8, 10, 12.',
      2: 'Só com +2, de 6 se chega a 12: 6, 8, 10, 12.',
    },
  },
  '22-2': {
    prompt: 'Agora dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8).',
    dica: 'Some cada dupla do histórico. Essa soma muda quando você passa 1?',
    rever: 'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! A soma fica sempre 12, e (5, 8) soma 13. Não dá para chegar.',
    prever: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    afirmacao: 'Toda jogada que mexe em a e em b conserva a soma.',
    casos: ['a + 1 e b − 1', 'a − 1 e b + 1', 'a + 2 e b − 1'],
    falasCasos: [
      '(3, 9) vira (4, 8): a soma fica 12. Este caso só confirma.',
      '(3, 9) vira (2, 10): soma 12 de novo. Também só confirma.',
      '(3, 9) vira (5, 8): a soma passa a 13. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Quando a jogada conserva a soma de verdade?',
    condicoes: [
      'Quando a jogada mexe nos dois montes.',
      'Quando o que entra em a é o que sai de b.',
      'Quando a cresce e b diminui.',
    ],
    certa: 1,
    porques: {
      0: 'a + 2 e b − 1 mexe nos dois, e a soma vira 13.',
      2: 'a + 2 e b − 1 faz isso, e (3, 9) vira (5, 8): soma 13.',
    },
  },
  '23-1': {
    prompt: 'Dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8).',
    dica: 'Some cada dupla do histórico. Essa soma muda quando você passa 1?',
    rever: 'No vídeo: de (3, 9), a + 1 e b − 1 conservam a soma 12; (5, 8) soma 13. (5, 7) dá.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! A soma fica sempre 12, e (5, 8) soma 13. Não dá para chegar.',
    prever: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    afirmacao: 'Toda dupla que soma 12 pode ser alcançada de (3, 9).',
    casos: ['(5, 8)', '(5, 7)', '(2, 10)'],
    falasCasos: [
      '5 + 8 = 13, e não 12: este caso nem testa a afirmação.',
      '(3, 9), (4, 8), (5, 7): chegou em 2 jogadas. Este caso só confirma.',
      'Soma 12, mas a teria de descer de 3 para 2, e a só sobe. A afirmação cai!',
    ],
    caso: 2,
    pergunta: 'Além da soma 12, o que a dupla precisa ter?',
    condicoes: ['O número a entre 3 e 12.', 'Os dois números positivos.', 'Os dois números pares.'],
    certa: 0,
    porques: {
      1: '(2, 10) tem os dois positivos, e a teria de descer de 3 para 2.',
      2: '2 e 10 são pares, e não dá: a nunca desce de 3.',
    },
  },
  '23-2': {
    prompt: 'Agora um monte de 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes; alvo 12.',
    dica: 'Jogue e olhe o histórico: o que todos os números têm em comum?',
    rever: 'No vídeo: começa com 5 e cada jogada põe ou tira 2. Todos ficam ímpares; 12 é par.',
    plano: ['Jogar', 'Olhar o histórico', 'Concluir'],
    festa: 'Isso! Todo número do jogo é ímpar, e 12 é par: não dá.',
    prever: 'Agora um monte de 5 e jogadas de +2 ou −2. Dá para chegar a 12?',
    opcoes: ['Dá', 'Não dá'],
    previsao: 1,
    afirmacao: 'Se não chegou ao alvo em 10 jogadas, nunca vai chegar.',
    casos: ['Alvo 9', 'Alvo 31', 'Alvo 12'],
    falasCasos: [
      '5, 7, 9: chegou em 2 jogadas. Este caso nem testa a afirmação.',
      'Em 10 jogadas, no máximo 25. Com 13 jogadas de +2: 5 + 26 = 31. A afirmação cai!',
      'Não chega mesmo: 12 é par, e o jogo só tem ímpares. Só confirma.',
    ],
    caso: 1,
    pergunta: 'Quando "não chegou" prova "nunca chega"?',
    condicoes: [
      'Depois de testar 20 jogadas.',
      'Quando o alvo é maior que 5.',
      'Quando o alvo é par: o jogo só tem ímpares.',
    ],
    certa: 2,
    porques: {
      0: 'O alvo 51 pede 23 jogadas de +2: 20 testes ainda não chegam lá.',
      1: '31 é maior que 5 e o jogo chega lá, com 13 jogadas de +2.',
    },
  },
}

const CHAVES = Object.keys(PROTO)
function todos() {
  return CHAVES.map((chave) => {
    const [aula, m] = chave.split('-').map(Number) as [number, 1 | 2]
    const item = AULAS_VISIONARIO_BASE[aula]?.[m - 1]
    const proto = PROTO[chave]
    const vence = VENCE[chave]
    if (!item || !proto || !vence) throw new Error(`Momento ausente: ${chave}`)
    return { chave, aula, m, item, proto, vence }
  })
}
const outraPrevisao = (item: AulaFaiscaMomento, certa: number) =>
  cfg(item).previsao.opcoes.findIndex((_, i) => i !== certa)

describe('aulas do Visionário que reaproveitam o Arquiteto (wr2)', () => {
  test('as oito aulas, com os dois momentos, no catálogo, com a mecânica e o tema do módulo', () => {
    expect(Object.keys(WR2_AULAS).map(Number)).toEqual([14, 15, 16, 17, 18, 21, 22, 23])
    expect(CHAVES).toHaveLength(16)
    for (const [aula, pair] of Object.entries(WR2_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(pair as never)
      expect(temaVisionario(Number(aula))).toBe(esperado?.tema as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(esperado?.tema as never)
      }
    }
  })

  test('as falas, a dica, o "No vídeo:", o plano e a festa são os do protótipo', () => {
    for (const { chave, item, proto } of todos()) {
      expect(item.prompt, chave).toBe(proto.prompt)
      expect(item.hints[0], chave).toBe(proto.dica)
      expect(item.rever, chave).toBe(proto.rever)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(cfg(item).plano, chave).toEqual(proto.plano)
      expect(sol(item).explanation, chave).toBe(proto.festa)
    }
  })

  test('o brinquedo e os números são os do Arquiteto; sem o porquê e sem a revisão', () => {
    for (const { chave, aula, m, item } of todos()) {
      const base = baseDe(aula, m)
      const config = item.config as Record<string, unknown>
      const solution = item.solution as Record<string, unknown>
      expect('porque' in config || 'revisao' in config, chave).toBe(false)
      expect('porque' in solution || 'revisao' in solution, chave).toBe(false)
      expect((base.config as Record<string, unknown>).revisao).toBeDefined()
      const sem = (obj: Record<string, unknown>, chaves: readonly string[]) =>
        Object.fromEntries(Object.entries(obj).filter(([k]) => !chaves.includes(k)))
      // A V23, no momento 2, tira a 1ª lacuna (a sobra fica no desenho): o teste dela vê o registro.
      const v23m2 = aula === 23 && m === 2
      const fora = [
        'tema',
        'plano',
        'previsao',
        'fronteira',
        'revisao',
        'momento',
        ...(v23m2 ? ['lacunas', 'sobraNoDesenho'] : []),
      ]
      expect(sem(config, fora), chave).toEqual(sem(base.config as Record<string, unknown>, fora))
      const foraSol = [
        'explanation',
        'previsao',
        'fronteira',
        'revisao',
        ...(v23m2 ? ['registro'] : []),
      ]
      expect(sem(solution, foraSol), chave).toEqual(
        sem(base.solution as Record<string, unknown>, foraSol),
      )
      // O que mudou do Arquiteto para o Visionário (o resto é igual).
      if (aula === 17 && m === 2) expect(item.rever).not.toBe(base.rever)
      else if (aula !== 23) {
        expect(item.prompt, chave).toBe(base.prompt)
        expect(item.hints, chave).toEqual(base.hints)
        expect(item.rever, chave).toBe(base.rever)
      }
      if (aula === 21 && m === 2) expect(cfg(item).plano[2]).toBe('Concluir')
      else expect(cfg(item).plano, chave).toEqual((base.config as unknown as Cfg).plano)
    }
  })

  test('V23: os momentos da A22 trocados, com o "No vídeo:" e a festa do Visionário', () => {
    const [m1, m2] = WR2_AULAS[23] ?? []
    if (!m1 || !m2) throw new Error('Sem a V23')
    expect(m1.config).toMatchObject({ momento: 1, montes: [3, 9], alvo: [5, 8], jogadas: 3 })
    expect(m2.config).toMatchObject({
      momento: 2,
      montes: [5],
      alvo: [12],
      jogadas: 4,
      // Só "a sobra ☐ fica": o desenho já mostra a 1ª sobra (protótipo do momento 2).
      lacunas: [1],
      sobraNoDesenho: true,
    })
    expect(m1.config).not.toHaveProperty('sobraNoDesenho')
    expect(baseDe(23, 2).config).not.toHaveProperty('sobraNoDesenho')
    const registro = (item: AulaFaiscaMomento) =>
      (item.solution as unknown as Readonly<{ registro: readonly unknown[] }>).registro
    expect(registro(m2)).toEqual(registro(baseDe(23, 2)).slice(1))
    // Depois das 4 jogadas, a fala do protótipo pergunta direto pela sobra que fica (passo 3).
    const jogou = evaluateFaiscaGame(m2.config, m2.solution, {
      ...createFaiscaGameState(m2.config),
      play: {
        ...createFaiscaGameState(m2.config).play,
        previsao: 1,
        jogadas: [1, 1, -1, 1],
      } as never,
    })
    expect(jogou).toMatchObject({
      result: 'not_yet',
      feedback: 'Todos ímpares, e 12 é par! Com +2 ou −2, que sobra fica no monte?',
    })
    expect(jogou.marks).toEqual(['etapa-3'])
    // A opção é só do jogo de um monte, e sem ela o registro continua com as duas lacunas.
    const semOpcao = { ...(m2.config as Record<string, unknown>), sobraNoDesenho: undefined }
    expect(FaiscaGameConfigSchema.safeParse(semOpcao).success).toBe(false)
    const doisMontes = { ...(m1.config as Record<string, unknown>), sobraNoDesenho: true }
    expect(FaiscaGameConfigSchema.safeParse(doisMontes).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...doisMontes, lacunas: [2] }).success).toBe(false)
    expect(m1.rever).toContain('(5, 7) dá.')
    expect(sol(m1).explanation).toBe(sol(baseDe(23, 1)).explanation)
    expect(sol(m2).explanation).not.toBe(sol(baseDe(23, 2)).explanation)
  })

  test('a V20 não é deste grupo: tem brinquedo próprio (w4)', () => {
    expect(WR2_AULAS[20]).toBeUndefined()
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.safeParse(item.config)
      expect(config.error?.issues, chave).toBeUndefined()
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      if (!config.success) continue
      expect(faiscaGameSolutionIssue(config.data, solution), chave).toBeNull()
      const start = createFaiscaGameState(config.data)
      expect(parseFaiscaGameState(config.data, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config.data, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config.data)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
      expect('porque' in start.play || 'revisaoLinha' in start.play).toBe(false)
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
      expect(learner).not.toContain('falasCasos')
      expect(learner).not.toContain('explanation')
      const emJson = (texto: string) => JSON.stringify(texto).slice(1, -1)
      expect(learner).toContain(emJson(cfg(item).fronteira.afirmacao))
      expect(learner).toContain(emJson(cfg(item).previsao.pergunta))
    }
  })

  test('a previsão e a fronteira são as do protótipo', () => {
    for (const { chave, item, proto } of todos()) {
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta, chave).toBe(proto.prever)
      expect(config.previsao.opcoes, chave).toEqual(proto.opcoes)
      expect(solution.previsao, chave).toBe(proto.previsao)
      expect(config.fronteira.afirmacao, chave).toBe(proto.afirmacao)
      expect(config.fronteira.pedido, chave).toBeUndefined()
      expect(config.fronteira.casos, chave).toEqual(proto.casos)
      expect(config.fronteira.pergunta, chave).toBe(proto.pergunta)
      expect(config.fronteira.condicoes, chave).toEqual(proto.condicoes)
      expect(solution.fronteira.caso, chave).toBe(proto.caso)
      expect(solution.fronteira.falasCasos, chave).toEqual(proto.falasCasos)
      expect(solution.fronteira.certa, chave).toBe(proto.certa)
      // A fala da condição certa é a da festa; as das erradas, os porquês do protótipo.
      expect(solution.fronteira.falas[proto.certa]).toBe(proto.festa)
      for (const [indice, fala] of Object.entries(proto.porques))
        expect(solution.fronteira.falas[Number(indice)], chave).toBe(fala)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caso que testa', () => {
    for (const { chave, item, proto, vence } of todos()) {
      const config = cfg(item)
      expect(check(item, {}), chave).toMatchObject({
        result: 'not_yet',
        feedback: config.previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, vence), chave).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, { ...vence, previsao: proto.previsao }), chave).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-certa'],
      })
      expect(
        check(item, { ...vence, previsao: outraPrevisao(item, proto.previsao) }),
        chave,
      ).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-diferente'],
      })
    }
  })

  test('um caso que não testa devolve a fala dele; o que testa diz por que cai e pede a condição', () => {
    for (const { chave, item, proto, vence } of todos()) {
      const jogada = { ...vence, previsao: proto.previsao }
      for (const [caso, fala] of proto.falasCasos.entries()) {
        if (caso === proto.caso) continue
        expect(check(item, { ...jogada, fronteiraCaso: caso }), chave).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['fronteira', `fronteira-caso-${caso}`, 'previsao-certa'],
        })
        // Tocar num caso decide na hora.
        expect(decides(item, jogada, { ...jogada, fronteiraCaso: caso })).toBe(true)
      }
      const outra = outraPrevisao(item, proto.previsao)
      const achou = { ...jogada, previsao: outra, fronteiraCaso: proto.caso }
      const cai = proto.falasCasos[proto.caso] ?? ''
      expect(check(item, achou), chave).toEqual({
        result: 'not_yet',
        feedback: cai,
        summary: expect.any(String),
        marks: ['fronteira', 'fronteira-condicao', 'previsao-diferente'],
      })
      expect(cai).toContain('A afirmação cai!')
    }
  })

  test('a condição errada devolve o porquê dela; a certa passa com a festa', () => {
    for (const { chave, item, proto, vence } of todos()) {
      const jogada = { ...vence, previsao: proto.previsao, fronteiraCaso: proto.caso }
      expect(Object.keys(proto.porques)).toHaveLength(2)
      for (const [indice, fala] of Object.entries(proto.porques)) {
        expect(check(item, { ...jogada, fronteiraCondicao: Number(indice) }), chave).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: [
            'fronteira',
            'fronteira-condicao',
            `fronteira-condicao-${indice}`,
            'previsao-certa',
          ],
        })
        expect(decides(item, jogada, { ...jogada, fronteiraCondicao: Number(indice) })).toBe(true)
      }
      expect(check(item, { ...jogada, fronteiraCondicao: proto.certa }), chave).toMatchObject({
        result: 'passed',
        feedback: proto.festa,
      })
      // A condição certa sem o brinquedo pronto não passa.
      expect(
        check(item, {
          previsao: proto.previsao,
          fronteiraCaso: proto.caso,
          fronteiraCondicao: proto.certa,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('os erros do brinquedo continuam com os porquês do Arquiteto (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        // Antes da previsão, o que falta é a previsão.
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('a previsão, o caso e a condição fora das opções não entram na jogada', () => {
    for (const { item } of todos()) {
      const config = cfg(item)
      const invalida = (patch: Patch) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: config.previsao.opcoes.length })
      invalida({ fronteiraCaso: 3 })
      invalida({ fronteiraCondicao: 3 })
      invalida({ revisaoLinha: 0 })
      invalida({ porque: 0 })
    }
  })
})
