import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import { RR4_AULAS } from '../src/activity-games/explorador/rr4-aulas'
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
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

type Catalogo = Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>
/** Aula do Realizador → o curso e a aula de onde vem o brinquedo, e a mecânica. */
const AULAS: Readonly<
  Record<number, Readonly<{ curso: 'V' | 'A'; base: number; mechanic: string }>>
> = {
  53: { curso: 'V', base: 30, mechanic: 'aula_con_aros' },
  54: { curso: 'V', base: 39, mechanic: 'aula_con_trocas' },
  55: { curso: 'V', base: 40, mechanic: 'aula_con_produtos' },
  56: { curso: 'V', base: 41, mechanic: 'aula_con_divisao' },
  57: { curso: 'A', base: 31, mechanic: 'aula_con_diagonais' },
  58: { curso: 'V', base: 28, mechanic: 'aula_con_mediana' },
  59: { curso: 'V', base: 29, mechanic: 'aula_inv_barras' },
  60: { curso: 'V', base: 42, mechanic: 'aula_inv_magico' },
  61: { curso: 'V', base: 32, mechanic: 'aula_inv_maquina' },
  62: { curso: 'A', base: 23, mechanic: 'aula_arq_raiz' },
  63: { curso: 'V', base: 31, mechanic: 'aula_arq_sistema' },
  64: { curso: 'V', base: 24, mechanic: 'aula_vis_funcional' },
  65: { curso: 'V', base: 25, mechanic: 'aula_vis_reta3d' },
  66: { curso: 'V', base: 26, mechanic: 'aula_inv_piramide' },
  67: { curso: 'V', base: 33, mechanic: 'aula_vis_separadores' },
  68: { curso: 'V', base: 34, mechanic: 'aula_vis_entre_quadrados' },
}
const baseDe = (aula: number, m: number) => {
  const a = AULAS[aula]
  const catalogo: Catalogo = a?.curso === 'A' ? AULAS_ARQUITETO_BASE : AULAS_VISIONARIO_BASE
  const item = catalogo[a?.base ?? 0]?.[m - 1]
  if (!item) throw new Error(`Sem base: ${aula}-${m}`)
  return item
}
/** O passo final que a base tinha e que a situação nova substitui. */
const PASSO_DA_BASE = (aula: number) => (AULAS[aula]?.curso === 'A' ? 'revisao' : 'fronteira')
/** Os momentos em que o protótipo do Realizador trocou a previsão da base. */
const PREVISAO_NOVA = ['61-1', '61-2', '62-1', '62-2']

