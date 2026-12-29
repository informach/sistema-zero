import { describe, expect, test } from 'bun:test'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  EXPLORADOR_MECHANIC_GUIDE,
  EXPLORADOR_MECHANIC_LABELS,
  isAulaExploradorMechanic,
} from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  reaBarrasCertos,
  reaBarrasCompleto,
  reaBarrasFala,
  reaBarrasRecusa,
  reaFiosCertos,
  reaFiosFala,
  reaVistasFala,
  reaVistasTotal,
  Y1_MECHANICS,
} from '../src/activity-games/explorador/y1'
import { Y1_AULAS } from '../src/activity-games/explorador/y1-aulas'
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

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = Y1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  // Toda jogada conferida é uma jogada possível.
  expect(() => parseFaiscaGameState(item.config, state)).not.toThrow()
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

type Cfg = Readonly<{
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque?: unknown
  revisao?: unknown
  fronteira?: unknown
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
  porque?: unknown
  revisao?: unknown
  fronteira?: unknown
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** A jogada do brinquedo que chega ao fim (sem a previsão e a situação). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '3-1': { vista: 'frente', viuFrente: true, contadas: [1, 0, 2], registro: [9] },
  '3-2': { vista: 'cima', viuFrente: false, registro: [15] },
  '4-1': { desenho: [0, 3, 1], fora: 3, registro: [10, 5] },
  '4-2': { desenho: [4, 2, 0], fora: 4, registro: [4] },
  '5-1': { trocados: [0, 1], alinhado: true, registro: [200, 35] },
  '5-2': { trocados: [3, 1, 0, 2], alinhado: true, registro: [35] },
}

/**
 * O passo do Realizador de cada momento, como nos protótipos `r03.py` … `r05.py` (`PREVER` e
 * `SITUACAO`): a pergunta e a opção que acontece; o contexto; os caminhos que não usam a mesma
 * matemática, com a fala exata; o caminho certo e a fala dele; a pergunta da razão; as razões
 * erradas com o porquê exato; a certa (a festa: `MSG.ok` no momento 1 e `MSG.fim` no 2).
 */
