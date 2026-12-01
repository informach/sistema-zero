import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ A folha de quadros da nave (`jeito-folha-quadros`, Aula 6 de O Jogo do Meu Jeito, "A sua nave
 * no jogo", 29/11/2026).
 *
 * A criança desenhou no Pinta a nave em DOIS quadros de 32 × 32 (o fogo pequeno e o grande), e o
 * Pinta guarda a imagem `minha-nave` com os dois lado a lado: 64 × 32. No jogo, a nave aparece em
 * 56 × 64 (o tamanho do jogo base). A cena mostra os quatro fatos da aula:
 * - usada como IMAGEM SIMPLES, a imagem inteira cabe no tamanho da nave: as duas naves espremidas;
 * - carregada como FOLHA DE QUADROS com o quadro do tamanho certo (32), cada quadro é uma nave
 *   inteira; com o tamanho errado (16 ou 64), os cortes não batem com o desenho;
 * - ANIMAR troca os quadros, e o fogo pulsa (só com mais de um quadro);
 * - a CAIXA DE COLISÃO da nave é 75% do tamanho no jogo, qualquer que seja o desenho.
 *
 * Sem relógio: animar é uma chave e a velocidade é uma escolha. O palco do member-shell troca os
 * quadros sozinho enquanto a animação está ligada; o motor só guarda as escolhas (o servidor não
 * precisa rejogar o tempo para saber o que a criança viu).
 *
 * ⚠️ O corte segue a régua do Estúdio (`drawFrame` do Jogo 2D): colunas = largura ÷ quadro e linhas
 * = altura ÷ quadro, pelo menos uma de cada. Com 64 o quadro é maior que a imagem: um quadro só, com
 * a imagem inteira na metade de cima.
 */

/** As medidas da aula. O palco, a faixa e o motor leem daqui. */
export const JEITO_FOLHA = {
  /** A imagem `minha-nave`: dois quadros de 32 × 32 lado a lado. */
  imagem: { largura: 64, altura: 32 },
  /** O tamanho da nave no jogo (o do jogo base: a caixa do jogo continua a mesma). */
  nave: { largura: 56, altura: 64 },
  /** A caixa de colisão, em porcentagem do tamanho no jogo (`setHitboxScale(nave, 75)`). */
  caixa: 75,
} as const
/** Os tamanhos de quadro que a criança testa. 32 é o do desenho. */
export const JEITO_FOLHA_QUADROS = [16, 32, 64] as const
export type JeitoFolhaQuadro = (typeof JEITO_FOLHA_QUADROS)[number]
export const JEITO_FOLHA_QUADRO_CERTO = 32 satisfies JeitoFolhaQuadro
/** As velocidades da animação, em quadros por segundo. 8 é a da aula. */
export const JEITO_FOLHA_QPS = [2, 4, 8, 12] as const
export type JeitoFolhaQps = (typeof JEITO_FOLHA_QPS)[number]
/** Como a imagem entra no jogo: a de antes (a do jogo base), a nova como imagem simples ou como folha. */
export type JeitoFolhaImagem = 'antiga' | 'simples' | 'folha'
/** O desenho que a nave mostra: a imagem e, na folha, o tamanho do quadro. */
export type JeitoFolhaDesenho = 'antiga' | 'simples' | 'folha-16' | 'folha-32' | 'folha-64'
const DESENHOS: readonly JeitoFolhaDesenho[] = [
  'antiga',
  'simples',
  'folha-16',
  'folha-32',
  'folha-64',
]

export interface SceneJeitoFolhaQuadros {
  imagem: JeitoFolhaImagem
  /** O tamanho do quadro escolhido. Só vale com `imagem: 'folha'`; fica guardado nas outras. */
  quadro: JeitoFolhaQuadro
  animando: boolean
  qps: JeitoFolhaQps
  /** "Mostrar caixa": a caixa de colisão desenhada por cima da nave. */
  caixa: boolean
  /**
   * Os desenhos em que a criança já VIU a caixa ligada, na ordem. É a memória da última meta: a
   * caixa do mesmo tamanho em dois desenhos diferentes.
   */
  caixaVista: JeitoFolhaDesenho[]
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last: 'simples' | 'folha' | 'animar' | 'parar' | 'qps' | 'mostrar-caixa' | 'esconder-caixa' | null
}

export type JeitoFolhaQuadrosAction =
  /** "Imagem simples": a imagem nova entra inteira, sem folha. */
  | { type: 'jeito-folha-simples' }
  /** "Quadro 16", "Quadro 32", "Quadro 64": a imagem nova entra como folha de quadros. */
  | { type: 'jeito-folha-carregar'; quadro: JeitoFolhaQuadro }
  /** "Animar" e "Parar". */
  | { type: 'jeito-folha-animar'; on: boolean }
  /** A velocidade da animação, em quadros por segundo. */
  | { type: 'jeito-folha-qps'; qps: JeitoFolhaQps }
  /** "Mostrar caixa" e "Esconder caixa". */
  | { type: 'jeito-folha-caixa'; on: boolean }

/** Um quadro da folha, em pixels da imagem (pode passar dela: o quadro de 64 tem 64 de altura). */
export interface JeitoFolhaRecorte {
  x: number
  y: number
  lado: number
}

/** Os quadros que a folha dá com este tamanho, da esquerda para a direita e de cima para baixo. */
export function jeitoFolhaRecortes(quadro: JeitoFolhaQuadro): JeitoFolhaRecorte[] {
  const colunas = Math.max(1, Math.floor(JEITO_FOLHA.imagem.largura / quadro))
  const linhas = Math.max(1, Math.floor(JEITO_FOLHA.imagem.altura / quadro))
  return Array.from({ length: colunas * linhas }, (_, i) => ({
    x: (i % colunas) * quadro,
    y: Math.floor(i / colunas) * quadro,
    lado: quadro,
  }))
}

/** O desenho que a nave mostra agora. */
export function jeitoFolhaDesenho(
  f: Pick<SceneJeitoFolhaQuadros, 'imagem' | 'quadro'>,
): JeitoFolhaDesenho {
  return f.imagem === 'folha' ? `folha-${f.quadro}` : f.imagem
}

/** Quantos quadros a nave tem para trocar: a imagem simples e a de antes têm um só. */
export function jeitoFolhaQuantos(f: Pick<SceneJeitoFolhaQuadros, 'imagem' | 'quadro'>): number {
  return f.imagem === 'folha' ? jeitoFolhaRecortes(f.quadro).length : 1
}

/** A animação troca quadros DE VERDADE: ligada, numa folha com mais de um quadro. */
export function jeitoFolhaAnima(
  f: Pick<SceneJeitoFolhaQuadros, 'imagem' | 'quadro' | 'animando'>,
): boolean {
  return f.animando && jeitoFolhaQuantos(f) > 1
}

/** A caixa de colisão, em pixels do jogo: 75% da nave, com qualquer desenho. */
export function jeitoFolhaCaixa(): { largura: number; altura: number } {
  return {
    largura: Math.round((JEITO_FOLHA.nave.largura * JEITO_FOLHA.caixa) / 100),
    altura: Math.round((JEITO_FOLHA.nave.altura * JEITO_FOLHA.caixa) / 100),
  }
}

const PADRAO: SceneJeitoFolhaQuadros = {
  imagem: 'antiga',
  quadro: JEITO_FOLHA_QUADRO_CERTO,
  animando: false,
  qps: 8,
  caixa: false,
  caixaVista: [],
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoFolhaQuadros {
  if (!registro(valor)) return false
  const { imagem, quadro, animando, qps, caixa, caixaVista, last } = valor
  if (!um(['antiga', 'simples', 'folha'] as const, imagem)) return false
  if (!um(JEITO_FOLHA_QUADROS, quadro) || !um(JEITO_FOLHA_QPS, qps)) return false
  if (typeof animando !== 'boolean' || typeof caixa !== 'boolean') return false
  if (
    !Array.isArray(caixaVista) ||
    caixaVista.length > DESENHOS.length ||
    !caixaVista.every((d) => um(DESENHOS, d)) ||
    new Set(caixaVista).size !== caixaVista.length
  )
    return false
  // Com a caixa à vista, o desenho de agora já está na memória: ligar e trocar de desenho guardam.
  if (caixa && !caixaVista.includes(jeitoFolhaDesenho({ imagem, quadro }))) return false
  switch (last) {
    case null:
      return imagem === 'antiga'
    case 'simples':
      return imagem === 'simples'
    case 'folha':
      return imagem === 'folha'
    case 'animar':
      return animando
    case 'parar':
      return !animando
    case 'qps':
      return true
    case 'mostrar-caixa':
      return caixa
    case 'esconder-caixa':
      return !caixa
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-folha-simples':
      return true
    case 'jeito-folha-carregar':
      return um(JEITO_FOLHA_QUADROS, valor.quadro)
    case 'jeito-folha-animar':
    case 'jeito-folha-caixa':
      return typeof valor.on === 'boolean'
    case 'jeito-folha-qps':
      return um(JEITO_FOLHA_QPS, valor.qps)
    default:
      return false
  }
}

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** A caixa vista com o desenho de agora entra na memória; com dois desenhos, a meta cai. */
function olharACaixa(s: SceneState, observe: JeitoObserva) {
  const f = s.jeitoFolhaQuadros
  if (!f.caixa) return
  const desenho = jeitoFolhaDesenho(f)
  if (!f.caixaVista.includes(desenho)) f.caixaVista.push(desenho)
  if (f.caixaVista.length >= 2)
    observe(s, 'box-stays', 'A caixa de colisão fica do mesmo tamanho com qualquer desenho')
}

/** Animar a folha certa: dois quadros, cada um com uma nave inteira, trocando. */
function olharAAnimacao(s: SceneState, observe: JeitoObserva) {
  const f = s.jeitoFolhaQuadros
  if (f.animando && f.imagem === 'folha' && f.quadro === JEITO_FOLHA_QUADRO_CERTO)
    observe(s, 'animate-plays', 'Animar troca os quadros, e o fogo pulsa')
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `squashed-sheet`: "Imagem simples" (a imagem inteira no tamanho da nave);
 * - `right-frame-size`: "Quadro 32" (dois quadros, uma nave inteira em cada);
 * - `wrong-size-cuts`: "Quadro 16" ou "Quadro 64" (cortes que não batem com o desenho);
 * - `animate-plays`: a animação ligada com a folha no Quadro 32, ligando a animação ou carregando
 *   o 32 com ela ligada (nos dois casos, o fogo passa a pulsar à vista);
 * - `box-stays`: a caixa vista em DOIS desenhos diferentes (a abertura não conta: a memória começa
 *   vazia, e só "Mostrar caixa" guarda).
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const f = s.jeitoFolhaQuadros
  const a = action as JeitoFolhaQuadrosAction
  switch (a.type) {
    case 'jeito-folha-simples': {
      if (f.imagem === 'simples') return false
      f.imagem = 'simples'
      f.last = 'simples'
      s.caption =
        'A imagem minha-nave entrou como imagem simples: a nave mostra a imagem inteira, com as duas naves lado a lado no tamanho de uma.'
      observe(s, 'squashed-sheet', 'Como imagem simples, as duas naves aparecem espremidas')
      olharACaixa(s, observe)
      return true
    }
    case 'jeito-folha-carregar': {
      if (f.imagem === 'folha' && f.quadro === a.quadro) return false
      f.imagem = 'folha'
      f.quadro = a.quadro
      f.last = 'folha'
      const n = jeitoFolhaRecortes(a.quadro).length
      s.caption =
        a.quadro === JEITO_FOLHA_QUADRO_CERTO
          ? `A folha foi cortada em quadros de 32 por 32: ${quantos(n, 'quadro', 'quadros')}, cada um com uma nave inteira.`
          : a.quadro < JEITO_FOLHA_QUADRO_CERTO
            ? `A folha foi cortada em quadros de ${a.quadro} por ${a.quadro}: ${quantos(n, 'quadro', 'quadros')}, cada um com um pedaço da nave.`
            : `A folha foi cortada em quadros de ${a.quadro} por ${a.quadro}: ${quantos(n, 'quadro', 'quadros')}, maior que a imagem, com as duas naves dentro.`
      if (a.quadro === JEITO_FOLHA_QUADRO_CERTO)
        observe(s, 'right-frame-size', 'Com o quadro de 32, cada quadro tem uma nave inteira')
      else observe(s, 'wrong-size-cuts', 'Com o tamanho errado, os cortes saem errados')
      olharAAnimacao(s, observe)
      olharACaixa(s, observe)
      return true
    }
    case 'jeito-folha-animar': {
      if (f.animando === a.on) return false
      f.animando = a.on
      f.last = a.on ? 'animar' : 'parar'
      s.caption = !a.on
        ? 'A animação parou no primeiro quadro.'
        : jeitoFolhaAnima(f)
          ? `A animação ligou: a nave troca de quadro ${f.qps} vezes por segundo.`
          : 'A animação ligou, mas a nave tem um quadro só: nada troca.'
      olharAAnimacao(s, observe)
      return true
    }
    case 'jeito-folha-qps': {
      if (f.qps === a.qps) return false
      f.qps = a.qps
      f.last = 'qps'
      s.caption = jeitoFolhaAnima(f)
        ? `A nave agora troca de quadro ${a.qps} vezes por segundo.`
        : `A velocidade da animação ficou em ${a.qps} quadros por segundo.`
      return true
    }
    case 'jeito-folha-caixa': {
      if (f.caixa === a.on) return false
      f.caixa = a.on
      f.last = a.on ? 'mostrar-caixa' : 'esconder-caixa'
      const { largura, altura } = jeitoFolhaCaixa()
      s.caption = a.on
        ? `A caixa de colisão apareceu por cima da nave: ${largura} por ${altura}.`
        : 'A caixa de colisão saiu da tela, mas continua no jogo.'
      olharACaixa(s, observe)
      return true
    }
    default:
      return false
  }
}

const COMO_ENTRA: Record<JeitoFolhaImagem, string> = {
  antiga: 'a de antes',
  simples: 'imagem simples',
  folha: 'folha de quadros',
}

/** ⚠️ Só as escolhas e os números: o que cada corte mostra e a caixa que fica são a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const f = state.jeitoFolhaQuadros
  const { largura, altura } = jeitoFolhaCaixa()
  return [
    { label: 'imagem', value: COMO_ENTRA[f.imagem], tone: 'a' },
    {
      label: 'quadro',
      value:
        f.imagem === 'folha'
          ? `${f.quadro} por ${f.quadro} · ${quantos(jeitoFolhaQuantos(f), 'quadro', 'quadros')}`
          : '—',
      tone: 'b',
    },
    {
      label: 'caixa de colisão',
      value: f.caixa ? `${largura} por ${altura}` : 'escondida',
      tone: 'plain',
    },
  ]
}

function situacao(state: SceneState): string {
  const f = state.jeitoFolhaQuadros
  const imagem =
    f.imagem === 'antiga'
      ? 'A nave usa a imagem de antes.'
      : f.imagem === 'simples'
        ? 'A nave mostra a imagem minha-nave inteira, como imagem simples.'
        : `A folha está cortada em quadros de ${f.quadro} por ${f.quadro}: ${quantos(jeitoFolhaQuantos(f), 'quadro', 'quadros')}.`
  const animacao = !f.animando
    ? ' A animação está parada.'
    : jeitoFolhaAnima(f)
      ? ` A animação está ligada, com ${f.qps} quadros por segundo.`
      : ' A animação está ligada, mas há um quadro só.'
  const { largura, altura } = jeitoFolhaCaixa()
  const caixa = f.caixa ? ` A caixa de colisão aparece: ${largura} por ${altura}.` : ''
  return `${imagem}${animacao}${caixa}`
}

/** Tudo da cena menos as falas do Zappy (`folha-quadros-guia.ts`), que o registro junta. */
export const CENA_JEITO_FOLHA_QUADROS = {
  id: 'jeito-folha-quadros',
  grupo: 'jeitoFolhaQuadros',
  padrao: PADRAO,
  valida,
  clona: (f: SceneJeitoFolhaQuadros) => ({ ...f, caixaVista: [...f.caixaVista] }),
  acao,
  passo,
  modelo: {
    id: 'jeito-folha-quadros',
    group: 'art',
    title: 'A folha de quadros da nave',
    instruction:
      'Use a imagem minha-nave como imagem simples e como folha de quadros, com quadros de 16, 32 e 64. Depois anime a folha e mostre a caixa de colisão com desenhos diferentes.',
    manipulates:
      'Como a imagem entra no jogo, o tamanho do quadro, a animação, a velocidade da animação e a caixa de colisão',
    success:
      'A imagem com dois quadros lado a lado, usada como imagem simples, mostra as duas naves espremidas no lugar de uma. Carregada como folha de quadros com o quadro do tamanho do desenho, 32 por 32, ela vira dois quadros, cada um com uma nave inteira; com o tamanho errado, os cortes saem errados. Animar troca os quadros, e o fogo pulsa. E a caixa de colisão da nave continua com 75% do tamanho no jogo, com qualquer desenho.',
    extra:
      'E se a folha tivesse quatro quadros de 32 por 32 lado a lado? Qual seria a largura da imagem?',
    goals: [
      {
        id: 'squashed-sheet',
        label: 'Como imagem simples, as duas naves aparecem espremidas',
        pedido: 'Clique em Imagem simples e olhe a nave no jogo.',
      },
      {
        id: 'right-frame-size',
        label: 'Com o quadro de 32, cada quadro tem uma nave inteira',
        pedido: 'Clique em Quadro 32 e olhe os quadros da folha.',
      },
      {
        id: 'wrong-size-cuts',
        label: 'Com o tamanho errado, os cortes saem errados',
        pedido: 'Clique em Quadro 16 ou em Quadro 64 e olhe os quadros da folha.',
      },
      {
        id: 'animate-plays',
        label: 'Animar troca os quadros, e o fogo pulsa',
        pedido: 'Com a folha no Quadro 32, clique em Animar e olhe a nave.',
      },
      {
        id: 'box-stays',
        label: 'A caixa de colisão fica do mesmo tamanho com qualquer desenho',
        pedido:
          'Clique em Mostrar caixa e troque o desenho com Imagem simples ou Quadro 32. Olhe a caixa.',
      },
    ],
    hints: [
      'Olhe a nave no jogo e os quadros da folha a cada botão. O que muda quando a imagem entra como folha de quadros?',
      'Compare o Quadro 32 com o Quadro 16 ou o Quadro 64. Depois anime a folha e mostre a caixa com desenhos diferentes.',
      'Clique em Imagem simples. Depois clique em Quadro 32, em Quadro 16 e, com o Quadro 32, em Animar. Por fim, clique em Mostrar caixa e troque entre Imagem simples e Quadro 32.',
    ],
  },
  // O erro típico é achar que a imagem nova vira uma nave só, sozinha (e, na pergunta final, que a
  // nave em pedaços é um desenho pequeno demais, e não um corte do tamanho errado).
  perguntas: {
    prediction: {
      prompt:
        'A imagem minha-nave tem duas naves lado a lado. Se ela entrar no jogo como imagem simples, o que aparece?',
      choices: [
        { id: 'duas', label: 'As duas naves, espremidas no lugar de uma' },
        {
          id: 'uma',
          label: 'Uma nave só, do tamanho certo',
          shows: 'Apareceram as duas naves juntas, espremidas no tamanho de uma.',
        },
      ],
      correctChoiceId: 'duas',
      revealOn: 'squashed-sheet',
    },
    explain: {
      prompt: 'Com a folha no Quadro 16, por que a nave do jogo apareceu em pedaços?',
      choices: [
        { id: 'pedaco', label: 'Cada quadro de 16 por 16 pegou só um pedaço do desenho.' },
        { id: 'pequena', label: 'O desenho da nave ficou pequeno demais para o jogo.' },
      ],
      correctChoiceId: 'pedaco',
      explanation:
        'A folha de quadros é cortada no tamanho de quadro que você escolhe. A nave foi desenhada em quadros de 32 por 32: com 32, cada quadro guarda uma nave inteira, e animar troca um quadro pelo outro, e o fogo pulsa. Com 16, cada quadro pega só um pedaço; com 64, um quadro só pega as duas naves. A caixa de colisão é outra coisa: ela fica com 75% do tamanho da nave no jogo, com qualquer desenho.',
    },
  },
  contexto: {
    label: 'A nave que vem de uma folha de quadros',
    explanation:
      'Nesta experiência, a imagem minha-nave tem duas naves lado a lado. Você escolhe como ela entra no jogo, o tamanho do quadro, a animação e a caixa de colisão.',
  },
  pistas: [
    ['squashed-sheet', 'right-frame-size'],
    ['right-frame-size', 'wrong-size-cuts', 'animate-plays', 'box-stays'],
    ['squashed-sheet', 'right-frame-size', 'wrong-size-cuts', 'animate-plays', 'box-stays'],
  ],
  // A nave do jogo base (a imagem de antes) é a figura do herói; a nave nova é o desenho da criança,
  // e não uma figura do elenco.
  papeis: ['hero'],
  leituras,
  situacao,
  botoes: [
    { label: 'Imagem simples', value: { type: 'jeito-folha-simples' } },
    ...JEITO_FOLHA_QUADROS.map((quadro) => ({
      label: `Quadro ${quadro}`,
      value: { type: 'jeito-folha-carregar' as const, quadro },
    })),
    { label: 'Animar', value: { type: 'jeito-folha-animar', on: true } },
    { label: 'Parar a animação', value: { type: 'jeito-folha-animar', on: false } },
    ...JEITO_FOLHA_QPS.map((qps) => ({
      label: `${qps} quadros por segundo`,
      value: { type: 'jeito-folha-qps' as const, qps },
    })),
    { label: 'Mostrar caixa', value: { type: 'jeito-folha-caixa', on: true } },
    { label: 'Esconder caixa', value: { type: 'jeito-folha-caixa', on: false } },
  ],
  distingue: {
    'jeito-folha-carregar': ['quadro'],
    'jeito-folha-animar': ['on'],
    'jeito-folha-qps': ['qps'],
    'jeito-folha-caixa': ['on'],
  },
} satisfies Omit<JeitoCena<'jeitoFolhaQuadros'>, 'guia'>