/**
 * O que o protótipo traz em cada momento (`gen-aulas-rea/rNN.py`): a 1ª fala (`rodada(r).fala`),
 * a dica, o "No vídeo:", a festa (M1 = `MSG.ok`, M2 = `MSG.fim`), o plano, a previsão
 * (`PREVER[r]`) e a situação nova (`SITUACAO[r]`: o contexto, os caminhos com a fala exata de
 * cada um, o caminho que usa a mesma matemática, a pergunta, as razões com o porquê exato de cada
 * uma e a certa).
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
  contexto: string
  metodos: readonly (readonly [string, string])[]
  metodo: number
  pergunta: string
  razoes: readonly (readonly [string, string])[]
  certa: number
}>

const PROTO: Readonly<Record<string, Proto>> = {
  '53-1': {
    prompt: '13 usam A, 11 usam B e 3 usam os dois. Onde ficam os 3? Toque na região.',
    dica: 'Quem usa os dois fica dentro dos dois aros: no meio.',
    rever: 'No vídeo: some e retire a interseção: 13 mais 11 menos 3 é igual a 21.',
    festa: 'Isso! 10 + 3 + 8 = 21. Os 3 do meio contam uma vez só.',
    plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
    prever: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
    opcoes: ['Dá 24', 'Dá menos'],
    previsao: 1,
    contexto:
      'Numa equipe, 9 pessoas falam inglês, 7 falam espanhol e 4 falam as duas línguas. Quantas falam pelo menos uma das duas?',
    metodos: [
      [
        'Somar e tirar quem foi contado duas vezes',
        'É a mesma matemática da aula: 9 + 7 − 4 = 12. Quem fala as duas conta uma vez só.',
      ],
      [
        'Somar os dois grupos: 9 + 7 = 16',
        '16 conta duas vezes as 4 pessoas que falam as duas línguas.',
      ],
      [
        'Perguntar no grupo do trabalho',
        'Faz sentido na vida, mas não responde: a pergunta pede a conta com 9, 7 e 4.',
      ],
    ],
    metodo: 0,
    pergunta: 'O que garante que são 12 pessoas?',
    razoes: [
      [
        'Porque 12 é menor que 16.',
        'Ser menor não basta: 11 também é, e a conta 9 + 7 − 4 dá 12, não 11.',
      ],
      [
        'Porque sempre se tira o menor número dos dados.',
        'Sai quem está nos dois grupos, não o menor. Com 9, 7 e 0 nos dois, são 16.',
      ],
      ['Só inglês 5, as duas 4, só espanhol 3: 5 + 4 + 3 = 12.', ''],
    ],
    certa: 2,
  },
  '53-2': {
    prompt: 'Agora: 15 usam A, 12 usam B e 5 usam os dois. Quantos usam pelo menos um?',
    dica: 'Ponha o 5 no meio. Depois pense em só A e só B.',
    rever: 'No vídeo: o desenho precisa distinguir só A, ambos, só B e nenhum.',
    festa: 'Isso! 10 + 5 + 7 = 22. O meio conta uma vez só.',
    plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
    prever: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 1,
    contexto:
      'Num mutirão de documentos, 30 pessoas tiraram RG, 18 tiraram CPF e 10 tiraram os dois. Quantas pessoas foram atendidas?',
    metodos: [
      [
        'Contar as senhas distribuídas no dia',
        'Faz sentido na vida, mas não responde: as senhas não estão nos dados. Os dados são 30, 18 e 10.',
      ],
      [
        'Somar e tirar uma vez os 10: 30 + 18 − 10',
        'É a mesma matemática da aula: 30 + 18 − 10 = 38. Quem tirou os dois conta uma vez.',
      ],
      [
        'Tirar os 10 duas vezes: 30 + 18 − 10 − 10',
        'Dá 28 e apaga quem tirou os dois documentos: essas 10 pessoas também foram atendidas.',
      ],
    ],
    metodo: 1,
    pergunta: 'Por que dá para confiar em 38?',
    razoes: [
      ['Só RG 20, os dois 10, só CPF 8: 20 + 10 + 8 = 38.', ''],
      [
        'Porque o total passa do maior grupo, 30.',
        'Passar de 30 não basta: 48 também passa, e conta 10 pessoas duas vezes.',
      ],
      [
        'Porque 38 é a soma menos alguma coisa.',
        'Não serve tirar qualquer coisa: só sai quem foi contado duas vezes, os 10.',
      ],
    ],
    certa: 0,
  },
  '54-1': {
    prompt: 'Comece pelas unidades: 6 − 6. Escreva o resultado embaixo da conta.',
    dica: 'Comece pelas unidades. Se em cima tem menos, troque 1 ficha da ordem de cima.',
    rever: 'No vídeo: reagrupe pelas ordens e subtraia. Dá 2250; somando 1756, volta a 4006.',
    festa: 'Isso! 4006 − 1756 = 2250, e 2250 + 1756 volta a 4006.',
    plano: ['Trocar quando falta', 'Tirar por ordem', 'Conferir somando'],
    prever: '4006 − 1756 dá mais ou menos que 2000?',
    opcoes: ['Mais', 'Menos'],
    previsao: 0,
    contexto:
      'Você tinha R$ 2.005 na conta e pagou um aluguel de R$ 1.380. Quanto sobrou? Confira antes de anotar.',
    metodos: [
      [
        'Tirar o menor do maior em cada ordem',
        'Dá 1.385: nas dezenas, 0 − 8 virou 8 − 0. Quando falta, é preciso trocar.',
      ],
      [
        'Olhar o saldo no aplicativo do banco',
        'Faz sentido na vida, mas não responde: a pergunta é fazer e conferir a conta.',
      ],
      [
        'Trocar quando falta e conferir somando',
        'É a mesma matemática da aula: 2.005 − 1.380 = 625, e 625 + 1.380 volta a 2.005.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante que sobraram R$ 625?',
    razoes: [
      [
        'Porque 625 é menor que 1.380.',
        'Ser menor não prova: 525 também é, e 525 + 1.380 = 1.905, não 2.005.',
      ],
      ['625 + 1.380 = 2.005: a soma de volta reconstrói o saldo.', ''],
      [
        'Porque as trocas sempre diminuem o resultado.',
        'A troca não muda o valor: 1 centena vale o mesmo que 10 dezenas.',
      ],
    ],
    certa: 1,
  },
  '54-2': {
    prompt: 'Agora 3005 − 1248, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
    dica: 'Nas unidades, 5 − 8 não dá. Dezenas e centenas estão vazias: comece pelo milhar.',
    rever: 'No vídeo: 10 unidades formam 1 dezena, 10 dezenas 1 centena e 10 centenas 1 milhar.',
    festa: 'Isso! 3005 − 1248 = 1757, e 1757 + 1248 volta a 3005.',
    plano: ['Trocar quando falta', 'Tirar por ordem', 'Conferir somando'],
    prever: '3005 − 1248 vai precisar de troca?',
    opcoes: ['Vai', 'Não vai'],
    previsao: 0,
    contexto: 'Uma obra recebeu 3.000 tijolos e já usou 1.465. Quantos tijolos restam no canteiro?',
    metodos: [
      [
        'Trocar a partir do milhar e conferir somando',
        'É a mesma matemática da aula: 3.000 − 1.465 = 1.535, e 1.535 + 1.465 = 3.000.',
      ],
      [
        'Calcular no olho, pelo tamanho da pilha',
        'Faz sentido na vida, mas não responde: a pilha dá uma ideia, não o número exato.',
      ],
      [
        'Pôr 0 onde não dá para tirar',
        'Dá 2.000 e esquece as trocas: 0 − 5 não é 0. Troque 1 milhar e desça até as unidades.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar em 1.535?',
    razoes: [
      [
        'Porque 1.535 fica perto da metade de 3.000.',
        'Perto não prova: 1.500 também fica, e 1.500 + 1.465 = 2.965, não 3.000.',
      ],
      [
        'Porque sempre se tira o menor algarismo do maior.',
        'Assim 0 − 5 vira 5 − 0 e o resultado erra. Quando falta, troca-se da ordem de cima.',
      ],
      ['1.535 + 1.465 = 3.000: somar o que saiu reconstrói o total.', ''],
    ],
    certa: 2,
  },
  '55-1': {
    prompt: 'O retângulo mede 26 por 15. Corte cada lado em dezenas e unidades.',
    dica: 'Corte cada lado em dezenas e unidades. Depois faça a área de cada parte.',
    rever: 'No vídeo: 26 vezes 14. Os quatro retângulos têm 200, 80, 60 e 24: somam 364.',
    festa: 'Isso! 200 + 100 + 60 + 30 = 390. Então 26 × 15 = 390.',
    plano: ['Cortar os lados', 'Quatro áreas', 'Somar'],
    prever: '26 × 15 passa de 300?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      'Uma laje retangular mede 13 m por 12 m. Quantos metros quadrados de piso é preciso comprar para cobri-la?',
    metodos: [
      [
        'Só dezena com dezena e unidade com unidade',
        '10 × 10 + 3 × 2 = 106 esquece 2 partes: 10 × 2 e 3 × 10. São 4 áreas.',
      ],
      [
        'Cortar em 4 partes e somar as áreas',
        'É a mesma matemática da aula: 100 + 20 + 30 + 6 = 156 m² de piso.',
      ],
      [
        'Pedir o que o vendedor sugerir',
        'Faz sentido na vida, mas não responde: a pergunta é a área, com 13 e 12.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante que são 156 m²?',
    razoes: [
      ['Cada parte da laje entra uma vez: 100 + 20 + 30 + 6 cobre tudo.', ''],
      [
        'Porque 156 passa de 13 + 12.',
        'Passar não prova: 106 também passa de 25, e faltam 2 partes da laje.',
      ],
      [
        'Porque basta multiplicar dezena com dezena.',
        '10 × 10 = 100 cobre só um pedaço: a laje 13 × 12 tem mais 3 partes.',
      ],
    ],
    certa: 0,
  },
  '55-2': {
    prompt: 'Agora 34 por 12, sem nenhuma área pronta. Corte os lados.',
    dica: 'Corte cada lado em dezenas e unidades. Faça as 4 áreas e some todas.',
    rever: 'No vídeo: divida os dois lados em dezenas e unidades e some as quatro áreas.',
    festa: 'Isso! 300 + 40 + 60 + 8 = 408. Então 34 × 12 = 408.',
    plano: ['Cortar os lados', 'Quatro áreas', 'Somar'],
    prever: '34 × 12 passa de 400?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto: 'Uma TV vai ser paga em 12 parcelas de R$ 45. Qual é o total pago?',
    metodos: [
      [
        'Arredondar para R$ 50 e ver no que dá',
        'Faz sentido na vida, mas não responde: 50 × 12 = 600 é estimativa, não o total.',
      ],
      ['45 × 1 + 45 × 2 = 135', 'O 1 do 12 vale 10: a linha é 45 × 10 = 450, não 45.'],
      [
        'Decompor 12 em 10 + 2: 45 × 10 + 45 × 2',
        'É a mesma matemática da aula: 450 + 90 = 540. O total é R$ 540.',
      ],
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar em R$ 540?',
    razoes: [
      [
        'Porque 540 termina em 0, como 450.',
        'Terminar em 0 não prova: 530 também termina, e 530 não é 45 × 12.',
      ],
      ['12 parcelas são 10 + 2: 450 + 90 conta cada parcela uma vez.', ''],
      [
        'Porque 540 fica perto de 50 × 12 = 600.',
        'Perto não basta: 560 também fica. A estimativa só confere a ordem de grandeza.',
      ],
    ],
    certa: 1,
  },
  '56-1': {
    prompt: 'Qual é o resto de 1125 dividido por 7? Tire grupos de 7 do estoque.',
    dica: 'Comece pelos grupos grandes. Quando não couber, passe para os menores.',
    rever: 'No vídeo: 1125 é igual a 7 vezes 160 mais 5.',
    festa: 'Isso! 1125 = 7 × 160 + 5. Sobram 5: o resto é 5.',
    plano: ['Grupos grandes', 'Grupos menores', 'O que sobra'],
    prever: '1125 ÷ 7: dá mais de 100 grupos?',
    opcoes: ['Mais de 100', 'Menos de 100'],
    previsao: 0,
    contexto:
      'Um evento tem 230 convidados, e cada mesa tem 8 lugares. Quantas mesas é preciso montar para todos sentarem?',
    metodos: [
      [
        'Só o quociente: 28 mesas',
        '8 × 28 = 224: sobram 6 convidados sem lugar. O resto também precisa de mesa.',
      ],
      [
        'Montar mesas até o salão encher',
        'Faz sentido na festa, mas não responde: a pergunta é quantas mesas os 230 pedem.',
      ],
      [
        'Grupos de 8, e decidir o que fazer com o resto',
        'É a mesma matemática da aula: 230 = 8 × 28 + 6. Os 6 de fora pedem mais uma: 29 mesas.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante que são 29 mesas?',
    razoes: [
      [
        'Sempre se arredonda a divisão para cima.',
        'Nem sempre: com R$ 230 e vales de R$ 8, só dá para comprar 28. O contexto decide.',
      ],
      ['230 = 8 × 28 + 6: as 28 mesas lotam, e os 6 que sobram pedem mais uma.', ''],
      [
        'O resto 6 é maior que a metade de 8.',
        'Com resto 1, essa pessoa também precisaria de mesa. Não é o tamanho do resto.',
      ],
    ],
    certa: 1,
  },
  '56-2': {
    prompt: 'Agora 950 dividido por 6. Tire os grupos e digite só o resto.',
    dica: 'Tire 100 grupos de 6, depois grupos de 10, depois de 1. O que sobra?',
    rever: 'No vídeo: cem grupos de 7 usam 700 e deixam 534. Depois, grupos menores.',
    festa: 'Isso! 950 = 6 × 158 + 2. O resto é 2.',
    plano: ['Grupos grandes', 'Grupos menores', 'O que sobra'],
    prever: '950 ÷ 6: o resto pode ser 6?',
    opcoes: ['Pode', 'Não pode'],
    previsao: 1,
    contexto:
      'Um turno de 500 minutos é dividido em blocos de 45 minutos de trabalho. Quantos minutos sobram depois dos blocos completos?',
    metodos: [
      [
        'Tirar blocos de 45 e ver o que sobra',
        'É a mesma matemática da aula: 500 = 45 × 11 + 5. Sobram 5 minutos.',
      ],
      [
        'Ler o resto na vírgula: 11,1 → 1 minuto',
        '500 ÷ 45 = 11,1…: a parte depois da vírgula não é o resto em minutos.',
      ],
      [
        'Deixar um intervalo maior no fim',
        'Faz sentido na escala, mas não responde: a pergunta é quantos minutos sobram.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar nos 5 minutos?',
    razoes: [
      [
        'O resto é o último algarismo de 500.',
        'O último algarismo de 500 é 0, e sobram 5. O resto vem da divisão, não do número.',
      ],
      [
        'Num turno longo, o resto pode passar de 45.',
        'Se sobrassem 45 ou mais, caberia mais um bloco. O resto é sempre menor que 45.',
      ],
      ['45 × 11 + 5 = 500 reconstrói o turno, e 5 é menor que 45.', ''],
    ],
    certa: 2,
  },
  '57-1': {
    prompt:
      'Qual é a soma dos ângulos de um polígono de 9 lados? Do canto amarelo, trace as diagonais.',
    dica: 'Do canto amarelo, toque nos cantos que não são vizinhos.',
    rever: 'No vídeo: são 7 triângulos de 180°: 1260°.',
    festa: 'Isso! 7 triângulos de 180°: 7 × 180 = 1260°.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    prever: 'De um canto do polígono de 9 lados saem quantos triângulos?',
    opcoes: ['9', '7', '6'],
    previsao: 1,
    contexto:
      'Um mestre de obras confere a planta de um quiosque de 8 lados. Quanto devem somar os 8 cantos internos?',
    metodos: [
      [
        'Um triângulo por lado: 8 × 180°',
        '8 × 180 = 1440 conta um triângulo por lado. De um canto, saem 2 triângulos a menos.',
      ],
      [
        '8 − 2 = 6 triângulos: 6 × 180°',
        'É a mesma matemática da aula: de um canto saem 6 triângulos. 6 × 180 = 1080°.',
      ],
      [
        'Medir cada canto no papel e somar',
        'Faz sentido na obra, mas a medida no papel tem erro: a conta diz quanto a soma tem que dar.',
      ],
    ],
    metodo: 1,
    pergunta: 'Por que a soma tem que dar 1080°?',
    razoes: [
      [
        'Cada canto de um quiosque mede 135°.',
        'Só se os 8 cantos forem iguais. A soma 1080° vale para qualquer quiosque convexo de 8 lados.',
      ],
      [
        'Cada lado a mais soma 90° ao polígono.',
        'Do quadrado (360°) ao pentágono (540°), um lado a mais somou 180°, não 90°.',
      ],
      ['De um canto, as diagonais cortam o quiosque em 6 triângulos de 180°.', ''],
    ],
    certa: 2,
  },
  '57-2': {
    prompt:
      'Agora um polígono de 7 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
    dica: 'Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.',
    rever: 'No vídeo: um polígono de 9 lados vira 7 triângulos de 180°.',
    festa: 'Isso! 5 triângulos de 180°: 900°.',
    plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
    prever: 'Com 7 lados, a soma é menor que 1260?',
    opcoes: ['Menor', 'Igual', 'Maior'],
    previsao: 0,
    contexto:
      'Num mosaico, os cantos internos de uma peça somam 900°. Quantos lados tem essa peça?',
    metodos: [
      [
        '900 ÷ 180 = 5 lados',
        '900 ÷ 180 = 5 conta os triângulos. A peça tem 2 lados a mais que triângulos.',
      ],
      [
        'Olhar uma peça parecida e contar',
        'Faz sentido na oficina, mas não responde: a pergunta é o que a soma 900° garante.',
      ],
      [
        '900 ÷ 180 = 5 triângulos; lados: 5 + 2',
        'É a mesma matemática da aula: 5 triângulos saem de um polígono de 7 lados.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante que são 7 lados?',
    razoes: [
      ['Com n lados saem n − 2 triângulos: 7 − 2 = 5, e 5 × 180 = 900.', ''],
      [
        'Cada lado soma 180° ao polígono.',
        'Então 7 lados dariam 1260°. São os triângulos que valem 180°, e há 2 a menos que lados.',
      ],
      [
        'Peças de mosaico costumam ter 7 lados.',
        'Muitas têm 4 ou 6 lados: 6 lados somariam 720°. É a soma 900° que garante 7.',
      ],
    ],
    certa: 0,
  },
  '58-1': {
    prompt: 'As medidas são 13, 6 e 8. Ponha as barras em ordem: a menor à esquerda.',
    dica: 'A menor vai à esquerda e a maior à direita.',
    rever: 'No vídeo: as medidas são 6, 8 e 13. Em ordem, a mediana é a do meio: 8.',
    festa: 'Isso! Em ordem, 6, 8, 13. A mediana é 8, a do meio.',
    plano: ['Pôr em ordem', 'Achar a do meio'],
    prever: 'A mediana vai ser um dos três números?',
    opcoes: ['Sim, um deles', 'Outro número'],
    previsao: 0,
    contexto:
      'Em 5 dias, você gastou de ônibus R$ 12, R$ 9, R$ 4, R$ 30 e R$ 7. Qual é o gasto mediano por dia?',
    metodos: [
      [
        'O do meio da lista, como veio: R$ 4',
        'R$ 4 está no meio só na ordem dos dias. Antes, ponha os valores em ordem.',
      ],
      [
        'Usar o que costuma gastar por dia',
        'Faz sentido na vida, mas não responde: a pergunta é a mediana destes 5 dias.',
      ],
      [
        'Pôr em ordem e pegar o do meio',
        'É a mesma matemática da aula: 4, 7, 9, 12, 30. O do meio é R$ 9.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante que a mediana é R$ 9?',
    razoes: [
      ['Em ordem, há 2 valores abaixo de 9 e 2 acima: 9 é o central.', ''],
      [
        'R$ 9 é a média dos 5 dias.',
        'A média é 62 ÷ 5 = 12,40. A mediana é o valor do meio, em ordem.',
      ],
      [
        'O 9 é o valor que mais se repete.',
        'Nenhum valor se repete aqui; isso seria a moda. A mediana vem da ordem.',
      ],
    ],
    certa: 0,
  },
  '58-2': {
    prompt: 'A fila 6, 8, 13 já está em ordem. Toque em "O 13 virou 31" e veja a barra mudar.',
    dica: 'Olhe a barra do meio. Para a média, some as três e reparta em 3.',
    rever: 'No vídeo: um valor extremo costuma mudar mais a média que a mediana.',
    festa: 'A mediana ficou 8. A média foi de 9 para 15.',
    plano: ['Mudar uma medida', 'A mediana', 'A média'],
    prever: 'Se o 13 virar 31, o que muda mais?',
    opcoes: ['A mediana', 'A média'],
    previsao: 1,
    contexto:
      'Numa loja, os 5 salários são R$ 2000, 2100, 2200, 2300 e 11400 (o do dono). Qual medida mostra melhor o salário típico?',
    metodos: [
      [
        'A mediana: R$ 2200',
        'É a mesma matemática da aula: em ordem, o do meio é 2200. O salário alto quase não mexe nela.',
      ],
      [
        'A média: R$ 4000',
        '20000 ÷ 5 = 4000: o salário do dono puxa a média. Ninguém da equipe ganha isso.',
      ],
      [
        'Perguntar a um funcionário quanto ganha',
        'Faz sentido na vida, mas não responde: um só salário não resume os 5.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que a mediana serve melhor aqui?',
    razoes: [
      [
        'A mediana é sempre maior que a média.',
        'Aqui é menor: 2200 contra 4000. Sem o salário alto, as duas ficam perto.',
      ],
      [
        'A média dá número quebrado.',
        'A média deu 4000, redondo. O problema é o valor extremo, não a conta.',
      ],
      ['Um valor extremo puxa a média, mas o do meio continua no meio: 2200.', ''],
    ],
    certa: 2,
  },
  '59-1': {
    prompt:
      'Juntos são 11; o maior tem o pedaço 1 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
    dica: 'Tire o pedaço da diferença. As duas barras que sobram são iguais.',
    rever: 'No vídeo: somando as equações, duas vezes o maior é 12; o maior é 6.',
    festa: 'Isso! O maior é 6: 6 + 5 = 11 e 6 − 5 = 1.',
    plano: ['Tirar a diferença', 'Repartir', 'Achar o maior'],
    prever: 'Soma 11, diferença 1: os dois números são quase iguais?',
    opcoes: ['Quase iguais', 'Bem diferentes'],
    previsao: 0,
    contexto:
      'Duas caixas de uma mudança pesam juntas 11 kg, e uma tem 1 kg a mais que a outra. Quanto pesa a mais pesada?',
    metodos: [
      [
        'Dividir 11 por 2: 5,5 kg',
        '5,5 e 5,5 têm diferença 0, não 1. Falta usar a segunda condição.',
      ],
      [
        'Levantar as duas e sentir o peso',
        'Faz sentido na vida, mas não responde: a pergunta pede o peso exato.',
      ],
      [
        'Tirar 1, dividir por 2 e devolver o 1',
        'É a mesma matemática da aula: 11 − 1 = 10, metade 5, mais 1: 6 kg.',
      ],
    ],
    metodo: 2,
    pergunta: 'Como saber que 6 kg está certo?',
    razoes: [
      ['Voltando ao enunciado: 6 + 5 = 11 e 6 − 5 = 1. As duas condições batem.', ''],
      [
        'Porque a mais pesada é sempre a metade mais um pouco.',
        'Isso não dá o valor: 7 kg também é, e 7 e 4 têm diferença 3, não 1.',
      ],
      [
        'Porque 6 é um número inteiro.',
        'Ser inteiro não prova: 8 e 3 também somam 11, mas a diferença é 5.',
      ],
    ],
    certa: 0,
  },
  '59-2': {
    prompt: 'Agora somam 14 e a diferença é 4. Tire o pedaço e descubra o maior.',
    dica: 'Tire o pedaço, reparta o resto e junte o pedaço ao maior.',
    rever: 'No vídeo: tire a diferença, reparta e devolva o pedaço ao maior.',
    festa: 'O maior é 9: 9 + 5 = 14 e 9 − 5 = 4.',
    plano: ['Tirar a diferença', 'Achar o maior'],
    prever: 'Soma 14, diferença 4. O maior passa de 7?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      'Uma corrida de 14 km foi feita em duas etapas, e a primeira teve 4 km a mais que a segunda. Quantos km teve a primeira?',
    metodos: [
      [
        'Tirar 4, dividir por 2 e somar 4',
        'É a mesma matemática da aula: 14 − 4 = 10, metade 5, mais 4: 9 km.',
      ],
      [
        'Dividir 14 por 2: 7 km',
        '7 e 7 têm diferença 0, não 4. Metade da soma só serve sem diferença.',
      ],
      [
        'Olhar o relógio de corrida',
        'Faz sentido na vida, mas não responde: a pergunta pede os km da primeira etapa.',
      ],
    ],
    metodo: 0,
    pergunta: 'O que garante os 9 km?',
    razoes: [
      [
        'Porque 9 é mais que a metade de 14.',
        '8 também é, e 8 e 6 têm diferença 2, não 4. Só conferir as condições garante.',
      ],
      ['Conferindo: 9 + 5 = 14 e 9 − 5 = 4. Soma e diferença batem.', ''],
      [
        'Porque 14 é par, então a conta sempre fecha.',
        'Ser par não basta: soma 14 e diferença 3 dariam 8,5 e 5,5.',
      ],
    ],
    certa: 1,
  },
  '60-1': {
    prompt: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 1 a 9.',
    dica: 'Siga o plano: some todos, reparta em 3 e complete a grade.',
    rever: 'No vídeo: a soma de todos é 45; as três linhas têm a mesma soma: 45 ÷ 3 = 15.',
    festa: 'Isso! Todas as linhas, colunas e diagonais somam 15.',
    plano: ['Somar todos', 'Repartir em 3', 'Completar'],
    prever: 'De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 0,
    contexto:
      '9 volumes de 1 a 9 kg, um de cada peso, vão em 3 viagens com o mesmo peso. Quantos kg leva cada viagem?',
    metodos: [
      [
        'Somar 1 a 9 = 45 e dividir por 3',
        'É a mesma matemática da aula: 45 ÷ 3 = 15 kg em cada viagem.',
      ],
      [
        'Dividir 9 por 3: 3 kg em cada',
        '9 ÷ 3 reparte a quantidade de volumes, não o peso. O peso todo é 1 + 2 + … + 9.',
      ],
      [
        'Encher cada viagem até onde couber',
        'Faz sentido na vida, mas não responde: a pergunta é o peso igual de cada viagem.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que 45 ÷ 3 dá o peso certo?',
    razoes: [
      [
        'Porque cada viagem leva 3 volumes de 5 kg.',
        'Não há volumes de 5 kg repetidos: são 1, 2, …, 9 kg, um de cada.',
      ],
      [
        'Porque o volume mais pesado tem 9 kg.',
        'O 9 não decide: com volumes de 2 a 10 kg, cada viagem leva 18, não 10.',
      ],
      ['As 3 viagens levam juntas os 45 kg, em partes iguais: 3 × 15 = 45.', ''],
    ],
    certa: 2,
  },
  '60-2': {
    prompt: 'Agora os números vão de 2 a 10. Quanto soma cada linha? Use o teclado.',
    dica: 'Some de 2 até 10 e reparta em 3. Depois comece por uma linha com uma casa só vazia.',
    rever: 'No vídeo: some todos os números e reparta pelas 3 linhas.',
    festa: 'Isso! Com 2 a 10, cada linha, coluna e diagonal soma 18.',
    plano: ['Achar a soma', 'Completar'],
    prever: 'Com 2 a 10, cada número cresceu 1. A soma de cada linha cresce quanto?',
    opcoes: ['1', '3', '9'],
    previsao: 1,
    contexto:
      '9 tarefas de 2 a 10 minutos, uma de cada duração, vão ser divididas igualmente entre 3 turnos. Quantos minutos cada turno pega?',
    metodos: [
      [
        'Usar 15, como no caso de 1 a 9',
        '15 vinha do total 45. De 2 a 10 o total muda: some de novo.',
      ],
      [
        'Dar as tarefas longas a quem é rápido',
        'Faz sentido na vida, mas não responde: a pergunta é o tempo igual de cada turno.',
      ],
      [
        'Somar 2 a 10 = 54 e dividir por 3',
        'É a mesma matemática da aula: 54 ÷ 3 = 18 minutos por turno.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante os 18 minutos?',
    razoes: [
      ['Os 3 turnos dividem o total, 54 min, em partes iguais: 3 × 18 = 54.', ''],
      [
        'Cada tarefa cresceu 1 minuto, então o turno também.',
        'Cada turno tem 3 tarefas: cresce 3, de 15 para 18. Crescer 1 daria 16.',
      ],
      ['Porque 10 + 8 = 18.', 'Bate por acaso: o 8 não vem dos dados. Os 18 vêm de 54 ÷ 3.'],
    ],
    certa: 0,
  },
  '61-1': {
    prompt: 'A máquina dobra e depois soma 5. Saiu 17. Qual era a entrada? Desfaça um passo.',
    dica: 'Qual foi o último passo da máquina? Comece por ele.',
    rever: 'No vídeo: a máquina dobra e soma 5; saiu 17. Desfaça ao contrário: (17 − 5) ÷ 2 = 6.',
    festa: 'Isso! (17 − 5) ÷ 2 = 6, e 6 × 2 + 5 = 17. A entrada era 6.',
    plano: ['Desfazer o último', 'Desfazer o primeiro', 'Conferir'],
    prever: 'A máquina dobra e soma 5. Saiu 17. A entrada passa de 10?',
    opcoes: ['Passa de 10', 'Não passa'],
    previsao: 1,
    contexto:
      'Uma loja somou R$ 10 de frete ao preço e depois deu 20% de desconto no total. Você pagou R$ 80. Qual era o preço?',
    metodos: [
      [
        'Tirar o frete primeiro: 80 − 10 = 70',
        'Isso desfaz na mesma ordem. O desconto veio por último: desfaça ele primeiro.',
      ],
      [
        'Desfazer do último ao primeiro: ÷ 0,8 e − 10',
        'É a mesma ideia da aula: 80 ÷ 0,8 = 100, depois 100 − 10 = 90. O preço era R$ 90.',
      ],
      [
        'Procurar o preço na nota',
        'Faz sentido na vida, mas não responde: a pergunta é desfazer as contas da loja.',
      ],
    ],
    metodo: 1,
    pergunta: 'Como saber que R$ 90 está certo?',
    razoes: [
      ['Refazendo para a frente: 90 + 10 = 100, e 80% de 100 = 80.', ''],
      [
        'Frete e desconto se cancelam, então tanto faz a ordem.',
        'Não se cancelam: na outra ordem dá 70 ÷ 0,8 = 87,50, e não 90.',
      ],
      [
        '90 é um preço comum de loja.',
        'Preço comum não confere nada: o que confere é refazer as contas e chegar a 80.',
      ],
    ],
    certa: 0,
  },
  '61-2': {
    prompt: 'Nova máquina: + 3 e depois × 3. Saiu 33. Desfaça os passos e ache a entrada.',
    dica: 'A máquina terminou com × 3. Desfaça esse primeiro.',
    rever: 'No vídeo: desfaça na ordem inversa, do último passo para o primeiro.',
    festa: 'Isso! 33 ÷ 3 = 11 e 11 − 3 = 8. A entrada era 8.',
    plano: ['Desfazer o último', 'Desfazer o primeiro', 'A entrada'],
    prever: 'Agora a soma vem antes: + 3 e depois × 3. Ainda se desfaz do último para o primeiro?',
    opcoes: ['Sim, do último', 'Não: agora do primeiro'],
    previsao: 0,
    contexto:
      'Você tem 30 m de cabo azul e 18 m de vermelho e quer cortar pedaços iguais, do maior tamanho possível, sem sobra. Qual o tamanho?',
    metodos: [
      [
        'Trocar o par pelo menor e o resto, até dar 0',
        'É a mesma ideia da aula: 30 e 18 → 18 e 12 → 12 e 6 → 6 e 0. Pedaços de 6 m.',
      ],
      [
        'Fazer 30 − 18 = 12 m',
        '12 m não divide os 18 m: sobram 6. Esse é só o 1º passo; falta seguir até a parada.',
      ],
      [
        'Cortar de 1 em 1 metro, por garantia',
        'Faz sentido na vida, mas não responde: a pergunta pede o maior pedaço sem sobra.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que o procedimento para no 6?',
    razoes: [
      [
        '6 é o menor número do par.',
        'Menor não basta: no par 18 e 12, o 12 era o menor e ainda deixava resto.',
      ],
      [
        '6 é o primeiro número par que aparece.',
        '18 e 12 também são pares. O que para é o resto 0: 12 ÷ 6 sai exato.',
      ],
      ['O resto deu 0: 6 divide 12, e cada troca guarda os divisores comuns.', ''],
    ],
    certa: 2,
  },
  '62-1': {
    prompt: 'Monte um quadrado de 144 quadradinhos: toque em + borda, ou arraste o canto.',
    dica: 'A raiz de 144 é o lado do quadrado com 144 quadradinhos.',
    rever: 'No vídeo: 12 ao quadrado é 144; a raiz principal é não negativa.',
    festa: 'Isso! 12 × 12 = 144, e 12 não é negativo: √144 = 12.',
    plano: ['Montar 144', 'Ler o lado', 'Raiz principal'],
    prever: 'Um quadrado com 144 quadradinhos. O lado vai ficar entre 10 e 15?',
    opcoes: ['Entre 10 e 15', 'Acima de 15'],
    previsao: 0,
    contexto: 'Uma horta quadrada tem 81 m². Quantos metros de cerca vão em cada lado dela?',
    metodos: [
      [
        'Dividir a área por 2: 81 ÷ 2',
        '81 ÷ 2 = 40,5 é a metade, não o lado: 40,5 × 40,5 passa de 1.600.',
      ],
      [
        'Achar o número que vezes ele mesmo dá 81',
        'É a mesma matemática da aula: 9 × 9 = 81. Cada lado tem 9 m.',
      ],
      [
        'Medir o terreno com a trena',
        'Faz sentido na vida, mas não responde: com a área dada, a conta acha o lado.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante os 9 m?',
    razoes: [
      ['9 × 9 = 81, e um lado não é negativo: a raiz principal é 9.', ''],
      [
        '81 termina em 1, e toda raiz assim termina em 9.',
        'Regra inventada: 121 também termina em 1, e a raiz dele é 11.',
      ],
      [
        '−9 × −9 também dá 81, então tanto faz.',
        'Dá 81, mas um lado não mede −9 m: a raiz principal é a não negativa.',
      ],
    ],
    certa: 0,
  },
  '62-2': {
    prompt: 'Agora 196 quadradinhos. Monte o quadrado e leia o lado.',
    dica: 'Cresça o quadrado até 196 e conte o lado.',
    rever: 'No vídeo: a raiz é o lado do quadrado. Confira lado × lado.',
    festa: '√196 = 14: 14 × 14 = 196, exato.',
    plano: ['Montar 196', 'Ler o lado'],
    prever: 'De 144 para 196 quadradinhos. O lado ganha quantas fileiras?',
    opcoes: ['1', '2', '52'],
    previsao: 1,
    contexto:
      'Uma tela mede 48 cm por 36 cm. A diagonal é √(48² + 36²) = √3600. Quantos centímetros tem a diagonal?',
    metodos: [
      [
        'Achar o número que vezes ele mesmo dá 3600',
        'É a mesma matemática da aula: 60 × 60 = 3600. A diagonal tem 60 cm.',
      ],
      [
        'Tirar a raiz de cada parte: 48 + 36 = 84',
        'A raiz não se distribui na soma: 84 × 84 = 7056, e não 3600.',
      ],
      [
        'Confiar no tamanho escrito na caixa',
        'Faz sentido na vida, mas não responde: a conta dá a medida exata.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar nos 60 cm?',
    razoes: [
      [
        'A raiz de uma soma é a soma das raízes.',
        'Regra inventada: √(9 + 16) = √25 = 5, e não 3 + 4 = 7.',
      ],
      [
        '3600 fica entre 50 × 50 e 70 × 70, e 60 é o meio.',
        'Estar no meio não prova: 65 também está entre eles, e 65 × 65 = 4225.',
      ],
      ['60 × 60 = 3600 exato, e uma medida não é negativa.', ''],
    ],
    certa: 2,
  },
  '63-1': {
    prompt:
      '2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª.',
    dica: 'Leve a 2ª barra até a 1ª: a parte igual some e sobra 1 inteiro.',
    rever: 'No vídeo: subtraia as duas relações: resta um ingresso inteiro, de valor 11.',
    festa: 'Isso! Inteiro 11, reduzido 6: 22 + 6 = 28 e 11 + 6 = 17.',
    plano: ['Tirar a 2ª da 1ª', 'Achar o inteiro', 'Achar o reduzido'],
    prever: 'Tirando a 2ª barra da 1ª, o que sobra?',
    opcoes: ['1 inteiro', '1 reduzido', 'Nada'],
    previsao: 0,
    contexto:
      'Uma corrida de app cobra uma taxa fixa mais um valor por km. 8 km saíram por R$ 26 e 5 km, por R$ 17. Quanto custa cada km?',
    metodos: [
      [
        'Dividir 26 por 8',
        '26 ÷ 8 = 3,25 põe a taxa dentro do km. Com 17 ÷ 5 daria 3,40: não bate.',
      ],
      [
        'Tirar uma corrida da outra',
        'É a mesma matemática da aula: a taxa some, e 3 km custam 26 − 17 = 9. Cada km, R$ 3.',
      ],
      [
        'Ver no app quanto costuma dar',
        'Faz sentido na vida, mas não responde: a pergunta é o preço de 1 km nestas corridas.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante que o km custa R$ 3?',
    razoes: [
      [
        'Porque R$ 3 é um preço comum de km.',
        'Costume não prova: com 8 km a R$ 26 e 5 km a R$ 17, quem decide é a conta.',
      ],
      [
        'Porque 26 dividido por 8 dá perto de 3.',
        '26 ÷ 8 = 3,25 e 17 ÷ 5 = 3,40: dividir mistura a taxa. Ficar perto foi acaso.',
      ],
      ['A taxa igual some na diferença: 3 km = R$ 9. E a taxa dá R$ 2 nas duas.', ''],
    ],
    certa: 2,
  },
  '63-2': {
    prompt: 'Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços.',
    dica: 'Tire a 2ª da 1ª: o que sobra é 1 inteiro.',
    rever: 'No vídeo: confira o mesmo par de valores nas duas condições.',
    festa: 'Inteiro 13, reduzido 8: 26 + 8 = 34 e 13 + 8 = 21.',
    plano: ['Tirar a 2ª da 1ª', 'Inteiro e reduzido'],
    prever: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
    opcoes: ['Ainda dá', 'Não dá mais'],
    previsao: 0,
    contexto:
      'As contas de luz e de água somam R$ 250, e a de luz é R$ 70 mais cara que a de água. Quanto é a conta de luz?',
    metodos: [
      [
        'Usar o valor do mês passado',
        'Faz sentido na vida, mas não responde: as contas deste mês têm outros valores.',
      ],
      [
        'Dividir 250 por 2: R$ 125 cada',
        '125 e 125 não têm R$ 70 de diferença: a 2ª condição falha.',
      ],
      [
        'Juntar as duas condições',
        'É a mesma matemática da aula: luz + água = 250 e luz − água = 70 dão 2 × luz = 320. Luz: R$ 160.',
      ],
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar na resposta?',
    razoes: [
      [
        'Porque a luz costuma ser a conta mais cara.',
        'Ser a mais cara não fixa o valor: 140 e 110 também, e a diferença é 30, não 70.',
      ],
      ['160 + 90 = 250 e 160 − 90 = 70: o par vale nas duas condições.', ''],
      [
        'Porque 160 é um número redondo.',
        '150 também é redondo e falha: 150 + 100 = 250, mas 150 − 100 = 50, não 70.',
      ],
    ],
    certa: 1,
  },
  '64-1': {
    prompt: 'f(x + y) = f(x) + f(y) e f(1) = 6. Escolha x e y para revelar f(5).',
    dica: 'Use entradas que a tabela já tem. Com x = 1 e y = 1, sai f(2).',
    rever: 'No vídeo: f(1) = 6. Somar 1 a si mesmo 5 vezes dá f(5) = 5 · f(1) = 30.',
    festa: 'Isso! f(5) = 30: cada escolha somou saídas que a tabela já tinha.',
    plano: ['Escolher x e y', 'Registrar o novo', 'Chegar a f(5)'],
    prever: 'f(1) = 6. Quanto você acha que vale f(5)?',
    opcoes: ['6 + 5 = 11', '5 × 6 = 30', 'Não dá para saber'],
    previsao: 1,
    contexto:
      'Numa gráfica, a tinta de 2 pedidos juntos é a soma da tinta de cada um. 3 caixas de folhetos gastam 12 ml. Quanto gastam 5 caixas?',
    metodos: [
      [
        'Somar 2 ao 12: são 2 caixas a mais',
        '12 + 2 = 14 soma caixas com mililitros. 2 caixas gastam 2 × 4 = 8 ml, não 2.',
      ],
      [
        'Achar 1 caixa e juntar 5 vezes',
        'É a mesma matemática da aula: 3 caixas = 12 ml, então 1 caixa = 4 ml. 5 caixas = 20 ml.',
      ],
      [
        'Comprar um cartucho a mais, por garantia',
        'Faz sentido na vida, mas não responde: a pergunta é quanto 5 caixas gastam.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante os 20 ml?',
    razoes: [
      ['Juntar pedidos soma a tinta: 5 caixas são 1 + 1 + 1 + 1 + 1, de 4 ml cada.', ''],
      [
        'Porque mais caixas sempre gastam mais tinta.',
        'Gastar mais não diz quanto: 14 ml também é mais que 12, e está errado.',
      ],
      [
        'Porque toda gráfica gasta 4 ml por caixa.',
        'Os 4 ml saíram destes dados: 12 ÷ 3. Com outro folheto, o gasto por caixa muda.',
      ],
    ],
    certa: 0,
  },
  '64-2': {
    prompt: 'Agora f(1) = 7. Escolha x e y até revelar f(4).',
    dica: 'Some saídas que você já conhece até chegar a f(4).',
    rever: 'No vídeo: f(5) = 5 · f(1). Aqui f(1) = 7 e o alvo é f(4).',
    festa: 'f(4) = 28: as escolhas certas revelaram a regra, 4 × 7.',
    plano: ['Escolher x e y', 'Chegar a f(4)'],
    prever: 'Agora f(1) vira 7 e o alvo é f(4). Como fica f(4)?',
    opcoes: ['4 × 7 = 28', '7 + 4 = 11', '4 × 6 = 24'],
    previsao: 0,
    contexto:
      'Um estacionamento cobra R$ 5 de entrada mais R$ 3 por hora. 2 horas custam R$ 11. Quanto custam 4 horas?',
    metodos: [
      [
        'Dobrar: 2 × R$ 11 = R$ 22',
        'Dobrar cobra a entrada 2 vezes: 22 = 5 + 5 + 12. A entrada é uma só.',
      ],
      [
        'Pagar e ver no comprovante',
        'Faz sentido na vida, mas não responde: a pergunta é quanto vai custar antes de pagar.',
      ],
      [
        'Separar a entrada e somar só as horas',
        'É a mesma matemática da aula: só as horas somam, 4 × 3 = 12. Com a entrada, R$ 17.',
      ],
    ],
    metodo: 2,
    pergunta: 'Por que R$ 17, e não R$ 22?',
    razoes: [
      [
        'Porque estacionamento sempre dá desconto.',
        'Não é desconto: 1 hora custa 5 + 3 = R$ 8, mais que a metade de 11.',
      ],
      ['Só a parte por hora soma: 4 h = 2 h + 2 h. A entrada é paga uma vez.', ''],
      [
        'Porque 17 é ímpar, como 11.',
        '3 horas custam 5 + 9 = R$ 14, que é par: ser ímpar ou par não decide.',
      ],
    ],
    certa: 1,
  },
  '65-1': {
    prompt: 'P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 36? Substitua primeiro.',
    dica: 'Troque x, y e z da equação do plano por t, 2t e 3t.',
    rever: 'No vídeo: t + 2t + 3t = 36, então t = 6.',
    festa: 'Isso! t = 6: P = (6, 12, 18) e 6 + 12 + 18 = 36.',
    plano: ['Substituir', 'Achar t', 'Conferir no desenho'],
    prever: 'O t que leva P ao plano x + y + z = 36 é:',
    opcoes: ['t = 36', 'Menor que 36', 'Maior que 36'],
    previsao: 1,
    contexto:
      'Numa vaquinha, 3 colegas depositam por semana R$ 10, R$ 20 e R$ 30. Em quantas semanas o total chega a R$ 360?',
    metodos: [
      [
        'Dividir 360 por 30, o maior depósito',
        '360 ÷ 30 = 12 olha um depósito só. Os três entram juntos: R$ 60 por semana.',
      ],
      [
        'Esperar e ir olhando o saldo',
        'Faz sentido na vida, mas não responde: a pergunta é quantas semanas, antes de começar.',
      ],
      [
        'Escrever o total da semana t e igualar a 360',
        'É a mesma matemática da aula: 10t + 20t + 30t = 60t = 360. São 6 semanas.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante as 6 semanas?',
    razoes: [
      ['Em 6 semanas: 60 + 120 + 180 = 360. A conta fecha.', ''],
      [
        'Porque dividir por 60 sempre dá semanas inteiras.',
        'Nem sempre: com meta de R$ 390, 390 ÷ 60 = 6,5. Aqui deu inteiro.',
      ],
      [
        'Porque o maior depósito, R$ 30, manda na conta.',
        'Só com os R$ 30 seriam 12 semanas. Os três juntos chegam em 6.',
      ],
    ],
    certa: 0,
  },
  '65-2': {
    prompt: 'Agora o plano é x + y + z = 24. Qual t põe P nele?',
    dica: 'A reta é a mesma: x + y + z continua sendo 6t.',
    rever: 'No vídeo: t + 2t + 3t = 36 deu t = 6. Agora o plano é x + y + z = 24.',
    festa: 'Com t = 4, P = (4, 8, 12) e 4 + 8 + 12 = 24: P está no plano.',
    plano: ['Achar t', 'Conferir no desenho'],
    prever: 'Agora o plano é x + y + z = 24. O t fica:',
    opcoes: ['Menor que 6', 'Igual a 6', 'Maior que 6'],
    previsao: 0,
    contexto:
      'Dois ônibus saem da mesma rodoviária em sentidos opostos, a 50 km/h e a 70 km/h. Em quantas horas ficam a 480 km um do outro?',
    metodos: [
      [
        'Somar o que os dois andam em t horas',
        'É a mesma matemática da aula: 50t + 70t = 120t = 480. São 4 horas.',
      ],
      [
        'Dividir 480 por 70, o mais rápido',
        '480 ÷ 70 dá quase 7 h: olha um ônibus só. Os dois se afastam juntos.',
      ],
      [
        'Ver no aplicativo de mapas',
        'Faz sentido na vida, mas não responde: a pergunta é quando ficam a 480 km um do outro.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar nas 4 horas?',
    razoes: [
      [
        'Porque viagens de ônibus costumam levar 4 horas.',
        'Costume não prova: a 40 km/h cada um, levariam 6 h. Quem decide é a conta.',
      ],
      [
        'Porque 480 é múltiplo de 4.',
        '480 também é múltiplo de 6 e de 8: ser múltiplo não escolhe a hora certa.',
      ],
      ['Em 4 h: 200 km + 280 km = 480 km. A conta fecha.', ''],
    ],
    certa: 2,
  },
  '66-1': {
    prompt: 'Monte o prisma de base 90 e altura 2, uma camada por vez.',
    dica: 'Monte o prisma camada por camada. Depois despeje a pirâmide até encher.',
    rever: 'No vídeo: a pirâmide tem base 90 e altura 2. V = 90 × 2 ÷ 3 = 60.',
    festa: 'Isso! O prisma tem 180, e a pirâmide enche um terço: 60.',
    plano: ['O prisma', 'Encher com a pirâmide', 'O volume'],
    prever: 'A pirâmide cabe quantas vezes no prisma de mesma base e altura?',
    opcoes: ['2 vezes', '3 vezes', '4 vezes'],
    previsao: 1,
    contexto:
      'Na cozinha, um copo de medida cônico e um cilíndrico têm a mesma boca e a mesma altura. O cilíndrico leva 300 ml. E o cônico?',
    metodos: [
      [
        'Tirar a metade: o cone é mais fino',
        'Metade daria 150 ml. Com mesma base e altura, 3 cones enchem o cilindro: é um terço.',
      ],
      [
        'Dividir o volume do cilindro por 3',
        'É a mesma matemática da aula: mesma base e mesma altura, um terço. 300 ÷ 3 = 100 ml.',
      ],
      [
        'Encher no olho e ver se transborda',
        'Faz sentido na vida, mas não responde: a pergunta é quantos ml, antes de encher.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante os 100 ml?',
    razoes: [
      [
        'Porque todo copo cônico leva 100 ml.',
        'Não há esse padrão: junto de um cilindro de 600 ml, o cone igual levaria 200 ml.',
      ],
      [
        'Porque o cone tem a mesma boca do cilindro.',
        'Só a boca não basta: com metade da altura, o cone levaria 50 ml, não 100.',
      ],
      ['Mesma base e mesma altura: o cone é um terço do cilindro.', ''],
    ],
    certa: 2,
  },
  '66-2': {
    prompt: 'Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma.',
    dica: 'Primeiro o prisma inteiro. A pirâmide enche que parte dele?',
    rever: 'No vídeo: identifique a base e a altura perpendicular. V = Ab × h ÷ 3.',
    festa: 'A pirâmide tem 32: um terço do prisma de 96.',
    plano: ['O prisma', 'Encher', 'O volume'],
    prever: 'Base menor (48), mesma altura. O volume passa de 60?',
    opcoes: ['Passa', 'Não passa'],
    previsao: 1,
    contexto:
      'Numa obra, um monte de areia tem forma de pirâmide, com base quadrada de 3 m por 3 m e 2 m de altura. Quantos m³ de areia há?',
    metodos: [
      [
        'Base vezes altura, dividido por 3',
        'É a mesma matemática da aula: base 3 × 3 = 9 m², e 9 × 2 ÷ 3 = 6 m³.',
      ],
      [
        'Base vezes altura: 9 × 2 = 18 m³',
        '18 m³ é uma caixa com essa base e altura. A pirâmide é um terço dela.',
      ],
      [
        'Pedir um caminhão e ver se dá',
        'Faz sentido na vida, mas não responde: a pergunta é quantos m³ há no monte.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dividir por 3 serve aqui?',
    razoes: [
      [
        'Porque volume em m³ sempre se divide por 3.',
        'Não: uma caixa de 3 × 3 × 2 tem 18 m³, sem dividir. O ÷ 3 é da pirâmide.',
      ],
      ['A pirâmide é um terço da caixa de mesma base e altura: 18 ÷ 3 = 6.', ''],
      [
        'Porque a altura, 2 m, é menor que 3.',
        'A altura não decide: com 6 m, ainda seria um terço da caixa, 54 ÷ 3 = 18 m³.',
      ],
    ],
    certa: 1,
  },
  '67-1': {
    prompt:
      '6 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
    dica: 'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
    rever: 'No vídeo: 6 peças e duas barras. Escolher 2 lugares em 8: C(8, 2) = 28.',
    festa: 'Isso! 2 separadores em 8 posições: 8 × 7 ÷ 2 = 28 distribuições.',
    plano: ['Pôr os separadores', 'Listar algumas', 'Contar sem listar'],
    prever: '6 peças iguais em 3 caixas, vazia vale. Quantas distribuições?',
    opcoes: ['Menos de 20', 'De 20 a 40', 'Mais de 40'],
    previsao: 1,
    contexto:
      'Uma equipe de 3 pessoas vai dividir 8 plantões iguais de fim de semana; alguém pode ficar sem nenhum. Quantas divisões há?',
    metodos: [
      [
        'Fazer um rodízio, como sempre',
        'Faz sentido na vida, mas não responde: a pergunta é quantas divisões existem.',
      ],
      [
        'Fazer 10 × 9 = 90',
        '90 conta cada divisão 2 vezes: trocar os 2 separadores dá a mesma fila. Falta ÷ 2.',
      ],
      [
        'Pensar em 8 plantões e 2 separadores',
        'É a mesma matemática da aula: 10 lugares, 2 separadores. 10 × 9 ÷ 2 = 45.',
      ],
    ],
    metodo: 2,
    pergunta: 'O que garante que são 45?',
    razoes: [
      ['Cada divisão vira uma única fila com 2 separadores, e cada fila, uma divisão.', ''],
      [
        'Porque com 3 pessoas são sempre 45 divisões.',
        'Depende dos plantões: com 6 plantões e as mesmas 3 pessoas, são 28.',
      ],
      [
        'Porque cada pessoa faz no máximo 8 plantões.',
        'Vale, mas não conta: 9 opções por pessoa dariam 9 × 9 × 9 = 729, sem somar 8.',
      ],
    ],
    certa: 0,
  },
  '67-2': {
    prompt: 'Agora 5 peças e 7 posições. Monte uma fila com os 2 separadores.',
    dica: 'Cada fila é uma escolha de 2 posições em 7 para os separadores.',
    rever: 'No vídeo: 4 peças e duas barras em 6 lugares: C(6, 2) = 15.',
    festa: '21 filas: 2 separadores em 7 posições, 7 × 6 ÷ 2 = 21.',
    plano: ['Pôr os separadores', 'Contar as filas'],
    prever: 'De 6 para 5 peças. As distribuições...',
    opcoes: ['Caem 1', 'Caem 7', 'Não mudam'],
    previsao: 1,
    contexto:
      'Uma padaria tem 3 tipos de pão de queijo. Você leva 7, podendo repetir o tipo. Quantas escolhas diferentes de quantidades há?',
    metodos: [
      [
        'Pensar em 7 pães e 2 separadores',
        'É a mesma matemática da aula: 9 lugares, 2 separadores. 9 × 8 ÷ 2 = 36.',
      ],
      [
        'Pedir o de sempre',
        'Faz sentido na vida, mas não responde: a pergunta é quantas escolhas existem.',
      ],
      [
        'Contar sem tipo vazio: 6 × 5 ÷ 2 = 15',
        '15 seria levando pelo menos 1 de cada tipo. Aqui um tipo pode ficar de fora.',
      ],
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar no 36?',
    razoes: [
      [
        'Porque 36 é 6 × 6, um quadrado.',
        'Coincidência: com 6 pães seriam 8 × 7 ÷ 2 = 28, que não é quadrado.',
      ],
      ['Tipo vazio vale, e cada escolha é uma fila de 7 pães e 2 separadores.', ''],
      [
        'Porque a ordem de pegar os pães importa.',
        'Se a ordem importasse, seriam 3 × 3 × … = 2.187. Aqui só contam as quantidades.',
      ],
    ],
    certa: 1,
  },
  '68-1': {
    prompt:
      '√37: cresça o quadrado até passar de 37 quadradinhos. Toque em + borda, ou arraste o canto.',
    dica: 'Cresça o quadrado até passar de 37. O de antes ainda cabia.',
    rever: 'No vídeo: 36 < 37 < 49, então a raiz de 37 fica entre 6 e 7.',
    festa: 'Isso! 36 < 37 < 49: √37 fica entre 6 e 7. O menor é 6.',
    plano: ['Passar de 37', 'O que cabe', 'Os vizinhos'],
    prever: '√37 é um número inteiro?',
    opcoes: ['Sim, é inteiro', 'Não: fica entre dois'],
    previsao: 1,
    contexto:
      'Uma sala quadrada tem 50 m² de piso, e você quer saber o lado para comprar rodapé. O lado fica entre quais metros inteiros?',
    metodos: [
      [
        'Dividir 50 por 2: o lado tem 25 m',
        '25 × 25 = 625 m², muito mais que 50. A metade não é a raiz.',
      ],
      [
        'Achar os quadrados vizinhos de 50',
        'É a mesma matemática da aula: 49 < 50 < 64, então o lado fica entre 7 e 8 m.',
      ],
      [
        'Medir com passos e arredondar',
        'Faz sentido na vida, mas não responde: passos variam, e a pergunta é entre quais metros.',
      ],
    ],
    metodo: 1,
    pergunta: 'O que garante que fica entre 7 e 8?',
    razoes: [
      [
        'Porque 50 está perto de 49.',
        '"Perto" não decide: 63 fica longe de 49, e o lado ainda fica entre 7 e 8.',
      ],
      [
        'Porque 50 termina em 0.',
        '40 também termina em 0, e o lado fica entre 6 e 7: 36 < 40 < 49.',
      ],
      ['7 × 7 = 49 cabe em 50, e 8 × 8 = 64 já passa.', ''],
    ],
    certa: 2,
  },
  '68-2': {
    prompt: 'Agora 90 quadradinhos. Cresça até passar e ache o menor inteiro.',
    dica: 'Cresça até passar de 90. Compare com os quadrados vizinhos.',
    rever: 'No vídeo: 16 < 20 < 25, então a raiz de 20 está entre 4 e 5.',
    festa: '81 < 90 < 100: √90 fica entre 9 e 10. O menor é 9.',
    plano: ['Passar de 90', 'O menor inteiro'],
    prever: 'De 37 para 90 quadradinhos. A raiz chega a dobrar?',
    opcoes: ['Chega a dobrar', 'Não chega'],
    previsao: 1,
    contexto:
      'Num evento, 90 cadeiras vão formar um bloco quadrado, com filas e colunas iguais. Qual o maior bloco completo? Quantas filas?',
    metodos: [
      [
        'Ir arrumando e ver onde para',
        'Faz sentido na vida, mas não responde: a pergunta é quantas filas, antes de arrumar.',
      ],
      [
        'Fazer 10 filas de 9, que dá 90',
        '10 filas de 9 é um retângulo, não um quadrado: filas e colunas precisam ser iguais.',
      ],
      [
        'Achar os quadrados vizinhos de 90',
        'É a mesma matemática da aula: 81 < 90 < 100. O bloco tem 9 filas de 9, e sobram 9.',
      ],
    ],
    metodo: 2,
    pergunta: 'Por que dá para confiar nas 9 filas?',
    razoes: [
      [
        'Porque 9 é o primeiro algarismo de 90.',
        'Coincidência: com 50 cadeiras o 1º algarismo é 5, e o bloco tem 7 filas (49).',
      ],
      ['9 × 9 = 81 cabe em 90, e 10 × 10 = 100 já passa.', ''],
      [
        'Porque um bloco sempre deixa cadeiras sobrando.',
        'Nem sempre: com 100 cadeiras, o bloco 10 × 10 usa todas.',
      ],
    ],
    certa: 1,
  },
}

const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)
const e = (x: number, y: number, valor: number | null = null) => ({ x, y, valor })
const lista67 = [
  [1, 4],
  [6, 7],
  [0, 7],
]
const f64 = [e(1, 1, 12), e(2, 1, 18)]

/** As jogadas do brinquedo que chegam ao fim (as mesmas da base). */
const VENCE: Readonly<Record<string, Patch>> = {
  '53-1': { regiao: 1, registro: [10, 8, 21] },
  '53-2': { regiao: 1, registro: [22] },
  '54-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '54-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '55-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '55-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
  '56-1': { tiradas: T1, registro: [160, 5] },
  '56-2': { tiradas: T2, registro: [2] },
  '57-1': { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1260] },
  '57-2': { diagonais: [2, 3, 4, 5], registro: [900] },
  '58-1': { lugar: [1, 2, 0], registro: [8, 8] },
  '58-2': { mudou: true, registro: [8, 15] },
  '59-1': { pedaco: 'volta', registro: [10, 5, 6] },
  '59-2': { pedaco: 'fora', registro: [9] },
  '60-1': { casas: [null, 2, null, 3, null, 0, null, 1, null], registro: [45, 15] },
  '60-2': { casas: [null, 3, null, 4, null, 0, 2, 1, null], registro: [18] },
  '61-1': { desfeitos: [1, 0], registro: [12, 6, 17] },
  '61-2': { desfeitos: [1, 0], registro: [8] },
  '62-1': { lado: 12, registro: [12], raiz: 'positiva' },
  '62-2': { lado: 14, registro: [14] },
  '63-1': { tirou: true, registro: [11, 6] },
  '63-2': { tirou: true, registro: [13, 8] },
  '64-1': { escolhas: [...f64, e(3, 2, 30)] },
  '64-2': { escolhas: [e(1, 1, 14), e(2, 2, 28)] },
  '65-1': { registro: [6, 6], t: 6 },
  '65-2': { registro: [4], t: 4 },
  '66-1': { camadas: 2, despejos: 3, registro: [180, 60] },
  '66-2': { camadas: 2, despejos: 3, registro: [32] },
  '67-1': { lista: lista67, registro: [28] },
  '67-2': { seps: [2, 5], montou: true, registro: [21] },
  '68-1': { lado: 7, registro: [6], intervalo: 'entre' },
  '68-2': { lado: 10, registro: [9] },
}