type Passo = Readonly<{
  prever: string
  opcoes: readonly string[]
  previsao: number
  contexto: string
  metodos: readonly string[]
  outrosCaminhos: Readonly<Record<number, string>>
  metodo: number
  falaMetodo: string
  pergunta: string
  razoes: readonly string[]
  errados: Readonly<Record<number, string>>
  certa: number
  festa: string
}>
const PASSO: Readonly<Record<string, Passo>> = {
  '3-1': {
    prever: 'Olhando de cima, quantos quadrados você vai ver?',
    opcoes: ['3', '9'],
    previsao: 0,
    contexto:
      'No depósito há 3 pilhas de caixas iguais, com 5, 7 e 6 caixas. Vistas de cima, aparecem só 3 tampas. Quantas caixas há?',
    metodos: [
      'Contar as tampas que aparecem: 3',
      'Somar a altura de cada pilha',
      'Estimar pelo tamanho do depósito',
    ],
    outrosCaminhos: {
      0: '3 são só os topos. Embaixo de cada tampa há uma pilha inteira.',
      2: 'Faz sentido na vida, mas não responde: a pergunta pede o número exato de caixas.',
    },
    metodo: 1,
    falaMetodo: 'É a mesma matemática da aula: 5 + 7 + 6 = 18 caixas, cada pilha com sua altura.',
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque de cima dá para ver tudo.',
      'Porque as pilhas estão em ordem de altura.',
      'Cada caixa está em uma pilha só: somar as pilhas conta todas, sem repetir.',
    ],
    errados: {
      0: 'De cima só aparecem 3 tampas: as caixas de baixo ficam escondidas.',
      1: 'A ordem não muda nada: em qualquer ordem, 5 + 7 + 6 = 18.',
    },
    certa: 2,
    festa: 'Isso! 2 + 3 + 4 = 9 cubinhos: cada coluna conta com a sua altura.',
  },
  '3-2': {
    prever: 'Cada coluna ganhou 2 cubinhos. O total aumenta quanto?',
    opcoes: ['2', '6', '9'],
    previsao: 1,
    contexto:
      'Uma estante tem 4 prateleiras. De frente, aparecem 6 livros em cada uma, mas atrás de cada livro há outro. Quantos livros há?',
    metodos: [
      'Contar a fileira da frente e somar a de trás',
      'Contar só o que aparece: 24',
      'Tirar uma foto da estante e contar',
    ],
    outrosCaminhos: {
      1: '24 é só a fileira da frente. Atrás de cada livro há outro, escondido.',
      2: 'Faz sentido na vida, mas não responde: a foto de frente mostra só a primeira fileira.',
    },
    metodo: 0,
    falaMetodo: 'É a mesma matemática da aula: 4 × 6 = 24 na frente, mais 24 atrás. São 48 livros.',
    pergunta: 'O que garante os 48 livros?',
    razoes: [
      'Porque estante cheia tem uns 50 livros.',
      'Cada livro da frente tem um escondido atrás: são 2 fileiras de 24.',
      'Porque 24 é par, e dá para dobrar.',
    ],
    errados: {
      0: 'Estimativa não prova: com 5 livros por prateleira, seriam 40.',
      2: 'Ser par não tem a ver: o que dobra a conta é a fileira escondida atrás.',
    },
    certa: 1,
    festa: '4 + 5 + 6 = 15 cubinhos, contando os que a vista esconde.',
  },
  '4-1': {
    prever: 'Duas peças iguais e mais 2 somam 12. Cada peça vale mais ou menos que 6?',
    opcoes: ['Mais que 6', 'Menos que 6', 'Exatamente 6'],
    previsao: 1,
    contexto:
      'Você pediu 2 marmitas iguais e pagou R$ 6 de entrega. O total deu R$ 46. Quanto custou cada marmita?',
    metodos: [
      'Tirar os R$ 6 e repartir 40 em 2',
      'Dividir 46 por 2 e depois tirar 6',
      'Usar o preço que costuma pagar',
    ],
    outrosCaminhos: {
      1: '46 ÷ 2 − 6 = 17: desfez na mesma ordem. A entrega foi somada por último, sai primeiro.',
      2: 'Faz sentido na vida, mas não responde: a pergunta é o preço com estes números.',
    },
    metodo: 0,
    falaMetodo:
      'É a mesma matemática da aula: 46 − 6 = 40, e 40 ÷ 2 = 20. Cada marmita custou R$ 20.',
    pergunta: 'Por que esse caminho serve?',
    razoes: [
      'Porque é sempre melhor começar subtraindo.',
      'A entrega foi somada por último; desfazendo de trás para frente, sai primeiro.',
      'Porque 46 é par e dá para dividir.',
    ],
    errados: {
      0: 'Não é regra: em 2 × (preço + 6) = 46, primeiro se divide por 2.',
      2: 'Ser par não basta: 46 ÷ 2 − 6 = 17, e 17 + 17 + 6 = 40, não 46.',
    },
    certa: 1,
    festa: 'Isso! Tirando 2 do total, sobram 10 para as 2 peças. 10 ÷ 2 = 5.',
  },
  '4-2': {
    prever: 'Agora são 4 unidades a mais, e não 2. Cada peça vai valer:',
    opcoes: ['Mais que antes', 'Menos que antes', 'O mesmo'],
    previsao: 1,
    contexto:
      'Num trabalho de fim de semana, você ganhou R$ 150 a mais que um colega. Juntos, ganharam R$ 450. Quanto ganhou o colega?',
    metodos: [
      'Dividir meio a meio, para ser justo',
      'Tirar 150 de 450 e parar: R$ 300',
      'Barras: tirar os 150 a mais e repartir',
    ],
    outrosCaminhos: {
      0: 'Faz sentido na vida, mas não responde: meio a meio ignora os R$ 150 a mais.',
      1: '300 é das duas barras iguais juntas. Falta repartir: 300 ÷ 2 = 150.',
    },
    metodo: 2,
    falaMetodo:
      'É a mesma matemática da aula: 450 − 150 = 300, e 300 ÷ 2 = 150. O colega ganhou R$ 150.',
    pergunta: 'O que garante os R$ 150 do colega?',
    razoes: [
      'Conferindo: 150 + 300 = 450, e 300 é 150 a mais que 150.',
      'Porque 150 já aparece no enunciado.',
      'Porque fim de semana paga mais.',
    ],
    errados: {
      1: 'É coincidência: com R$ 100 a mais, o colega teria R$ 175, que não aparece.',
      2: 'Isso fala da vida, não da conta: o que garante é conferir 150 + 300 = 450.',
    },
    certa: 0,
    festa: 'Isso! Tirando 4 do total, sobram 8. Cada peça vale 4.',
  },
  '5-1': {
    prever: 'Um fio tem 2 m e outro tem 235 cm. Qual é o mais comprido?',
    opcoes: ['O de 2 m', 'O de 235 cm'],
    previsao: 1,
    contexto:
      'A vaga do fogão na cozinha tem 1 m de largura. O fogão novo mede 76 cm. Quantos centímetros de folga sobram?',
    metodos: [
      'Fazer 76 − 1 = 75',
      'Passar 1 m para 100 cm e tirar 76',
      'Levar o fogão e testar se entra',
    ],
    outrosCaminhos: {
      0: '76 está em cm e 1 em metro: misturou unidades. 1 m = 100 cm, então 100 − 76 = 24.',
      2: 'Faz sentido na vida, mas não responde: a pergunta é quantos cm de folga sobram.',
    },
    metodo: 1,
    falaMetodo: 'É a mesma matemática da aula: 100 − 76 = 24. Sobram 24 cm de folga.',
    pergunta: 'Por que dá para confiar nos 24 cm?',
    razoes: [
      'Porque o número maior é sempre a medida maior.',
      'Porque a folga é sempre pequena.',
      'As duas medidas estão em cm antes da conta: 100 − 76 = 24.',
    ],
    errados: {
      0: 'Não: 1 m é maior que 76 cm, mesmo com o número 1 menor que 76.',
      1: 'Folga pode ser grande: numa vaga de 2 m, sobrariam 124 cm.',
    },
    certa: 2,
    festa: 'Isso! 2 m são 200 cm. De 200 até 235 sobram 35 cm.',
  },
  '5-2': {
    prever: 'Agora são 4 m e 435 cm. A diferença muda em relação aos 35 cm?',
    opcoes: ['Aumenta', 'Fica igual', 'Diminui'],
    previsao: 1,
    contexto:
      'Uma fileira de piso tem 3 m de comprimento e vai levar réguas de 50 cm, sem cortar. Quantas réguas cabem na fileira?',
    metodos: [
      'Comprar réguas a mais e ir colocando',
      'Comparar 3 com 50: não cabe nenhuma',
      'Passar 3 m para 300 cm e dividir por 50',
    ],
    outrosCaminhos: {
      0: 'Faz sentido na vida, mas não responde: a pergunta é quantas réguas cabem.',
      1: '3 é menor que 50, mas são 3 metros: 300 cm. As unidades não batem.',
    },
    metodo: 2,
    falaMetodo: 'É a mesma matemática da aula: 300 ÷ 50 = 6. Cabem 6 réguas.',
    pergunta: 'O que garante as 6 réguas?',
    razoes: [
      'Na mesma unidade, 300 cm = 6 × 50 cm.',
      'Porque piso sempre vem em caixas de 6.',
      'Porque 3 m é uma medida pequena.',
    ],
    errados: {
      1: 'Caixa é jeito de vender, não medida: com réguas de 60 cm, caberiam 5.',
      2: '3 parece pequeno, mas 3 m são 300 cm: o número depende da unidade.',
    },
    certa: 0,
    festa: 'Isso! 4 m são 400 cm. De 400 até 435 sobram 35 cm.',
  },
}

