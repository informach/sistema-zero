'use client'

import {
  createContext,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

/**
 * O arraste dos jogos das bibliotecas. As regras valem para todos:
 *
 * 1. Vale o lugar da PEÇA na tela; o dedo só desempata.
 * 2. Uma peça já posta não tapa o lugar que ficou vazio.
 * 3. Soltou perto, encaixa no lugar mais próximo (ímã).
 * 4. O lugar acende antes de soltar (`data-fg-alvo`).
 * 5. A peça desliza da mão até o lugar, ou de volta quando não havia lugar.
 *
 * O ímã não corrige a resposta: ele não sabe qual lugar é o certo.
 */

export type Ponto = Readonly<{ x: number; y: number }>
export type Caixa = Readonly<{ left: number; top: number; width: number; height: number }>
export type LugarNaTela = Readonly<{ valor: string; caixa: Caixa }>

/** Quanto a peça pode ficar longe do lugar e ainda encaixar (pontos da tela). */
export const FOLGA_DO_IMA = 28
/** Quanto a peça precisa andar para um lugar que ela só encosta contar. */
const ANDOU_DE_VERDADE = 24

/**
 * Quanto o palco aumentou o desenho (a área do jogo cresce até o fim da tela). O arraste divide
 * o movimento do dedo por ela, para a peça acompanhar o dedo.
 */
export const FaiscaEscala = createContext(1)

const centro = (caixa: Caixa): Ponto => ({
  x: caixa.left + caixa.width / 2,
  y: caixa.top + caixa.height / 2,
})
const area = (caixa: Caixa) => caixa.width * caixa.height
const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y)
const contem = (caixa: Caixa, p: Ponto) =>
  p.x >= caixa.left &&
  p.x <= caixa.left + caixa.width &&
  p.y >= caixa.top &&
  p.y <= caixa.top + caixa.height
function emComum(a: Caixa, b: Caixa): number {
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top)
  return w > 0 && h > 0 ? w * h : 0
}
/** O vão entre duas caixas (zero quando se tocam). */
function vao(a: Caixa, b: Caixa): number {
  const dx = Math.max(b.left - (a.left + a.width), a.left - (b.left + b.width), 0)
  const dy = Math.max(b.top - (a.top + a.height), a.top - (b.top + b.height), 0)
  return Math.hypot(dx, dy)
}

export function deslocar(caixa: Caixa, dx: number, dy: number): Caixa {
  return { left: caixa.left + dx, top: caixa.top + dy, width: caixa.width, height: caixa.height }
}

export function juntar(caixas: readonly Caixa[]): Caixa {
  const left = Math.min(...caixas.map((c) => c.left))
  const top = Math.min(...caixas.map((c) => c.top))
  return {
    left,
    top,
    width: Math.max(...caixas.map((c) => c.left + c.width)) - left,
    height: Math.max(...caixas.map((c) => c.top + c.height)) - top,
  }
}

/** A mesa (ou a bandeja) em volta dos lugares: só vale quando a peça não está em lugar nenhum. */
function ehFundo(lugar: LugarNaTela, todos: readonly LugarNaTela[]): boolean {
  return todos.some(
    (outro) =>
      outro.valor !== lugar.valor &&
      area(lugar.caixa) > area(outro.caixa) * 1.5 &&
      emComum(lugar.caixa, outro.caixa) >= area(outro.caixa) * 0.9,
  )
}

