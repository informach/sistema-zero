import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { WR4_AULAS } from '../src/activity-games/explorador/wr4-aulas'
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

const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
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
  registro?: readonly Readonly<{ certo: number }>[]
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** Aula do Visionário → a aula do Arquiteto de onde vem o brinquedo, a mecânica e o tema. */
const AULAS: Readonly<Record<number, Readonly<{ base: number; mechanic: string; tema: string }>>> =
  {
    35: { base: 32, mechanic: 'aula_con_guardar', tema: '#3f3fb5' },
    36: { base: 33, mechanic: 'aula_con_unidade', tema: '#3f3fb5' },
    37: { base: 34, mechanic: 'aula_con_tempo', tema: '#6b4fa0' },
    38: { base: 35, mechanic: 'aula_con_retangulos', tema: '#6b4fa0' },
    39: { base: 36, mechanic: 'aula_con_trocas', tema: '#6b4fa0' },
    40: { base: 37, mechanic: 'aula_con_produtos', tema: '#6b4fa0' },
    41: { base: 38, mechanic: 'aula_con_divisao', tema: '#1f6f5c' },
    42: { base: 30, mechanic: 'aula_inv_magico', tema: '#1f6f5c' },
  }

/** Os números de cada momento, como no protótipo (`conf(r)`/`rodada(r)` de `vNN.py`) e na SPEC. */
const NUMEROS: Readonly<
  Record<string, Readonly<{ config: Record<string, unknown>; certos: readonly number[] }>>
> = {
  '35-1': { config: { pecas: 31, cabe: 5, caixas: 8 }, certos: [1, 7] },
  '35-2': { config: { pecas: 47, cabe: 6, caixas: 9 }, certos: [8] },
  '36-1': { config: { kg: 6, ja: 5650 }, certos: [6000, 350] },
  '36-2': { config: { kg: 3, ja: 2475 }, certos: [3000, 525] },
  '37-1': { config: { inicio: 9 * 60 + 45, passo: 15, blocos: 6, marco: 600 }, certos: [15, 75] },
  '37-2': { config: { inicio: 14 * 60 + 50, passo: 10, blocos: 10, marco: 900 }, certos: [90] },
  '38-1': { config: { quadradinhos: 12, prontos: [[1, 12]] }, certos: [16, 14] },
  '38-2': { config: { quadradinhos: 24, prontos: [] }, certos: [50, 28, 22, 20] },
  '39-1': { config: { a: 4006, b: 1756 }, certos: [0, 5, 2, 2, 4006] },
  '39-2': { config: { a: 3005, b: 1248 }, certos: [1757, 3005] },
  '40-1': { config: { largura: 26, altura: 15, prontas: [0, 3] }, certos: [200, 60, 100, 30, 390] },
  '40-2': { config: { largura: 34, altura: 12, prontas: [] }, certos: [300, 40, 60, 8, 408] },
  '41-1': { config: { dividendo: 1125, divisor: 7 }, certos: [160, 5] },
  '41-2': { config: { dividendo: 950, divisor: 6 }, certos: [2] },
  '42-1': {
    config: { primeiro: 1, grade: [2, null, 6, null, 5, null, 4, null, 8] },
    certos: [45, 15],
  },
  '42-2': {
    config: { primeiro: 2, grade: [3, null, 7, null, 6, null, null, null, 9] },
    certos: [18],
  },
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Arquiteto).
const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)
const lista12 = [
  [2, 6],
  [3, 4],
]
const lista24 = [
  [1, 24],
  [2, 12],
  [3, 8],
  [4, 6],
]
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '35-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '35-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '36-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '36-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '37-1': { andou: 6, registro: [15, 75] },
  '37-2': { andou: 10, registro: [90] },
  '38-1': { lista: lista12, registro: [16, 14], escolha: 2 },
  '38-2': { lista: lista24, registro: [50, 28, 22, 20], escolha: 3 },
  '39-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '39-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '40-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '40-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
  '41-1': { tiradas: T1, registro: [160, 5] },
  '41-2': { tiradas: T2, registro: [2] },
  '42-1': { casas: [null, 2, null, 3, null, 0, null, 1, null], registro: [45, 15] },
  '42-2': { casas: [null, 3, null, 4, null, 0, 2, 1, null], registro: [18] },
}

/**
 * O passo do Visionário de cada momento, como no protótipo (`PREVER` e `FRONTEIRA` de `vNN.py`):
 * a previsão e qual acontece; a fronteira (afirmação, casos, o que testa, a fala exata de cada
 * caso, a pergunta, as condições, a certa e o porquê exato de cada errada) e a festa.
 */
const PROTO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      afirmacao: string
      casos: readonly string[]
      caso: number
      falasCasos: Readonly<Record<number, string>>
      pergunta: string
      condicoes: readonly string[]
      certa: number
      porques: Readonly<Record<number, string>>
      festa: string
    }>
  >
