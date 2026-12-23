import { describe, expect, test } from 'bun:test'
import { AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  EXPLORADOR_MECHANIC_LABELS,
  isAulaExploradorMechanic,
} from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { temaRealizador } from '../src/activity-games/explorador/rr-comum'
import {
  reaCaminhosCertos,
  reaDuracaoFala,
  reaMapaFala,
  reaPassaFala,
  reaPassaNumeros,
} from '../src/activity-games/explorador/y2'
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

type Chave = '6-1' | '6-2' | '10-1' | '10-2' | '14-1' | '14-2'
const momento = (chave: Chave): AulaFaiscaMomento => {
  const [aula, m] = chave.split('-').map(Number)
  const item = Y2_AULAS[aula ?? 0]?.[(m ?? 1) - 1]
  if (!item) throw new Error(`Momento ausente: ${chave}`)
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
  porque?: unknown
  revisao?: unknown
  fronteira?: unknown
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

/**
 * O passo do Realizador de cada momento, como nos protótipos `r06.py`, `r10.py` e `r14.py`
 * (`PREVER`, `SITUACAO`, `MSG` e `PLANO`): a previsão e a opção que acontece; a situação, os
 * caminhos e a fala de cada um, o caminho da mesma matemática, a pergunta, as razões e o porquê
 * das erradas; a festa (`MSG.ok` no momento 1, `MSG.fim` no 2), a dica, o "No vídeo:" e o plano.
 */
const PASSO: Readonly<
  Record<
    Chave,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      contexto: string
      metodos: readonly string[]
      falasMetodos: readonly string[]
      metodo: number
      pergunta: string
      razoes: readonly string[]
      porques: Readonly<Record<string, string>>
      certa: number
      festa: string
      dica: string
      rever: string
      plano: readonly string[]
    }>
  >
