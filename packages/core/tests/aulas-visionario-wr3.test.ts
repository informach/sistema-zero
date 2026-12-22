import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaVisionario } from '../src/activity-games/explorador/wr-comum'
import { WR3_AULAS } from '../src/activity-games/explorador/wr3-aulas'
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

/** Aula do Visionário → a aula do Arquiteto de onde vem o brinquedo, e a mecânica. */
const AULAS: Readonly<Record<number, Readonly<{ base: number; mechanic: string }>>> = {
  26: { base: 18, mechanic: 'aula_inv_piramide' },
  27: { base: 24, mechanic: 'aula_con_codigo' },
  28: { base: 25, mechanic: 'aula_con_mediana' },
  29: { base: 26, mechanic: 'aula_inv_barras' },
  30: { base: 27, mechanic: 'aula_con_aros' },
  31: { base: 28, mechanic: 'aula_arq_sistema' },
  32: { base: 29, mechanic: 'aula_inv_maquina' },
}
const baseDe = (aula: number, m: number) => {
  const item = AULAS_ARQUITETO_BASE[AULAS[aula]?.base ?? 0]?.[m - 1]
  if (!item) throw new Error(`Sem base: ${aula}-${m}`)
  return item
}
/** Os textos do momento que o protótipo do Visionário trocou (o resto é o do Arquiteto). */
const TEXTO_NOVO: Readonly<Record<string, readonly ('prompt' | 'rever' | 'explanation')[]>> = {
  '26-1': ['prompt', 'rever', 'explanation'],
  '26-2': ['rever'],
  '28-2': ['rever'],
  '30-2': ['rever'],
}

/**
 * O que o protótipo traz em cada momento (`gen-aulas-vis/vNN.py`): a 1ª fala (`rodada(r).fala`),
 * a dica, o "No vídeo:", a festa, o plano, a previsão (`PREVER[r]`) e a fronteira (`FRONTEIRA[r]`:
 * a afirmação, a fala que abre, os casos com a fala exata de cada um, o caso que testa, a pergunta,
 * as condições com o porquê exato de cada uma e a certa).
 */
type Proto = Readonly<{
  prompt: string
  dica: string
  rever: string
  festa: string
  plano: readonly string[]
  prever: string
  opcoes: readonly string[]
  previsao: number
  afirmacao: string
  pedido: string | undefined
  casos: readonly (readonly [string, string])[]
  caso: number
  pergunta: string
  condicoes: readonly (readonly [string, string])[]
  certa: number
}>