> = {
  '35-1': {
    prever: '31 peças em caixas de 5: bastam 6 caixas?',
    opcoes: ['Bastam', 'Precisa mais'],
    previsao: 1,
    afirmacao: 'O número de caixas é sempre o quociente da divisão mais 1.',
    casos: ['31 peças, caixa sem limite', '32 peças, caixas de 5', '30 peças, caixas de 5'],
    caso: 2,
    falasCasos: {
      0: 'Sem limite não há divisão: uma caixa guarda tudo. Nem testa a afirmação.',
      1: '32 ÷ 5 dá 6 e sobram 2: 6 + 1 = 7 caixas. Este caso só confirma.',
      2: '30 ÷ 5 = 6 e não sobra nada: bastam 6 caixas, não 7. A afirmação cai!',
    },
    pergunta: 'Para a afirmação valer, o que precisa acontecer?',
    condicoes: [
      'Ter mais de 5 peças.',
      'A divisão deixar sobra: resto maior que 0.',
      'As caixas serem de 5.',
    ],
    certa: 1,
    porques: {
      0: '30 é mais que 5, e 30 peças cabem em 6 caixas, não em 7.',
      2: 'Com caixas de 5, as 30 peças cabem em 6 caixas, não em 7.',
    },
    festa: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
  },
  '35-2': {
    prever: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
    opcoes: ['Sobra', 'Fica certinho'],
    previsao: 0,
    afirmacao: 'Arredondar a divisão para o inteiro mais perto dá as caixas.',
    casos: ['31 peças, caixas de 5', '47 peças, caixas de 6', '48 peças, caixas de 6'],
    caso: 0,
    falasCasos: {
      0: '31 ÷ 5 = 6,2, que arredonda para 6. Mas sobra 1 peça: são 7. A afirmação cai!',
      1: '47 ÷ 6 dá quase 7,8, que arredonda para 8: são 8 mesmo. Só confirma.',
      2: '48 ÷ 6 = 8 exato: não há o que arredondar. Nem testa a afirmação.',
    },
    pergunta: 'Quando arredondar para o mais perto dá certo?',
    condicoes: [
      'Quando há mais de 30 peças.',
      'Quando cada caixa leva um número ímpar.',
      'Quando a sobra é 0 ou ao menos meia caixa.',
    ],
    certa: 2,
    porques: {
      0: '31 passa de 30, e 6,2 arredondado dá 6: falta a caixa da sobra.',
      1: 'Caixas de 5 levam um número ímpar, e 6,2 arredondado deu 6.',
    },
    festa: 'Isso! 7 caixas guardam 42. As 5 que sobram precisam da caixa 8.',
  },
  '36-1': {
    prever: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
    opcoes: ['Mais de 1 kg', 'Menos de 1 kg'],
    previsao: 1,
    afirmacao: 'Para passar de kg para g, basta pôr três zeros no fim.',
    casos: ['6 kg', '2,5 kg', '5650 g'],
    caso: 1,
    falasCasos: {
      0: '6 com três zeros: 6000 g. E 6 kg são 6000 g mesmo. Este caso só confirma.',
      1: '2,5 com três zeros vira 2,5000, que ainda é 2,5. Mas são 2500 g. A afirmação cai!',
      2: '5650 g já está em gramas: não há kg para passar. Nem testa a afirmação.',
    },
    pergunta: 'Para a afirmação valer, como precisa ser a medida?',
    condicoes: [
      'Os quilos são um número inteiro.',
      'O número é menor que 10.',
      'A medida é de massa, em kg.',
    ],
    certa: 0,
    porques: {
      1: '2,5 é menor que 10, e 2,5000 não são 2500 g.',
      2: '2,5 kg é massa em kg, e pôr três zeros não dá 2500 g.',
    },
    festa: 'Isso! 6000 − 5650 = 350. A caixa ainda recebe 350 g.',
  },
  '36-2': {
    prever: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
    opcoes: ['Mais que antes', 'Menos que antes'],
    previsao: 0,
    afirmacao: 'Multiplicar por 1000 serve para qualquer troca de unidade.',
    casos: ['3 kg em gramas', '2 L em mililitros', '2 m em centímetros'],
    caso: 2,
    falasCasos: {
      0: '3 × 1000 = 3000 g, como na caixa. Este caso só confirma.',
      1: '2 × 1000 = 2000 mL: 1 L tem 1000 mL. Também só confirma.',
      2: '2 × 1000 = 2000, mas 1 m tem 100 cm: são 200 cm. A afirmação cai!',
    },
    pergunta: 'Quando multiplicar por 1000 está certo?',
    condicoes: [
      'Quando a medida é um número inteiro.',
      'Quando 1 da unidade grande vale 1000 da pequena.',
      'Quando se passa para uma unidade menor.',
    ],
    certa: 1,
    porques: {
      0: '2 é inteiro, e 2 m são 200 cm, não 2000 cm.',
      2: 'O cm é menor que o m, e a troca é de 100, não de 1000.',
    },
    festa: 'Isso! 3 kg são 3000 g. Cabem mais 525 g.',
  },
  '37-1': {
    prever: 'O evento passa das 10h por mais ou menos de 1 hora?',
    opcoes: ['Mais de 1 hora', 'Menos'],
    previsao: 0,
    afirmacao: 'Começando às 9h45, passa das 10h por (duração − 15) minutos.',
    casos: ['dura 10 min', 'dura 90 min', 'dura 15 min'],
    caso: 0,
    falasCasos: {
      0: '10 − 15 = −5? Ele acaba às 9h55 e nem chega às 10h. A afirmação cai!',
      1: '90 − 15 = 75, e acaba às 11h15. Este caso só confirma.',
      2: '15 − 15 = 0: acaba às 10h em ponto, sem passar. Também só confirma.',
    },
    pergunta: 'Para a conta valer, como precisa ser a duração?',
    condicoes: [
      'Um número redondo de minutos.',
      'O evento ser de manhã.',
      'Pelo menos 15 minutos.',
    ],
    certa: 2,
    porques: {
      0: '10 é redondo, e com 10 min o evento acaba às 9h55.',
      1: '9h45 é de manhã, e com 10 min ele acaba antes das 10h.',
    },
    festa: 'Isso! 15 minutos até as 10h. Depois das 10h: 90 − 15 = 75 minutos.',
  },
  '37-2': {
    prever: 'O filme passa das 15h por mais de 1 hora?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    afirmacao: 'Somar minutos a um horário é como somar números comuns.',
    casos: ['9h10 + 20 min', '14h50 + 100 min', '8h00 + 0 min'],
    caso: 1,
    falasCasos: {
      0: '9h10 + 20 min = 9h30, e 910 + 20 = 930. Este caso só confirma.',
      1: 'Como número: 1450 + 100 = 1550. Mas 1 h tem 60 min: são 16h30. A afirmação cai!',
      2: 'Somar 0 min não muda nada: continua 8h00. Nem testa a afirmação.',
    },
    pergunta: 'Quando somar como números comuns dá certo?',
    condicoes: [
      'Quando os minutos do horário + os somados não chegam a 60.',
      'Quando o horário é da tarde.',
      'Quando se soma um número redondo.',
    ],
    certa: 0,
    porques: {
      1: '14h50 é da tarde, e 1550 daria 15h50 em vez de 16h30.',
      2: '100 é redondo, e somar como número deu 15h50, não 16h30.',
    },
    festa: 'Isso! 10 minutos até as 15h. Depois: 100 − 10 = 90 minutos.',
  },
  '38-1': {
    prever: 'O retângulo mais comprido, 1\u00a0×\u00a012, tem o menor contorno?',
    opcoes: ['Tem', 'Não tem'],
    previsao: 1,
    afirmacao: 'Com área 12, nenhum retângulo tem contorno menor que 14.',
    casos: ['1 × 12', '4 × 4', 'Quadrado de lado √12'],
    caso: 2,
    falasCasos: {
      0: '1 × 12 tem contorno 26, maior que 14. Este caso só confirma.',
      1: '4 × 4 tem área 16, não 12: nem testa a afirmação.',
      2: 'Lado √12 ≈ 3,46: área 12 e contorno ≈ 13,86, menor que 14. A afirmação cai!',
    },
    pergunta: 'Para a afirmação valer, o que precisa estar declarado?',
    condicoes: [
      'Os lados são números inteiros.',
      'A área é exatamente 12.',
      'O retângulo não pode ser girado.',
    ],
    certa: 0,
    porques: {
      1: 'O quadrado de lado √12 tem área exatamente 12 e contorno ≈ 13,86.',
      2: 'Girar não muda o contorno: o quadrado de lado √12 segue com ≈ 13,86.',
    },
    festa: 'Isso! 3 × 4 tem o menor contorno: 14. Conferimos todas as escolhas.',
  },
  '38-2': {
    prever: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
    opcoes: ['Sim', 'Não'],
    previsao: 0,
    afirmacao: 'Testar alguns pares de lados basta para achar o menor contorno.',
    casos: ['1 × 24, 2 × 12 e 3 × 8', '3 × 8 e 4 × 6', '13: só 1 × 13'],
    caso: 0,
    falasCasos: {
      0: 'Desses 3, o menor é 22, mas 4 × 6 dá 20 e ficou de fora. A afirmação cai!',
      1: 'O 4 × 6 entrou no teste e o menor sai 20. Foi sorte: este caso só confirma.',
      2: '13 só forma 1 × 13: testar um já é testar todos. Nem testa a afirmação.',
    },
    pergunta: 'Quando testar alguns pares basta de verdade?',
    condicoes: [
      'Quando são testados pelo menos 3 pares.',
      'Quando o número de quadradinhos é par.',
      'Quando os testados são todos os pares de lados.',
    ],
    certa: 2,
    porques: {
      0: 'Com 24, testei 3 pares e o menor, 4 × 6, ficou de fora.',
      1: '24 é par, e os 3 testes deixaram de fora o 4 × 6, com 20.',
    },
    festa: 'Isso! 4 × 6 tem o menor contorno: 20. Nenhum é melhor.',
  },
  '39-1': {
    prever: '4006 − 1756 dá mais ou menos que 2000?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    afirmacao: 'Numa subtração, dá para tirar ordem por ordem sem nenhuma troca.',
    casos: ['5876 − 1234', '4006 − 1756', '4006 + 1756'],
    caso: 1,
    falasCasos: {
      0: 'Em cada ordem o de cima é maior: 5876 − 1234 = 4642, sem troca. Só confirma.',
      1: 'Nas dezenas, 0 − 5 não dá: precisa trocar. A afirmação cai!',
      2: 'Isso é uma soma, não uma subtração: nem testa a afirmação.',
    },
    pergunta: 'Para tirar sem troca, o que precisa valer?',
    condicoes: [
      'O número de cima é maior que o de baixo.',
      'Em cada ordem, o algarismo de cima é ≥ o de baixo.',
      'Os dois números têm 4 algarismos.',
    ],
    certa: 1,
    porques: {
      0: '4006 é maior que 1756, e mesmo assim 0 − 5 nas dezenas pede troca.',
      2: '4006 e 1756 têm 4 algarismos, e mesmo assim falta nas dezenas.',
    },
    festa: 'Isso! 4006 − 1756 = 2250, e 2250 + 1756 volta a 4006.',
  },
  '39-2': {
    prever: '3005 − 1248 vai precisar de troca?',
    opcoes: ['Vai', 'Não vai'],
    previsao: 0,
    afirmacao: 'Quando falta numa ordem, basta uma troca com a ordem vizinha.',
    casos: ['52 − 18: unidades', '4006 − 1756: unidades', '3005 − 1248: unidades'],
    caso: 2,
    falasCasos: {
      0: '2 − 8 falta; troco 1 das 5 dezenas: 12 − 8 = 4. Este caso só confirma.',
      1: '6 − 6 = 0: nas unidades não falta nada. Nem testa a afirmação.',
      2: '5 − 8 falta, e as dezenas têm 0: a troca desce do milhar. A afirmação cai!',
    },
    pergunta: 'Quando uma troca com a vizinha basta de verdade?',
    condicoes: [
      'Quando a ordem vizinha não é zero.',
      'Quando o número de cima é o maior.',
      'Quando os dois números têm 4 algarismos.',
    ],
    certa: 0,
    porques: {
      1: '3005 é o maior, e a vizinha das unidades tem 0: uma troca não basta.',
      2: '3005 e 1248 têm 4 algarismos, e a troca precisa descer do milhar.',
    },
    festa: 'Isso! 3005 − 1248 = 1757, e 1757 + 1248 volta a 3005.',
  },
  '40-1': {
    prever: '26 × 15 passa de 300?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Com os dois lados de 2 algarismos, o corte sempre dá 4 partes.',
    casos: ['26 × 15', '26 × 10', '6 × 5'],
    caso: 1,
    falasCasos: {
      0: 'Corte 20 | 6 e 10 | 5: são 4 partes. Este caso só confirma.',
      1: '10 não tem unidade: o corte dá só 2 partes, 200 e 60. A afirmação cai!',
      2: '6 e 5 têm um algarismo só: nem testa a afirmação.',
    },
    pergunta: 'Para o corte dar 4 partes, o que precisa valer?',
    condicoes: [
      'O produto passa de 100.',
      'O primeiro lado é o maior.',
      'Nenhum dos dois lados termina em 0.',
    ],
    certa: 2,
    porques: {
      0: '26 × 10 = 260 passa de 100, e o corte dá só 2 partes.',
      1: '26 é maior que 10, e o corte dá só 2 partes.',
    },
    festa: 'Isso! 200 + 100 + 60 + 30 = 390. Então 26 × 15 = 390.',
  },
  '40-2': {
    prever: '34 × 12 passa de 400?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Multiplicar por cada algarismo do 2º fator e somar dá o produto.',
    casos: ['34 × 12', '34 × 2', '0 × 12'],
    caso: 0,
    falasCasos: {
      0: '34 × 1 + 34 × 2 = 102, mas 34 × 12 = 408. A afirmação cai!',
      1: '2 tem um só algarismo: 34 × 2 = 68. Este caso só confirma.',
      2: '0 × 1 + 0 × 2 = 0 = 0 × 12. Só confirma, porque tudo vezes 0 dá 0.',
    },
    pergunta: 'Quando multiplicar por cada algarismo e somar dá certo?',
    condicoes: [
      'Quando o 2º fator tem um só algarismo.',
      'Quando o 2º fator é menor que 20.',
      'Quando os algarismos do 2º fator são diferentes.',
    ],
    certa: 0,
    porques: {
      1: '12 é menor que 20, e 34 × 1 + 34 × 2 dá 102, não 408.',
      2: '1 e 2 são diferentes, e mesmo assim a soma dá 102, não 408.',
    },
    festa: 'Isso! 300 + 40 + 60 + 8 = 408. Então 34 × 12 = 408.',
  },
  '41-1': {
    prever: '1125 ÷ 7: dá mais de 100 grupos?',
    opcoes: ['Mais de 100', 'Menos de 100'],
    previsao: 0,
    afirmacao: 'Num problema de divisão, a resposta é sempre o quociente.',
    casos: ['1125 ÷ 7: grupos completos', '1120 pessoas, vans de 7', '1125 pessoas, vans de 7'],
    caso: 2,
    falasCasos: {
      0: 'Cabem 160 grupos completos de 7: a resposta é o quociente. Só confirma.',
      1: '1120 = 7 × 160 + 0: 160 vans levam todos. Só confirma: o resto é 0.',
      2: '160 vans deixam 5 pessoas de fora: é preciso ter 161. A afirmação cai!',
    },
    pergunta: 'Quando a resposta é mesmo o quociente?',
    condicoes: [
      'Quando o dividendo passa de 1000.',
      'Quando só contam os grupos completos, ou o resto é 0.',
      'Quando o divisor é 7.',
    ],
    certa: 1,
    porques: {
      0: '1125 passa de 1000, e as 5 pessoas de fora pedem a van 161.',
      2: 'Nas vans o divisor é 7, e mesmo assim é preciso ter 161, não 160.',
    },
    festa: 'Isso! 1125 = 7 × 160 + 5. Sobram 5: o resto é 5.',
  },
  '41-2': {
    prever: '950 ÷ 6: o resto pode ser 6?',
    opcoes: ['Pode', 'Não pode'],
    previsao: 1,
    afirmacao: 'O resto de uma divisão é o último algarismo do número.',
    casos: ['950 ÷ 6', '1125 ÷ 7', '950 ÷ 10'],
    caso: 0,
    falasCasos: {
      0: '950 termina em 0, mas 950 = 6 × 158 + 2: o resto é 2. A afirmação cai!',
      1: '1125 = 7 × 160 + 5: o resto é 5, o último algarismo. Só confirma.',
      2: '950 = 10 × 95 + 0: o resto é 0, o último algarismo. Também só confirma.',
    },
    pergunta: 'Quando o resto é mesmo o último algarismo?',
    condicoes: [
      'Quando o divisor é menor que 10.',
      'Quando o número tem 3 algarismos.',
      'Quando o divisor é 10.',
    ],
    certa: 2,
    porques: {
      0: '6 é menor que 10, e 950 ÷ 6 deixa resto 2, não 0.',
      1: '950 tem 3 algarismos, e o resto da divisão por 6 é 2, não 0.',
    },
    festa: 'Isso! 950 = 6 × 158 + 2. O resto é 2.',
  },
  '42-1': {
    prever: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Todo quadrado mágico 3 × 3 tem soma 15 em cada linha.',
    casos: [
      '1, 2, 3 / 4, 5, 6 / 7, 8, 9',
      '9, 2, 7 / 4, 6, 8 / 5, 10, 3',
      '8, 1, 6 / 3, 5, 7 / 4, 9, 2',
    ],
    caso: 1,
    falasCasos: {
      0: 'As linhas somam 6, 15 e 24: não é mágico. Nem testa a afirmação.',
      1: 'Cada linha, coluna e diagonal soma 18. Por exemplo, 9 + 2 + 7 = 18. A afirmação cai!',
      2: 'São os números de 1 a 9, e tudo soma 15. Este caso só confirma.',
    },
    pergunta: 'Qual condição garante a soma 15 em cada linha?',
    condicoes: [
      'Os números são menores que 11.',
      'Usa os números de 1 a 9, uma vez cada.',
      'As diagonais também somam igual.',
    ],
    certa: 1,
    porques: {
      0: 'Os números de 2 a 10 são menores que 11 e cada linha soma 18.',
      2: 'As diagonais também somam 18. Em uma delas, 9 + 6 + 3 = 18.',
    },
    festa: 'Isso! Todas as linhas, colunas e diagonais somam 15.',
  },
  '42-2': {
    prever: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
    opcoes: ['1', '3', '9'],
    previsao: 1,
    afirmacao: 'A soma de cada linha é sempre a soma de todos ÷ 3.',
    casos: ['2 a 10, em 3 × 3', '1 a 9, em 3 × 3', '1 a 16, em 4 × 4'],
    caso: 2,
    falasCasos: {
      0: '2 + 3 + … + 10 = 54, e 54 ÷ 3 = 18: cada linha soma 18. Só confirma.',
      1: '45 ÷ 3 = 15, e cada linha soma 15. Também só confirma.',
      2: 'Soma 136, e 136 ÷ 3 nem é inteiro: cada uma das 4 linhas soma 34. A afirmação cai!',
    },
    pergunta: 'Quando a soma da linha é a soma de todos ÷ 3?',
    condicoes: [
      'Quando o quadrado tem 3 linhas.',
      'Quando os números são todos diferentes.',
      'Quando o quadrado é mágico.',
    ],
    certa: 0,
    porques: {
      1: 'De 1 a 16 são todos diferentes, e cada linha soma 34, não 136 ÷ 3.',
      2: 'O 4 × 4 de 1 a 16 é mágico, e cada linha soma 136 ÷ 4 = 34.',
    },
    festa: 'Isso! Com 2 a 10, cada linha, coluna e diagonal soma 18.',
  },
}