/** Erros do brinquedo de cada momento (os do protótipo): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '53-1': [
    [{ regiao: 1, registro: [13] }, '13 conta também os 3 do meio. Só A é sem eles.'],
    [{ regiao: 1, registro: [10, 11] }, '11 conta também os 3 do meio. Só B é sem eles.'],
    [{ regiao: 1, registro: [10, 8, 24] }, 'Os 3 do meio foram contados duas vezes.'],
    [{ regiao: 1, registro: [10, 8, 18] }, 'Faltou o meio: os 3 que usam os dois.'],
  ],
  '53-2': [
    [{ regiao: 1, registro: [27] }, 'Os 5 do meio foram contados duas vezes.'],
    [{ regiao: 1, registro: [17] }, 'Tirou o meio duas vezes.'],
  ],
  '54-1': [
    [{ trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 494] }, 'Para conferir, some: 2250 mais 1756.'],
  ],
  '54-2': [
    [{ registro: [2243] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
    [{ registro: [1767] }, 'Depois de trocar, a ordem de cima fica com uma a menos.'],
  ],
  '55-1': [
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 230] },
      'Faltaram dois retângulos.',
    ],
  ],
  '55-2': [
    [
      { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 308] },
      'Faltaram dois retângulos: 30 × 2 e 4 × 10.',
    ],
  ],
  '56-1': [
    [
      { tiradas: T1, registro: [106, null] },
      'Cada toque do meio são 10 grupos. Veja o contador de grupos.',
    ],
  ],
  '56-2': [[{ tiradas: T2, registro: [158] }, '158 são os grupos. A pergunta é o resto.']],
  '57-1': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7], registro: [6, null] },
      '6 são as diagonais. Conte os triângulos pintados.',
    ],
  ],
  '57-2': [[{ diagonais: [2, 3, 4, 5], registro: [1260] }, '1260 é para 9 lados.']],
  '58-1': [
    [
      { lugar: [1, 2, 0], registro: [8, 9] },
      '9 é a média, a conta dividida. A mediana é a do meio, em ordem.',
    ],
  ],
  '58-2': [
    [
      { mudou: true, registro: [15, null] },
      '15 é a média, a conta dividida. A mediana é a barra do meio.',
    ],
  ],
  '59-1': [[{ pedaco: 'volta', registro: [10, 5, 11] }, '11 é a soma dos dois.']],
  '59-2': [
    [{ pedaco: 'fora', registro: [7] }, '7 é a metade da soma; o maior tem 4 a mais que o menor.'],
    [{ pedaco: 'fora', registro: [5] }, '5 é o menor.'],
  ],
  '60-1': [
    [{ registro: [36, null] }, 'Faltou o 9.'],
    [{ registro: [45, 9] }, '9 é o maior número, não a soma da linha.'],
    [{ registro: [45, 45] }, '45 é a soma de todos. Reparta em 3 linhas.'],
  ],
  '60-2': [
    [{ registro: [15] }, 'Os números agora vão de 2 a 10: a soma de todos é 54.'],
    [{ registro: [54] }, '54 é a soma de todos. Reparta em 3 linhas.'],
  ],
  '61-1': [
    [{ desfeitos: [1], registro: [22, null, null] }, 'Desfazer o + 5 é tirar 5, não somar.'],
    [{ desfeitos: [1, 0], registro: [12, 6, 12] }, 'Falta o + 5: 6 × 2 dá 12, e depois soma 5.'],
  ],
  '61-2': [
    [{ desfeitos: [1, 0], registro: [10] }, 'Confira: (10 + 3) × 3 = 39. O último passo foi × 3.'],
    [{ desfeitos: [1, 0], registro: [11] }, '11 é o meio do caminho: falta desfazer o + 3.'],
  ],
  '62-1': [
    [{ lado: 12, registro: [72] }, '144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.'],
    [
      { lado: 12, registro: [11] },
      'Com lado 11 seriam 11 × 11 = 121, não 144. Conte a fila de cima.',
    ],
    [
      { lado: 12, registro: [12], raiz: 'negativa' },
      '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
    ],
  ],
  '62-2': [
    [{ lado: 14, registro: [98] }, '196 ÷ 2 = 98 é a metade, não o lado. 98 × 98 = 9.604.'],
    [
      { lado: 14, registro: [13] },
      'Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.',
    ],
  ],
  '63-1': [
    [
      { tirou: true, registro: [9] },
      'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [{ tirou: true, registro: [11, 17] }, '17 é o inteiro mais o reduzido juntos. Tire o inteiro.'],
  ],
  '63-2': [
    [
      { tirou: true, registro: [11] },
      'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
    [{ tirou: true, registro: [13, 13] }, '13 é o inteiro. O reduzido é o resto da 2ª barra.'],
  ],
  '64-1': [
    [
      { escolhas: [e(0, 0), e(1, 1, 8)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(0, 0), e(1, 1, 36)] }, 'A regra soma f(1) e f(1), não multiplica.'],
    [{ escolhas: [...f64, e(3, 2, 31)] }, 'Confira a soma: 18 + 12.'],
  ],
  '64-2': [
    [
      { escolhas: [e(1, 1, 9)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    ],
    [{ escolhas: [e(1, 1, 15)] }, 'Some as saídas f(1) e f(1) da tabela.'],
  ],
  '65-1': [
    [{ registro: [3] }, 'Só 3t olha o z. Junte os três: t + 2t + 3t.'],
    [{ registro: [6, 5] }, 'Com t = 5: 5 + 10 + 15 = 30, não 36.'],
    [{ registro: [6, 6], t: 7 }, '42 passou de 36: P já atravessou o plano. Volte.'],
  ],
  '65-2': [
    [{ registro: [8] }, '3t = 24 olha só o z. A soma toda é t + 2t + 3t.'],
    [{ registro: [3] }, 'Com t = 3: 3 + 6 + 9 = 18, não 24.'],
    [{ registro: [4], t: 5 }, '30 passou de 24: P já atravessou o plano. Volte.'],
  ],
  '66-1': [
    [{ camadas: 2, registro: [92] }, '90 + 2 soma. São 2 camadas de 90: 90 × 2.'],
    [
      { camadas: 2, despejos: 3, registro: [180, 30] },
      '30 é um terço da base. A pirâmide é um terço do prisma todo.',
    ],
  ],
  '66-2': [
    [{ camadas: 2, despejos: 3, registro: [96] }, '96 é o prisma inteiro.'],
    [{ camadas: 2, despejos: 3, registro: [16] }, 'Um terço de 96, e não de 48.'],
  ],
  '67-1': [
    [
      { lista: lista67, registro: [56] },
      '8 × 7 = 56 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    ],
    [
      { lista: lista67, registro: [10] },
      '10 seria sem caixa vazia. Aqui vale: a fila 6, 0, 0 também conta.',
    ],
  ],
  '67-2': [
    [
      { seps: [2, 5], montou: true, registro: [42] },
      '7 × 6 = 42 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { seps: [2, 5], montou: true, registro: [28] },
      '28 era com 6 peças, em 8 posições. Agora são 7 posições.',
    ],
  ],
  '68-1': [
    [{ lado: 7, registro: [18] }, '36 ÷ 2 = 18 é a metade, não a raiz. 18 × 18 = 324.'],
    [
      { lado: 7, registro: [6], intervalo: 'abaixo' },
      '6 × 6 = 36 ainda é menos que 37: a raiz passa de 6.',
    ],
  ],
  '68-2': [
    [
      { lado: 10, registro: [10] },
      '10 × 10 = 100 já passa de 90: a raiz fica antes de 10. Esse é o maior.',
    ],
    [
      { lado: 10, registro: [81] },
      '81 é a área do 9 por 9, não o lado. Conte a fila de cima sem a borda.',
    ],
  ],
}

const todos = () =>
  Object.entries(RR4_AULAS).flatMap(([aula, pair]) =>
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
const comparacao = (certa: boolean) => (certa ? 'previsao-certa' : 'previsao-diferente')
const aspas = (texto: string) => texto.replace(/[“”]/g, '"')

describe('aulas do Realizador que reaproveitam brinquedos (rr4: R53–R68)', () => {
  test('as dezesseis aulas, com os dois momentos, no catálogo, com a mecânica da base e o tema', () => {
    expect(Object.keys(RR4_AULAS).map(Number)).toEqual([
      53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68,
    ])
    for (const [aula, pair] of Object.entries(RR4_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_REALIZADOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(config.mechanic).toBe(baseDe(Number(aula), index + 1).config.mechanic)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(temaRealizador(Number(aula)))
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        for (const chave of ['porque', 'revisao', 'fronteira']) {
          expect(chave in item.config).toBe(false)
          expect(chave in item.solution).toBe(false)
        }
      }
    }
    // Os temas dos módulos N (53–56), O (57–60), P (61–64) e Q (65–68).
    const tema = (aula: number) => cfg(RR4_AULAS[aula]?.[0] as AulaFaiscaMomento).tema
    expect([tema(53), tema(57), tema(61), tema(65)]).toEqual([
      '#9c3d6b',
      '#0f5f9e',
      '#7a4b14',
      '#455066',
    ])
  })

  test('o brinquedo, os números e as falas são os da base; mudam o tema e o passo final', () => {
    for (const { chave, aula, m, item } of todos()) {
      const base = baseDe(aula, m)
      const p = proto(chave)
      // A 1ª fala, a dica, o "No vídeo:", a festa e o plano são os do protótipo do Realizador.
      expect(aspas(item.prompt)).toBe(p.prompt)
      expect([item.hints[0], item.hints.join(' ')]).toContain(p.dica)
      expect(item.rever).toBe(p.rever)
      expect(sol(item).explanation).toBe(p.festa)
      expect(cfg(item).plano).toEqual(p.plano)
      // E são os mesmos da base: nenhum momento do grupo leva `muda`.
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      expect(item.rever).toBe(base.rever)
      expect(sol(item).explanation).toBe((base.solution as unknown as Sol).explanation)
      const passo = PASSO_DA_BASE(aula)
      const { tema: _tema, previsao, situacao, ...resto } = item.config as Record<string, unknown>
      const {
        tema: _temaBase,
        previsao: previsaoBase,
        [passo]: passoBase,
        ...restoBase
      } = base.config as Record<string, unknown>
      expect(situacao).toBeDefined()
      expect(passoBase).toBeDefined()
      expect(resto).toEqual(restoBase)
      if (PREVISAO_NOVA.includes(chave)) expect(previsao).not.toEqual(previsaoBase)
      else expect(previsao).toEqual(previsaoBase)
      const {
        previsao: _previsaoSol,
        situacao: situacaoSol,
        ...restoSol
      } = item.solution as Record<string, unknown>
      const {
        previsao: _previsaoSolBase,
        [passo]: passoSolBase,
        ...restoSolBase
      } = base.solution as Record<string, unknown>
      expect(situacaoSol).toBeDefined()
      expect(passoSolBase).toBeDefined()
      expect(restoSol).toEqual(restoSolBase)
    }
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
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chave of ['porque', 'revisaoLinha', 'revisaoCorrecao', 'fronteiraCaso'])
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
      expect(learner).not.toContain('"falasMetodos"')
      expect(learner).not.toContain('"certa"')
      expect(learner).not.toContain('explanation')
      for (const fala of sol(item).situacao.falasMetodos) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('a previsão e a situação nova são as do protótipo, com as falas exatas', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao).toEqual({ pergunta: p.prever, opcoes: p.opcoes })
      expect(solution.previsao).toBe(p.previsao)
      expect(config.situacao).toEqual({
        contexto: p.contexto,
        metodos: p.metodos.map(([texto]) => texto),
        pergunta: p.pergunta,
        razoes: p.razoes.map(([texto]) => texto),
      })
      expect(solution.situacao.metodo).toBe(p.metodo)
      expect(solution.situacao.falasMetodos).toEqual(p.metodos.map(([, fala]) => fala))
      expect(solution.situacao.certa).toBe(p.certa)
      for (const [i, [, porque]] of p.razoes.entries()) {
        if (i === p.certa) expect(porque).toBe('')
        else expect(solution.situacao.falas[i]).toBe(porque)
      }
      // A fala da razão certa é a festa do momento.
      expect(solution.situacao.falas[p.certa]).toBe(p.festa)
      // Um caminho certo ("a mesma matemática/ideia da aula") e um da vida ("Faz sentido…") em cada situação.
      expect(p.metodos[p.metodo]?.[1]).toMatch(/^É a mesma (matemática|ideia) da aula/)
      expect(p.metodos.some(([, fala]) => /^Faz sentido n/.test(fala))).toBe(true)
    }
    // Nenhuma situação do grupo abre com fala própria: vale a fala padrão do kit.
    expect(todos().filter(({ item }) => cfg(item).situacao.pedido)).toEqual([])
    // O caminho certo e a razão certa mudam de lugar entre os momentos.
    expect(new Set(todos().map(({ item }) => sol(item).situacao.metodo)).size).toBe(3)
    expect(new Set(todos().map(({ item }) => sol(item).situacao.certa)).size).toBe(3)
  })

  test('R64 M2: a situação mostra a regra falhando (o estacionamento cobra a entrada uma vez)', () => {
    const item = RR4_AULAS[64]?.[1] as AulaFaiscaMomento
    expect(cfg(item).situacao.contexto).toBe(
      'Um estacionamento cobra R$ 5 de entrada mais R$ 3 por hora. 2 horas custam R$ 11. Quanto custam 4 horas?',
    )
    expect(sol(item).situacao.falasMetodos[0]).toBe(
      'Dobrar cobra a entrada 2 vezes: 22 = 5 + 5 + 12. A entrada é uma só.',
    )
    expect(cfg(item).situacao.razoes[sol(item).situacao.certa]).toBe(
      'Só a parte por hora soma: 4 h = 2 h + 2 h. A entrada é paga uma vez.',
    )
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caminho', () => {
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
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-diferente'],
      })
    }
  })

  test('o caminho errado devolve a fala dele; o certo pede a razão; a errada, o porquê', () => {
    for (const { chave, item } of todos()) {
      const p = proto(chave)
      for (const previu of [p.previsao, p.previsao === 0 ? 1 : 0]) {
        const marca = comparacao(previu === p.previsao)
        const jogada = { ...vence(chave), previsao: previu }
        for (const [i, [, fala]] of p.metodos.entries()) {
          if (i === p.metodo) continue
          const metodo = { ...jogada, situacaoMetodo: i }
          expect(check(item, metodo)).toEqual({
            result: 'not_yet',
            feedback: fala,
            summary: expect.any(String),
            marks: ['situacao', `situacao-metodo-${i}`, marca],
          })
          // Tocar num caminho decide na hora.
          expect(decides(item, jogada, metodo)).toBe(true)
        }
        const achou = { ...jogada, situacaoMetodo: p.metodo }
        expect(check(item, achou)).toEqual({
          result: 'not_yet',
          feedback: p.metodos[p.metodo]?.[1] ?? '',
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', marca],
        })
        expect(decides(item, jogada, achou)).toBe(true)
        for (const [i, [, porque]] of p.razoes.entries()) {
          if (i === p.certa) continue
          const razao = { ...achou, situacaoRazao: i }
          expect(check(item, razao)).toEqual({
            result: 'not_yet',
            feedback: porque,
            summary: expect.any(String),
            marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, marca],
          })
          expect(decides(item, achou, razao)).toBe(true)
        }
        const certa = { ...achou, situacaoRazao: p.certa }
        expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: p.festa })
        expect(decides(item, achou, certa)).toBe(true)
        expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      }
    }
  })

  test('os erros do brinquedo devolvem os porquês do protótipo (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        // Antes da previsão, o que falta é a previsão.
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks).not.toContain('situacao')
        // Mesmo com um caminho tocado, o brinquedo errado não abre a situação.
        expect(check(item, { ...jogada, previsao: 0, situacaoMetodo: 0 })).toMatchObject({
          result: 'not_yet',
          feedback: fala,
        })
      }
    }
  })

  test('a previsão, o caminho e a razão fora das opções não entram; fronteira, revisão e porquê também não', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      const invalida = (patch: Patch) =>
        expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
      invalida({ previsao: opcoes })
      invalida({ situacaoMetodo: 3 })
      invalida({ situacaoRazao: 3 })
      invalida({ fronteiraCaso: 0 })
      invalida({ revisaoLinha: 0 })
      invalida({ porque: 0 })
    }
  })
})