const PROTO: Readonly<Record<string, Proto>> = {
  '26-1': {
    prompt: 'Monte o prisma de base 90 e altura 2, uma camada por vez.',
    dica: 'Monte o prisma camada por camada. Depois despeje a pirâmide até encher.',
    rever: 'No vídeo: a pirâmide tem base 90 e altura 2. V = 90 × 2 ÷ 3 = 60.',
    festa: 'Isso! O prisma tem 180, e a pirâmide enche um terço: 60.',
    plano: ['O prisma', 'Encher com a pirâmide', 'O volume'],
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    opcoes: ['2 vezes', '3 vezes', '4 vezes'],
    previsao: 1,
    afirmacao: 'A pirâmide sempre tem um terço do volume do prisma.',
    pedido:
      'Base 90 nos dois sólidos; o caso diz as alturas. Isso vale sempre? Toque no caso que testa.',
    casos: [
      ['pirâmide 2, prisma 2', 'Prisma 180, pirâmide 60: um terço. Este caso só confirma.'],
      [
        'pirâmide 2, prisma 6',
        'Pirâmide 60, prisma 540: é um nono, não um terço. A afirmação cai!',
      ],
      ['pirâmide 6, prisma 6', 'Prisma 540, pirâmide 180: um terço de novo. Também só confirma.'],
    ],
    caso: 1,
    pergunta: 'Para a pirâmide ser um terço do prisma, o que precisa?',
    condicoes: [
      ['Mesma base e mesma altura nos dois sólidos.', ''],
      [
        'A mesma base nos dois sólidos.',
        'No caso, os dois têm base 90 e a pirâmide é um nono: as alturas diferem.',
      ],
      ['Altura de no máximo 6.', 'O prisma tem altura 6, e a pirâmide de 60 é só um nono dele.'],
    ],
    certa: 0,
  },
  '26-2': {
    prompt: 'Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma.',
    dica: 'Primeiro o prisma inteiro. A pirâmide enche que parte dele?',
    rever: 'No vídeo: identifique a base e a altura perpendicular. V = Ab × h ÷ 3.',
    festa: 'A pirâmide tem 32: um terço do prisma de 96.',
    plano: ['O prisma', 'Encher', 'O volume'],
    prever: 'Base menor (48), mesma altura. O volume passa de 60?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 1,
    afirmacao: 'Dobrar as medidas da base dobra o volume da pirâmide.',
    pedido: undefined,
    casos: [
      ['8 × 6 vira 16 × 12', 'Base 192, altura 2: volume 128, quatro vezes 32. A afirmação cai!'],
      ['8 × 6 vira 16 × 6', 'Só um lado dobra: base 96, volume 64, o dobro de 32. Só confirma.'],
      ['a altura 2 vira 4', 'Aqui muda a altura, não a base: nem testa a afirmação.'],
    ],
    caso: 0,
    pergunta: 'Quando mexer na base dobra mesmo o volume?',
    condicoes: [
      [
        'Quando a altura fica a mesma.',
        'Em 16 × 12 a altura é 2, e o volume vira 128: quatro vezes 32.',
      ],
      [
        'Quando as duas medidas mudam juntas.',
        '16 × 12 muda as duas, e o volume fica 4 vezes maior.',
      ],
      ['Quando só uma medida da base dobra.', ''],
    ],
    certa: 2,
  },
  '27-1': {
    prompt: 'As duas peças são iguais. Tire 6 cubinhos dos dois lados, um de cada vez.',
    dica: 'Tire um cubinho de um lado e depois um do outro. A balança fica reta.',
    rever: 'No vídeo: duas peças e mais 6 dão 16. Retire 6: sobram 10. Divida por duas peças: 5.',
    festa: 'Isso! Cada peça vale 5: 5 + 5 + 6 = 16.',
    plano: ['Tirar o 6', 'Repartir', 'Conferir'],
    prever: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
    opcoes: ['Mais que 6', 'Menos que 6'],
    previsao: 1,
    afirmacao: 'Dividir os dois lados pelo mesmo número mantém a igualdade.',
    pedido: undefined,
    casos: [
      [
        '2 peças + 6 = 16: tirar 6',
        'Aqui se tira 6, não se divide: este caso nem testa a afirmação.',
      ],
      [
        '2 peças = 10: dividir por 2',
        '10 ÷ 2 = 5 dos dois lados: cada peça vale 5. Este caso só confirma.',
      ],
      [
        '0 × peça = 0: dividir por 0',
        '0 ÷ 0 não é um número, e 0 × peça = 0 vale para qualquer peça. A afirmação cai!',
      ],
    ],
    caso: 2,
    pergunta: 'Para dividir os dois lados, o que precisa valer?',
    condicoes: [
      ['O número que divide não é zero.', ''],
      ['O número que divide é par.', '0 é par, e dividir 0 × peça = 0 por 0 não dá valor nenhum.'],
      [
        'Os dois lados são iguais antes de dividir.',
        'Em 0 × peça = 0 os lados são iguais, e dividir por 0 não dá.',
      ],
    ],
    certa: 0,
  },
  '27-2': {
    prompt: 'Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1.',
    dica: 'Na pista 1 só há estrelas: duas iguais que dão 16.',
    rever:
      'No vídeo: estrela mais estrela vale 14, cada estrela 7. Estrela mais lua vale 11: a lua vale 4.',
    festa: 'Estrela 8 e lua 5 em todas as pistas. A pista 3 dá 18.',
    plano: ['Achar a estrela', 'Achar a lua', 'Conferir a pista 3'],
    prever: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
    opcoes: ['Menos', 'Mais'],
    previsao: 0,
    afirmacao: 'Se os valores conferem uma pista, servem para o código todo.',
    pedido: undefined,
    casos: [
      [
        'estrela 8, lua 5',
        '8 + 8 = 16, 8 + 5 = 13 e 5 + 5 + 8 = 18: confere tudo. Este caso só confirma.',
      ],
      [
        'estrela 7, lua 6',
        '7 + 6 = 13 confere a pista 2, mas 7 + 7 = 14 na pista 1, não 16. A afirmação cai!',
      ],
      ['só a estrela 8', 'Sem a lua não dá para conferir as pistas 2 e 3: nem testa a afirmação.'],
    ],
    caso: 1,
    pergunta: 'Quando um par de valores resolve mesmo o código?',
    condicoes: [
      [
        'Quando confere a pista que tem a lua.',
        '7 e 6 conferem a pista 2, que tem a lua, e falham na pista 1.',
      ],
      ['Quando confere todas as pistas.', ''],
      [
        'Quando os dois valores somam 13.',
        '7 + 6 = 13 e mesmo assim falha: 7 + 7 = 14 na pista 1.',
      ],
    ],
    certa: 1,
  },
  '28-1': {
    prompt: 'As medidas são 13, 6 e 8. Ponha as barras em ordem: a menor à esquerda.',
    dica: 'A menor vai à esquerda e a maior à direita.',
    rever: 'No vídeo: as medidas são 6, 8 e 13. Em ordem, a mediana é a do meio: 8.',
    festa: 'Isso! Em ordem, 6, 8, 13. A mediana é 8, a do meio.',
    plano: ['Pôr em ordem', 'Achar a do meio'],
    prever: 'A mediana vai ser um dos três números?',
    opcoes: ['Sim, um deles', 'Outro número'],
    previsao: 0,
    afirmacao: 'A mediana é sempre um dos valores medidos.',
    pedido: undefined,
    casos: [
      ['6, 8 e 13', 'Em ordem, o do meio é 8, um dos valores. Este caso só confirma.'],
      ['13, 6 e 8', 'São as mesmas medidas fora de ordem: dá 8 de novo. Nem testa a afirmação.'],
      [
        '6, 8, 12 e 13',
        '4 medidas: o meio fica entre 8 e 12, e a mediana é 10, fora da lista. A afirmação cai!',
      ],
    ],
    caso: 2,
    pergunta: 'Quando a mediana é mesmo um dos valores?',
    condicoes: [
      [
        'Quando as medidas estão em ordem.',
        '6, 8, 12 e 13 está em ordem, e a mediana 10 não está na lista.',
      ],
      [
        'Quando nenhuma medida se repete.',
        'Em 6, 8, 12 e 13 nada se repete, e a mediana 10 fica fora.',
      ],
      ['Quando o número de medidas é ímpar.', ''],
    ],
    certa: 2,
  },
  '28-2': {
    prompt: 'A fila 6, 8, 13 já está em ordem. Toque em "O 13 virou 31" e veja a barra mudar.',
    dica: 'Olhe a barra do meio. Para a média, some as três e reparta em 3.',
    rever: 'No vídeo: um valor extremo costuma mudar mais a média que a mediana.',
    festa: 'A mediana ficou 8. A média foi de 9 para 15.',
    plano: ['Mudar uma medida', 'A mediana', 'A média'],
    prever: 'Se o 13 virar 31, o que muda mais?',
    opcoes: ['A mediana', 'A média'],
    previsao: 1,
    afirmacao: 'Se uma medida muda, a mediana fica a mesma.',
    pedido: undefined,
    casos: [
      [
        '6, 8, 13: o 8 vira 20',
        'Em ordem, 6, 13, 20: a mediana passa de 8 para 13. A afirmação cai!',
      ],
      ['6, 8, 13: o 13 vira 31', 'Em ordem, 6, 8, 31: a mediana fica 8. Este caso só confirma.'],
      [
        '6, 8, 13: o 6 vira 2',
        'Em ordem, 2, 8, 13: a mediana fica 8. Este caso também só confirma.',
      ],
    ],
    caso: 0,
    pergunta: 'Quando mudar uma medida deixa a mediana igual?',
    condicoes: [
      ['Quando só a maior medida muda e continua sendo a maior.', ''],
      [
        'Quando a medida nova é maior que a antiga.',
        'O 8 virou 20, que é maior, e a mediana passou para 13.',
      ],
      [
        'Quando a média também muda.',
        'Com o 8 virando 20, a média muda e a mediana também: vai a 13.',
      ],
    ],
    certa: 0,
  },
  '29-1': {
    prompt:
      'Juntos são 11; o maior tem o pedaço 1 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
    dica: 'Tire o pedaço da diferença. As duas barras que sobram são iguais.',
    rever: 'No vídeo: somando as equações, duas vezes o maior é 12; o maior é 6.',
    festa: 'Isso! O maior é 6: 6 + 5 = 11 e 6 − 5 = 1.',
    plano: ['Tirar a diferença', 'Repartir', 'Achar o maior'],
    prever: 'Soma 11, diferença 1: os dois números são quase iguais?',
    opcoes: ['Quase iguais', 'Bem diferentes'],
    previsao: 0,
    afirmacao: 'Com soma e diferença inteiras, os dois números são inteiros.',
    pedido: undefined,
    casos: [
      [
        'soma 10, diferença 1',
        '10 − 1 = 9, e 9 ÷ 2 = 4,5: os números são 5,5 e 4,5. A afirmação cai!',
      ],
      [
        'soma 11, diferença 1',
        '11 − 1 = 10, e 10 ÷ 2 = 5: os números são 6 e 5. Este caso só confirma.',
      ],
      ['soma 12, diferença 0', 'Diferença 0: os dois são 6. Este caso também só confirma.'],
    ],
    caso: 0,
    pergunta: 'Quando os dois números saem inteiros?',
    condicoes: [
      ['Quando a soma é maior que a diferença.', '10 é maior que 1, e mesmo assim saem 5,5 e 4,5.'],
      ['Quando a diferença é 1.', 'Soma 10 e diferença 1 dá 5,5 e 4,5: não são inteiros.'],
      ['Quando soma e diferença são as duas pares ou as duas ímpares.', ''],
    ],
    certa: 2,
  },
  '29-2': {
    prompt: 'Agora somam 14 e a diferença é 4. Tire o pedaço e descubra o maior.',
    dica: 'Tire o pedaço, reparta o resto e junte o pedaço ao maior.',
    rever: 'No vídeo: tire a diferença, reparta e devolva o pedaço ao maior.',
    festa: 'O maior é 9: 9 + 5 = 14 e 9 − 5 = 4.',
    plano: ['Tirar a diferença', 'Achar o maior'],
    prever: 'Soma 14, diferença 4. O maior passa de 7?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    afirmacao: 'Metade da soma é sempre o maior dos dois números.',
    pedido: undefined,
    casos: [
      ['soma 8, diferença 0', 'Metade de 8 é 4, e os dois são 4. Este caso só confirma.'],
      [
        'soma 14, diferença 4',
        'Metade de 14 é 7, mas o maior é 9: 9 + 5 = 14 e 9 − 5 = 4. A afirmação cai!',
      ],
      [
        'soma 14, sem a diferença',
        'Sem a diferença, o maior pode ser 8, 10, 13… Nem testa a afirmação.',
      ],
    ],
    caso: 1,
    pergunta: 'Quando metade da soma é mesmo o maior?',
    condicoes: [
      ['Quando a diferença é 0.', ''],
      ['Quando a soma é par.', '14 é par, e metade dá 7; o maior é 9.'],
      ['Quando a soma passa de 10.', '14 passa de 10, e metade dá 7; o maior é 9.'],
    ],
    certa: 0,
  },
  '30-1': {
    prompt: '13 usam A, 11 usam B e 3 usam os dois. Onde ficam os 3? Toque na região.',
    dica: 'Quem usa os dois fica dentro dos dois aros: no meio.',
    rever: 'No vídeo: some e retire a interseção: 13 mais 11 menos 3 é igual a 21.',
    festa: 'Isso! 10 + 3 + 8 = 21. Os 3 do meio contam uma vez só.',
    plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
    prever: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
    opcoes: ['Dá 24', 'Dá menos'],
    previsao: 1,
    afirmacao: 'Para contar quem usa pelo menos um, sempre se tira o meio.',
    pedido: undefined,
    casos: [
      ['A 13, B 11, os dois 3', '13 + 11 − 3 = 21: tirar o meio acerta. Este caso só confirma.'],
      [
        'só A 10, só B 8, os dois 3',
        'Já são grupos sem o meio: 10 + 3 + 8 = 21. Tirar 3 daria 18. A afirmação cai!',
      ],
      [
        'A 13, B 11, os dois 0',
        'Sem ninguém no meio, tirar 0 não muda nada: nem testa a afirmação.',
      ],
    ],
    caso: 1,
    pergunta: 'Quando é preciso tirar o meio?',
    condicoes: [
      [
        'Quando há gente nos dois aros.',
        'Em só A 10, só B 8, há 3 nos dois, e tirar o meio dá 18, não 21.',
      ],
      ['Quando os dados são os totais de A e de B.', ''],
      [
        'Quando o total passa de 20.',
        'Em só A 10, só B 8, o total é 21, e tirar o meio erra: dá 18.',
      ],
    ],
    certa: 1,
  },
  '30-2': {
    prompt: 'Agora: 15 usam A, 12 usam B e 5 usam os dois. Quantos usam pelo menos um?',
    dica: 'Ponha o 5 no meio. Depois pense em só A e só B.',
    rever: 'No vídeo: o desenho precisa distinguir só A, ambos, só B e nenhum.',
    festa: 'Isso! 10 + 5 + 7 = 22. O meio conta uma vez só.',
    plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
    prever: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 1,
    afirmacao: 'Quem usa pelo menos um é sempre mais que o maior grupo.',
    pedido: undefined,
    casos: [
      ['A 15, B 12, os dois 5', '15 + 12 − 5 = 22, mais que 15. Este caso só confirma.'],
      ['A 15, B 12, os dois 0', 'Sem meio, 15 + 12 = 27, mais que 15. Também só confirma.'],
      [
        'A 15, B 5, os dois 5',
        '15 + 5 − 5 = 15: os 5 de B estão todos em A. Não passa de 15. A afirmação cai!',
      ],
    ],
    caso: 2,
    pergunta: 'Quando o total passa mesmo do maior grupo?',
    condicoes: [
      ['Quando o menor tem gente fora do maior.', ''],
      [
        'Quando o meio é menor que o grupo A.',
        '5 é menor que 15, e o total fica 15: B está todo dentro de A.',
      ],
      [
        'Quando o grupo A tem mais de 10.',
        'A tem 15, e o total fica 15: os 5 de B estão dentro de A.',
      ],
    ],
    certa: 0,
  },
  '31-1': {
    prompt:
      '2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª.',
    dica: 'Leve a 2ª barra até a 1ª: a parte igual some e sobra 1 inteiro.',
    rever: 'No vídeo: subtraia as duas relações: resta um ingresso inteiro, de valor 11.',
    festa: 'Isso! Inteiro 11, reduzido 6: 22 + 6 = 28 e 11 + 6 = 17.',
    plano: ['Tirar a 2ª da 1ª', 'Achar o inteiro', 'Achar o reduzido'],
    prever: 'Tirando a 2ª barra da 1ª, o que sobra?',
    opcoes: ['1 inteiro', '1 reduzido', 'Nada'],
    previsao: 0,
    afirmacao: 'Duas relações sempre fixam um preço só para cada ingresso.',
    pedido: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
    casos: [
      ['só x + y = 17', 'Com uma relação só não há duas para comparar: nem testa a afirmação.'],
      ['2x + y = 28 e x + y = 17', 'Só x = 11 e y = 6 servem nas duas. Este caso só confirma.'],
      [
        '2x + 2y = 34 e x + y = 17',
        '2x + 2y = 34 é x + y = 17 dobrada: 11 e 6, 10 e 7… servem. A afirmação cai!',
      ],
    ],
    caso: 2,
    pergunta: 'Quando as duas relações fixam um preço só?',
    condicoes: [
      [
        'Quando os dois totais são diferentes.',
        '34 e 17 são diferentes, mas 2x + 2y = 34 é só a outra dobrada.',
      ],
      ['Quando x e y não vêm na mesma proporção.', ''],
      ['Quando há duas relações.', 'Há duas, e mesmo assim 11 e 6 ou 10 e 7 servem nas duas.'],
    ],
    certa: 1,
  },
  '31-2': {
    prompt: 'Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços.',
    dica: 'Tire a 2ª da 1ª: o que sobra é 1 inteiro.',
    rever: 'No vídeo: confira o mesmo par de valores nas duas condições.',
    festa: 'Inteiro 13, reduzido 8: 26 + 8 = 34 e 13 + 8 = 21.',
    plano: ['Tirar a 2ª da 1ª', 'Inteiro e reduzido'],
    prever: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
    opcoes: ['Ainda dá', 'Não dá mais'],
    previsao: 0,
    afirmacao: 'Tirar uma relação da outra sempre deixa um tipo de ingresso só.',
    pedido: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
    casos: [
      ['2x + y = 34 e x + y = 21', '34 − 21: sobra x = 13, só o inteiro. Este caso só confirma.'],
      [
        '2x + y = 34 e x + 2y = 29',
        'Tirando uma da outra, sobra x − y = 5: os dois tipos continuam. A afirmação cai!',
      ],
      ['x + y = 21 e y = 8', 'Tirando, sobra x = 13: o y já estava sozinho. Também só confirma.'],
    ],
    caso: 1,
    pergunta: 'Quando tirar uma da outra deixa um tipo só?',
    condicoes: [
      [
        'Quando a 1ª relação tem o total maior.',
        '34 é maior que 29, e tirando sobra x − y = 5: dois tipos.',
      ],
      [
        'Quando os preços são números inteiros.',
        '13 e 8 são inteiros, e tirando ainda sobra x − y = 5.',
      ],
      ['Quando um tipo aparece o mesmo número de vezes nas duas.', ''],
    ],
    certa: 2,
  },
  '32-1': {
    prompt: 'A máquina dobra e depois soma 5. Saiu 17. Qual era a entrada? Desfaça um passo.',
    dica: 'Qual foi o último passo da máquina? Comece por ele.',
    rever: 'No vídeo: a máquina dobra e soma 5; saiu 17. Desfaça ao contrário: (17 − 5) ÷ 2 = 6.',
    festa: 'Isso! (17 − 5) ÷ 2 = 6, e 6 × 2 + 5 = 17. A entrada era 6.',
    plano: ['Desfazer o último', 'Desfazer o primeiro', 'Conferir'],
    prever: 'Para achar a entrada, você desfaz primeiro qual passo?',
    opcoes: ['O × 2', 'O + 5'],
    previsao: 1,
    afirmacao: 'Desfazer na mesma ordem da máquina também acha a entrada.',
    pedido: undefined,
    casos: [
      [
        '× 4 só: saída 20',
        'Com um passo só não há ordem para trocar: 20 ÷ 4 = 5. Nem testa a afirmação.',
      ],
      [
        '+ 5, + 3: saída 20',
        '20 − 5 − 3 = 12 e 20 − 3 − 5 = 12: com duas somas dá igual. Só confirma.',
      ],
      [
        '+ 1, × 2: saída 10',
        'Mesma ordem: (10 − 1) ÷ 2 = 4,5. Mas (4 + 1) × 2 = 10: era 4. A afirmação cai!',
      ],
    ],
    caso: 2,
    pergunta: 'Quando a ordem de desfazer não importa?',
    condicoes: [
      ['Quando os passos são só somas ou só multiplicações.', ''],
      [
        'Quando a saída é um número par.',
        '10 é par, e desfazer na mesma ordem deu 4,5 em vez de 4.',
      ],
      [
        'Quando a entrada é um número inteiro.',
        'A entrada 4 é inteira, e mesmo assim a mesma ordem errou.',
      ],
    ],
    certa: 0,
  },
  '32-2': {
    prompt: 'Nova máquina: + 3 e depois × 3. Saiu 33. Desfaça os passos e ache a entrada.',
    dica: 'A máquina terminou com × 3. Desfaça esse primeiro.',
    rever: 'No vídeo: desfaça na ordem inversa, do último passo para o primeiro.',
    festa: 'Isso! 33 ÷ 3 = 11 e 11 − 3 = 8. A entrada era 8.',
    plano: ['Desfazer o último', 'Desfazer o primeiro', 'A entrada'],
    prever: 'Nova máquina: + 3 e depois × 3. Saiu 33. O primeiro a desfazer muda?',
    opcoes: ['Muda: agora é o × 3', 'Não: ainda é a soma'],
    previsao: 0,
    afirmacao: 'Toda máquina de + e × pode ser desfeita a partir da saída.',
    pedido: undefined,
    casos: [
      ['+ 3, × 3: saída 33', '33 ÷ 3 = 11 e 11 − 3 = 8: volta certinho. Este caso só confirma.'],
      [
        '× 0, + 5: saída 5',
        '× 0 apaga a entrada: 1, 2 ou 9 saem 5. Não há como voltar. A afirmação cai!',
      ],
      ['× 3, + 3: saída 33', '33 − 3 = 30 e 30 ÷ 3 = 10: volta também. Só confirma.'],
    ],
    caso: 1,
    pergunta: 'Quando dá para desfazer e achar uma só entrada?',
    condicoes: [
      [
        'Quando a saída é um número inteiro.',
        'Na máquina × 0, + 5 a saída 5 é inteira, e a entrada não volta.',
      ],
      ['Quando nenhum passo multiplica por 0.', ''],
      ['Quando a máquina tem só 2 passos.', '× 0, + 5 tem só 2 passos e mesmo assim não volta.'],
    ],
    certa: 1,
  },
}

