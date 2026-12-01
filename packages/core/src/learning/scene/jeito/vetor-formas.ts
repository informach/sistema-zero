import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ A pedra de vetor (`jeito-vetor-formas`, Aula 4 de O Jogo do Meu Jeito, "Um asteroide com
 * formas", 29/11/2026).
 *
 * A criança desenha a pedra no Pinta em VETOR, num quadro de 64 × 64: uma forma com pontos ligados
 * por linhas (a Caneta) e duas cores, o Preenchimento (a cor de dentro) e o Contorno (a cor da
 * borda). A cena mostra os quatro fatos da aula:
 * - "Ponto suave" num ponto de canto ARREDONDA aquele canto num clique (e "Ponto de canto" volta), como
 *   o botão do Pinta (`makeSmooth` em `pinta/src/vector/pathNodes.ts`; "Transformar em curva" só
 *   mostra as alças e não muda o desenho);
 * - "Abrir o caminho" tira o trecho que fechava a forma (do último ponto ao primeiro, como o Pinta):
 *   a linha do contorno deixa de FECHAR (fica uma abertura entre o ponto 6 e o ponto 1), e a cor de
 *   dentro CONTINUA, porque o Pinta pinta o caminho aberto como o SVG (o preenchimento fecha a forma
 *   sozinho; só o contorno fica aberto). Fechar o caminho é o que fecha o contorno;
 * - o Preenchimento pinta o lado de dentro e o Contorno pinta a borda (em Sem cor, a linha some);
 * - ampliada, a pedra de vetor continua com a borda lisa (os pontos e as curvas são desenhados de
 *   novo no tamanho novo).
 *
 * ⚠️ O desenho do caminho mora AQUI (`jeitoVetorCaminho`), e não no palco: o palco, o quiz e os testes
 * desenham a mesma pedra. Cada canto passa pelo meio dos lados vizinhos; o ponto em curva vira uma
 * curva entre esses dois meios, com o ponto como alça. Com o caminho aberto, o primeiro e o último
 * ponto são as PONTAS do traço: lá não há canto para arredondar.
 */

/** As medidas da aula. O palco, a faixa e o motor leem daqui. */
export const JEITO_VETOR = {
  /** O quadro do Pinta da aula: vetor, 64 × 64. */
  quadro: 64,
  /** O tamanho da pedra no jogo (Aula 7). */
  jogo: 48,
} as const

/** Os pontos da pedra, em unidades do quadro de 64 (a Caneta marcou nesta ordem). */
export const JEITO_VETOR_PONTOS = [
  [12, 34],
  [22, 16],
  [40, 12],
  [54, 28],
  [48, 50],
  [24, 54],
] as const satisfies readonly (readonly [number, number])[]
/** O número de cada ponto, como a tela mostra (1 a 6). */
export const JEITO_VETOR_NUMEROS = [1, 2, 3, 4, 5, 6] as const
export type JeitoVetorPonto = (typeof JEITO_VETOR_NUMEROS)[number]

export const JEITO_VETOR_PREENCHIMENTOS = ['cinza', 'marrom', 'sem-cor'] as const
export type JeitoVetorPreenchimento = (typeof JEITO_VETOR_PREENCHIMENTOS)[number]
export const JEITO_VETOR_CONTORNOS = ['escuro', 'laranja', 'sem-cor'] as const
export type JeitoVetorContorno = (typeof JEITO_VETOR_CONTORNOS)[number]
/** O nome de cada cor na tela ("Sem cor" é o do Pinta). */
export const JEITO_VETOR_NOME_DA_COR: Readonly<
  Record<JeitoVetorPreenchimento | JeitoVetorContorno, string>
> = {
  cinza: 'cinza',
  marrom: 'marrom',
  escuro: 'escuro',
  laranja: 'laranja',
  'sem-cor': 'Sem cor',
}

/** Os tamanhos da pedra, em pixels: 48 é o do jogo, 64 o do quadro, 128 e 192 são a pedra ampliada. */
export const JEITO_VETOR_TAMANHOS = [48, 64, 128, 192] as const
export type JeitoVetorTamanho = (typeof JEITO_VETOR_TAMANHOS)[number]

export interface SceneJeitoVetorFormas {
  /** O ponto escolhido com "Editar os pontos" (`null`: nenhum, como a cena abre). */
  ponto: JeitoVetorPonto | null
  /** Os pontos que viraram ponto suave (curva), em ordem crescente. */
  curvas: JeitoVetorPonto[]
  /** O caminho sem o trecho do ponto 6 ao ponto 1. */
  aberto: boolean
  preenchimento: JeitoVetorPreenchimento
  contorno: JeitoVetorContorno
  tamanho: JeitoVetorTamanho
  /**
   * As cores que a criança já VIU mudar, na ordem (aberto ou fechado, as duas cores aparecem). É a
   * memória da meta `fill-vs-stroke`.
   */
  trocas: ('preenchimento' | 'contorno')[]
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last:
    | 'ponto'
    | 'curva'
    | 'reta'
    | 'abrir'
    | 'fechar'
    | 'preenchimento'
    | 'contorno'
    | 'tamanho'
    /** Um tamanho MENOR que o de antes (a pedra encolheu: nada para ver na borda). */
    | 'diminuir'
    | null
}

export type JeitoVetorFormasAction =
  /** Escolher um ponto da pedra ("Ponto 1" a "Ponto 6"). */
  | { type: 'jeito-vetor-ponto'; ponto: JeitoVetorPonto }
  /** "Ponto suave" (`on: true`) e "Ponto de canto", no ponto escolhido. */
  | { type: 'jeito-vetor-curva'; on: boolean }
  /** "Abrir o caminho" (`aberto: true`) e "Fechar o caminho". */
  | { type: 'jeito-vetor-caminho'; aberto: boolean }
  /** A cor do Preenchimento. */
  | { type: 'jeito-vetor-preenchimento'; cor: JeitoVetorPreenchimento }
  /** A cor do Contorno. */
  | { type: 'jeito-vetor-contorno'; cor: JeitoVetorContorno }
  /** O tamanho da pedra. */
  | { type: 'jeito-vetor-tamanho'; tamanho: JeitoVetorTamanho }

type Formas = Pick<SceneJeitoVetorFormas, 'curvas' | 'aberto'>

/** O ponto é uma das pontas do caminho aberto (lá não há canto)? */
export function jeitoVetorPonta(f: Pick<SceneJeitoVetorFormas, 'aberto'>, ponto: number): boolean {
  return f.aberto && (ponto === 1 || ponto === JEITO_VETOR_PONTOS.length)
}

/** Os pontos em curva que aparecem como curva agora (sem as pontas do caminho aberto). */
export function jeitoVetorCurvasNaTela(f: Formas): JeitoVetorPonto[] {
  return f.curvas.filter((p) => !jeitoVetorPonta(f, p))
}

const num = (n: number) => String(Math.round(n * 100) / 100)
const xy = (p: readonly [number, number]) => `${num(p[0])} ${num(p[1])}`
const meio = (a: readonly [number, number], b: readonly [number, number]) =>
  [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const

/**
 * O caminho da pedra, em unidades do quadro de 64 (o `d` de um `<path>` SVG). Fechado, termina em
 * `Z`; aberto, vai do ponto 1 ao ponto 6 sem o trecho que fechava.
 */
export function jeitoVetorCaminho(f: Formas): string {
  const p = JEITO_VETOR_PONTOS
  const n = p.length
  const ponto = (i: number) => p[((i % n) + n) % n] ?? p[0]
  const trecho = (i: number) => {
    const m = meio(ponto(i), ponto(i + 1))
    return f.curvas.includes((i + 1) as JeitoVetorPonto)
      ? `Q${xy(ponto(i))} ${xy(m)}`
      : `L${xy(ponto(i))}L${xy(m)}`
  }
  if (!f.aberto) {
    const partes = Array.from({ length: n }, (_, i) => trecho(i))
    return `M${xy(meio(ponto(n - 1), ponto(0)))}${partes.join('')}Z`
  }
  const meios = Array.from({ length: n - 2 }, (_, k) => trecho(k + 1))
  return `M${xy(ponto(0))}L${xy(meio(ponto(0), ponto(1)))}${meios.join('')}L${xy(ponto(n - 1))}`
}

/** A pedra aparece? (com o Contorno e o Preenchimento em Sem cor, não sobra nada à vista) */
export function jeitoVetorAparece(
  f: Pick<SceneJeitoVetorFormas, 'preenchimento' | 'contorno'>,
): boolean {
  return f.contorno !== 'sem-cor' || f.preenchimento !== 'sem-cor'
}

/**
 * Os pontos suaves que FECHAR o caminho agora mostra como curva: os das pontas (1 e 6), que com o
 * caminho aberto não tinham canto. É a curva feita com o caminho aberto que conta ao fechar.
 */
export function jeitoVetorCurvasDasPontas(
  f: Pick<SceneJeitoVetorFormas, 'curvas'>,
): JeitoVetorPonto[] {
  return f.curvas.filter((p) => p === 1 || p === JEITO_VETOR_PONTOS.length)
}

const PADRAO: SceneJeitoVetorFormas = {
  ponto: null,
  curvas: [],
  aberto: false,
  preenchimento: 'cinza',
  contorno: 'escuro',
  tamanho: 64,
  trocas: [],
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoVetorFormas {
  if (!registro(valor)) return false
  const { ponto, curvas, aberto, preenchimento, contorno, tamanho, trocas, last } = valor
  if (ponto !== null && !um(JEITO_VETOR_NUMEROS, ponto)) return false
  if (
    !Array.isArray(curvas) ||
    !curvas.every((p) => um(JEITO_VETOR_NUMEROS, p)) ||
    curvas.some((p, i) => i > 0 && p <= (curvas[i - 1] as number))
  )
    return false
  if (typeof aberto !== 'boolean') return false
  if (!um(JEITO_VETOR_PREENCHIMENTOS, preenchimento) || !um(JEITO_VETOR_CONTORNOS, contorno))
    return false
  if (!um(JEITO_VETOR_TAMANHOS, tamanho)) return false
  if (
    !Array.isArray(trocas) ||
    !trocas.every((t) => t === 'preenchimento' || t === 'contorno') ||
    new Set(trocas).size !== trocas.length
  )
    return false
  switch (last) {
    case null:
      return ponto === null && curvas.length === 0 && !aberto
    case 'ponto':
      return ponto !== null
    case 'curva':
      return ponto !== null && curvas.includes(ponto)
    case 'reta':
      return ponto !== null && !curvas.includes(ponto)
    case 'abrir':
      return aberto
    case 'fechar':
      return !aberto
    case 'preenchimento':
    case 'contorno':
    case 'tamanho':
    case 'diminuir':
      return true
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-vetor-ponto':
      return um(JEITO_VETOR_NUMEROS, valor.ponto)
    case 'jeito-vetor-curva':
      return typeof valor.on === 'boolean'
    case 'jeito-vetor-caminho':
      return typeof valor.aberto === 'boolean'
    case 'jeito-vetor-preenchimento':
      return um(JEITO_VETOR_PREENCHIMENTOS, valor.cor)
    case 'jeito-vetor-contorno':
      return um(JEITO_VETOR_CONTORNOS, valor.cor)
    case 'jeito-vetor-tamanho':
      return um(JEITO_VETOR_TAMANHOS, valor.tamanho)
    default:
      return false
  }
}

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const nomeDaCor = (cor: JeitoVetorPreenchimento | JeitoVetorContorno) =>
  cor === 'sem-cor' ? 'em Sem cor' : JEITO_VETOR_NOME_DA_COR[cor]

/** A troca de cor vista entra na memória; com as duas vistas, a meta cai. */
function olharAsCores(
  s: SceneState,
  qual: 'preenchimento' | 'contorno',
  observe: JeitoObserva,
): void {
  const f = s.jeitoVetorFormas
  if (!f.trocas.includes(qual)) f.trocas.push(qual)
  if (f.trocas.includes('preenchimento') && f.trocas.includes('contorno'))
    observe(s, 'fill-vs-stroke', 'Preenchimento é dentro, contorno é a borda')
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `curve-rounds`: "Ponto suave" num ponto de canto que aparece como canto (a ponta do caminho
 *   aberto não tem canto), com a pedra à vista; ou "Fechar o caminho" com um ponto suave numa das
 *   pontas (a curva feita com o caminho aberto aparece agora);
 * - `open-no-fill` (o id é de antes: hoje a meta é "fechar o caminho é o que fecha o contorno"):
 *   "Abrir o caminho" com uma cor no Contorno (em Sem cor, a abertura da borda não aparece);
 * - `fill-vs-stroke`: as DUAS cores trocadas à vista, em qualquer ordem (a memória `trocas` começa
 *   vazia);
 * - `vector-scales-smooth`: um tamanho MAIOR que o de antes e maior que o quadro de 64, com a pedra à
 *   vista.
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const f = s.jeitoVetorFormas
  const a = action as JeitoVetorFormasAction
  switch (a.type) {
    case 'jeito-vetor-ponto': {
      if (f.ponto === a.ponto) return false
      f.ponto = a.ponto
      f.last = 'ponto'
      s.caption = `O ponto ${a.ponto} está escolhido.`
      return true
    }
    case 'jeito-vetor-curva': {
      const p = f.ponto
      if (p === null || f.curvas.includes(p) === a.on) return false
      f.curvas = a.on ? [...f.curvas, p].sort((x, y) => x - y) : f.curvas.filter((c) => c !== p)
      f.last = a.on ? 'curva' : 'reta'
      if (!a.on) {
        s.caption = `O ponto ${p} voltou a ser um canto.`
        return true
      }
      if (jeitoVetorPonta(f, p)) {
        s.caption = `O ponto ${p} ficou suave, mas é uma ponta do caminho aberto: a curva só aparece com o caminho fechado.`
        return true
      }
      s.caption = `O ponto ${p} ficou suave.`
      if (jeitoVetorAparece(f)) observe(s, 'curve-rounds', 'Um ponto suave arredonda o canto')
      return true
    }
    case 'jeito-vetor-caminho': {
      if (f.aberto === a.aberto) return false
      f.aberto = a.aberto
      f.last = a.aberto ? 'abrir' : 'fechar'
      s.caption = a.aberto
        ? 'O caminho abriu: o trecho do ponto 6 ao ponto 1 saiu.'
        : 'O caminho fechou: o ponto 6 voltou a se ligar ao ponto 1.'
      if (a.aberto && f.contorno !== 'sem-cor')
        observe(s, 'open-no-fill', 'Fechar o caminho é o que fecha o contorno')
      if (!a.aberto && jeitoVetorCurvasDasPontas(f).length > 0 && jeitoVetorAparece(f))
        observe(s, 'curve-rounds', 'Um ponto suave arredonda o canto')
      return true
    }
    case 'jeito-vetor-preenchimento': {
      if (f.preenchimento === a.cor) return false
      f.preenchimento = a.cor
      f.last = 'preenchimento'
      s.caption = `O Preenchimento agora está ${nomeDaCor(a.cor)}.`
      olharAsCores(s, 'preenchimento', observe)
      return true
    }
    case 'jeito-vetor-contorno': {
      if (f.contorno === a.cor) return false
      f.contorno = a.cor
      f.last = 'contorno'
      s.caption = `O Contorno agora está ${nomeDaCor(a.cor)}.`
      olharAsCores(s, 'contorno', observe)
      return true
    }
    case 'jeito-vetor-tamanho': {
      if (f.tamanho === a.tamanho) return false
      const antes = f.tamanho
      f.tamanho = a.tamanho
      f.last = a.tamanho > antes ? 'tamanho' : 'diminuir'
      s.caption = `A pedra agora tem ${a.tamanho} por ${a.tamanho}.`
      if (a.tamanho > antes && a.tamanho > JEITO_VETOR.quadro && jeitoVetorAparece(f))
        observe(s, 'vector-scales-smooth', 'Ampliado, o vetor continua liso')
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só as escolhas e os números: o que o ponto suave, o caminho aberto e a pedra ampliada fazem é a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const f = state.jeitoVetorFormas
  return [
    {
      label: 'caminho',
      value: `${f.aberto ? 'aberto' : 'fechado'} · ${quantos(f.curvas.length, 'ponto suave', 'pontos suaves')}`,
      tone: 'a',
    },
    {
      label: 'cores',
      value: `preenchimento ${JEITO_VETOR_NOME_DA_COR[f.preenchimento]} · contorno ${JEITO_VETOR_NOME_DA_COR[f.contorno]}`,
      tone: 'b',
    },
    { label: 'tamanho', value: `${f.tamanho} por ${f.tamanho}`, tone: 'plain' },
  ]
}

function situacao(state: SceneState): string {
  const f = state.jeitoVetorFormas
  const curvas = f.curvas.length
    ? ` ${quantos(f.curvas.length, 'ponto é suave', 'pontos são suaves')}.`
    : ' Todos os pontos são cantos.'
  const caminho = f.aberto
    ? ' O caminho está aberto entre o ponto 6 e o ponto 1.'
    : ' O caminho está fechado.'
  const cores = ` Preenchimento ${JEITO_VETOR_NOME_DA_COR[f.preenchimento]}, contorno ${JEITO_VETOR_NOME_DA_COR[f.contorno]}.`
  return `A pedra tem 6 pontos e ${f.tamanho} por ${f.tamanho}.${curvas}${caminho}${cores}`
}

/** Tudo da cena menos as falas do Zappy (`vetor-formas-guia.ts`), que o registro junta. */
export const CENA_JEITO_VETOR_FORMAS = {
  id: 'jeito-vetor-formas',
  grupo: 'jeitoVetorFormas',
  padrao: PADRAO,
  valida,
  clona: (f: SceneJeitoVetorFormas) => ({ ...f, curvas: [...f.curvas], trocas: [...f.trocas] }),
  acao,
  passo,
  modelo: {
    id: 'jeito-vetor-formas',
    group: 'art',
    title: 'A pedra de vetor',
    instruction:
      'Deixe um ponto da pedra suave, abra e feche o caminho, troque o Preenchimento e o Contorno e aumente o tamanho da pedra.',
    manipulates:
      'Os pontos da pedra, os pontos suaves, o caminho aberto ou fechado, as cores do Preenchimento e do Contorno e o tamanho da pedra',
    success:
      'O Ponto suave arredonda o canto da pedra num clique. Com o caminho aberto, a cor de dentro continua, mas a linha do contorno não fecha: fechar o caminho é o que fecha o contorno. O preenchimento pinta o lado de dentro e o contorno pinta a borda. E, ampliada, a pedra de vetor continua com a borda lisa.',
    extra: 'E se todos os pontos virassem curva? A pedra ainda pareceria uma pedra?',
    goals: [
      {
        id: 'curve-rounds',
        label: 'Um ponto suave arredonda o canto',
        pedido: 'Escolha um ponto e clique em Ponto suave. Compare com o canto de antes.',
      },
      {
        id: 'open-no-fill',
        label: 'Fechar o caminho é o que fecha o contorno',
        pedido:
          'Com uma cor no Contorno, clique em Abrir o caminho. Olhe a linha da borda entre o ponto 6 e o ponto 1 e a cor de dentro.',
      },
      {
        id: 'fill-vs-stroke',
        label: 'Preenchimento é dentro, contorno é a borda',
        pedido: 'Troque a cor do Preenchimento e a do Contorno. Compare onde cada cor aparece.',
      },
      {
        id: 'vector-scales-smooth',
        label: 'Ampliado, o vetor continua liso',
        pedido: 'Escolha um tamanho maior que 64 e olhe a borda de perto.',
      },
    ],
    hints: [
      'Escolha um ponto e clique em Ponto suave. O canto ficou pontudo ou arredondado?',
      'Clique em Abrir o caminho e olhe a linha da borda entre o ponto 6 e o ponto 1. Depois troque o Preenchimento e o Contorno.',
      'Escolha o tamanho 128 ou 192 e olhe a borda de perto: ela ficou em degraus ou continuou lisa?',
    ],
  },
  // O erro típico é achar que abrir o caminho apaga a cor de dentro (e, na pergunta final, que a
  // abertura da borda é o Contorno que mudou de cor).
  perguntas: {
    prediction: {
      prompt:
        'O caminho da pedra vai ser aberto, com uma cor no Preenchimento e outra no Contorno. O que acontece?',
      choices: [
        {
          id: 'some',
          label: 'A cor de dentro some, e fica só a linha do contorno',
          shows:
            'A cor de dentro continuou. O que mudou foi a linha da borda, que ficou aberta entre o ponto 6 e o ponto 1.',
        },
        { id: 'abre', label: 'A cor de dentro continua, e a linha da borda fica aberta' },
      ],
      correctChoiceId: 'abre',
      revealOn: 'open-no-fill',
    },
    explain: {
      prompt: 'Com o caminho aberto, por que a linha da borda ficou aberta?',
      choices: [
        { id: 'apagou', label: 'Abrir o caminho trocou o Contorno para Sem cor.' },
        { id: 'trecho', label: 'O trecho do ponto 6 ao ponto 1 saiu do caminho.' },
      ],
      correctChoiceId: 'trecho',
      explanation:
        'No vetor, a pedra é uma forma com pontos ligados por linhas ou curvas. O Ponto suave arredonda o canto. Abrir o caminho tira o trecho do último ponto ao primeiro: a cor de dentro continua, mas a linha do contorno não fecha mais. Fechar o caminho é o que fecha o contorno. E o vetor guarda os pontos e as curvas: em qualquer tamanho, a borda é desenhada de novo e continua lisa.',
    },
  },
  contexto: {
    label: 'A pedra feita de formas',
    explanation:
      'Nesta experiência, a pedra é uma forma de vetor, com 6 pontos ligados por linhas. Você mexe nos pontos, no caminho, nas cores e no tamanho da pedra.',
  },
  pistas: [['curve-rounds'], ['open-no-fill', 'fill-vs-stroke'], ['vector-scales-smooth']],
  // A pedra é o desenho da criança, e não uma figura do elenco.
  papeis: [],
  leituras,
  situacao,
  botoes: [
    ...JEITO_VETOR_NUMEROS.map((ponto) => ({
      label: `Ponto ${ponto}`,
      value: { type: 'jeito-vetor-ponto' as const, ponto },
    })),
    { label: 'Ponto suave', value: { type: 'jeito-vetor-curva', on: true } },
    { label: 'Ponto de canto', value: { type: 'jeito-vetor-curva', on: false } },
    { label: 'Abrir o caminho', value: { type: 'jeito-vetor-caminho', aberto: true } },
    { label: 'Fechar o caminho', value: { type: 'jeito-vetor-caminho', aberto: false } },
    ...JEITO_VETOR_PREENCHIMENTOS.map((cor) => ({
      label: `Preenchimento ${JEITO_VETOR_NOME_DA_COR[cor]}`,
      value: { type: 'jeito-vetor-preenchimento' as const, cor },
    })),
    ...JEITO_VETOR_CONTORNOS.map((cor) => ({
      label: `Contorno ${JEITO_VETOR_NOME_DA_COR[cor]}`,
      value: { type: 'jeito-vetor-contorno' as const, cor },
    })),
    ...JEITO_VETOR_TAMANHOS.map((tamanho) => ({
      label: `Tamanho ${tamanho}`,
      value: { type: 'jeito-vetor-tamanho' as const, tamanho },
    })),
  ],
  distingue: {
    'jeito-vetor-ponto': ['ponto'],
    'jeito-vetor-curva': ['on'],
    'jeito-vetor-caminho': ['aberto'],
    'jeito-vetor-preenchimento': ['cor'],
    'jeito-vetor-contorno': ['cor'],
    'jeito-vetor-tamanho': ['tamanho'],
  },
} satisfies Omit<JeitoCena<'jeitoVetorFormas'>, 'guia'>