/** Em que lugar a peça cai se for solta agora; `null` quando ela está longe de todos. */
export function escolherLugar(
  entrada: Readonly<{
    peca: Caixa
    origem: Caixa
    dedo: Ponto
    lugares: readonly LugarNaTela[]
  }>,
): LugarNaTela | null {
  const { peca, origem, dedo, lugares } = entrada
  const meio = centro(peca)
  const andou = distancia(meio, centro(origem)) >= ANDOU_DE_VERDADE
  const fundos = lugares.filter((lugar) => ehFundo(lugar, lugares))
  const frente = lugares.filter((lugar) => !fundos.includes(lugar))
  let melhor: LugarNaTela | null = null
  let nota = Number.NEGATIVE_INFINITY
  let iman: LugarNaTela | null = null
  let perto = FOLGA_DO_IMA
  for (const lugar of frente) {
    const { caixa } = lugar
    const cobre = emComum(peca, caixa) / Math.max(1, Math.min(area(peca), area(caixa)))
    const noMeio = contem(caixa, meio)
    const noDedo = contem(caixa, dedo)
    const longe = distancia(meio, centro(caixa))
    // Só encostar conta para quem está indo para lá, não para o lugar de onde a peça saiu.
    const indo = andou && longe < distancia(centro(origem), centro(caixa)) - ANDOU_DE_VERDADE / 2
    if (noMeio || noDedo || (cobre >= 0.3 && indo)) {
      const alcance =
        Math.hypot(peca.width, peca.height) / 2 + Math.hypot(caixa.width, caixa.height) / 2
      const valor =
        cobre +
        (noMeio ? 0.6 : 0) +
        (noDedo ? 0.4 : 0) +
        0.5 * (1 - Math.min(1, longe / Math.max(1, alcance)))
      if (valor > nota) {
        nota = valor
        melhor = lugar
      }
    } else if (indo && vao(peca, caixa) < perto) {
      perto = vao(peca, caixa)
      iman = lugar
    }
  }
  if (melhor ?? iman) return melhor ?? iman
  return (
    fundos
      .filter(({ caixa }) => contem(caixa, meio) || contem(caixa, dedo))
      .sort((a, b) => area(a.caixa) - area(b.caixa))[0] ?? null
  )
}

/**
 * O click do próprio arrasto pode chegar depois de um temporizador, ou nunca chegar.
 * Um novo pointerdown inicia outro gesto. Teclado e ativação assistiva (detail 0)
 * continuam disponíveis mesmo que o navegador não tenha enviado o click do arrasto.
 */
export function useToqueAposArrasto() {
  const alvo = useRef<Element | null>(null)
  const toque = (action: () => void) => (event: MouseEvent<Element>) => {
    const doArrasto = event.detail > 0 && alvo.current === event.currentTarget
    alvo.current = null
    if (!doArrasto) action()
  }
  return { alvo, toque }
}

/**
 * Quanto o desenho encolheu (ou cresceu) na tela, medido na caixa em que a peça está. O contexto não
 * basta: o jogo chama o arraste antes de abrir a prancha, e a escala dela só existe lá dentro. Sem
 * essa conta a peça andava menos que o dedo e caía antes do lugar.
 */
export function escalaNaTela(peca: Element, doContexto: number): number {
  const caixa = peca instanceof HTMLElement ? peca.offsetParent : null
  if (caixa instanceof HTMLElement && caixa.offsetWidth > 0) {
    const medida = caixa.getBoundingClientRect().width / caixa.offsetWidth
    if (Number.isFinite(medida) && medida > 0) return medida
  }
  return doContexto || 1
}

/** A peça que aparece: o desenho marcado com `data-fg-peca`, quando o botão tem sobra em volta. */
function caixaDaPeca(elemento: Element): Caixa {
  return (elemento.querySelector('[data-fg-peca]') ?? elemento).getBoundingClientRect()
}

/** O palco do jogo: os lugares de um jogo não valem para outro na mesma página. */
function palcoDe(elemento: Element): ParentNode {
  return elemento.closest('[data-fg-palco]') ?? document
}

export function acharItem(raiz: ParentNode, item: string): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>('[data-fg-item]')].filter(
    (el) => el.getAttribute('data-fg-item') === item,
  )
}

type LugarVivo = LugarNaTela & Readonly<{ elemento: Element }>

/** Os lugares à vista, menos a própria peça que está na mão. */
export function lugaresDoPalco(raiz: ParentNode, naMao: readonly Element[]): LugarVivo[] {
  const lugares: LugarVivo[] = []
  for (const elemento of raiz.querySelectorAll('[data-fg-drop]')) {
    const valor = elemento.getAttribute('data-fg-drop')
    if (!valor || naMao.some((peca) => peca.contains(elemento))) continue
    const caixa = elemento.getBoundingClientRect()
    if (caixa.width <= 0 || caixa.height <= 0) continue
    const estilo = getComputedStyle(elemento)
    if (estilo.pointerEvents === 'none' || estilo.visibility === 'hidden') continue
    lugares.push({ valor, caixa, elemento })
  }
  return lugares
}