// As jogadas do brinquedo que chegam ao fim.
const VENCE: Readonly<Record<string, Patch>> = {
  '26-1': { camadas: 2, despejos: 3, registro: [180, 60] },
  '26-2': { camadas: 2, despejos: 3, registro: [32] },
  '27-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '27-2': { registro: [8, 5, 18] },
  '28-1': { lugar: [1, 2, 0], registro: [8, 8] },
  '28-2': { mudou: true, registro: [8, 15] },
  '29-1': { pedaco: 'volta', registro: [10, 5, 6] },
  '29-2': { pedaco: 'fora', registro: [9] },
  '30-1': { regiao: 1, registro: [10, 8, 21] },
  '30-2': { regiao: 1, registro: [22] },
  '31-1': { tirou: true, registro: [11, 6] },
  '31-2': { tirou: true, registro: [13, 8] },
  '32-1': { desfeitos: [1, 0], registro: [12, 6, 17] },
  '32-2': { desfeitos: [1, 0], registro: [8] },
}

/** Erros do brinquedo da SPEC de cada momento: a jogada e o porquê exato (e o realce). */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string, string?])[]>> = {
  '26-1': [
    [{ camadas: 2, registro: [92] }, '90 + 2 soma. São 2 camadas de 90: 90 × 2.', 'prisma'],
    [{ camadas: 2, registro: [90] }, '90 é uma camada só. O prisma tem 2 camadas.', 'prisma'],
    [{ camadas: 2, registro: [181] }, 'Conte: são 2 camadas de 90 cubinhos.', 'prisma'],
    [
      { camadas: 2, despejos: 3, registro: [180, 90] },
      '90 é a área da base, e também a metade do prisma. A pirâmide enche um terço.',
      'base',
    ],
    [
      { camadas: 2, despejos: 3, registro: [180, 30] },
      '30 é um terço da base. A pirâmide é um terço do prisma todo.',
      'base',
    ],
    [
      { camadas: 2, despejos: 3, registro: [180, 45] },
      'Três pirâmides fazem 180. Divida 180 em 3 partes iguais.',
      'prisma',
    ],
  ],
  '26-2': [
    [{ camadas: 2, despejos: 3, registro: [96] }, '96 é o prisma inteiro.', 'prisma'],
    [{ camadas: 2, despejos: 3, registro: [48] }, '48 é a área da base.', 'base'],
    [{ camadas: 2, despejos: 3, registro: [16] }, 'Um terço de 96, e não de 48.', 'base'],
    [
      { camadas: 2, despejos: 3, registro: [24] },
      'O prisma tem 2 camadas de 48. A pirâmide enche um terço dele.',
      'prisma',
    ],
  ],
  '27-1': [
    [
      { tirados: [6, 6], registro: [22] },
      '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
    ],
  ],
  '27-2': [[{ registro: [6] }, '6 mais 6 dá 12, não 16.']],
  '28-1': [
    [
      { lugar: [1, 2, 0], registro: [8, 9] },
      '9 é a média, a conta dividida. A mediana é a do meio, em ordem.',
    ],
  ],
  '28-2': [
    [
      { mudou: true, registro: [15, null] },
      '15 é a média, a conta dividida. A mediana é a barra do meio.',
    ],
  ],
  '29-1': [[{ pedaco: 'volta', registro: [10, 5, 11] }, '11 é a soma dos dois.']],
  '29-2': [
    [{ pedaco: 'fora', registro: [7] }, '7 é a metade da soma; o maior tem 4 a mais que o menor.'],
    [{ pedaco: 'fora', registro: [5] }, '5 é o menor.'],
  ],
  '30-1': [[{ regiao: 1, registro: [10, 8, 24] }, 'Os 3 do meio foram contados duas vezes.']],
  '30-2': [[{ regiao: 1, registro: [17] }, 'Tirou o meio duas vezes.']],
  '31-1': [
    [
      { tirou: true, registro: [9] },
      'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [{ tirou: true, registro: [17] }, '17 é a 2ª barra toda: inteiro mais reduzido.'],
    [{ tirou: true, registro: [11, 17] }, '17 é o inteiro mais o reduzido juntos. Tire o inteiro.'],
  ],
  '31-2': [
    [
      { tirou: true, registro: [11] },
      'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [{ tirou: true, registro: [13, 13] }, '13 é o inteiro. O reduzido é o resto da 2ª barra.'],
  ],
  '32-1': [
    [{ desfeitos: [1], registro: [22, null, null] }, 'Desfazer o + 5 é tirar 5, não somar.'],
    [{ desfeitos: [1, 0], registro: [12, 6, 12] }, 'Falta o + 5: 6 × 2 dá 12, e depois soma 5.'],
  ],
  '32-2': [
    [{ desfeitos: [1, 0], registro: [10] }, 'Confira: (10 + 3) × 3 = 39. O último passo foi × 3.'],
    [{ desfeitos: [1, 0], registro: [11] }, '11 é o meio do caminho: falta desfazer o + 3.'],
  ],
}

const todos = () =>
  Object.entries(WR3_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => ({
      chave: `${aula}-${index + 1}`,
      aula: Number(aula),
      m: index + 1,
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
const pedidoDe = (p: Proto) => p.pedido ?? K_FRONTEIRA_PEDIDO
const comparacao = (certa: boolean) => (certa ? 'previsao-certa' : 'previsao-diferente')

describe('aulas do Visionário que reaproveitam o Arquiteto (wr3: V26–V32)', () => {
  test('as sete aulas, com os dois momentos, no catálogo, com a mecânica do Arquiteto e o tema', () => {
    expect(Object.keys(WR3_AULAS).map(Number)).toEqual([26, 27, 28, 29, 30, 31, 32])
    for (const [aula, pair] of Object.entries(WR3_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(config.mechanic).toBe(baseDe(Number(aula), index + 1).config.mechanic)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(temaVisionario(Number(aula)))
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        for (const chave of ['porque', 'revisao']) {
          expect(chave in item.config).toBe(false)
          expect(chave in item.solution).toBe(false)
        }
      }
    }
    // Os temas dos módulos G (25–28) e H (29–32).
    expect(cfg(WR3_AULAS[26]?.[0] as AulaFaiscaMomento).tema).toBe('#a51957')
    expect(cfg(WR3_AULAS[32]?.[1] as AulaFaiscaMomento).tema).toBe('#8a5a00')
  })

  test('o brinquedo e as falas são os do Arquiteto; mudam só o que o protótipo trocou', () => {
    for (const { chave, aula, m, item } of todos()) {
      const base = baseDe(aula, m)
      const p = proto(chave)
      const novo = TEXTO_NOVO[chave] ?? []
      // A 1ª fala, a dica, o "No vídeo:" e a festa são os do protótipo do Visionário.
      expect(item.prompt.replace(/[“”]/g, '"')).toBe(p.prompt)
      expect(item.hints[0]).toBe(p.dica)
      expect(item.rever).toBe(p.rever)
      expect(sol(item).explanation).toBe(p.festa)
      expect(cfg(item).plano).toEqual(p.plano)
      // O que não mudou no protótipo continua o do Arquiteto.
      expect(item.hints).toEqual(base.hints)
      if (!novo.includes('prompt')) expect(item.prompt).toBe(base.prompt)
      else expect(item.prompt).not.toBe(base.prompt)
      if (!novo.includes('rever')) expect(item.rever).toBe(base.rever)
      else expect(item.rever).not.toBe(base.rever)
      const explanationBase = (base.solution as unknown as Sol).explanation
      if (!novo.includes('explanation')) expect(sol(item).explanation).toBe(explanationBase)
      if (chave === '26-1') continue // os números da verificação do Visionário (veja abaixo)
      const {
        tema: _tema,
        previsao: _previsao,
        fronteira,
        ...resto
      } = item.config as Record<string, unknown>
      const {
        tema: _temaBase,
        previsao: _previsaoBase,
        revisao,
        ...restoBase
      } = base.config as Record<string, unknown>
      expect(fronteira).toBeDefined()
      expect(revisao).toBeDefined()
      expect(resto).toEqual(restoBase)
      const {
        previsao: _previsaoSol,
        fronteira: fronteiraSol,
        ...restoSol
      } = item.solution as Record<string, unknown>
      const {
        previsao: _previsaoSolBase,
        revisao: revisaoSol,
        ...restoSolBase
      } = base.solution as Record<string, unknown>
      expect(fronteiraSol).toBeDefined()
      expect(revisaoSol).toBeDefined()
      expect(restoSol).toEqual(restoSolBase)
    }
  })

  test('V26 M1: os números da verificação do Visionário (base 10 × 9 = 90, altura 2)', () => {
    const item = WR3_AULAS[26]?.[0] as AulaFaiscaMomento
    const config = item.config as unknown as Record<string, unknown>
    expect(config).toMatchObject({
      mechanic: 'aula_inv_piramide',
      momento: 1,
      largura: 10,
      profundidade: 9,
      altura: 2,
      lacunas: [
        { caixas: 3, max: 3 },
        { caixas: 2, max: 2 },
      ],
    })
    const registro = (item.solution as unknown as { registro: { certo: number }[] }).registro
    expect(registro.map((lacuna) => lacuna.certo)).toEqual([180, 60])
    const jogo = { previsao: 1 }
    // As falas do protótipo saem da conta: 90 × 2 = 180 e 180 ÷ 3 = 60.
    expect(check(item, { ...jogo, camadas: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Duas camadas de 90. Complete o registro: 90 × 2 = ?',
    })
    expect(check(item, { ...jogo, camadas: 2, registro: [180] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso: 180 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.',
    })
    expect(check(item, { ...jogo, camadas: 2, despejos: 3, registro: [180] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três pirâmides encheram o prisma! Complete: 180 ÷ 3 = ?',
    })
    // A lacuna do prisma tem 3 algarismos; a da pirâmide, 2.
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { camadas: 2, registro: [1800] })),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(
        item.config,
        stateOf(item, { camadas: 2, despejos: 3, registro: [180, 600] }),
      ),
    ).toThrow()
    // O momento 2 é o do Arquiteto (base 8 × 6 = 48 → 32), com a previsão nova.
    const m2 = WR3_AULAS[26]?.[1] as AulaFaiscaMomento
    expect(m2.config).toMatchObject({ largura: 8, profundidade: 6, altura: 2 })
    expect(sol(m2).previsao).toBe(1)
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
      for (const chave of ['porque', 'revisaoLinha', 'revisaoCorrecao'])
        expect(chave in start.play).toBe(false)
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
      expect(learner).not.toContain('explanation')
      for (const fala of sol(item).fronteira.falasCasos) expect(learner).not.toContain(fala)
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
      expect(config.fronteira).toEqual({
        afirmacao: p.afirmacao,
        ...(p.pedido ? { pedido: p.pedido } : {}),
        casos: p.casos.map(([texto]) => texto),
        pergunta: p.pergunta,
        condicoes: p.condicoes.map(([texto]) => texto),
      })
      expect(solution.fronteira.caso).toBe(p.caso)
      expect(solution.fronteira.falasCasos).toEqual(p.casos.map(([, fala]) => fala))
      expect(solution.fronteira.certa).toBe(p.certa)
      for (const [i, [, porque]] of p.condicoes.entries()) {
        if (i === p.certa) expect(porque).toBe('')
        else expect(solution.fronteira.falas[i]).toBe(porque)
      }
      // A fala da condição certa é a festa do momento.
      expect(solution.fronteira.falas[p.certa]).toBe(p.festa)
    }
    // Só V26 M1 e V31 (os dois momentos) abrem com a fala própria do protótipo.
    expect(
      todos()
        .filter(({ item }) => cfg(item).fronteira.pedido)
        .map(({ chave }) => chave),
    ).toEqual(['26-1', '31-1', '31-2'])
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
      expect(check(item, { ...jogada, previsao: p.previsao })).toEqual({
        result: 'not_yet',
        feedback: pedidoDe(p),
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: pedidoDe(p),
        marks: ['fronteira', 'previsao-diferente'],
      })
    }
  })

  test('o caso que não testa devolve a fala dele; o certo pede a condição; a errada, o porquê', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      for (const previu of [p.previsao, p.previsao === 0 ? 1 : 0]) {
        const marca = comparacao(previu === p.previsao)
        const jogada = { ...vence(chave), previsao: previu }
        for (const [i, [, fala]] of p.casos.entries()) {
          if (i === p.caso) continue
          const caso = { ...jogada, fronteiraCaso: i }
          expect(check(item, caso)).toEqual({
            result: 'not_yet',
            feedback: fala,
            summary: expect.any(String),
            marks: ['fronteira', `fronteira-caso-${i}`, marca],
          })
          // Tocar num caso decide na hora.
          expect(decides(item, jogada, caso)).toBe(true)
        }
        const achou = { ...jogada, fronteiraCaso: p.caso }
        expect(check(item, achou)).toEqual({
          result: 'not_yet',
          feedback: p.casos[p.caso]?.[1] ?? '',
          summary: expect.any(String),
          marks: ['fronteira', 'fronteira-condicao', marca],
        })
        expect(decides(item, jogada, achou)).toBe(true)
        for (const [i, [, porque]] of p.condicoes.entries()) {
          if (i === p.certa) continue
          const condicao = { ...achou, fronteiraCondicao: i }
          expect(check(item, condicao)).toEqual({
            result: 'not_yet',
            feedback: porque,
            summary: expect.any(String),
            marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, marca],
          })
          expect(decides(item, achou, condicao)).toBe(true)
        }
        const certa = { ...achou, fronteiraCondicao: p.certa }
        expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: p.festa })
        expect(decides(item, achou, certa)).toBe(true)
        expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      }
    }
  })

  test('os erros do brinquedo da SPEC devolvem os porquês (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala, realce] of erros) {
        // Antes da previsão, o que falta é a previsão.
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks).toContain('lacuna')
        if (realce) expect(avaliado.marks).toContain(realce)
        expect(avaliado.marks).not.toContain('fronteira')
      }
    }
  })

  test('a previsão, o caso e a condição fora das opções não entram; revisão e porquê também não', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      const invalida = (patch: Patch) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: opcoes })
      invalida({ fronteiraCaso: 3 })
      invalida({ fronteiraCondicao: 3 })
      invalida({ revisaoLinha: 0 })
      invalida({ porque: 0 })
    }
  })

  test('V33 e V34 não são do wr3: viraram mecânicas novas do grupo w3', () => {
    expect(WR3_AULAS[33]).toBeUndefined()
    expect(WR3_AULAS[34]).toBeUndefined()
    expect(AULAS_VISIONARIO_BASE[33]?.[0]?.config.mechanic).toBe('aula_vis_separadores')
    expect(AULAS_VISIONARIO_BASE[34]?.[0]?.config.mechanic).toBe('aula_vis_entre_quadrados')
  })
})