/** Erros do brinquedo da SPEC de cada momento (os do Arquiteto): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly (readonly [Record<string, unknown>, string])[]>> = {
  '35-1': [
    [
      { caixas: [5, 5, 5, 5, 5, 5, 0, 0], registro: [30, null] },
      '30 já estão nas caixas. Quantas ficaram fora?',
    ],
    [
      { caixas: [5, 5, 5, 5, 5, 5, 0, 0], registro: [6, null] },
      '6 são as caixas cheias. Quantas peças ficaram fora?',
    ],
    [
      { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 6] },
      'A peça que sobrou também precisa de caixa.',
    ],
    [{ caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 8] }, 'A 8ª ficou vazia.'],
    [{ caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 31] }, '31 são as peças, não as caixas.'],
  ],
  '35-2': [
    [
      { caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [7] },
      'Sobraram 5 peças fora. Elas também precisam de caixa.',
    ],
    [
      { caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [5] },
      '5 são as peças que sobram, não as caixas.',
    ],
    [{ caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [9] }, 'A 9ª ficaria vazia.'],
    [{ caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [47] }, '47 são as peças, não as caixas.'],
  ],
  '36-1': [
    [{ registro: [600, null] }, '1 kg são 1000 g. 600 g não chega nem a 1 kg.'],
    [{ registro: [6, null] }, '6 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.'],
    [{ registro: [6000, 5644], pesos: [100, 100, 100, 50] }, '6 está em quilos e 5650 em gramas.'],
  ],
  '36-2': [
    [
      { registro: [3000, 2472], pesos: [100, 100, 100, 100, 100, 25] },
      '3 está em quilos e 2475 em gramas.',
    ],
    [
      { registro: [3000, 2997], pesos: [100, 100, 100, 100, 100, 25] },
      '3 está em quilos e 2475 em gramas.',
    ],
  ],
  '37-1': [
    [{ andou: 1, registro: [45, null] }, '45 é o minuto do começo. Conte de 9h45 até 10h.'],
    [{ andou: 6, registro: [15, 90] }, '90 é o evento todo.'],
    [{ andou: 6, registro: [15, 15] }, '15 é antes das 10h.'],
  ],
  '37-2': [
    [{ andou: 10, registro: [100] }, '100 é o filme todo.'],
    [{ andou: 10, registro: [10] }, '10 é antes das 15h.'],
  ],
  '38-1': [
    [
      { lista: lista12, registro: [12, null] },
      '12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.',
    ],
    [
      { lista: lista12, registro: [8, null] },
      'Isso é só a metade. Some os 4 lados: 2 + 6 + 2 + 6.',
    ],
  ],
  '38-2': [
    [
      { lista: lista24, registro: [24, null, null, null] },
      '24 são os quadradinhos de dentro. Some os 4 lados: 1 + 24 + 1 + 24.',
    ],
  ],
  '39-1': [
    [{ trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 494] }, 'Para conferir, some: 2250 mais 1756.'],
  ],
  '39-2': [
    [{ registro: [2243] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
    [{ registro: [1767] }, 'Depois de trocar, a ordem de cima fica com uma a menos.'],
    [{ registro: [1857] }, 'Depois de trocar, a ordem de cima fica com uma a menos.'],
  ],
  '40-1': [
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 230] },
      'Faltaram dois retângulos.',
    ],
  ],
  '40-2': [
    [
      { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 308] },
      'Faltaram dois retângulos: 30 × 2 e 4 × 10.',
    ],
  ],
  '41-1': [
    [
      { tiradas: T1, registro: [106, null] },
      'Cada toque do meio são 10 grupos. Veja o contador de grupos.',
    ],
  ],
  '41-2': [[{ tiradas: T2, registro: [158] }, '158 são os grupos. A pergunta é o resto.']],
  '42-1': [
    [{ registro: [36, null] }, 'Faltou o 9.'],
    [{ registro: [45, 9] }, '9 é o maior número, não a soma da linha.'],
    [{ registro: [45, 45] }, '45 é a soma de todos. Reparta em 3 linhas.'],
  ],
  '42-2': [
    [{ registro: [15] }, 'Os números agora vão de 2 a 10: a soma de todos é 54.'],
    [{ registro: [54] }, '54 é a soma de todos. Reparta em 3 linhas.'],
    [{ registro: [10] }, '10 é o maior número, não a soma da linha.'],
  ],
}

const todos = () =>
  Object.entries(WR4_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => ({
      chave: `${aula}-${index + 1}`,
      aula: Number(aula),
      m: (index + 1) as 1 | 2,
      item,
    })),
  )
const proto = (chave: string) => {
  const p = PROTO[chave]
  if (!p) throw new Error(`Sem protótipo: ${chave}`)
  return p
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

describe('aulas do Visionário que reaproveitam o Arquiteto (wr4: V35–V42)', () => {
  test('as oito aulas, com os dois momentos, a mecânica, o tema do módulo e sem porquê nem revisão', () => {
    expect(Object.keys(WR4_AULAS).map(Number)).toEqual([35, 36, 37, 38, 39, 40, 41, 42])
    for (const [aula, pair] of Object.entries(WR4_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(esperado?.tema as never)
        expect(config.plano.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        for (const chave of ['porque', 'revisao']) {
          expect(chave in item.config).toBe(false)
          expect(chave in item.solution).toBe(false)
        }
        expect(config.fronteira).toBeDefined()
        expect(sol(item).fronteira).toBeDefined()
      }
    }
  })

  test('o brinquedo, os números e as falas são os do Arquiteto; mudam o tema e o passo', () => {
    for (const { aula, m, item, chave } of todos()) {
      const base = AULAS_ARQUITETO_BASE[AULAS[aula]?.base ?? 0]?.[m - 1]
      if (!base) throw new Error(`Sem base: ${chave}`)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      expect(item.rever).toBe(base.rever)
      const { tema, previsao, fronteira, ...resto } = item.config as Record<string, unknown>
      const {
        tema: temaBase,
        previsao: previsaoBase,
        revisao: _revisaoBase,
        ...restoBase
      } = base.config as Record<string, unknown>
      // O tema é o do módulo do Visionário (às vezes a mesma cor do módulo do Arquiteto).
      expect(tema).toBe(AULAS[aula]?.tema as never)
      expect(temaBase).toMatch(/^#[0-9a-f]{6}$/)
      expect(fronteira).toBeDefined()
      expect(resto).toEqual(restoBase)
      // A previsão do protótipo é a mesma do Arquiteto.
      expect(previsao).toEqual(previsaoBase)
      const {
        previsao: previsaoSol,
        fronteira: fronteiraSol,
        ...restoSol
      } = item.solution as Record<string, unknown>
      const {
        previsao: previsaoSolBase,
        revisao: _revisaoSolBase,
        ...restoSolBase
      } = base.solution as Record<string, unknown>
      expect(fronteiraSol).toBeDefined()
      expect(restoSol).toEqual(restoSolBase)
      expect(previsaoSol).toBe(previsaoSolBase as never)
    }
  })

  test('os números batem com o protótipo', () => {
    for (const { chave, item } of todos()) {
      const n = NUMEROS[chave]
      if (!n) throw new Error(`Sem números: ${chave}`)
      expect(item.config).toMatchObject(n.config)
      expect(sol(item).registro?.map((lacuna) => lacuna.certo)).toEqual([...n.certos])
    }
    expect(sol(WR4_AULAS[42]?.[0] as AulaFaiscaMomento)).toMatchObject({
      grade: [2, 7, 6, 9, 5, 1, 4, 3, 8],
    })
    expect(sol(WR4_AULAS[42]?.[1] as AulaFaiscaMomento)).toMatchObject({
      grade: [3, 8, 7, 10, 6, 2, 5, 4, 9],
    })
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        fronteiraCaso: null,
        fronteiraCondicao: null,
      })
      expect('porque' in start.play).toBe(false)
      expect('revisaoLinha' in start.play).toBe(false)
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
      expect(learner).not.toContain('"falas"')
      expect(learner).not.toContain('"falasCasos"')
      expect(learner).not.toContain('"certa"')
      expect(learner).not.toContain('"certo"')
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('a previsão e a fronteira são as do protótipo, com as falas exatas', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao).toEqual({ pergunta: p.prever, opcoes: p.opcoes })
      expect(solution.previsao).toBe(p.previsao)
      // Nenhum protótipo destas aulas tem `perg1`: a fronteira abre com o pedido do kit.
      expect(config.fronteira).toEqual({
        afirmacao: p.afirmacao,
        casos: p.casos,
        pergunta: p.pergunta,
        condicoes: p.condicoes,
      })
      expect(solution.fronteira.caso).toBe(p.caso)
      expect(solution.fronteira.certa).toBe(p.certa)
      for (const [i, fala] of Object.entries(p.falasCasos))
        expect(solution.fronteira.falasCasos[Number(i)]).toBe(fala)
      for (const [i, fala] of Object.entries(p.porques))
        expect(solution.fronteira.falas[Number(i)]).toBe(fala)
      // A fala da condição certa é a festa do momento (a do protótipo).
      expect(solution.explanation).toBe(p.festa)
      expect(solution.fronteira.falas[p.certa]).toBe(p.festa)
    }
    // O caso que testa e a condição certa mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ item }) => sol(item).fronteira.caso)).size).toBe(3)
    expect(new Set(todos().map(({ item }) => sol(item).fronteira.certa)).size).toBe(3)
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caso', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const jogada = vence(chave)
      const config = cfg(item)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: config.previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, jogada)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const outra = config.previsao.opcoes.findIndex((_, i) => i !== p.previsao)
      expect(check(item, { ...jogada, previsao: p.previsao })).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        marks: ['fronteira', 'previsao-diferente'],
      })
    }
  })

  test('caso que não testa devolve a fala dele; o certo pede a condição; a errada, o porquê', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const jogada = { ...vence(chave), previsao: p.previsao }
      for (const [i, fala] of Object.entries(p.falasCasos)) {
        if (Number(i) === p.caso) continue
        const caso = { ...jogada, fronteiraCaso: Number(i) }
        expect(check(item, caso)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
        // Tocar num caso decide na hora.
        expect(decides(item, jogada, caso)).toBe(true)
      }
      const achou = { ...jogada, fronteiraCaso: p.caso }
      const cai = p.falasCasos[p.caso] ?? ''
      expect(cai).toContain('A afirmação cai!')
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: cai,
        summary: expect.any(String),
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      expect(decides(item, jogada, achou)).toBe(true)
      for (const [i, porque] of Object.entries(p.porques)) {
        const condicao = { ...achou, fronteiraCondicao: Number(i) }
        expect(check(item, condicao)).toEqual({
          result: 'not_yet',
          feedback: porque,
          summary: expect.any(String),
          marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, condicao)).toBe(true)
      }
      const certa = { ...achou, fronteiraCondicao: p.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: p.festa })
      expect(decides(item, achou, certa)).toBe(true)
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // Com a outra previsão, a comparação muda e o resto é igual.
      const outra = cfg(item).previsao.opcoes.findIndex((_, i) => i !== p.previsao)
      expect(check(item, { ...achou, previsao: outra }).marks).toEqual([
        'fronteira',
        'fronteira-condicao',
        'previsao-diferente',
      ])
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
        expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks).toContain('lacuna')
        expect(avaliado.marks).not.toContain('fronteira')
        // Com o brinquedo errado, tocar na fronteira não adianta.
        expect(
          check(item, { ...jogada, previsao: 0, fronteiraCaso: proto(chave).caso }).feedback,
        ).toBe(fala)
      }
    }
  })

  test('a previsão, o caso e a condição fora das opções não entram; porquê e revisão também não', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      const invalida = (patch: Record<string, unknown>) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: opcoes })
      invalida({ fronteiraCaso: 3 })
      invalida({ fronteiraCondicao: 3 })
      invalida({ porque: 0 })
      invalida({ revisaoLinha: 0 })
    }
  })
})

test('V42 usa um contraexemplo com nove números distintos e oito somas iguais a 18', () => {
  const item = WR4_AULAS[42]?.[0]
  if (!item) throw new Error('Falta o primeiro momento da aula 42')
  const caso = cfg(item).fronteira.casos[sol(item).fronteira.caso]
  const numeros = caso?.match(/\d+/g)?.map(Number) ?? []
  expect(numeros).toHaveLength(9)
  expect(new Set(numeros).size).toBe(9)
  for (const linha of [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ]) {
    expect(linha.reduce((soma, i) => soma + (numeros[i] ?? Number.NaN), 0)).toBe(18)
  }
})