/** Acende o lugar em que a peça vai cair. O atributo é só desenho: o React não o conhece. */
export function acenderLugares(antes: readonly Element[], agora: readonly Element[]) {
  for (const el of antes) if (!agora.includes(el)) el.removeAttribute('data-fg-alvo')
  for (const el of agora) if (!antes.includes(el)) el.setAttribute('data-fg-alvo', '')
}

/** A peça sai de onde foi solta e desliza até o lugar em que o jogo a desenhou. */
export function deslizarAte(elementos: readonly HTMLElement[], de: Caixa, escala: number) {
  if (!elementos.length || typeof elementos[0]?.animate !== 'function') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  // Sem a transição da própria peça, a medida é a do lugar final, não a do meio do caminho.
  const antes = elementos.map((el) => el.style.transition)
  for (const el of elementos) el.style.transition = 'none'
  const para = juntar(elementos.map(caixaDaPeca))
  elementos.forEach((el, i) => {
    el.style.transition = antes[i] ?? ''
  })
  const dx = (centro(de).x - centro(para).x) / escala
  const dy = (centro(de).y - centro(para).y) / escala
  if (!para.width || Math.hypot(dx, dy) < 2) return
  for (const el of elementos)
    el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], {
      duration: 170,
      easing: 'cubic-bezier(.2,.8,.3,1)',
    })
}

/** Onde a peça cai: o nome que chega ao `onDrop` e as casas que acendem. */
export type Queda = Readonly<{ alvo: string; casas?: readonly string[] }>

export type OpcoesDoArraste = Readonly<{
  /** Os lugares que servem para esta peça (a peça da cesta só vai para o prato). */
  pode?: (item: string, alvo: string) => boolean
  /**
   * Encaixe próprio, para as malhas: recebe a caixa da peça na tela e a de cada lugar. `null` é
   * "não cai em lugar nenhum"; `undefined` deixa a escolha comum decidir.
   */
  cai?: (item: string, peca: Caixa, lugares: ReadonlyMap<string, Caixa>) => Queda | null | undefined
  /** A peça é feita de vários botões com o mesmo nome: todos andam juntos. */
  emPartes?: boolean
}>

type Gesto = {
  item: string
  x: number
  y: number
  escala: number
  raiz: ParentNode
  naMao: HTMLElement[]
  caixa: Caixa
  relativa: boolean
  moved: boolean
  lugares: LugarVivo[] | null
  acesos: Element[]
  casa: string | null
}

/**
 * Arraste com ponteiro que termina num alvo `[data-fg-drop]`. É sempre um atalho: os jogos
 * oferecem tocar-e-tocar (e teclado) para a mesma ação.
 */