/** Os textos de cada momento, como no protótipo: a 1ª fala, a dica, o "No vídeo:" e o plano. */
const TEXTOS: Readonly<
  Record<
    string,
    Readonly<{ mechanic: string; prompt: string; dica: string; rever: string; plano: string[] }>
  >
> = {
  '3-1': {
    mechanic: 'aula_rea_vistas',
    prompt: 'Três colunas de cubinhos, apoiadas na mesa. Quantos cubinhos há? Escolha uma vista.',
    dica: 'Toque em "de frente" e depois em cada coluna para contar.',
    rever: 'No vídeo: três colunas de 2, 3 e 4, apoiadas na mesa. Somando as alturas: 9.',
    plano: ['Ver de frente', 'Contar as colunas', 'Somar'],
  },
  '3-2': {
    mechanic: 'aula_rea_vistas',
    prompt: 'Agora colunas de 4, 5 e 6. Quantos cubinhos há ao todo? Use as vistas e o teclado.',
    dica: 'Uma vista sozinha pode esconder cubinhos. Qual vista mostra as alturas?',
    rever: 'No vídeo: diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    plano: ['Ver de frente', 'Somar as colunas'],
  },
  '4-1': {
    mechanic: 'aula_rea_barras',
    prompt:
      'Monte o desenho de "2 peças iguais e mais 2 somam 12": leve os blocos para baixo do total.',
    dica: 'Monte o desenho com 2 peças e o bloco de 2. Depois tire primeiro o que foi somado por último.',
    rever:
      'No vídeo: duas peças iguais e mais 2 somam 12. Retire 2: sobram 10; divida por duas peças: 5.',
    plano: ['Montar o desenho', 'Tirar as unidades', 'Repartir em 2'],
  },
  '4-2': {
    mechanic: 'aula_rea_barras',
    prompt:
      'Agora 2 peças iguais e mais 4 somam 12. Monte o desenho, tire as unidades e diga quanto vale cada peça.',
    dica: 'O desenho precisa dos números da pergunta: 2 peças e 4 unidades.',
    rever: 'No vídeo: mostre o que os dois lados representam e preserve a equivalência.',
    plano: ['Montar o desenho', 'Tirar as unidades', 'Repartir em 2'],
  },
  '5-1': {
    mechanic: 'aula_rea_fios',
    prompt:
      'Fio A: 2 m. Fio B: 235 cm. Qual é a diferença, em cm? Siga o plano: comece trocando os metros.',
    dica: 'Primeiro tudo em cm: toque em cada bloco de 1 m. Depois alinhe os começos.',
    rever: 'No vídeo: uma fita mede 2 m e outra 235 cm. 2 m é igual a 200 cm; a diferença é 35 cm.',
    plano: ['Tudo em cm', 'Alinhar os começos', 'Ver a diferença'],
  },
  '5-2': {
    mechanic: 'aula_rea_fios',
    prompt: 'Agora 4 m e 435 cm. Troque os metros, alinhe os começos e diga a diferença em cm.',
    dica: 'Troque os metros por cm, alinhe os começos e leia a sobra.',
    rever: 'No vídeo: use a mesma unidade e observe a diferença entre início e fim.',
    plano: ['Tudo em cm', 'Alinhar os começos', 'Ver a diferença'],
  },
}
const TEMAS: Readonly<Record<number, string>> = { 3: '#2b3d6e', 4: '#2b3d6e', 5: '#1b5cf3' }
const CHAVES = ['3-1', '3-2', '4-1', '4-2', '5-1', '5-2'] as const
const item = (chave: string) => {
  const [aula, m] = chave.split('-').map(Number)
  return momento(aula ?? 0, (m ?? 1) as 1 | 2)
}