> = {
  '6-1': {
    prever: 'De (0,0) a (2,2), só → ou ↑: todos os caminhos passam por (1,1)?',
    opcoes: ['Todos passam', 'Nem todos'],
    previsao: 1,
    contexto:
      'Um entregador vai 2 quadras a leste e 2 ao norte, sem voltar. A esquina do meio está em obras. Quantos trajetos a evitam?',
    metodos: [
      'Seguir o desvio que o aplicativo mostrar',
      'Total menos os que passam: 6 − 2 × 2',
      'Nenhum: todo trajeto cruza o meio',
    ],
    falasMetodos: [
      'Faz sentido na vida, mas não responde: a pergunta é quantos trajetos evitam a esquina.',
      'É a mesma matemática da aula: 6 trajetos, 2 × 2 = 4 passam pela obra. Evitam 2.',
      'Nem todos cruzam o meio: pela borda, leste, leste, norte, norte desvia da obra.',
    ],
    metodo: 1,
    pergunta: 'O que garante que são 2 trajetos?',
    razoes: [
      'Porque a obra fica bem no meio do caminho.',
      'Porque metade dos trajetos desvia.',
      'Cada trajeto passa ou não pela obra: 6 − 4 = 2, sem contar duas vezes.',
    ],
    porques: {
      '0': 'A posição sozinha não conta trajetos. A conta é total menos os que passam: 6 − 4.',
      '1': 'Não é metade: dos 6, só 2 desviam. Com a obra em outra esquina, o número muda.',
    },
    certa: 2,
    festa: 'Isso! Passam 4 por (1,1), de 6 caminhos: 2 evitam o ponto.',
    dica: 'Conte em dois trechos: até (1,1) e de (1,1) até a estrela. Depois junte.',
    rever: 'No vídeo: 2 caminhos até (1,1) e 2 depois: passam 4. São 6 ao todo; evitam 2.',
    plano: ['Marcar (1,1)', 'Passam por ele', 'Total e evitam'],
  },
  '6-2': {
    prever: 'Antes, 2 → e 2 ↑ davam 6 caminhos. Com 4 → e 2 ↑, quantos são?',
    opcoes: ['Até 8', 'Entre 9 e 12', 'Mais de 12'],
    previsao: 2,
    contexto:
      'Um time vai jogar 6 partidas. De quantas maneiras pode terminar com exatamente 2 vitórias e 4 derrotas, em qualquer ordem?',
    metodos: [
      'Como na malha: 4 de um tipo e 2 do outro',
      'Multiplicar: 4 × 2 = 8',
      'Ver o resultado da temporada passada',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: cada ordem é um caminho de 4 → e 2 ↑. São 15 maneiras.',
      '4 × 2 não conta as ordens: as 2 vitórias podem cair em 15 pares de jogos diferentes.',
      'Faz sentido na vida, mas não responde: a pergunta é quantas ordens são possíveis.',
    ],
    metodo: 0,
    pergunta: 'Por que dá para confiar em 15?',
    razoes: [
      'Porque 6 partidas dão sempre 15 ordens.',
      'Porque o time costuma ganhar 1 em cada 3 jogos.',
      'Cada ordem é um caminho de 4 → e 2 ↑ na malha: são os 15 da aula.',
    ],
    porques: {
      '0': 'Não sempre: com 3 vitórias e 3 derrotas, as mesmas 6 partidas dão 20 ordens.',
      '1': 'Isso é o histórico do time, não a conta. A pergunta é quantas ordens existem.',
    },
    certa: 2,
    festa: 'Isso! 15 caminhos de 6 passos chegam à estrela.',
    dica: 'Some o número de baixo com o da esquerda, linha por linha, até a estrela.',
    rever: 'No vídeo: marque partida, destino e os movimentos permitidos antes de contar.',
    plano: ['Somar as entradas', 'Chegar à estrela'],
  },
  '10-1': {
    prever: 'Todo caminho até a estrela tem 5 passos. Quantos caminhos diferentes existem?',
    opcoes: ['5, um por passo', 'Mais que 5'],
    previsao: 1,
    contexto:
      'Numa pizzaria, você escolhe 2 coberturas diferentes entre 5. Quantas pizzas de 2 coberturas dá para montar?',
    metodos: [
      'Escolher 2 lugares entre 5: C(5,2)',
      'Multiplicar 5 × 4',
      'Pedir a sugestão do garçom',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: como os 2 passos para cima entre 5. C(5,2) = 10 pizzas.',
      '5 × 4 = 20 conta cada pizza duas vezes: tomate com milho é a mesma que milho com tomate.',
      'Faz sentido na pizzaria, mas não responde: a sugestão não diz quantas pizzas existem.',
    ],
    metodo: 0,
    pergunta: 'O que garante as 10 pizzas?',
    razoes: [
      'Cada cobertura combina com 4, e 5 × 4 dá o total.',
      'A ordem não importa: é escolher 2 lugares em 5, como os passos.',
      'São 5 coberturas, então dá 5 pizzas.',
    ],
    porques: {
      '0': '5 × 4 conta cada pizza 2 vezes, uma em cada ordem: 20 ÷ 2 = 10.',
      '2': 'Isso confunde o tamanho com a contagem: cada pizza usa 2 coberturas, e as duplas são 10.',
    },
    certa: 1,
    festa: 'Isso! 10 caminhos chegam à estrela: 3 para a direita e 2 para cima.',
    dica: 'Some o número de baixo com o da esquerda.',
    rever:
      'No vídeo: ponha 1 no ponto inicial e, em cada encontro, some as contagens das entradas.',
    plano: ['Um caminho', 'Somar as entradas', 'Chegar à estrela'],
  },
  '10-2': {
    prever: 'Agora são 4 para a direita, e não 3. Os 10 caminhos passam a ser…',
    opcoes: ['11, só um a mais', 'Bem mais que 11'],
    previsao: 1,
    contexto:
      'Numa semana de 6 dias de trabalho, cada pessoa escolhe 2 dias de folga. De quantas formas dá para escolher?',
    metodos: [
      'Folgar nos dias de menos movimento',
      'Escolher 2 dias entre 6: C(6,2)',
      'Multiplicar 6 dias × 2 folgas',
    ],
    falasMetodos: [
      'Faz sentido no trabalho, mas não responde: a pergunta é quantas escolhas existem.',
      'É a mesma matemática da aula: 2 dias entre 6, como 2 passos para cima entre 6. São 15.',
      '6 × 2 = 12 não conta pares de dias: cada escolha é uma dupla de dias entre os 6.',
    ],
    metodo: 1,
    pergunta: 'Por que confiar em 15 formas?',
    razoes: [
      'A folga ocupa 2 dos 6 dias: 6 − 2 = 4 formas.',
      'Um dia a mais dá 1 forma a mais: de 5 para 6 dias, 10 vira 11.',
      'Listando: o 1º dia faz par com 5, o 2º com mais 4… 5+4+3+2+1 = 15.',
    ],
    porques: {
      '0': '4 são os dias de trabalho, não as escolhas. Isso confunde tamanho com contagem.',
      '1': 'O dia novo faz par com cada um dos 5 dias antigos: 10 + 5 = 15, não 11.',
    },
    certa: 2,
    festa: 'Isso! 15 caminhos chegam à estrela.',
    dica: 'Some o número de baixo com o da esquerda.',
    rever: 'No vídeo: em cada encontro, some as contagens das entradas possíveis.',
    plano: ['Somar as entradas', 'Chegar à estrela'],
  },
  '14-1': {
    prever: 'De 8h20 até 10h10: dura mais ou menos que 2 horas?',
    opcoes: ['Mais de 2 h', 'Menos de 2 h'],
    previsao: 1,
    contexto: 'Um ônibus sai às 7h45 e chega às 9h20. Quanto tempo dura a viagem, em minutos?',
    metodos: [
      'Fazer 9,20 − 7,45 = 1,75 hora',
      'Ir até as 8h, somar a hora inteira e o resto',
      'Olhar o tempo que o aplicativo mostra',
    ],
    falasMetodos: [
      'Hora não é base 100: 1 hora tem 60 minutos. 9,20 − 7,45 mistura as unidades.',
      'É a mesma matemática da aula: 15 até as 8h, mais 60, mais 20. São 95 minutos.',
      'Faz sentido na vida, mas não responde: os horários de saída e chegada já dão a duração.',
    ],
    metodo: 1,
    pergunta: 'Por que parar na hora cheia ajuda?',
    razoes: [
      'Na hora cheia os minutos zeram: dali em diante, cada hora vale 60 minutos.',
      'Porque o ônibus faz uma parada às 8h.',
      'Porque toda viagem dura menos de 2 horas.',
    ],
    porques: {
      '1': 'A hora cheia é um marco da conta, não da viagem: serve para qualquer horário.',
      '2': 'Não há essa regra: de 7h45 até 10h20 são 155 minutos, mais de 2 horas.',
    },
    certa: 0,
    festa: 'Isso! 40 + 60 + 10 = 110 minutos, de 8h20 até 10h10.',
    dica: 'Ande de 10 em 10 até as 9h. Depois use o +1 hora.',
    rever: 'No vídeo: das 8h20 às 9h são 40 minutos; mais 70 até 10h10: 110.',
    plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
  },
  '14-2': {
    prever: 'Agora começa às 8h30, 10 minutos depois. A duração…',
    opcoes: ['Aumenta 10 min', 'Diminui 10 min', 'Fica igual'],
    previsao: 1,
    contexto:
      'Uma pessoa entra no trabalho às 13h50 e sai às 18h05. Quantos minutos ela trabalhou?',
    metodos: [
      'Até as 14h, mais as horas inteiras, mais o resto',
      'Fazer 18,05 − 13,50 = 4,55 horas',
      'Confiar no registro do ponto',
    ],
    falasMetodos: [
      'É a mesma matemática da aula: 10 até as 14h, mais 240, mais 5. São 255 minutos.',
      'Isso trata a hora como 100 minutos. De 13h50 até 18h05 não são 4h55.',
      'Faz sentido na vida, mas não responde: a pergunta é conferir a conta dos minutos.',
    ],
    metodo: 0,
    pergunta: 'Como conferir os 255 minutos?',
    razoes: [
      'Porque 4 horas são 400 minutos.',
      'Porque o expediente da tarde sempre tem 4 horas.',
      'Voltando ao início: 13h50 + 255 min = 13h50 + 4h15 = 18h05.',
    ],
    porques: {
      '0': '1 hora tem 60 minutos: 4 horas são 240, não 400.',
      '1': 'Não há essa regra: de 13h50 até 17h05 são 195 minutos.',
    },
    certa: 2,
    festa: '100 minutos! 30 até as 9h, mais 60, mais 10.',
    dica: 'Primeiro chegue à hora cheia. Uma hora tem 60 minutos, não 100.',
    rever: 'No vídeo: avance até a hora cheia, conte as horas e complete os minutos restantes.',
    plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
  },
}

