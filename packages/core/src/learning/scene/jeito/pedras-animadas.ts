import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ As pedras que nascem animadas (`jeito-pedras-animadas`, Aula 7 de O Jogo do Meu Jeito, "As suas
 * pedras nascem animadas", 29/11/2026).
 *
 * A criança desenhou no Pinta a pedra em DOIS quadros de 64 × 64 (as crateras mudam de lugar), e o
 * Pinta guarda a imagem `minha-pedra` com os dois lado a lado: 128 × 64. No jogo, o relógio "A cada
 * 1.5 segundos" cria no grupo uma pedra de 48 × 48 com essa imagem; logo depois, o Animar sprite dá
 * a animação à pedra NOVA, e o Usar área de colisão de 100% dá a ela a caixa da pedra inteira. A cena
 * mostra os quatro fatos da aula:
 * - o RELÓGIO DE NASCER decide quantas pedras aparecem (6 segundos dão 4 pedras com 1,5 s e 2 com 3 s);
 * - a VELOCIDADE DA ANIMAÇÃO decide quantos desenhos por segundo cada pedra mostra, e não mexe no
 *   número de pedras;
 * - cada pedra é uma cópia nova: sem "Animar logo depois de criar", a pedra nova mostra a folha
 *   inteira, espremida, e as que já nasceram continuam como estavam;
 * - a caixa de 100% é o quadrado inteiro de 48 × 48, seja qual for o desenho (a medida no desenho é
 *   menor, e um tiro na borda do quadro passa por ela).
 *
 * O tempo anda em passos de 6 segundos ("Deixar passar 6 segundos"): o motor cria as pedras daquele
 * trecho e guarda só elas (as de antes já caíram). 6 é múltiplo dos dois relógios, então cada trecho
 * começa no mesmo ponto do relógio. A troca de desenho de cada pedra é do palco (um intervalo no
 * navegador); o motor só guarda a velocidade e se cada pedra ganhou a animação.
 *
 * Reaproveita a ideia da Aula 6 (`folha-quadros.ts`): a folha de quadros espremida sem animação, a
 * troca de quadros na velocidade escolhida e a caixa de colisão que não segue o desenho.
 */

/** As medidas da aula. O palco, a faixa e o motor leem daqui. */
export const JEITO_PEDRAS = {
  /** A imagem `minha-pedra`: dois quadros de 64 × 64 lado a lado. */
  imagem: { largura: 128, altura: 64 },
  /** O quadro do desenho no Pinta. */
  quadro: 64,
  /** O tamanho de cada pedra no jogo (o bloco que cria a pedra: largura e altura 48). */
  pedra: 48,
  /**
   * A caixa que o Pinta mede na tinta do desenho de exemplo, em fração do quadro (a
   * `CAIXA_MEDIDA_PEDRA` da arte de referência do curso): a rocha com as chamas.
   */
  caixaMedida: { x: 0.117, y: 0.031, w: 0.773, h: 0.966 },
  /** Quanto tempo "Deixar passar 6 segundos" anda, em segundos. */
  trecho: 6,
  /** Até onde o tempo pode ir (o retrato recusa mais). */
  tempoMaximo: 1e7,
} as const
/** Os relógios de nascer, em segundos. 1,5 é o do jogo. */
export const JEITO_PEDRAS_NASCER = [1.5, 3] as const
export type JeitoPedrasNascer = (typeof JEITO_PEDRAS_NASCER)[number]
/** As velocidades da animação, em quadros por segundo. 8 é a da pedra desenhada. */
export const JEITO_PEDRAS_QPS = [4, 8, 16] as const
export type JeitoPedrasQps = (typeof JEITO_PEDRAS_QPS)[number]
/** A caixa de colisão de cada pedra: a medida no desenho (sem escolher) ou a de 100%. */
export const JEITO_PEDRAS_CAIXAS = ['medida', 'cheia'] as const
export type JeitoPedrasCaixa = (typeof JEITO_PEDRAS_CAIXAS)[number]

/** Uma pedra na tela: quando nasceu (segundos de jogo) e se ganhou a animação ao nascer. */
export interface JeitoPedra {
  id: number
  nasceuEm: number
  animada: boolean
}

/** As escolhas de um trecho de 6 segundos que a criança VIU passar. */
export interface JeitoPedrasTrecho {
  nascer: JeitoPedrasNascer
  qps: JeitoPedrasQps
  animar: boolean
}

export interface SceneJeitoPedrasAnimadas {
  nascer: JeitoPedrasNascer
  qps: JeitoPedrasQps
  /** "Animar logo depois de criar": a pedra NOVA ganha a animação. */
  animar: boolean
  caixa: JeitoPedrasCaixa
  /** "Mostrar caixa": a caixa de colisão desenhada por cima das pedras. */
  mostrarCaixa: boolean
  /** Os segundos de jogo que já passaram (um múltiplo de 6). */
  tempo: number
  /** Quantas pedras já nasceram desde o começo (o número da próxima). */
  nascidas: number
  /** As pedras do último trecho, da mais velha para a mais nova. */
  pedras: JeitoPedra[]
  /** As escolhas de cada trecho que a criança deixou passar, sem repetir: a memória das comparações. */
  trechos: JeitoPedrasTrecho[]
  /** As caixas que a criança já VIU à vista, na ordem. */
  caixaVista: JeitoPedrasCaixa[]
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last:
    | 'nascer'
    | 'tempo'
    | 'qps'
    | 'animar'
    | 'tirar-animacao'
    | 'caixa'
    | 'mostrar-caixa'
    | 'esconder-caixa'
    | null
}

export type JeitoPedrasAnimadasAction =
  /** "Nascer a cada 1,5 segundo" e "Nascer a cada 3 segundos": o relógio de nascer. */
  | { type: 'jeito-pedras-nascer'; segundos: JeitoPedrasNascer }
  /** "Deixar passar 6 segundos". */
  | { type: 'jeito-pedras-tempo' }
  /** A velocidade da animação, em quadros por segundo. */
  | { type: 'jeito-pedras-qps'; qps: JeitoPedrasQps }
  /** "Animar logo depois de criar" e "Tirar a animação". */
  | { type: 'jeito-pedras-animar'; on: boolean }
  /** "Caixa medida no desenho" e "Caixa de 100%". */
  | { type: 'jeito-pedras-caixa'; caixa: JeitoPedrasCaixa }
  /** "Mostrar caixa" e "Esconder caixa". */
  | { type: 'jeito-pedras-mostrar-caixa'; on: boolean }

/** "1,5 segundo" e "3 segundos": o número como a criança lê. */
export function jeitoPedrasSegundos(segundos: number): string {
  const n = String(segundos).replace('.', ',')
  return `${n} ${segundos < 2 ? 'segundo' : 'segundos'}`
}

/** Quantas pedras um trecho de 6 segundos cria com este relógio. */
export function jeitoPedrasPorTrecho(nascer: JeitoPedrasNascer): number {
  return Math.floor(JEITO_PEDRAS.trecho / nascer)
}

/** A caixa de colisão de uma pedra, em pixels do jogo, a partir do canto de cima do quadrado. */
export function jeitoPedrasCaixa(caixa: JeitoPedrasCaixa): {
  x: number
  y: number
  largura: number
  altura: number
} {
  const lado = JEITO_PEDRAS.pedra
  if (caixa === 'cheia') return { x: 0, y: 0, largura: lado, altura: lado }
  const m = JEITO_PEDRAS.caixaMedida
  return {
    x: Math.round(m.x * lado),
    y: Math.round(m.y * lado),
    largura: Math.round(m.w * lado),
    altura: Math.round(m.h * lado),
  }
}

/** O tiro que passa perto da borda do quadrado da pedra, longe da tinta: x do tiro na pedra. */
export const JEITO_PEDRAS_TIRO_NA_BORDA = 3
/** O tiro na borda bate nesta caixa? (com 100%, sim; com a medida no desenho, passa) */
export function jeitoPedrasTiroAcerta(caixa: JeitoPedrasCaixa): boolean {
  const c = jeitoPedrasCaixa(caixa)
  return JEITO_PEDRAS_TIRO_NA_BORDA >= c.x && JEITO_PEDRAS_TIRO_NA_BORDA <= c.x + c.largura
}

/** O quadro (0 ou 1) que uma pedra animada mostra no instante `agora`: começa no 0 ao nascer. */
export function jeitoPedrasQuadro(pedra: JeitoPedra, agora: number, qps: number): 0 | 1 {
  if (!pedra.animada) return 0
  return Math.floor((agora - pedra.nasceuEm) * qps) % 2 === 0 ? 0 : 1
}

type Escolhas = Pick<SceneJeitoPedrasAnimadas, 'nascer' | 'qps' | 'animar'>
const escolhas = (p: Escolhas): JeitoPedrasTrecho => ({
  nascer: p.nascer,
  qps: p.qps,
  animar: p.animar,
})
const mesmoTrecho = (a: JeitoPedrasTrecho, b: JeitoPedrasTrecho) =>
  a.nascer === b.nascer && a.qps === b.qps && a.animar === b.animar
/** Os dois trechos diferem SÓ nesta escolha (a régua "mude só uma coisa"). */
function soMudou(a: JeitoPedrasTrecho, b: JeitoPedrasTrecho, campo: keyof JeitoPedrasTrecho) {
  return (Object.keys(a) as (keyof JeitoPedrasTrecho)[]).every((k) =>
    k === campo ? a[k] !== b[k] : a[k] === b[k],
  )
}

/**
 * O trecho que ACABOU de passar (as escolhas de agora) se compara com um trecho já visto que difere
 * só nesta escolha? Na velocidade, os dois trechos com as pedras animadas (sem animação, nada mexe).
 */
export function jeitoPedrasComparou(
  p: Pick<SceneJeitoPedrasAnimadas, 'nascer' | 'qps' | 'animar' | 'trechos'>,
  campo: keyof JeitoPedrasTrecho,
): boolean {
  const agora = escolhas(p)
  if (campo === 'qps' && !agora.animar) return false
  return p.trechos.some((t) => soMudou(agora, t, campo))
}

/** Há pedra animada na tela? (é o que mostra a velocidade da animação mudando) */
export function jeitoPedrasMexendo(p: Pick<SceneJeitoPedrasAnimadas, 'pedras'>): boolean {
  return p.pedras.some((r) => r.animada)
}

const PADRAO: SceneJeitoPedrasAnimadas = {
  nascer: 1.5,
  qps: 8,
  animar: true,
  caixa: 'medida',
  mostrarCaixa: false,
  tempo: 0,
  nascidas: 0,
  pedras: [],
  trechos: [],
  caixaVista: [],
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)
const inteiro = (v: unknown, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max

function trechoValido(v: unknown): v is JeitoPedrasTrecho {
  if (!registro(v) || Object.keys(v).length !== 3) return false
  return (
    um(JEITO_PEDRAS_NASCER, v.nascer) &&
    um(JEITO_PEDRAS_QPS, v.qps) &&
    typeof v.animar === 'boolean'
  )
}

function pedrasValidas(pedras: unknown, tempo: number, nascidas: number): boolean {
  if (!Array.isArray(pedras) || pedras.length > jeitoPedrasPorTrecho(1.5)) return false
  let anterior = 0
  let quando = tempo - JEITO_PEDRAS.trecho
  for (const r of pedras) {
    if (!registro(r) || typeof r.animada !== 'boolean') return false
    if (!inteiro(r.id, nascidas) || (r.id as number) <= anterior) return false
    if (typeof r.nasceuEm !== 'number' || r.nasceuEm <= quando || r.nasceuEm > tempo) return false
    anterior = r.id as number
    quando = r.nasceuEm
  }
  return true
}

function valida(valor: unknown): valor is SceneJeitoPedrasAnimadas {
  if (!registro(valor)) return false
  const { nascer, qps, animar, caixa, mostrarCaixa, tempo, nascidas, pedras, trechos } = valor
  const { caixaVista, last } = valor
  if (!um(JEITO_PEDRAS_NASCER, nascer) || !um(JEITO_PEDRAS_QPS, qps)) return false
  if (!um(JEITO_PEDRAS_CAIXAS, caixa)) return false
  if (typeof animar !== 'boolean' || typeof mostrarCaixa !== 'boolean') return false
  if (!inteiro(tempo, JEITO_PEDRAS.tempoMaximo) || tempo % JEITO_PEDRAS.trecho !== 0) return false
  if (!inteiro(nascidas, JEITO_PEDRAS.tempoMaximo)) return false
  if (!pedrasValidas(pedras, tempo, nascidas)) return false
  if (
    !Array.isArray(trechos) ||
    trechos.length > JEITO_PEDRAS_NASCER.length * JEITO_PEDRAS_QPS.length * 2 ||
    !trechos.every(trechoValido) ||
    trechos.some((t, i) => trechos.findIndex((u) => mesmoTrecho(t, u)) !== i)
  )
    return false
  // Sem tempo passado, nenhum trecho visto nem pedra; com tempo, ao menos um trecho.
  if ((tempo === 0) !== (trechos.length === 0)) return false
  if (tempo === 0 && (nascidas !== 0 || (pedras as unknown[]).length > 0)) return false
  if (
    !Array.isArray(caixaVista) ||
    !caixaVista.every((c) => um(JEITO_PEDRAS_CAIXAS, c)) ||
    new Set(caixaVista).size !== caixaVista.length
  )
    return false
  // Com a caixa à vista, a caixa de agora já está na memória.
  if (mostrarCaixa && !caixaVista.includes(caixa)) return false
  switch (last) {
    case null:
      return tempo === 0
    case 'tempo':
      return (trechos as JeitoPedrasTrecho[]).some((t) =>
        mesmoTrecho(t, { nascer, qps, animar } as JeitoPedrasTrecho),
      )
    case 'animar':
      return animar
    case 'tirar-animacao':
      return !animar
    case 'mostrar-caixa':
      return mostrarCaixa
    case 'esconder-caixa':
      return !mostrarCaixa
    case 'nascer':
    case 'qps':
    case 'caixa':
      return true
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-pedras-nascer':
      return um(JEITO_PEDRAS_NASCER, valor.segundos)
    case 'jeito-pedras-tempo':
      return true
    case 'jeito-pedras-qps':
      return um(JEITO_PEDRAS_QPS, valor.qps)
    case 'jeito-pedras-animar':
    case 'jeito-pedras-mostrar-caixa':
      return typeof valor.on === 'boolean'
    case 'jeito-pedras-caixa':
      return um(JEITO_PEDRAS_CAIXAS, valor.caixa)
    default:
      return false
  }
}

const quantas = (n: number) => `${n} ${n === 1 ? 'pedra' : 'pedras'}`

/** A caixa como a faixa e a legenda dizem. */
function nomeDaCaixa(caixa: JeitoPedrasCaixa): string {
  const { largura, altura } = jeitoPedrasCaixa(caixa)
  return caixa === 'cheia'
    ? `100%, ${largura} por ${altura}`
    : `medida no desenho, ${largura} por ${altura}`
}

/** A caixa vista entra na memória; com as duas vistas, a meta cai. */
function olharACaixa(s: SceneState, observe: JeitoObserva) {
  const p = s.jeitoPedrasAnimadas
  if (!p.mostrarCaixa) return
  if (!p.caixaVista.includes(p.caixa)) p.caixaVista.push(p.caixa)
  if (p.caixaVista.length >= JEITO_PEDRAS_CAIXAS.length)
    observe(s, 'box-full', 'A caixa de 100% é a pedra inteira')
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `spawn-clock-count`: deixar passar 6 segundos com um relógio de nascer, quando outro trecho já
 *   visto teve SÓ o outro relógio (as mesmas velocidade e animação): a criança conta as duas vezes;
 * - `anim-clock-speed`: mudar a velocidade com pedras animadas na tela (o ritmo das crateras e das
 *   chamas muda e o número de
 *   pedras não), ou deixar passar um trecho animado que difere de outro animado SÓ na velocidade;
 * - `each-rock-animated`: deixar passar um trecho que difere de outro já visto SÓ na animação (as
 *   pedras novas, espremidas sem animar, contra as que nasceram animadas);
 * - `box-full`: a caixa vista à mostra nas DUAS escolhas, a medida no desenho e a de 100% (a abertura
 *   não conta: a memória começa vazia, e só "Mostrar caixa" guarda).
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const p = s.jeitoPedrasAnimadas
  const a = action as JeitoPedrasAnimadasAction
  switch (a.type) {
    case 'jeito-pedras-nascer': {
      if (p.nascer === a.segundos) return false
      p.nascer = a.segundos
      p.last = 'nascer'
      s.caption = `O relógio de nascer agora cria uma pedra a cada ${jeitoPedrasSegundos(a.segundos)}. Deixe o tempo passar para ver.`
      return true
    }
    case 'jeito-pedras-tempo': {
      if (p.tempo + JEITO_PEDRAS.trecho > JEITO_PEDRAS.tempoMaximo) return false
      const inicio = p.tempo
      const n = jeitoPedrasPorTrecho(p.nascer)
      p.pedras = Array.from({ length: n }, (_, i) => ({
        id: p.nascidas + i + 1,
        nasceuEm: inicio + (i + 1) * p.nascer,
        animada: p.animar,
      }))
      p.nascidas += n
      p.tempo = inicio + JEITO_PEDRAS.trecho
      p.last = 'tempo'
      const agora = escolhas(p)
      if (!p.trechos.some((t) => mesmoTrecho(t, agora))) p.trechos.push(agora)
      s.caption = `Passaram 6 segundos: nasceram ${quantas(n)}, uma a cada ${jeitoPedrasSegundos(p.nascer)}. ${
        p.animar
          ? `Cada pedra nova ganhou a animação, com ${p.qps} quadros por segundo.`
          : 'As pedras novas nasceram sem a animação.'
      }`
      if (jeitoPedrasComparou(p, 'nascer'))
        observe(s, 'spawn-clock-count', 'O relógio de nascer muda quantas pedras aparecem')
      if (jeitoPedrasComparou(p, 'qps'))
        observe(
          s,
          'anim-clock-speed',
          'A velocidade da animação muda o ritmo das crateras e das chamas',
        )
      if (jeitoPedrasComparou(p, 'animar'))
        observe(s, 'each-rock-animated', 'Cada pedra precisa ganhar a animação')
      return true
    }
    case 'jeito-pedras-qps': {
      if (p.qps === a.qps) return false
      p.qps = a.qps
      p.last = 'qps'
      if (jeitoPedrasMexendo(p)) {
        s.caption = `As pedras animadas agora trocam de desenho ${a.qps} vezes por segundo. Continuam ${quantas(p.pedras.length)} na tela.`
        observe(
          s,
          'anim-clock-speed',
          'A velocidade da animação muda o ritmo das crateras e das chamas',
        )
      } else s.caption = `A velocidade da animação ficou em ${a.qps} quadros por segundo.`
      return true
    }
    case 'jeito-pedras-animar': {
      if (p.animar === a.on) return false
      p.animar = a.on
      p.last = a.on ? 'animar' : 'tirar-animacao'
      s.caption = `${
        a.on
          ? 'Cada pedra nova vai ganhar a animação logo depois de nascer.'
          : 'As pedras novas vão nascer sem a animação.'
      }${p.pedras.length > 0 ? ' As pedras que já estão na tela continuam como estavam.' : ''}`
      return true
    }
    case 'jeito-pedras-caixa': {
      if (p.caixa === a.caixa) return false
      p.caixa = a.caixa
      p.last = 'caixa'
      s.caption = `A caixa de colisão de cada pedra agora é a ${nomeDaCaixa(a.caixa)}.`
      olharACaixa(s, observe)
      return true
    }
    case 'jeito-pedras-mostrar-caixa': {
      if (p.mostrarCaixa === a.on) return false
      p.mostrarCaixa = a.on
      p.last = a.on ? 'mostrar-caixa' : 'esconder-caixa'
      s.caption = a.on
        ? `A caixa de colisão apareceu: ${nomeDaCaixa(p.caixa)}.`
        : 'A caixa de colisão saiu da tela, mas continua no jogo.'
      olharACaixa(s, observe)
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só as escolhas e os números: quantas pedras e o ritmo das chamas são a descoberta, no palco. */
function leituras(state: SceneState): SceneReading[] {
  const p = state.jeitoPedrasAnimadas
  return [
    { label: 'relógio de nascer', value: `a cada ${jeitoPedrasSegundos(p.nascer)}`, tone: 'a' },
    {
      label: 'animação',
      value: p.animar ? `${p.qps} quadros por segundo` : `desligada · ${p.qps} quadros por segundo`,
      tone: 'b',
    },
    {
      label: 'caixa de colisão',
      value: p.mostrarCaixa ? nomeDaCaixa(p.caixa) : 'escondida',
      tone: 'plain',
    },
  ]
}

function situacao(state: SceneState): string {
  const p = state.jeitoPedrasAnimadas
  const relogio = `As pedras nascem a cada ${jeitoPedrasSegundos(p.nascer)}.`
  const animadas = p.pedras.filter((r) => r.animada).length
  const tela =
    p.pedras.length === 0
      ? ' Ainda não nasceu nenhuma pedra.'
      : ` Há ${quantas(p.pedras.length)} na tela${
          animadas === p.pedras.length
            ? ', todas animadas.'
            : animadas === 0
              ? ', nenhuma animada.'
              : `, ${animadas === 1 ? '1 animada' : `${animadas} animadas`}.`
        }`
  const animacao = p.animar
    ? ` Cada pedra nova ganha a animação, com ${p.qps} quadros por segundo.`
    : ' As pedras novas nascem sem a animação.'
  const caixa = p.mostrarCaixa ? ` A caixa de colisão aparece: ${nomeDaCaixa(p.caixa)}.` : ''
  return `${relogio}${tela}${animacao}${caixa}`
}

/** Tudo da cena menos as falas do Zappy (`pedras-animadas-guia.ts`), que o registro junta. */
export const CENA_JEITO_PEDRAS_ANIMADAS = {
  id: 'jeito-pedras-animadas',
  grupo: 'jeitoPedrasAnimadas',
  padrao: PADRAO,
  valida,
  clona: (p: SceneJeitoPedrasAnimadas) => ({
    ...p,
    pedras: p.pedras.map((r) => ({ ...r })),
    trechos: p.trechos.map((t) => ({ ...t })),
    caixaVista: [...p.caixaVista],
  }),
  acao,
  passo,
  modelo: {
    id: 'jeito-pedras-animadas',
    group: 'population',
    title: 'Pedras que nascem animadas',
    instruction:
      'Mude um relógio de cada vez e deixe passar 6 segundos: o de nascer e a velocidade da animação. Depois tire a animação das pedras novas e compare as duas caixas de colisão.',
    manipulates:
      'O relógio de nascer, a velocidade da animação, a animação de cada pedra nova e a caixa de colisão',
    success:
      'São dois relógios: o de nascer decide quantas pedras aparecem, e a velocidade da animação decide quantos desenhos por segundo cada pedra mostra. Cada pedra que nasce é nova e precisa ganhar a animação logo depois de nascer; sem ela, a pedra mostra a folha inteira, espremida. E a caixa de 100% é a pedra inteira, 48 por 48, seja qual for o desenho.',
    extra:
      'E se as pedras nascessem a cada 3 segundos, durante 12 segundos? Quantas pedras nasceriam?',
    goals: [
      {
        id: 'spawn-clock-count',
        label: 'O relógio de nascer muda quantas pedras aparecem',
        pedido:
          'Clique em Deixar passar 6 segundos e conte as pedras. Depois clique em Nascer a cada 3 segundos e em Deixar passar 6 segundos. Conte de novo.',
      },
      {
        id: 'anim-clock-speed',
        label: 'A velocidade da animação muda o ritmo das crateras e das chamas',
        pedido:
          'Clique em Deixar passar 6 segundos. Depois escolha 16 na velocidade da animação e observe as crateras e as chamas mexendo.',
      },
      {
        id: 'each-rock-animated',
        label: 'Cada pedra precisa ganhar a animação',
        pedido:
          'Clique em Deixar passar 6 segundos. Depois clique em Tirar a animação e em Deixar passar 6 segundos. Compare as pedras novas com as animadas.',
      },
      {
        id: 'box-full',
        label: 'A caixa de 100% é a pedra inteira',
        pedido:
          'Clique em Mostrar caixa e olhe a caixa medida no desenho. Depois clique em Caixa de 100% e compare.',
      },
    ],
    hints: [
      'Olhe as pedras a cada 6 segundos: quantas nascem e como as crateras e as chamas de cada uma mexem. O que muda com cada relógio?',
      'Mude um relógio de cada vez e deixe passar 6 segundos depois de cada mudança. Depois tire a animação e mostre a caixa.',
      'Clique em Deixar passar 6 segundos, em Nascer a cada 3 segundos e em Deixar passar 6 segundos. Escolha 16 na velocidade. Clique em Tirar a animação e em Deixar passar 6 segundos. Por fim, clique em Mostrar caixa e em Caixa de 100%.',
    ],
  },
  // O erro típico é misturar os dois relógios: achar que o relógio de nascer mais lento faz as
  // crateras e as chamas mexerem mais devagar (e, na pergunta final, que a pedra espremida é culpa do relógio).
  perguntas: {
    prediction: {
      prompt:
        'As pedras nascem a cada 1,5 segundo e são animadas com 8 quadros por segundo: as crateras e as chamas mexem. Se o relógio de nascer passar para 3 segundos, o que muda?',
      choices: [
        { id: 'menos', label: 'Nascem menos pedras, e cada uma mexe do mesmo jeito' },
        {
          id: 'devagar',
          label: 'As crateras e as chamas mexem mais devagar',
          shows:
            'Nasceram menos pedras, e as crateras e as chamas de cada uma continuaram mexendo do mesmo jeito.',
        },
      ],
      correctChoiceId: 'menos',
      revealOn: 'spawn-clock-count',
    },
    explain: {
      prompt: 'Sem animar logo depois de criar, por que as pedras novas apareceram espremidas?',
      // A certa em segundo: na ordem do catálogo, em primeiro ela fecharia um vaivém de cinco
      // cenas seguidas (`questions-order.test.ts`).
      choices: [
        { id: 'relogio', label: 'O relógio de nascer ficou devagar demais.' },
        {
          id: 'nova',
          label: 'Cada pedra nova é uma cópia que ainda não ganhou a animação.',
        },
      ],
      correctChoiceId: 'nova',
      explanation:
        'Cada pedra que nasce é uma cópia nova, e precisa ganhar a animação logo depois de nascer. Sem ela, a pedra mostra a folha inteira, com os dois quadros espremidos. São dois relógios: o de nascer decide quantas pedras aparecem, e a velocidade da animação decide o ritmo das crateras e das chamas. E a caixa de 100% é a pedra inteira, 48 por 48, seja qual for o desenho.',
    },
  },
  contexto: {
    label: 'As pedras que nascem no relógio',
    explanation:
      'Nesta experiência, as pedras nascem com o desenho minha-pedra. Você escolhe o relógio de nascer, a velocidade da animação, se cada pedra nova ganha a animação e a caixa de colisão.',
  },
  pistas: [
    ['spawn-clock-count'],
    ['spawn-clock-count', 'anim-clock-speed', 'each-rock-animated'],
    ['spawn-clock-count', 'anim-clock-speed', 'each-rock-animated', 'box-full'],
  ],
  // As pedras são o desenho da criança, e não uma figura do elenco: o palco não desenha papel nenhum.
  papeis: [],
  leituras,
  situacao,
  botoes: [
    ...JEITO_PEDRAS_NASCER.map((segundos) => ({
      label: `Nascer a cada ${jeitoPedrasSegundos(segundos)}`,
      value: { type: 'jeito-pedras-nascer' as const, segundos },
    })),
    { label: 'Deixar passar 6 segundos', value: { type: 'jeito-pedras-tempo' } },
    ...JEITO_PEDRAS_QPS.map((qps) => ({
      label: `${qps} quadros por segundo`,
      value: { type: 'jeito-pedras-qps' as const, qps },
    })),
    { label: 'Animar logo depois de criar', value: { type: 'jeito-pedras-animar', on: true } },
    { label: 'Tirar a animação', value: { type: 'jeito-pedras-animar', on: false } },
    { label: 'Caixa medida no desenho', value: { type: 'jeito-pedras-caixa', caixa: 'medida' } },
    { label: 'Caixa de 100%', value: { type: 'jeito-pedras-caixa', caixa: 'cheia' } },
    { label: 'Mostrar caixa', value: { type: 'jeito-pedras-mostrar-caixa', on: true } },
    { label: 'Esconder caixa', value: { type: 'jeito-pedras-mostrar-caixa', on: false } },
  ],
  distingue: {
    'jeito-pedras-nascer': ['segundos'],
    'jeito-pedras-qps': ['qps'],
    'jeito-pedras-animar': ['on'],
    'jeito-pedras-caixa': ['caixa'],
    'jeito-pedras-mostrar-caixa': ['on'],
  },
} satisfies Omit<JeitoCena<'jeitoPedrasAnimadas'>, 'guia'>