export function useFaiscaDrag(
  onDrop: (item: string, target: string) => void,
  opcoes: OpcoesDoArraste = {},
) {
  const escala = useContext(FaiscaEscala)
  const [dragging, setDragging] = useState<{
    item: string
    dx: number
    dy: number
    relativa: boolean
  } | null>(null)
  const gesto = useRef<Gesto | null>(null)
  const pouso = useRef<{ g: Gesto; de: Caixa; caiu: boolean } | null>(null)
  const { alvo: arrastado, toque: tap } = useToqueAposArrasto()

  useEffect(
    () => () => {
      if (gesto.current) acenderLugares(gesto.current.acesos, [])
    },
    [],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda quando a peça sai da mão
  useLayoutEffect(() => {
    const solto = pouso.current
    pouso.current = null
    if (!solto || dragging) return
    const pecas = acharItem(solto.g.raiz, solto.g.item)
    if (!pecas.length || (pecas.length > 1 && !opcoes.emPartes)) return
    // Peça de um monte: a que ficou no lugar é outra, não a que acabou de ser entregue.
    if (solto.caiu && distancia(centro(juntar(pecas.map(caixaDaPeca))), centro(solto.g.caixa)) < 2)
      return
    deslizarAte(pecas, solto.de, solto.g.escala)
  }, [dragging])

  function queda(g: Gesto, dedo: Ponto): Queda | null {
    const { pode, cai } = opcoes
    g.lugares ??= lugaresDoPalco(g.raiz, g.naMao).filter(
      ({ valor }) => pode?.(g.item, valor) ?? true,
    )
    const peca = deslocar(g.caixa, dedo.x - g.x, dedo.y - g.y)
    const propria = cai?.(g.item, peca, new Map(g.lugares.map((l) => [l.valor, l.caixa])))
    if (propria !== undefined) return propria
    const lugar = escolherLugar({
      peca,
      origem: g.caixa,
      dedo,
      lugares: g.lugares,
    })
    return lugar ? { alvo: lugar.valor } : null
  }
  function acender(g: Gesto, onde: Queda | null) {
    // A casa de onde a peça saiu (ou a mesa em volta) não acende: ela ainda não foi a lugar nenhum.
    const nomes = onde && onde.alvo !== g.casa ? (onde.casas ?? [onde.alvo]) : []
    const agora = nomes.flatMap((nome) => {
      const iguais = (g.lugares ?? []).filter(({ valor }) => valor === nome)
      const maior = iguais.sort((a, b) => area(b.caixa) - area(a.caixa))[0]
      return maior && !ehFundo(maior, g.lugares ?? []) ? [maior.elemento] : []
    })
    acenderLugares(g.acesos, agora)
    g.acesos = agora
  }

  function bind(item: string, disabled: boolean) {
    return {
      'data-fg-item': item,
      onPointerDown(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        if (disabled || event.button !== 0) return
        arrastado.current = null
        const raiz = palcoDe(event.currentTarget)
        const partes = opcoes.emPartes ? acharItem(raiz, item) : []
        const naMao = partes.length ? partes : [event.currentTarget as HTMLElement]
        gesto.current = {
          item,
          x: event.clientX,
          y: event.clientY,
          escala: escalaNaTela(event.currentTarget, escala),
          raiz,
          naMao,
          caixa: juntar(naMao.map(caixaDaPeca)),
          relativa: getComputedStyle(event.currentTarget).position === 'static',
          moved: false,
          lugares: null,
          acesos: [],
          casa: null,
        }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        const g = gesto.current
        if (!g) return
        const dx = event.clientX - g.x
        const dy = event.clientY - g.y
        if (!g.moved) {
          if (Math.hypot(dx, dy) < 8) return
          g.moved = true
          g.lugares = null
          // A casa é a de onde a peça saiu: num gesto rápido, o dedo já pode estar no lugar novo.
          g.casa = queda(g, { x: g.x, y: g.y })?.alvo ?? null
        }
        acender(g, queda(g, { x: event.clientX, y: event.clientY }))
        setDragging({ item, dx: dx / g.escala, dy: dy / g.escala, relativa: g.relativa })
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        const g = gesto.current
        gesto.current = null
        setDragging(null)
        if (!g?.moved) return
        arrastado.current = event.currentTarget
        g.lugares = null
        const onde = queda(g, { x: event.clientX, y: event.clientY })
        acenderLugares(g.acesos, [])
        pouso.current = {
          g,
          de: deslocar(g.caixa, event.clientX - g.x, event.clientY - g.y),
          caiu: onde !== null,
        }
        if (onde) onDrop(item, onde.alvo)
      },
      onPointerCancel() {
        if (gesto.current) acenderLugares(gesto.current.acesos, [])
        gesto.current = null
        setDragging(null)
      },
      style:
        dragging?.item === item
          ? {
              transform: `translate(${dragging.dx}px, ${dragging.dy}px)`,
              zIndex: 60,
              // Só a peça que está no fluxo precisa disso: numa peça absoluta, ela pularia de lugar.
              ...(dragging.relativa ? { position: 'relative' as const } : {}),
            }
          : undefined,
    }
  }
  return { bind, tap, dragging: dragging?.item ?? null }
}