/** A 1ª fala de cada momento (depois da previsão), como o `rodada(r)` do protótipo. */
const PROMPT: Readonly<Record<Chave, string>> = {
  '6-1': 'Caminhos de (0,0) a (2,2), só → ou ↑. Primeiro, toque no ponto (1,1).',
  '6-2':
    'Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
  '10-1': 'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
  '10-2':
    'Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar.',
  '14-1': 'A sessão começa às 8h20 e termina às 10h10. Ande pela linha do tempo até a bandeira.',
  '14-2': 'Agora começa às 8h30 e termina às 10h10. Ande e depois digite o total.',
}

const MECANICA: Readonly<Record<Chave, string>> = {
  '6-1': 'aula_rea_caminhos',
  '6-2': 'aula_rea_caminhos',
  '10-1': 'aula_rea_caminhos',
  '10-2': 'aula_rea_caminhos',
  '14-1': 'aula_rea_duracao',
  '14-2': 'aula_rea_duracao',
}

/** A jogada do brinquedo que chega ao fim (sem a previsão e a situação). */
const BRINQUEDO: Readonly<Record<Chave, Record<string, unknown>>> = {
  '6-1': { marcou: true, multiplicou: true, registro: [2, 2, 4, 6, 2] },
  '6-2': { tocados: [0, 1, 2, 3], registro: [3, 6, 10, 15] },
  '10-1': { caminho: 'RURUR', registro: [4, 6, 10] },
  '10-2': { tocados: [0, 1, 2, 3], registro: [3, 6, 10, 15] },
  '14-1': { chegou: 130, registro: [110] },
  '14-2': { chegou: 130, registro: [100] },
}
const CHAVES = Object.keys(PASSO) as Chave[]

/** Com a previsão feita: o passo do brinquedo devolve a fala exata e as marcas exatas. */
const passo = (
  chave: Chave,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[],
) => {
  const result = check(momento(chave), { previsao: PASSO[chave].previsao, ...patch })
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  expect(result.marks ?? []).toEqual([...marks])
}