/** Com a previsão feita: o brinquedo do momento. */
const comPrevisao = (chave: string, patch: Record<string, unknown>) => ({
  previsao: PASSO[chave]?.previsao ?? 0,
  ...patch,
})
/** O passo do brinquedo devolve a sua fala, exata, e as marcas pedidas (exatas). */
const passo = (
  chave: string,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[],
) => {
  const result = check(item(chave), comPrevisao(chave, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  expect(result.marks).toEqual([...marks])
}

describe('aulas do Realizador, grupo y1 (R03 vistas, R04 barras, R05 fios)', () => {
  test('as aulas 3, 4 e 5 têm os dois momentos, com o plano, o tema e o passo do Realizador', () => {
    expect(Object.keys(Y1_AULAS).map(Number)).toEqual([3, 4, 5])
    for (const aula of [3, 4, 5]) expect(AULAS_REALIZADOR_BASE[aula]).toBe(Y1_AULAS[aula] as never)
    expect([...Y1_MECHANICS]).toEqual(['aula_rea_vistas', 'aula_rea_barras', 'aula_rea_fios'])
    for (const mechanic of Y1_MECHANICS) {
      expect(isAulaExploradorMechanic(mechanic)).toBe(true)
      expect(EXPLORADOR_MECHANIC_LABELS[mechanic]).toMatch(/^Realizador · Aula \d · /)
      expect(EXPLORADOR_MECHANIC_GUIDE[mechanic]?.skill.length).toBeGreaterThan(20)
      expect(EXPLORADOR_MECHANIC_GUIDE[mechanic]?.home.length).toBeGreaterThan(20)
    }
    for (const chave of CHAVES) {
      const it = item(chave)
      const p = PASSO[chave]
      const textos = TEXTOS[chave]
      if (!p || !textos) throw new Error(chave)
      const config = cfg(it)
      expect(it.config.mechanic).toBe(textos.mechanic as never)
      expect(config.momento).toBe(Number(chave.slice(-1)))
      expect(config.tema).toBe(TEMAS[Number(chave[0])] ?? '')
      expect(config.plano).toEqual(textos.plano)
      expect(it.prompt).toBe(textos.prompt)
      expect(it.hints).toEqual([textos.dica])
      expect(it.rever).toBe(textos.rever)
      // Nem o “Por quê?”, nem a revisão, nem a fronteira: o Realizador leva a uma situação nova.
      for (const outro of ['porque', 'revisao', 'fronteira'] as const) {
        expect(config[outro]).toBeUndefined()
        expect(sol(it)[outro]).toBeUndefined()
      }
      expect(config.previsao.pergunta).toBe(p.prever)
      expect(config.previsao.opcoes).toEqual(p.opcoes)
      expect(config.situacao.contexto).toBe(p.contexto)
      expect(config.situacao.pedido).toBeUndefined()
      expect(config.situacao.metodos).toEqual(p.metodos)
      expect(config.situacao.pergunta).toBe(p.pergunta)
      expect(config.situacao.razoes).toEqual(p.razoes)
      expect(sol(it).previsao).toBe(p.previsao)
      expect(sol(it).situacao.metodo).toBe(p.metodo)
      expect(sol(it).situacao.certa).toBe(p.certa)
      expect(sol(it).explanation).toBe(p.festa)
      expect(sol(it).situacao.falas[p.certa]).toBe(p.festa)
      // Um dos caminhos errados é o da experiência de vida.
      expect(Object.values(p.outrosCaminhos).some((f) => /Faz sentido na vida/.test(f))).toBe(true)
    }
    // Os números dos protótipos.
    expect(reaVistasTotal(cfg(item('3-1')) as never)).toBe(9)
    expect(reaVistasTotal(cfg(item('3-2')) as never)).toBe(15)
    expect(reaBarrasCertos(cfg(item('4-1')) as never)).toEqual([10, 5])
    expect(reaBarrasCertos(cfg(item('4-2')) as never)).toEqual([4])
    expect(reaFiosCertos(cfg(item('5-1')) as never)).toEqual([200, 35])
    expect(reaFiosCertos(cfg(item('5-2')) as never)).toEqual([35])
  })

  test('cada momento: válido, pede a previsão, depois a situação; caminhos, razões e a festa', () => {
    for (const chave of CHAVES) {
      const it = item(chave)
      const p = PASSO[chave]
      if (!p) throw new Error(chave)
      const config = FaiscaGameConfigSchema.parse(it.config)
      const solution = FaiscaGameSolutionSchema.parse(it.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        registro: [],
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const outro of ['porque', 'revisaoLinha', 'fronteiraCaso'])
        expect(start.play).not.toHaveProperty(outro)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      // A jogada inicial não passa: pede a previsão.
      const inicio = evaluateFaiscaGame(config, solution, start)
      expect(inicio).toMatchObject({ result: 'not_yet', feedback: p.prever })
      expect(inicio.marks).toEqual(['previsao'])
      const brinquedo = BRINQUEDO[chave] ?? {}
      // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
      expect(check(it, brinquedo).marks).toEqual(['previsao'])
      // Com a previsão e o brinquedo certo: leva à situação e compara com a previsão.
      const pronto = { ...brinquedo, previsao: p.previsao }
      const certa = check(it, pronto)
      expect(certa).toMatchObject({ result: 'not_yet', feedback: K_SITUACAO_PEDIDO })
      expect(certa.marks).toEqual(['situacao', 'previsao-certa'])
      const outra = check(it, { ...brinquedo, previsao: p.previsao === 0 ? 1 : 0 })
      expect(outra.marks).toEqual(['situacao', 'previsao-diferente'])
      // Um caminho que não usa a mesma matemática devolve a sua fala exata; decide na hora.
      expect(decides(it, pronto, { ...pronto, situacaoMetodo: 0 })).toBe(true)
      expect(Object.keys(p.outrosCaminhos)).toHaveLength(2)
      for (const [i, fala] of Object.entries(p.outrosCaminhos)) {
        const caminho = check(it, { ...pronto, situacaoMetodo: Number(i) })
        expect(caminho.result).toBe('not_yet')
        expect(caminho.feedback).toBe(fala)
        expect(caminho.marks).toEqual(['situacao', `situacao-metodo-${i}`, 'previsao-certa'])
      }
      // O caminho certo devolve a fala dele e pede a razão.
      const achou = { ...pronto, situacaoMetodo: p.metodo }
      const razao = check(it, achou)
      expect(razao).toMatchObject({ result: 'not_yet', feedback: p.falaMetodo })
      expect(razao.marks).toEqual(['situacao', 'situacao-razao', 'previsao-certa'])
      // Cada razão errada devolve o seu porquê exato.
      expect(Object.keys(p.errados)).toHaveLength(2)
      for (const [i, fala] of Object.entries(p.errados)) {
        expect(decides(it, achou, { ...achou, situacaoRazao: Number(i) })).toBe(true)
        const errado = check(it, { ...achou, situacaoRazao: Number(i) })
        expect(errado.result).toBe('not_yet')
        expect(errado.feedback).toBe(fala)
        expect(errado.marks).toEqual([
          'situacao',
          'situacao-razao',
          `situacao-razao-${i}`,
          'previsao-certa',
        ])
      }
      // A certa passa, com a fala da festa.
      const vence = check(it, { ...achou, situacaoRazao: p.certa })
      expect(vence).toMatchObject({ result: 'passed', feedback: p.festa })
      // Antes do brinquedo certo, tocar na situação não adianta.
      expect(check(it, { previsao: 0, situacaoMetodo: p.metodo }).result).toBe('not_yet')
      // A solução fica no servidor.
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: it.prompt,
        hints: it.hints,
        config: it.config,
        solution: it.solution,
      })
      const learner = JSON.stringify(toLearnerActivityInteraction(definition))
      expect(learner).not.toContain('"solution"')
      for (const privado of [
        'explanation',
        'falas',
        'falasMetodos',
        'erros',
        'certo',
        'certa',
        'outro',
        'realce',
      ])
        expect(learner).not.toContain(`"${privado}"`)
      // O prompt é a primeira fala do brinquedo, depois da previsão.
      const comeco = check(it, { previsao: p.previsao })
      expect(comeco.feedback).toBe(it.prompt)
      expect(comeco.marks).toEqual(['etapa-1'])
    }
  })

  test('R03 M1, colunas 2, 3 e 4: de frente conta, “? + ? + ? =” → 9 (3, 4, 12, 24 e outro voltam)', () => {
    const c = '3-1'
    const config = cfg(item(c)) as never
    passo(c, { vista: 'cima' }, reaVistasFala.comeco(config), ['etapa-1'])
    passo(
      c,
      { vista: 'frente', viuFrente: true },
      'De frente aparece a altura. Toque em cada coluna para contar.',
      ['etapa-2'],
    )
    passo(
      c,
      { vista: 'frente', viuFrente: true, contadas: [1, 0] },
      'De frente aparece a altura. Toque em cada coluna para contar.',
      ['etapa-2'],
    )
    const contou = { vista: 'frente', viuFrente: true, contadas: [1, 0, 2] }
    passo(c, contou, 'As 3 colunas contadas. Complete o registro: quantos cubinhos ao todo?', [
      'etapa-3',
    ])
    const erros: readonly (readonly [number, string, readonly string[]])[] = [
      [3, '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.', ['cima']],
      [4, '4 é só a coluna mais alta. As outras também têm cubinhos.', ['alta']],
      [
        12,
        'Nem toda coluna tem 4: os tracejados não existem. Conte cada coluna como ela é.',
        ['cheias'],
      ],
      [24, 'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.', []],
      [8, 'Confira o registro: a soma das três alturas.', []],
    ]
    for (const [valor, fala, realce] of erros)
      passo(c, { ...contou, registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', ...realce])
    // O número decide; trocar a vista e contar não.
    expect(decides(item(c), { vista: '3d' }, { vista: 'frente', viuFrente: true })).toBe(false)
    expect(decides(item(c), { viuFrente: true }, { viuFrente: true, contadas: [0] })).toBe(false)
    expect(decides(item(c), contou, { ...contou, registro: [9] })).toBe(true)
    // Jogadas impossíveis: contar sem ver de frente, o total antes das 3 colunas, 3 algarismos.
    invalida(item(c), { contadas: [0] })
    invalida(item(c), { vista: 'frente' })
    invalida(item(c), { vista: 'frente', viuFrente: true, contadas: [0, 1], registro: [9] })
    invalida(item(c), { ...contou, registro: [123] })
    invalida(item(c), { ...contou, contadas: [0, 0] })
    invalida(item(c), { ...contou, contadas: [3] })
  })

  test('R03 M2, colunas 4, 5 e 6: o teclado já pede o total → 15 (3, 6, 18 e outro voltam)', () => {
    const c = '3-2'
    const config = cfg(item(c)) as never
    passo(c, {}, reaVistasFala.comeco(config), ['etapa-1'])
    passo(c, { vista: 'frente', viuFrente: true }, 'De frente aparece a altura de cada coluna.', [
      'etapa-2',
    ])
    const erros: readonly (readonly [number, string, readonly string[]])[] = [
      [3, '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.', ['cima']],
      [6, '6 é só a coluna mais alta. As outras também têm cubinhos.', ['alta']],
      [
        18,
        'Nem toda coluna tem 6: os tracejados não existem. Conte cada coluna como ela é.',
        ['cheias'],
      ],
      [14, 'Olhe de frente e some a altura de cada coluna.', []],
    ]
    // Sem as parcelas: dá para digitar sem ver de frente nem contar.
    for (const [valor, fala, realce] of erros)
      passo(c, { registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-1', ...realce])
    passo(
      c,
      { vista: 'frente', viuFrente: true, contadas: [0], registro: [14] },
      'Olhe de frente e some a altura de cada coluna.',
      ['lacuna', 'lacuna-0', 'etapa-2'],
    )
    expect(decides(item(c), {}, { registro: [6] })).toBe(true)
    invalida(item(c), { registro: [150] })
  })

  test('R04 M1, 2 peças + 2 = 12: monta, tira as 2, “12 − 2 = ☐☐” → 10 e “10 ÷ 2 = ☐” → 5', () => {
    const c = '4-1'
    const config = cfg(item(c)) as never
    passo(c, { desenho: [0] }, reaBarrasFala.comeco(config), ['etapa-1'])
    passo(c, { desenho: [0, 1] }, reaBarrasFala.comeco(config), ['etapa-1'])
    const montou = { desenho: [0, 3, 1] }
    passo(
      c,
      montou,
      'O desenho fecha com o total 12. Agora desfaça de trás para frente: toque no bloco que sai primeiro.',
      ['etapa-2'],
    )
    const tirou = { ...montou, fora: 3 }
    passo(c, tirou, 'Saíram 2 do desenho e do total. Registro: quanto sobra para as 2 peças?', [
      'etapa-2',
    ])
    // Qualquer erro em “12 − 2” faz o total piscar.
    passo(c, { ...tirou, registro: [14] }, 'Tiramos 2: o total diminui, não aumenta.', [
      'lacuna',
      'lacuna-0',
      'etapa-2',
      'total',
    ])
    passo(c, { ...tirou, registro: [9] }, 'Conte os quadradinhos do total que ficaram sem risco.', [
      'lacuna',
      'lacuna-0',
      'etapa-2',
      'total',
    ])
    passo(
      c,
      { ...tirou, registro: [10] },
      'Isso: as 2 peças juntas valem 10. Agora reparta em 2 partes iguais.',
      ['etapa-3'],
    )
    passo(c, { ...tirou, registro: [10, 8] }, 'Repartir em 2 não é tirar 2: são 2 partes iguais.', [
      'lacuna',
      'lacuna-1',
      'etapa-3',
    ])
    passo(
      c,
      { ...tirou, registro: [10, 6] },
      'Reparta 10 em 2 partes iguais: uma para cada peça.',
      ['lacuna', 'lacuna-1', 'etapa-3'],
    )
    // Montar e tirar não decidem; o número sim.
    expect(decides(item(c), { desenho: [0] }, { desenho: [0, 1] })).toBe(false)
    expect(decides(item(c), montou, tirou)).toBe(false)
    expect(decides(item(c), tirou, { ...tirou, registro: [10] })).toBe(true)
    // Jogadas impossíveis: a 3ª peça, o bloco de 4, dois blocos, tirar a peça, tirar antes de
    // montar, o número antes de tirar, 2 algarismos em “÷ 2”, a 2ª lacuna antes da 1ª.
    invalida(item(c), { desenho: [0, 1, 2] })
    invalida(item(c), { desenho: [0, 4] })
    invalida(item(c), { desenho: [3, 4] })
    invalida(item(c), { ...montou, fora: 0 })
    invalida(item(c), { desenho: [0, 3], fora: 3 })
    invalida(item(c), { ...montou, fora: 4 })
    invalida(item(c), { ...montou, registro: [10] })
    invalida(item(c), { ...tirou, registro: [10, 55] })
    invalida(item(c), { ...tirou, registro: [null, 5] })
  })

  test('R04 M2, 2 peças + 4 = 12: monta, tira as 4 e “cada peça = ☐☐” → 4 (8, 6, 16 e outro voltam)', () => {
    const c = '4-2'
    const montou = { desenho: [4, 2, 0] }
    passo(
      c,
      montou,
      'O desenho fecha com o total 12. Agora desfaça de trás para frente: toque no bloco que sai primeiro.',
      ['etapa-2'],
    )
    const tirou = { ...montou, fora: 4 }
    passo(c, tirou, 'Saíram as 4. Agora reparta o que sobrou: quanto vale cada peça?', ['etapa-3'])
    const erros: readonly (readonly [number, string])[] = [
      [8, '8 é das 2 peças juntas. Reparta em 2.'],
      [6, '12 ÷ 2 reparte as unidades junto. Elas já saíram: reparta só o que sobrou.'],
      [16, 'De trás para frente, as 4 unidades saem do total: 12 − 4, não 12 + 4.'],
      [3, 'Tire as 4 do total e reparta o resto em 2.'],
    ]
    for (const [valor, fala] of erros)
      passo(c, { ...tirou, registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', 'total'])
    invalida(item(c), { desenho: [3, 0, 1] })
    invalida(item(c), { ...montou, fora: 2 })
    invalida(item(c), { ...tirou, registro: [4, 2] })
  })

  test('R04: as recusas do desenho e as falas da tela são as do protótipo', () => {
    const m1 = cfg(item('4-1')) as never
    const m2 = cfg(item('4-2')) as never
    expect(reaBarrasRecusa(m1, [0, 1], 2)).toBe(
      'A pergunta fala de duas peças iguais. Uma terceira muda a relação.',
    )
    expect(reaBarrasRecusa(m1, [0], 4)).toBe(
      'A pergunta diz 2 unidades a mais, não 4. O desenho guarda os números da pergunta.',
    )
    expect(reaBarrasRecusa(m2, [], 3)).toBe(
      'A pergunta diz 4 unidades a mais, não 2. O desenho guarda os números da pergunta.',
    )
    expect(reaBarrasRecusa(m1, [3], 4)).toBe(
      'As unidades a mais já estão no desenho. Um bloco basta.',
    )
    expect(reaBarrasRecusa(m1, [0], 1)).toBeNull()
    expect(reaBarrasRecusa(m1, [0], 3)).toBeNull()
    expect(reaBarrasCompleto(m1, [0, 3, 1])).toBe(true)
    expect(reaBarrasCompleto(m2, [0, 3, 1])).toBe(false)
    expect(reaBarrasFala.entrou(m1, 0)).toBe('Uma peça no desenho. Falta o resto da relação.')
    expect(reaBarrasFala.entrou(m2, 4)).toBe('As 4 unidades estão no desenho. E as peças?')
    expect(reaBarrasFala.pecaAntes).toBe(
      'De trás para frente: as unidades foram somadas por último, então saem primeiro.',
    )
    expect(reaBarrasFala.semBloco).toBe('Escolha um bloco embaixo e depois toque aqui.')
    expect(reaBarrasFala.foraDaFaixa).toBe('Solte o bloco na faixa do desenho, embaixo do total.')
    expect(reaBarrasFala.voltou).toBe('O bloco voltou para baixo.')
    expect(reaBarrasFala.escolheu).toBe('Agora toque na faixa do desenho.')
    expect(reaBarrasFala.confere(m1)).toBe('Cada peça vale 5. Confira: 5 + 5 + 2 = 12.')
    expect(reaBarrasFala.confere(m2)).toBe('Cada peça vale 4. Confira: 4 + 4 + 4 = 12.')
  })

  test('R05 M1, 2 m e 235 cm: troca os metros, “2 m = ☐☐☐ cm” → 200, alinha e “235 − 200” → 35', () => {
    const c = '5-1'
    const config = cfg(item(c)) as never
    passo(c, { trocados: [1] }, reaFiosFala.comeco(config), ['etapa-1'])
    const trocou = { trocados: [1, 0] }
    passo(c, trocou, 'Os 2 metros viraram blocos de 100 cm. Registro: 2 m são quantos cm?', [
      'etapa-1',
    ])
    const metros: readonly (readonly [number, string])[] = [
      [20, '1 m tem 100 cm, não 10. Some os dois blocos.'],
      [2, '2 é a medida em metros. Em cm, cada metro vira 100.'],
      [210, 'Some os blocos: 100 cm cada.'],
    ]
    for (const [valor, fala] of metros)
      passo(c, { ...trocou, registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-1'])
    const emCm = { ...trocou, registro: [200] }
    passo(
      c,
      emCm,
      'Isso: 2 m = 200 cm. Agora alinhe os começos: leve o fio B até a linha do começo.',
      ['etapa-2'],
    )
    const alinhou = { ...emCm, alinhado: true }
    passo(
      c,
      alinhou,
      'Começos alinhados. A sobra do fio B é a diferença. Registro: quantos cm ela mede?',
      ['etapa-3'],
    )
    const dif: readonly (readonly [number, string])[] = [
      [233, '235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.'],
      [435, 'Isso soma os dois fios. A diferença é só a sobra além do fio A.'],
      [235, '235 é a medida de um fio. A pergunta é a diferença entre eles.'],
      [200, '200 é a medida de um fio. A pergunta é a diferença entre eles.'],
      [45, 'Conte a sobra: de 200 cm até 235 cm.'],
    ]
    for (const [valor, fala] of dif)
      passo(c, { ...alinhou, registro: [200, valor] }, fala, ['lacuna', 'lacuna-1', 'etapa-3'])
    // Trocar e alinhar não decidem; o número sim.
    expect(decides(item(c), { trocados: [0] }, trocou)).toBe(false)
    expect(decides(item(c), emCm, alinhou)).toBe(false)
    expect(decides(item(c), trocou, emCm)).toBe(true)
    // Jogadas impossíveis: um 3º metro, o registro antes de trocar, alinhar antes do registro
    // certo, a diferença antes de alinhar, 4 algarismos.
    invalida(item(c), { trocados: [0, 2] })
    invalida(item(c), { trocados: [0], registro: [200] })
    invalida(item(c), { ...trocou, alinhado: true })
    invalida(item(c), { ...trocou, registro: [20], alinhado: true })
    invalida(item(c), { ...emCm, registro: [200, 35] })
    invalida(item(c), { ...alinhou, registro: [200, 1000] })
  })

  test('R05 M2, 4 m e 435 cm: troca, alinha e digita só a diferença → 35 (431, 835, 435, 400 voltam)', () => {
    const c = '5-2'
    const trocou = { trocados: [0, 1, 2, 3] }
    passo(c, trocou, 'Tudo em cm. Agora alinhe os começos: leve o fio B até a linha do começo.', [
      'etapa-2',
    ])
    const alinhou = { ...trocou, alinhado: true }
    passo(c, alinhou, 'Começos alinhados. Quantos cm o fio B tem a mais?', ['etapa-3'])
    const dif: readonly (readonly [number, string])[] = [
      [431, '435 está em cm e 4 em metros: misturou unidades. 4 m = 400 cm.'],
      [835, 'Isso soma os dois fios. A diferença é só a sobra além do fio A.'],
      [435, '435 é a medida de um fio. A pergunta é a diferença entre eles.'],
      [400, '400 é a medida de um fio. A pergunta é a diferença entre eles.'],
      [30, 'Passe 4 m para cm e veja quanto o fio B passa do fio A.'],
    ]
    for (const [valor, fala] of dif)
      passo(c, { ...alinhou, registro: [valor] }, fala, ['lacuna', 'lacuna-0', 'etapa-3'])
    invalida(item(c), { trocados: [0, 1, 2], alinhado: true })
    invalida(item(c), { ...trocou, registro: [35] })
    invalida(item(c), { ...alinhou, registro: [35, 1] })
  })

  test('R05: as falas da tela são as do protótipo', () => {
    expect(reaFiosFala.outroMetro).toBe('1 m = 100 cm. Agora o outro metro.')
    expect(reaFiosFala.jaTrocado).toBe('Esse metro já virou 100 cm. Troque o outro.')
    expect(reaFiosFala.fioAntes).toBe(
      'O fio B já está em cm. Primeiro tudo em cm: troque os metros do fio A.',
    )
    expect(reaFiosFala.comecoAntes).toBe(
      'Este é o começo dos fios. Primeiro troque os metros por cm.',
    )
    expect(reaFiosFala.semFio).toBe('Toque no fio B e depois aqui no começo.')
    expect(reaFiosFala.escolheuFio).toBe('Agora toque na linha do começo.')
    expect(reaFiosFala.soltouFora).toBe(
      'Alinhe o começo do fio B com o começo do fio A: só assim a sobra é a diferença.',
    )
    const m1 = cfg(item('3-1')) as never
    expect(reaVistasFala.vista(m1, 'cima', 0)).toBe(
      'De cima: 3 quadrados, um por coluna. A altura não aparece.',
    )
    expect(reaVistasFala.vista(m1, '3d', 0)).toBe(
      'Em 3D, cada cubinho mostra só algumas faces. Qual vista mostra a altura?',
    )
    expect(reaVistasFala.topo).toBe(
      'De cima, só o topo desta coluna. Olhe de frente para ver a altura.',
    )
    expect(reaVistasFala.coluna(m1, 3)).toBe('Esta coluna tem 3 cubinhos. E as outras?')
    expect(reaVistasFala.coluna(cfg(item('3-2')) as never, 4)).toBe('Esta coluna tem 4 cubinhos.')
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (chave: string): Record<string, unknown> => ({ ...item(chave).config })
    const bad: unknown[] = [
      { ...c('3-1'), alturas: [2, 3] },
      { ...c('3-1'), alturas: [2, 4, 4] },
      { ...c('3-1'), alturas: [2, 3, 7] },
      { ...c('4-1'), blocos: [3, 4] },
      { ...c('4-1'), unidades: 3, blocos: [3] },
      { ...c('4-1'), registro: 'outro' },
      { ...c('5-1'), centimetros: 200 },
      { ...c('5-1'), centimetros: 300 },
      { ...c('5-2'), metros: 5 },
      { ...c('5-1'), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [item('3-1'), { registro: [{ certo: 10 }] }],
      [item('3-1'), { realce: [{ valor: 5, marca: 'cima' }] }],
      [item('4-1'), { registro: [{ certo: 10 }] }],
      [item('4-1'), { realce: [{ lacuna: 1, valor: 14, marca: 'total' }] }],
      [item('4-2'), { registro: [{ certo: 5 }] }],
      [item('5-1'), { registro: [{ certo: 35 }] }],
      [item('5-2'), { situacao: undefined }],
      [item('5-2'), { previsao: undefined }],
    ]
    for (const [it, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(it.config),
          FaiscaGameSolutionSchema.parse({ ...it.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a situação, nunca o porquê junto.
    const comPorque = {
      ...item('3-1').config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    const solComPorque = { ...item('3-1').solution, porque: { certo: 0, falas: ['a', 'b', 'c'] } }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse(solComPorque),
      ),
    ).not.toBeNull()
  })
})
