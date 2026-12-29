import { caberNaTelinha } from '@sistemazero/ui/kids/moldura'

/** Letra menor que isto não ajuda ninguém a ler. */
const MENOR_LETRA = 13
/** Quanto um desenho pode encolher antes de o palco rolar. */
const MENOR_DESENHO = 0.72
/** Na telinha da abertura o jogo é só para olhar, e aparece inteiro. */
const MENOR_NA_TELINHA = 5
const DESENHOS = '#inside :is(svg, img)'

const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Alguma palavra parte no meio ("Depend-e")? */
function partida(texto: HTMLElement): boolean {
  const alcance = texto.ownerDocument.createRange()
  const nos = texto.ownerDocument.createTreeWalker(texto, NodeFilter.SHOW_TEXT)
  while (nos.nextNode()) {
    const no = nos.currentNode as Text
    for (const { 0: palavra, index } of no.data.matchAll(/\p{L}{3,}/gu)) {
      alcance.setStart(no, index)
      alcance.setEnd(no, index + palavra.length)
      const linhas = Array.from(alcance.getClientRects(), (linha) => linha.top)
      if (Math.max(...linhas) - Math.min(...linhas) > 4) return true
    }
  }
  return false
}

/** As fichas e os quadros que ficam lado a lado: o nome deles tem letra própria. */
const FILAS = '.cards, .duo, .parts'

/** Quando a maior palavra não cabe, a letra da fila inteira encolhe junto até caber. */
function caberNaFila(
  textos: Iterable<HTMLElement>,
  filaDe: (texto: HTMLElement) => Element | null,
) {
  const filas = new Map<Element | null, HTMLElement[]>()
  for (const texto of textos) {
    texto.style.removeProperty('font-size')
    const qual = filaDe(texto)
    filas.set(qual, [...(filas.get(qual) ?? []), texto])
  }
  for (const fila of filas.values()) {
    let letra = Math.min(
      ...fila.map((texto) => Number.parseFloat(getComputedStyle(texto).fontSize)),
    )
    while (letra > MENOR_LETRA && fila.some(partida)) {
      letra -= 1
      // O CSS do jogo marca o nome das fichas com `!important`.
      for (const texto of fila) texto.style.setProperty('font-size', `${letra}px`, 'important')
    }
  }
}
const caberNasFilas = (area: HTMLElement) => {
  // O nome primeiro: com ele inteiro, o resto do botão não precisa encolher.
  caberNaFila(area.querySelectorAll(`:is(${FILAS}) strong`), (nome) => nome.closest(FILAS))
  caberNaFila(area.querySelectorAll('button'), (botao) => botao.parentElement)
}

/**
 * Quando o jogo é mais alto que o palco, quem cede primeiro é o espaço vazio, depois o desenho, e só
 * então o palco rola. Se ainda sobrar algo embaixo, o "Mais embaixo" avisa e desce. Cada conta parte
 * do tamanho inteiro: o resultado é sempre o mesmo e a tela não fica mudando de tamanho.
 */
export function acompanharOPalco({
  moldura,
  tela,
  palco,
  menorMedida,
  sinal,
}: {
  moldura: HTMLElement
  tela: HTMLElement
  palco: HTMLElement
  /** O jogo mede tudo em `--u`: ela diminui até este tamanho, em px, antes de o palco rolar. */
  menorMedida?: number
  sinal: AbortSignal
}) {
  // Sem medida (o happy-dom dos testes) não há o que ajustar.
  if (typeof ResizeObserver === 'undefined' || !palco.ownerDocument.createRange().getClientRects)
    return
  const larga = matchMedia('(min-width: 40rem)')
  const jogo = tela.parentElement as HTMLElement
  const naTelinha = () => !!palco.closest('.kz-telinha')
  // No celular quem rola é a tela inteira; no resto, só o palco.
  const caixa = () => (larga.matches || naTelinha() ? palco : jogo)
  const passa = () => caixa().scrollHeight - caixa().clientHeight

  const aviso = palco.ownerDocument.createElement('div')
  aviso.id = 'maisEmbaixo'
  aviso.hidden = true
  aviso.innerHTML = '<button type="button">Mais embaixo <span aria-hidden="true">↓</span></button>'
  aviso.addEventListener('click', () =>
    caixa().scrollBy({
      top: caixa().clientHeight * 0.7,
      behavior: menosMovimento() ? 'auto' : 'smooth',
    }),
  )
  moldura.append(aviso)

  const avisar = () => {
    // No celular o aviso é só para começar a descer: depois do primeiro arrasto ele some.
    const desceu = caixa().scrollTop
    // Ao medir, desconte a altura que o próprio aviso ocupa na coluna do celular.
    const falta = passa() - desceu - (larga.matches ? 0 : aviso.offsetHeight)
    const tem = palco.isConnected && !naTelinha() && falta > 12 && (larga.matches || desceu < 12)
    aviso.hidden = !tem
    if (!larga.matches) {
      aviso.removeAttribute('style')
      return
    }
    if (!tem) return
    const { left, bottom, width } = caixa().getBoundingClientRect()
    Object.assign(aviso.style, { left: `${left}px`, width: `${width}px`, top: `${bottom}px` })
  }
  /** Diminui a medida do jogo, aos poucos, até a mesa inteira caber. */
  const caberNaMedida = (menor: number) => {
    palco.style.removeProperty('--u')
    if (!larga.matches && !naTelinha()) return
    const mesa = palco.querySelector('[data-medida]')
    let medida = mesa ? Number.parseFloat(getComputedStyle(mesa).fontSize) : 0
    while (medida > menor && passa() > 1) {
      medida = Math.max(menor, medida * 0.96)
      palco.style.setProperty('--u', `${medida}px`)
    }
  }
  const assentar = () => {
    if (!palco.isConnected) return avisar()
    if (menorMedida) caberNaMedida(naTelinha() ? MENOR_NA_TELINHA : menorMedida)
    else caberNaTelinha(palco)
    caberNasFilas(palco)
    moldura.classList.remove('apertado')
    const desenhos = Array.from(palco.querySelectorAll<HTMLElement | SVGElement>(DESENHOS)).filter(
      (desenho) => !desenho.closest('button'),
    )
    for (const desenho of desenhos) desenho.style.removeProperty('max-height')
    if (larga.matches && passa() > 4) {
      moldura.classList.add('apertado')
      for (const desenho of desenhos) {
        const falta = passa()
        const alto = desenho.getBoundingClientRect().height
        if (falta <= 0 || alto < 120) continue
        desenho.style.maxHeight = `${Math.floor(Math.max(alto * MENOR_DESENHO, alto - falta))}px`
      }
    }
    avisar()
  }

  const mudancas = new MutationObserver(assentar)
  mudancas.observe(palco, { childList: true, subtree: true })
  const medidas = new ResizeObserver(assentar)
  for (const area of [palco, jogo]) {
    medidas.observe(area)
    area.addEventListener('scroll', avisar, { passive: true, signal: sinal })
  }
  void palco.ownerDocument.fonts?.ready.then(assentar)
  sinal.addEventListener('abort', () => {
    mudancas.disconnect()
    medidas.disconnect()
  })
}