describe('aulas do Realizador, grupo y2 (R06 e R10 caminhos, R14 duração)', () => {
  test('as aulas 6, 10 e 14 têm os dois momentos, com o plano, o tema e o passo do Realizador', () => {
    expect(Object.keys(Y2_AULAS).map(Number)).toEqual([6, 10, 14])
    for (const aula of [6, 10, 14])
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(Y2_AULAS[aula] as never)
    for (const chave of CHAVES) {
      const item = momento(chave)
      const p = PASSO[chave]
      const config = cfg(item)
      expect(config.mechanic).toBe(MECANICA[chave])
      expect(isAulaExploradorMechanic(config.mechanic)).toBe(true)
      expect(EXPLORADOR_MECHANIC_LABELS[config.mechanic as never]).toBeTruthy()
      expect(config.momento).toBe(Number(chave.split('-')[1]))
      expect(config.tema).toBe(temaRealizador(Number(chave.split('-')[0])))
      expect(config.plano).toEqual(p.plano)
      expect(item.prompt).toBe(PROMPT[chave])
      expect(item.hints).toEqual([p.dica])
      expect(item.rever).toBe(p.rever)
      expect(item.rever.startsWith('No vídeo: ')).toBe(true)
      // Nem o porquê, nem a revisão, nem a fronteira: o Realizador leva a uma situação nova.
      expect(config.porque).toBeUndefined()
      expect(config.revisao).toBeUndefined()
      expect(config.fronteira).toBeUndefined()
      expect(config.previsao).toEqual({ pergunta: p.prever, opcoes: p.opcoes })
      expect(config.situacao).toEqual({
        contexto: p.contexto,
        metodos: p.metodos,
        pergunta: p.pergunta,
        razoes: p.razoes,
      })
      expect(sol(item).previsao).toBe(p.previsao)
      expect(sol(item).situacao.metodo).toBe(p.metodo)
      expect(sol(item).situacao.falasMetodos).toEqual(p.falasMetodos)
      expect(sol(item).situacao.falasMetodos[p.metodo]).toMatch(/^É a mesma matemática da aula/)
      expect(sol(item).situacao.certa).toBe(p.certa)
      expect(sol(item).explanation).toBe(p.festa)
      expect(sol(item).situacao.falas[p.certa]).toBe(p.festa)
    }
    // Os números do protótipo.
    const r06 = cfg(momento('6-1')) as unknown as Parameters<typeof reaCaminhosCertos>[0]
    expect(reaCaminhosCertos(r06)).toEqual([2, 2, 4, 6, 2])
    expect(reaPassaNumeros({ direita: 2, cima: 2 }, [1, 1])).toEqual({
      ate: 2,
      depois: 2,
      passam: 4,
      total: 6,
      evitam: 2,
    })
    for (const chave of ['6-2', '10-2'] as const)
      expect(reaCaminhosCertos(cfg(momento(chave)) as never)).toEqual([3, 6, 10, 15])
    expect(reaCaminhosCertos(cfg(momento('10-1')) as never)).toEqual([4, 6, 10])
  })

  test('cada momento: válido, pede a previsão, depois a situação; caminhos, razões e a festa', () => {
    for (const chave of CHAVES) {
      const item = momento(chave)
      const p = PASSO[chave]
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(start.play).toMatchObject({
        registro: [],
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const fora of ['porque', 'revisaoLinha', 'fronteiraCaso'])
        expect(start.play).not.toHaveProperty(fora)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      // A jogada inicial não passa: pede a previsão.
      const inicio = evaluateFaiscaGame(config, solution, start)
      expect(inicio).toMatchObject({ result: 'not_yet', feedback: p.prever })
      expect(inicio.marks).toEqual(['previsao'])
      // O prompt é a primeira fala do brinquedo, depois da previsão.
      const comeco = check(item, { previsao: p.previsao })
      expect(comeco.feedback).toBe(item.prompt)
      expect(comeco.marks).toEqual(['etapa-1'])
      const brinquedo = BRINQUEDO[chave]
      // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
      expect(check(item, brinquedo).marks).toEqual(['previsao'])
      // O brinquedo certo leva à situação, com a comparação da previsão.
      const pronto = { ...brinquedo, previsao: p.previsao }
      const certa = check(item, pronto)
      expect(certa).toMatchObject({ result: 'not_yet', feedback: K_SITUACAO_PEDIDO })
      expect(certa.marks).toEqual(['situacao', 'previsao-certa'])
      const outra = check(item, { ...brinquedo, previsao: p.previsao === 0 ? 1 : 0 })
      expect(outra.marks).toEqual(['situacao', 'previsao-diferente'])
      // Cada caminho que não usa a mesma matemática devolve a sua fala; o caminho decide na hora.
      for (const i of [0, 1, 2].filter((k) => k !== p.metodo)) {
        expect(decides(item, pronto, { ...pronto, situacaoMetodo: i })).toBe(true)
        const errado = check(item, { ...pronto, situacaoMetodo: i })
        expect(errado.result).toBe('not_yet')
        expect(errado.feedback).toBe(p.falasMetodos[i] ?? '')
        expect(errado.marks).toEqual(['situacao', `situacao-metodo-${i}`, 'previsao-certa'])
      }
      // O certo devolve a fala dele e pede a razão.
      const achou = { ...pronto, situacaoMetodo: p.metodo }
      const razao = check(item, achou)
      expect(razao).toMatchObject({ result: 'not_yet', feedback: p.falasMetodos[p.metodo] })
      expect(razao.marks).toEqual(['situacao', 'situacao-razao', 'previsao-certa'])
      // Cada razão errada devolve o seu porquê exato.
      expect(Object.keys(p.porques)).toHaveLength(2)
      for (const [i, porque] of Object.entries(p.porques)) {
        expect(decides(item, achou, { ...achou, situacaoRazao: Number(i) })).toBe(true)
        const errado = check(item, { ...achou, situacaoRazao: Number(i) })
        expect(errado.result).toBe('not_yet')
        expect(errado.feedback).toBe(porque)
        expect(errado.marks).toEqual([
          'situacao',
          'situacao-razao',
          `situacao-razao-${i}`,
          'previsao-certa',
        ])
      }
      // A certa passa, com a fala da festa.
      expect(check(item, { ...achou, situacaoRazao: p.certa })).toMatchObject({
        result: 'passed',
        feedback: p.festa,
      })
      // Antes do brinquedo certo, tocar na situação não adianta.
      expect(check(item, { previsao: p.previsao, situacaoMetodo: p.metodo }).result).toBe('not_yet')
      // A solução fica no servidor.
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: item.hints,
        config: item.config,
        solution: item.solution,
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
        'lacunas',
        'minutos',
      ])
        expect(learner).not.toContain(`"${privado}"`)
    }
  })

  test('R06 M1: marca (1,1); até 2 (1 e 3 voltam), depois 2 (4 e 1), a conta, passam 4, total 6, evitam 2', () => {
    const c = '6-1'
    const p11 = [1, 1] as const
    const lac = (i: number, etapa: number, entradas: boolean) => [
      'lacuna',
      `lacuna-${i}`,
      ...(entradas ? ['entradas'] : []),
      `etapa-${etapa}`,
    ]
    const m = { marcou: true }
    passo(c, m, reaPassaFala.marcou(p11), ['etapa-2'])
    passo(
      c,
      { ...m, registro: [1] },
      '1 é só uma entrada. Ao (1,1) se chega por baixo e pela esquerda: some as duas.',
      lac(0, 2, true),
    )
    passo(
      c,
      { ...m, registro: [3] },
      'Some as duas entradas de (1,1): a de baixo e a da esquerda.',
      lac(0, 2, true),
    )
    passo(c, { ...m, registro: [2] }, reaPassaFala.depois(p11, 2), ['etapa-2'])
    expect(reaPassaFala.depois(p11, 2)).toBe(
      '2 até (1,1). Agora (1,1) é o novo início: quantos caminhos dele até a estrela?',
    )
    passo(
      c,
      { ...m, registro: [2, 4] },
      '4 conta desde a partida. Aqui é só de (1,1) até a estrela: o (1,1) vale 1.',
      lac(1, 2, true),
    )
    passo(
      c,
      { ...m, registro: [2, 1] },
      '1 é só uma entrada. À estrela se chega por baixo e pela esquerda: some as duas.',
      lac(1, 2, true),
    )
    passo(
      c,
      { ...m, registro: [2, 3] },
      'Recomece em (1,1) com 1 e some as entradas da estrela.',
      lac(1, 2, true),
    )
    // Os dois trechos certos: falta a conta (a tela mostra 2 + 2 e 2 × 2).
    passo(
      c,
      { ...m, registro: [2, 2] },
      '2 trechos até (1,1) e 2 depois. Quantos caminhos passam por (1,1)?',
      ['conta', 'etapa-2'],
    )
    const x = { ...m, multiplicou: true }
    passo(
      c,
      { ...x, registro: [2, 2] },
      'Isso: cada trecho até (1,1) segue por cada trecho depois. Quantos caminhos passam por ele?',
      ['etapa-2'],
    )
    passo(
      c,
      { ...x, registro: [2, 2, 2] },
      '2 é um trecho só. Cada um dos 2 trechos até (1,1) segue por 2 depois: 2 × 2.',
      lac(2, 2, false),
    )
    passo(
      c,
      { ...x, registro: [2, 2, 5] },
      'Multiplique: 2 trechos antes vezes 2 depois.',
      lac(2, 2, false),
    )
    passo(
      c,
      { ...x, registro: [2, 2, 4] },
      'Passam 4 por (1,1). E ao todo? O mapa já está somado: toque na estrela.',
      ['etapa-3'],
    )
    const total: readonly (readonly [number, string])[] = [
      [4, '4 são só os que passam por (1,1). O total conta também os caminhos pela borda.'],
      [3, '3 é só uma entrada. Some as duas: a de baixo e a da esquerda.'],
      [9, '3 × 3 não conta caminhos: cada caminho chega por uma entrada só. Some.'],
      [7, 'Some as duas entradas da estrela: a de baixo e a da esquerda.'],
    ]
    for (const [v, fala] of total) passo(c, { ...x, registro: [2, 2, 4, v] }, fala, lac(3, 3, true))
    passo(
      c,
      { ...x, registro: [2, 2, 4, 6] },
      '6 ao todo e 4 passam por (1,1). Quantos evitam esse ponto?',
      ['etapa-3'],
    )
    const evitam: readonly (readonly [number, string])[] = [
      [0, '0 seria se todos passassem por (1,1). Há caminhos pela borda: →→↑↑ e ↑↑→→.'],
      [10, '6 + 4 conta duas vezes: os 4 já estão dentro dos 6. Tire: 6 − 4.'],
      [6, '6 é o total. Tire os 4 que passam por (1,1).'],
      [4, '4 são os que passam. Os que evitam são o resto: 6 − 4.'],
      [3, 'Do total, tire os que passam por (1,1): 6 − 4.'],
    ]
    for (const [v, fala] of evitam)
      passo(c, { ...x, registro: [2, 2, 4, 6, v] }, fala, lac(4, 3, false))
    // As falas da tela (o ponto, a conta, a estrela) são as do protótipo.
    expect(reaPassaFala.outroPonto(p11, [0, 0])).toBe(
      'Esse é o ponto (0,0). O (1,1) fica 1 para a direita e 1 para cima da partida.',
    )
    expect(reaPassaFala.outroPonto(p11, [1, 2])).toMatch(/^Esse é o ponto \(1,2\)\./)
    expect(reaPassaFala.escolha(2, 2)).toBe('Escolha a conta: 2 + 2 ou 2 × 2.')
    expect(reaPassaFala.naEstrela({ direita: 2, cima: 2 })).toBe(
      'O mapa já está somado. Toque na estrela, o (2,2).',
    )
    expect(reaPassaFala.estrela).toBe(
      'Quantos caminhos chegam à estrela? Some as entradas: a de baixo e a da esquerda.',
    )
    expect((momento(c).config as unknown as { somar: string }).somar).toBe(
      '2 + 2 dá 4 só por acaso. Com 3 trechos antes e 2 depois, somar daria 5, mas são 3 × 2 = 6.',
    )
    // Marcar e escolher a conta a tela guia; o número decide.
    expect(decides(momento(c), {}, m)).toBe(false)
    expect(decides(momento(c), { ...m, registro: [2, 2] }, { ...x, registro: [2, 2] })).toBe(false)
    expect(decides(momento(c), m, { ...m, registro: [2] })).toBe(true)
    // Jogadas impossíveis.
    const item = momento(c)
    invalida(item, { registro: [2] })
    invalida(item, { ...m, registro: [null, 2] })
    invalida(item, { ...m, registro: [2, 2, 4] })
    invalida(item, { ...m, multiplicou: true, registro: [2] })
    invalida(item, { ...m, caminho: 'R' })
    invalida(item, { ...m, tocados: [0] })
    invalida(item, { ...x, registro: [22] })
    invalida(item, { ...x, registro: [2, 2, 4, 6, 123] })
  })

  test('R06 M2 e R10 M2: a linha 1 por toque; 3, 6, 10 e 15 pelo teclado, com os porquês', () => {
    const linha = { tocados: [0, 1, 2, 3] }
    for (const c of ['6-2', '10-2'] as const) {
      passo(c, { ...linha, registro: [3] }, 'Isso, 3! Toque noutro ponto vazio.', ['etapa-1'])
      passo(c, { ...linha, registro: [3, 6, 10] }, 'Isso, 10! Agora a estrela.', ['etapa-2'])
      passo(
        c,
        { ...linha, registro: [3, 6, 10, 14] },
        'Some as duas entradas: a de baixo e a da esquerda.',
        ['lacuna', 'lacuna-3', 'entradas', 'etapa-2'],
      )
      // Tocar e somar não decidem; o número sim.
      expect(decides(momento(c), {}, { tocados: [0] })).toBe(false)
      expect(decides(momento(c), linha, { ...linha, registro: [3] })).toBe(true)
      // Sem as entradas não dá para digitar: fora de ordem, a jogada é impossível.
      invalida(momento(c), { registro: [3] })
      invalida(momento(c), { tocados: [1] })
      invalida(momento(c), { ...linha, registro: [null, 6] })
      invalida(momento(c), { ...linha, marcou: true })
      invalida(momento(c), { ...linha, caminho: 'RU' })
    }
    // R06: os erros com o porquê, na ordem do protótipo (o tamanho do caminho, uma entrada só, o
    // produto das entradas).
    const r06: readonly (readonly [(number | null)[], string, number])[] = [
      [[2], '2 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 1],
      [[1], '1 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 1],
      [[5], 'Some as duas entradas: a de baixo e a da esquerda.', 1],
      [[3, 9], '3 × 3 não conta caminhos: cada caminho chega por uma entrada. Some.', 1],
      [[3, 3], '3 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 1],
      [[3, 6, 24], '4 × 6 não conta caminhos: cada caminho chega por uma entrada. Some.', 1],
      [[3, 6, 4], '4 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 1],
      [[3, 6, 10, 6], '6 é o tamanho de um caminho: 4 + 2 passos. Aqui é quantos caminhos.', 2],
      [[3, 6, 10, 5], '5 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 2],
      [[3, 6, 10, 10], '10 é só uma entrada. Some as duas: a de baixo e a da esquerda.', 2],
      [[3, 6, 10, 50], '5 × 10 não conta caminhos: cada caminho chega por uma entrada. Some.', 2],
    ]
    for (const [registro, fala, etapa] of r06)
      passo('6-2', { ...linha, registro }, fala, [
        'lacuna',
        `lacuna-${registro.length - 1}`,
        'entradas',
        `etapa-${etapa}`,
      ])
    // R10: 6 na estrela é o caso de 2 e 2.
    passo(
      '10-2',
      { ...linha, registro: [3, 6, 10, 6] },
      '6 é só para 2 e 2. Continue somando até a estrela.',
      ['lacuna', 'lacuna-3', 'entradas', 'etapa-2'],
    )
    passo(
      '10-2',
      { ...linha, registro: [4] },
      'Some as duas entradas: a de baixo e a da esquerda.',
      ['lacuna', 'lacuna-0', 'entradas', 'etapa-1'],
    )
  })

  test('R10 M1: primeiro um caminho de 5 passos; depois 4, 6 e 10 no mapa', () => {
    const c = '10-1'
    passo(c, { caminho: 'RRU' }, reaMapaFala.caminho, ['etapa-1'])
    const cam = { caminho: 'RRRUU' }
    passo(c, cam, 'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.', ['etapa-2'])
    passo(c, { ...cam, registro: [4] }, 'Isso, 4! Toque noutro ponto vazio.', ['etapa-2'])
    passo(c, { ...cam, registro: [null, 6] }, 'Isso, 6! Toque noutro ponto vazio.', ['etapa-2'])
    passo(c, { ...cam, registro: [4, 6] }, 'Isso! Agora a estrela.', ['etapa-3'])
    for (const [registro, etapa] of [
      [[5], 2],
      [[4, 5], 2],
      [[4, 6, 9], 3],
    ] as const)
      passo(c, { ...cam, registro }, 'Some as duas entradas: a de baixo e a da esquerda.', [
        'lacuna',
        `lacuna-${registro.length - 1}`,
        'entradas',
        `etapa-${etapa}`,
      ])
    // O caminho a tela guia; o número decide.
    expect(decides(momento(c), { caminho: 'RR' }, cam)).toBe(false)
    expect(decides(momento(c), cam, { ...cam, registro: [4] })).toBe(true)
    invalida(momento(c), { registro: [4] })
    invalida(momento(c), { caminho: 'RRRR' })
    invalida(momento(c), { caminho: 'UUU' })
    invalida(momento(c), { ...cam, registro: [null, null, 10] })
    invalida(momento(c), { ...cam, marcou: true })
  })

  test('R14: a linha do tempo até a bandeira e os erros da hora de 100, 1h50, a hora inteira e o caso anterior', () => {
    // M1: os trechos do plano, a bandeira e o registro.
    passo('14-1', { chegou: 50 }, 'Ande pela linha do tempo até a bandeira: 10h10.', ['etapa-1'])
    passo('14-1', { chegou: 60 }, 'Ande pela linha do tempo até a bandeira: 10h10.', ['etapa-2'])
    passo('14-1', { chegou: 120 }, 'Ande pela linha do tempo até a bandeira: 10h10.', ['etapa-3'])
    const bandeira = { chegou: 130 }
    passo('14-1', bandeira, 'Chegou às 10h10! Complete o registro: some os três trechos.', [
      'etapa-3',
    ])
    const m1: readonly (readonly [number, string, string])[] = [
      [190, 'Isso conta a hora como 100 minutos. Uma hora tem 60.', 'hora'],
      [150, '1h50 não são 150 minutos: 1 hora tem 60. Some os trechos.', 'hora'],
      [50, '40 + 10 deixa de fora a hora inteira, de 9h a 10h.', 'hora'],
      [120, 'Some os três trechos da linha.', 'trechos'],
    ]
    for (const [v, fala, realce] of m1)
      passo('14-1', { ...bandeira, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', realce])
    // M2: só o total, e o caso anterior acende o começo.
    passo('14-2', bandeira, 'Chegou às 10h10! Quantos minutos durou, ao todo?', ['etapa-3'])
    const m2: readonly (readonly [number, string, string])[] = [
      [180, 'Isso conta a hora como 100 minutos. Uma hora tem 60.', 'hora'],
      [140, '1h40 não são 140 minutos: 1 hora tem 60. Some os trechos.', 'hora'],
      [110, '110 era o caso anterior. Agora a sessão começa às 8h30.', 'inicio'],
      [90, 'Some os três trechos da linha.', 'trechos'],
    ]
    for (const [v, fala, realce] of m2)
      passo('14-2', { ...bandeira, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', realce])
    // Andar a tela guia; chegar à bandeira e o número decidem.
    const item = momento('14-1')
    expect(decides(item, { chegou: 20 }, { chegou: 30 })).toBe(false)
    expect(decides(item, { chegou: 120 }, bandeira)).toBe(true)
    expect(decides(item, bandeira, { ...bandeira, registro: [110] })).toBe(true)
    invalida(item, { chegou: 25 })
    invalida(item, { chegou: 10 })
    invalida(item, { chegou: 140 })
    invalida(item, { chegou: 120, registro: [110] })
    invalida(item, { ...bandeira, registro: [1100] })
    // As falas da tela são as do protótipo.
    const cfg14 = { hora: 8, inicio: 20, fim: 130 }
    expect(reaDuracaoFala.horaCheia(cfg14, 60)).toBe(
      'Primeiro chegue à hora cheia. O +1 hora anda de 9h para 10h.',
    )
    expect(reaDuracaoFala.passou(cfg14)).toBe('Passou das 10h10. Volte a andar de 10 em 10.')
    expect(reaDuracaoFala.cheia(cfg14, 60, 40)).toBe(
      'Chegou à hora cheia: 9h. Foram 40 minutos. Agora as horas inteiras.',
    )
    expect(reaDuracaoFala.cheia(cfg14, 60, null)).toBe(
      'Chegou à hora cheia: 9h. Agora as horas inteiras.',
    )
    expect(reaDuracaoFala.ultima(cfg14, 120)).toBe(
      '10h! Uma hora inteira: 60 minutos. Faltam só alguns minutos.',
    )
    expect(reaDuracaoFala.rapido).toBe('Na hora cheia, o +1 hora anda mais rápido.')
    expect(reaDuracaoFala.agora(cfg14, 30)).toBe('Agora são 8h30.')
    expect(reaDuracaoFala.chegou).toBe('Você já chegou à bandeira. Agora complete o registro.')
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (chave: Chave): Record<string, unknown> => ({ ...momento(chave).config })
    const bad: unknown[] = [
      { ...c('6-1'), passaPor: [0, 1] },
      { ...c('6-1'), passaPor: [2, 1] },
      { ...c('6-1'), somar: undefined },
      { ...c('6-1'), caminho: true },
      { ...c('6-1'), pontos: [[2, 2]] },
      { ...c('6-1'), registro: [1, 1, 1, 2] },
      { ...c('6-2'), somar: 'Somar não vale.' },
      {
        ...c('6-2'),
        pontos: [
          [1, 2],
          [2, 2],
          [3, 2],
        ],
      },
      {
        ...c('10-1'),
        pontos: [
          [3, 1],
          [3, 2],
          [2, 2],
        ],
      },
      { ...c('10-1'), registro: [2, 2] },
      { ...c('14-1'), inicio: 60 },
      { ...c('14-1'), fim: 135 },
      { ...c('14-1'), fim: 10 },
      { ...c('14-1'), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const lacunas = (item: AulaFaiscaMomento) =>
      (item.solution as unknown as { lacunas: { certo: number }[] }).lacunas
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento('6-1'), { lacunas: lacunas(momento('6-1')).slice(0, 4) }],
      [
        momento('6-1'),
        { lacunas: lacunas(momento('6-1')).map((l, i) => (i === 4 ? { ...l, certo: 3 } : l)) },
      ],
      [momento('10-1'), { lacunas: [{ certo: 4 }, { certo: 6 }, { certo: 100 }] }],
      [
        momento('6-2'),
        {
          lacunas: [
            { certo: 3 },
            { certo: 6 },
            { certo: 10 },
            { certo: 15, erros: [{ valor: 150, fala: 'x' }] },
          ],
        },
      ],
      [momento('14-1'), { minutos: 100 }],
      [momento('14-1'), { registro: [{ certo: 100 }] }],
      [momento('14-1'), { registro: [{ certo: 110, erros: [{ valor: 1900, fala: 'x' }] }] }],
      [momento('14-2'), { situacao: undefined }],
      [momento('10-2'), { previsao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a situação, nunca o porquê junto.
    const comPorque = {
      ...momento('14-1').config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    const solComPorque = {
      ...momento('14-1').solution,
      porque: { certo: 0, falas: ['a', 'b', 'c'] },
    }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse(solComPorque),
      ),
    ).not.toBeNull()
  })
})
