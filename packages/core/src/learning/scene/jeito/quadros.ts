import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ Os quadros da animação da nave (`jeito-quadros`, Aula 3 de O Jogo do Meu Jeito, "O motor que
 * pulsa", 29/11/2026).
 *
 * Na aula, a animação voando da nave tem dois quadros na faixa Spritesheet do Pinta: a criança
 * duplica o quadro 1 e, com o Fantasma do quadro anterior, deixa só o fogo do quadro 2 mais
 * comprido; a Prévia troca os dois sem parar, e o motor pulsa. A cena mostra os quatro fatos da aula:
 * - com os dois quadros IGUAIS, a Prévia troca um pelo outro e nada se mexe;
 * - com SÓ O FOGO diferente no quadro 2, o motor pulsa e a nave fica no lugar;
 * - com a NAVE INTEIRA dois quadradinhos para o lado no quadro 2 (junto com o fogo), a nave pula de
 *   um lado para o outro e parece tremer;
 * - a VELOCIDADE (quadros por segundo) diz quantos quadros passam em um segundo: com mais, o
 *   pulsar fica mais rápido.
 *
 * Sem relógio, como a folha de quadros: tocar é uma chave e a velocidade é uma escolha. O palco do
 * member-shell troca os quadros sozinho enquanto a Prévia toca; o motor só guarda as escolhas.
 */

/** As velocidades da Prévia, em quadros por segundo. 8 é a do desenho da aula. */
export const JEITO_QUADROS_FPS = [4, 8, 16] as const
export type JeitoQuadrosFps = (typeof JEITO_QUADROS_FPS)[number]
/** O que o quadro 2 tem: igual ao 1, só o fogo mais comprido, ou a nave inteira para o lado. */
export type JeitoQuadro2 = 'igual' | 'fogo' | 'corpo'
export const JEITO_QUADROS_QUADRO2 = ['igual', 'fogo', 'corpo'] as const satisfies JeitoQuadro2[]
/** Quantos quadradinhos a nave inteira anda para o lado no quadro 2 do caso `corpo`. */
export const JEITO_QUADROS_DESLIZE = 2

export interface SceneJeitoQuadros {
  quadro2: JeitoQuadro2
  /** A Prévia tocando (trocando o quadro 1 e o quadro 2 sem parar). */
  tocando: boolean
  fps: JeitoQuadrosFps
  /**
   * As velocidades em que a criança já VIU a Prévia tocar com o quadro 2 DE AGORA (diferente do 1),
   * na ordem. É a memória da última meta: a mesma animação em duas velocidades diferentes. ⚠️ Trocar
   * o quadro 2 zera a memória: comparar o fogo em 8 com a nave inteira em 16 não compara velocidade.
   */
  ritmosVistos: JeitoQuadrosFps[]
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last: 'quadro2' | 'tocar' | 'parar' | 'fps' | null
}

export type JeitoQuadrosAction =
  /** "Quadros iguais", "Mudar só o fogo" e "Mudar a nave inteira": o que o quadro 2 tem. */
  | { type: 'jeito-quadros-quadro2'; quadro2: JeitoQuadro2 }
  /** "Tocar a Prévia" e "Parar a Prévia". */
  | { type: 'jeito-quadros-tocar'; on: boolean }
  /** A velocidade da Prévia, em quadros por segundo. */
  | { type: 'jeito-quadros-fps'; fps: JeitoQuadrosFps }

/** A Prévia mostra movimento: tocando, com o quadro 2 diferente do 1. */
export function jeitoQuadrosMexe(q: Pick<SceneJeitoQuadros, 'quadro2' | 'tocando'>): boolean {
  return q.tocando && q.quadro2 !== 'igual'
}

/** Quanto tempo cada quadro fica na Prévia, em milissegundos. */
export function jeitoQuadrosDuracao(fps: JeitoQuadrosFps): number {
  return 1000 / fps
}

const PADRAO: SceneJeitoQuadros = {
  quadro2: 'igual',
  tocando: false,
  fps: 8,
  ritmosVistos: [],
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoQuadros {
  if (!registro(valor)) return false
  const { quadro2, tocando, fps, ritmosVistos, last } = valor
  if (!um(JEITO_QUADROS_QUADRO2, quadro2) || !um(JEITO_QUADROS_FPS, fps)) return false
  if (typeof tocando !== 'boolean') return false
  if (
    !Array.isArray(ritmosVistos) ||
    ritmosVistos.length > JEITO_QUADROS_FPS.length ||
    !ritmosVistos.every((r) => um(JEITO_QUADROS_FPS, r)) ||
    new Set(ritmosVistos).size !== ritmosVistos.length
  )
    return false
  // Com a Prévia mostrando movimento, a velocidade de agora já está na memória.
  if (tocando && quadro2 !== 'igual' && !ritmosVistos.includes(fps)) return false
  switch (last) {
    case null:
      return quadro2 === 'igual' && !tocando && ritmosVistos.length === 0
    case 'quadro2':
    case 'fps':
      return true
    case 'tocar':
      return tocando
    case 'parar':
      return !tocando
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-quadros-quadro2':
      return um(JEITO_QUADROS_QUADRO2, valor.quadro2)
    case 'jeito-quadros-tocar':
      return typeof valor.on === 'boolean'
    case 'jeito-quadros-fps':
      return um(JEITO_QUADROS_FPS, valor.fps)
    default:
      return false
  }
}

/**
 * A Prévia tocando, olhada depois do gesto: o que a criança vê cair. Com o quadro 2 diferente do 1, a
 * velocidade de agora entra na memória; com duas velocidades, a meta da velocidade cai.
 */
function olharAPrevia(s: SceneState, observe: JeitoObserva) {
  const q = s.jeitoQuadros
  if (!q.tocando) return
  if (q.quadro2 === 'igual') {
    observe(s, 'same-frames-still', 'Com quadros iguais, nada se mexe')
    return
  }
  if (q.quadro2 === 'fogo')
    observe(s, 'small-change-pulses', 'Uma mudança pequena faz o motor pulsar')
  else observe(s, 'body-moved-shakes', 'Mudar a nave inteira faz a nave tremer')
  if (!q.ritmosVistos.includes(q.fps)) q.ritmosVistos.push(q.fps)
  if (q.ritmosVistos.length >= 2)
    observe(s, 'fps-speed', 'Mais quadros por segundo, animação mais rápida')
}

const QUADRO2: Record<JeitoQuadro2, string> = {
  igual: 'O quadro 2 ficou igualzinho ao quadro 1.',
  fogo: 'O quadro 2 ficou igual ao quadro 1, só com o fogo do motor mais comprido.',
  corpo: `No quadro 2, a nave inteira foi para o lado ${JEITO_QUADROS_DESLIZE} quadradinhos, junto com o fogo mais comprido.`,
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `same-frames-still`: a Prévia tocando com os quadros iguais (tocando, ou trocando o quadro 2
 *   para igual com ela tocando). A cena abre com os quadros iguais e a Prévia PARADA: abrir não conta;
 * - `small-change-pulses`: a Prévia tocando com só o fogo diferente;
 * - `body-moved-shakes`: a Prévia tocando com a nave inteira para o lado no quadro 2;
 * - `fps-speed`: a Prévia VISTA mexendo em duas velocidades diferentes com o MESMO quadro 2 (trocar
 *   a velocidade com a Prévia parada, ou com os quadros iguais, não mostra velocidade nenhuma; trocar
 *   o quadro 2 recomeça a comparação).
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const q = s.jeitoQuadros
  const a = action as JeitoQuadrosAction
  switch (a.type) {
    case 'jeito-quadros-quadro2': {
      if (q.quadro2 === a.quadro2) return false
      q.quadro2 = a.quadro2
      q.last = 'quadro2'
      // A comparação de velocidade só vale com o mesmo quadro 2 (C18 do full review, 30/11/2026).
      q.ritmosVistos = []
      s.caption = QUADRO2[a.quadro2]
      olharAPrevia(s, observe)
      return true
    }
    case 'jeito-quadros-tocar': {
      if (q.tocando === a.on) return false
      q.tocando = a.on
      q.last = a.on ? 'tocar' : 'parar'
      s.caption = a.on
        ? `A Prévia começou a tocar, trocando o quadro 1 e o quadro 2, ${q.fps} quadros por segundo.`
        : 'A Prévia parou no quadro 1.'
      olharAPrevia(s, observe)
      return true
    }
    case 'jeito-quadros-fps': {
      if (q.fps === a.fps) return false
      q.fps = a.fps
      q.last = 'fps'
      s.caption = q.tocando
        ? `A Prévia agora passa ${a.fps} quadros por segundo.`
        : `A velocidade ficou em ${a.fps} quadros por segundo.`
      olharAPrevia(s, observe)
      return true
    }
    default:
      return false
  }
}

const NO_QUADRO2: Record<JeitoQuadro2, string> = {
  igual: 'igual ao 1',
  fogo: 'só o fogo muda',
  corpo: 'a nave inteira muda',
}

/** ⚠️ Só as escolhas e os números: o que a Prévia mostra é a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const q = state.jeitoQuadros
  return [
    { label: 'quadro 2', value: NO_QUADRO2[q.quadro2], tone: 'a' },
    { label: 'Prévia', value: q.tocando ? 'tocando' : 'parada', tone: 'b' },
    { label: 'velocidade', value: `${q.fps} quadros por segundo`, tone: 'plain' },
  ]
}

function situacao(state: SceneState): string {
  const q = state.jeitoQuadros
  const quadro =
    q.quadro2 === 'igual'
      ? 'Os dois quadros estão iguais.'
      : q.quadro2 === 'fogo'
        ? 'No quadro 2, só o fogo do motor é diferente.'
        : 'No quadro 2, a nave inteira está mais para o lado.'
  const previa = q.tocando
    ? ` A Prévia está tocando, com ${q.fps} quadros por segundo.`
    : ` A Prévia está parada, com a velocidade em ${q.fps} quadros por segundo.`
  return `${quadro}${previa}`
}

/** Tudo da cena menos as falas do Zappy (`quadros-guia.ts`), que o registro junta. */
export const CENA_JEITO_QUADROS = {
  id: 'jeito-quadros',
  grupo: 'jeitoQuadros',
  padrao: PADRAO,
  valida,
  clona: (q: SceneJeitoQuadros) => ({ ...q, ritmosVistos: [...q.ritmosVistos] }),
  acao,
  passo,
  modelo: {
    id: 'jeito-quadros',
    group: 'art',
    title: 'Os quadros da animação',
    instruction:
      'Toque a Prévia com os quadros iguais, com só o fogo mudando e com a nave inteira mudando no quadro 2. Depois compare velocidades diferentes.',
    manipulates: 'O que o quadro 2 tem, a Prévia e a velocidade em quadros por segundo',
    success:
      'A Prévia troca o quadro 1 e o quadro 2 sem parar. Com os dois quadros iguais, nada se mexe. Com só o fogo mudando, o motor pulsa e a nave fica no lugar. Com a nave inteira mudando de lugar, a nave pula de um lado para o outro e parece tremer. E com mais quadros por segundo, a animação fica mais rápida.',
    extra:
      'E se a animação tivesse três quadros, com o fogo pequeno, o médio e o grande? Como ficaria o pulsar?',
    goals: [
      {
        id: 'same-frames-still',
        label: 'Com quadros iguais, nada se mexe',
        pedido: 'Com os Quadros iguais, clique em Tocar a Prévia e olhe a nave.',
      },
      {
        id: 'small-change-pulses',
        label: 'Uma mudança pequena faz o motor pulsar',
        pedido: 'Clique em Mudar só o fogo e em Tocar a Prévia. Olhe a nave.',
      },
      {
        id: 'body-moved-shakes',
        label: 'Mudar a nave inteira faz a nave tremer',
        pedido: 'Clique em Mudar a nave inteira e em Tocar a Prévia. Olhe a nave.',
      },
      {
        id: 'fps-speed',
        label: 'Mais quadros por segundo, animação mais rápida',
        pedido:
          'Com o fogo mudando e a Prévia tocando, troque a velocidade e compare o pulsar do motor.',
      },
    ],
    hints: [
      'Com os dois quadros iguais, toque a Prévia: aparece algum movimento?',
      'Mude só o fogo e compare com a nave inteira mudando de lugar.',
      'Toque a Prévia devagar e rápido: o que muda no pulsar do motor?',
    ],
  },
  // O erro típico é achar que a animação se mexe sozinha, mesmo com os quadros iguais (e, na
  // pergunta final, que a nave treme porque a Prévia está rápida demais).
  perguntas: {
    prediction: {
      prompt: 'Os dois quadros da nave estão iguaizinhos. Tocando a Prévia, o que aparece?',
      choices: [
        { id: 'parada', label: 'A nave parada, sem nada se mexer' },
        {
          id: 'pulsa',
          label: 'O motor pulsando',
          shows: 'A nave ficou parada: os dois quadros iguais não mostraram movimento nenhum.',
        },
      ],
      correctChoiceId: 'parada',
      revealOn: 'same-frames-still',
    },
    explain: {
      prompt: 'Por que a nave tremeu quando a nave inteira mudou de lugar no quadro 2?',
      choices: [
        { id: 'rapida', label: 'A velocidade da Prévia estava alta demais.' },
        {
          id: 'pula',
          label:
            'A Prévia mostra um quadro e depois o outro, e a nave pula de um lugar para o outro.',
        },
      ],
      correctChoiceId: 'pula',
      explanation:
        'Uma animação é uma sequência de quadros que passam bem rápido. Quadros iguais não mostram movimento. Quando só o fogo muda, o olho vê o motor pulsar e a nave fica no lugar; quando a nave inteira muda de lugar, a nave pula de um lado para o outro, em qualquer velocidade. E os quadros por segundo dizem quantos quadros passam em um segundo: com mais, o pulsar fica mais rápido.',
    },
  },
  contexto: {
    label: 'A nave com dois quadros',
    explanation:
      'Nesta experiência, a animação da nave tem dois quadros. Você escolhe o que muda no quadro 2, toca a Prévia e troca a velocidade.',
  },
  pistas: [['same-frames-still'], ['small-change-pulses', 'body-moved-shakes'], ['fps-speed']],
  // O palco desenha só a nave do Pinta (o desenho da criança): nenhuma figura do elenco.
  papeis: [],
  leituras,
  situacao,
  botoes: [
    { label: 'Quadros iguais', value: { type: 'jeito-quadros-quadro2', quadro2: 'igual' } },
    { label: 'Mudar só o fogo', value: { type: 'jeito-quadros-quadro2', quadro2: 'fogo' } },
    { label: 'Mudar a nave inteira', value: { type: 'jeito-quadros-quadro2', quadro2: 'corpo' } },
    { label: 'Tocar a Prévia', value: { type: 'jeito-quadros-tocar', on: true } },
    { label: 'Parar a Prévia', value: { type: 'jeito-quadros-tocar', on: false } },
    ...JEITO_QUADROS_FPS.map((fps) => ({
      label: `${fps} quadros por segundo`,
      value: { type: 'jeito-quadros-fps' as const, fps },
    })),
  ],
  distingue: {
    'jeito-quadros-quadro2': ['quadro2'],
    'jeito-quadros-tocar': ['on'],
    'jeito-quadros-fps': ['fps'],
  },
} satisfies Omit<JeitoCena<'jeitoQuadros'>, 'guia'>
