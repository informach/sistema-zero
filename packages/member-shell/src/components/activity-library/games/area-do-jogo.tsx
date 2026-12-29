'use client'

import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { FaiscaEscala } from './faisca-game-kit'
import { FormatoDoPalco } from './formato-do-palco'

/** Até quanto o desenho do jogo cresce, e a largura em que ele é montado antes de mudar. */
const ESCALA_MAX = 1.8
const LARGURA_BASE = 600
/** Até quanto ele diminui para caber na altura (só em tela muito baixa ele chega perto disso). */
const ESCALA_MIN = 0.4

/** Quanto o desenho passa da largura em que foi montado, somando os dois lados (ele fica no meio). */
export function larguraQuePassa(inner: HTMLElement): number {
  const caixa = inner.getBoundingClientRect()
  let lado = 0
  for (const peca of inner.querySelectorAll<HTMLElement | SVGSVGElement>(
    'button, div, svg, span',
  )) {
    if ('ownerSVGElement' in peca && peca.ownerSVGElement) continue
    const r = peca.getBoundingClientRect()
    if (r.width < 6 || r.height < 6) continue
    const passa = Math.max(caixa.left - r.left, r.right - caixa.right)
    if (passa > lado && !recortada(peca, inner)) lado = passa
  }
  return Math.ceil(lado * 2)
}

/**
 * Dentro de uma caixa que recorta ou rola: não aparece fora do desenho. O quadro que tem escala
 * própria (`data-fg-quadro`) conta como recortado: na hora da medida, o de dentro ainda está com a
 * escala da largura anterior, e contar com ele fazia o jogo trocar de tamanho a cada quadro.
 */
function recortada(peca: Element, inner: Element): boolean {
  for (let acima = peca.parentElement; acima && acima !== inner; acima = acima.parentElement)
    if (acima.dataset.fgQuadro !== undefined || getComputedStyle(acima).overflowX !== 'visible')
      return true
  return false
}

/**
 * A área do jogo ocupa o palco inteiro, sem a página rolar: o desenho cresce até ESCALA_MAX quando
 * sobra lugar e diminui quando falta (notebook baixo, celular). Cada medida parte do zero (a altura
 * do desenho montado em cada largura), então não oscila. O que sobra vem da posição da área na janela
 * e do que fica abaixo dela: o pé do jogo e a barra de baixo da plataforma.
 */
function usePreencher(
  congelado: boolean,
  painel: RefObject<HTMLDivElement | null>,
  dentro: RefObject<HTMLDivElement | null>,
) {
  const [medida, setMedida] = useState({ escala: 1, largura: 0, montagem: 0, altura: 0 })
  const [emPe, setEmPe] = useState(false)
  /** O que fica abaixo do jogo na página, medido quando ela rola (zera quando a janela muda). */
  const extra = useRef({ janela: '', px: 0 })
  useLayoutEffect(() => {
    const medir = () => {
      const box = painel.current
      const inner = dentro.current
      const tela = box?.closest('.kz-jogo')
      const palco = box?.closest('.kz-palco')
      if (!tela || !palco || !box || !inner) return
      const largura = box.clientWidth
      if (largura <= 0 || !inner.offsetHeight) return
      // O formato do palco muda o desenho: a medida feita com o de antes não vale para ele.
      const janela = `${window.innerWidth}x${window.innerHeight}${emPe ? ' em pé' : ''}`
      // Ganhar não muda a escala. Girar o aparelho ainda precisa recalcular o tabuleiro.
      if (congelado && extra.current.janela === janela) return
      if (extra.current.janela !== janela) extra.current = { janela, px: 0 }
      setEmPe(window.innerHeight > window.innerWidth)
      const caixa = box.getBoundingClientRect()
      const fundo = tela.getBoundingClientRect().bottom
      // Quando a página rola, a altura dela é a do conteúdo: o que passa do fim do jogo é o que fica
      // abaixo dele (a barra de baixo da plataforma). Sem rolar, a página só preenche a janela.
      const pagina = document.documentElement.scrollHeight
      if (pagina > window.innerHeight + 1)
        extra.current.px = Math.max(0, pagina - (fundo + window.scrollY))
      const abaixo = fundo - caixa.bottom
      const topo = caixa.top + window.scrollY
      // O palco tem uma altura mínima: no celular muito baixo a página rola, e o desenho a ocupa.
      const minimo = Number.parseFloat(getComputedStyle(palco).minHeight) || 0
      const moldura = palco.clientHeight - box.clientHeight
      const sobra = Math.max(
        window.innerHeight - topo - abaixo - extra.current.px,
        minimo - moldura,
      )
      // A altura do desenho montado numa largura (medida na hora, sem a escala, e desfeita). As
      // letras e os botões que desfazem a escala leem `--fg-escala`: cada tentativa é medida com a
      // escala dela, senão o tamanho de um muda o do outro e a tela fica oscilando.
      const estiloAntes = inner.style.cssText
      const altoCom = (montagem: number, cada: number) => {
        inner.style.setProperty('--fg-escala', String(cada))
        inner.style.width = `${montagem}px`
        inner.style.transform = 'none'
        inner.style.marginLeft = '0px'
        return inner.offsetHeight
      }
      // A largura só limita o crescer (no celular, o desenho começa do tamanho dele); a altura
      // limita os dois lados.
      const teto = Math.min(ESCALA_MAX, Math.max(1, largura / LARGURA_BASE))
      const maiorQueCabe = (alto: number) => Math.max(ESCALA_MIN, Math.min(teto, sobra / alto))
      let naLargura = maiorQueCabe(altoCom(largura, 1))
      for (let passo = 0; passo < 7; passo++) {
        const antes = naLargura
        naLargura = maiorQueCabe(altoCom(largura, antes))
        if (Math.abs(naLargura - antes) < 0.004) break
      }
      let escala = naLargura
      let montagem = largura
      if (naLargura >= 1) {
        // Para crescer, o desenho é montado mais estreito (largura ÷ escala) e ampliado.
        escala = Math.max(1, Math.min(teto, sobra / altoCom(largura / naLargura, naLargura)))
        montagem = largura / escala
      } else {
        // Para diminuir há dois jeitos: montar na largura (o desenho fica mais estreito, no meio) ou
        // mais largo (largura ÷ escala), para ocupar a largura toda. No mais largo a maior escala que
        // cabe é achada por busca (o que corre em linhas fica mais baixo quando alarga: os cartões).
        // Fica o que deixa o jogo maior; o da largura serve ao que tem a altura presa à largura (a
        // folha de desenhar em pé, as malhas).
        const cabe = (cada: number) => altoCom(largura / cada, cada) * cada <= sobra
        if (cabe(ESCALA_MIN)) {
          let baixo = ESCALA_MIN
          let acima = 1
          for (let passo = 0; passo < 7; passo++) {
            const meio = (baixo + acima) / 2
            if (cabe(meio)) baixo = meio
            else acima = meio
          }
          if (baixo >= naLargura - 0.01) {
            escala = baixo
            montagem = largura / baixo
          }
        }
      }
      // O desenho de largura fixa que não cabe na montagem (as cobrinhas com as setas) passaria da
      // caixa: ele é montado na largura de que precisa e diminui na mesma medida.
      let alto = altoCom(montagem, escala)
      for (let passo = 0; passo < 3; passo++) {
        const passa = larguraQuePassa(inner)
        if (passa <= 1) break
        montagem += passa
        escala = Math.min(escala, largura / montagem)
        alto = altoCom(montagem, escala)
        if (alto * escala > sobra) escala = Math.max(ESCALA_MIN, sobra / alto)
        if (montagem * escala > largura) escala = largura / montagem
      }
      // A letra que cresceu para desfazer a escala pode ter deixado o desenho mais alto.
      for (let passo = 0; passo < 5; passo++) {
        alto = altoCom(montagem, escala)
        if (alto * escala <= sobra + 0.5 || escala <= ESCALA_MIN) break
        escala = Math.max(ESCALA_MIN, sobra / alto)
      }
      inner.style.cssText = estiloAntes
      const altura = alto * escala
      setMedida((antes) =>
        Math.abs(antes.escala - escala) < 0.01 &&
        Math.abs(antes.largura - largura) < 1 &&
        Math.abs(antes.montagem - montagem) < 1 &&
        Math.abs(antes.altura - altura) < 1
          ? antes
          : { escala, largura, montagem, altura },
      )
    }
    medir()
    window.addEventListener('resize', medir)
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (painel.current) observador?.observe(painel.current)
    if (dentro.current) observador?.observe(dentro.current)
    const tela = painel.current?.closest('.kz-jogo')
    if (tela) observador?.observe(tela)
    return () => {
      window.removeEventListener('resize', medir)
      observador?.disconnect()
    }
  }, [congelado, emPe, painel, dentro])
  return { area: medida.largura ? medida : null, emPe }
}

/** As peças do jogo no palco da biblioteca, no maior tamanho que cabe. */
export function AreaDoJogo({
  congelada = false,
  children,
}: Readonly<{
  /** Com a rodada ganha, o tamanho não muda mais. */
  congelada?: boolean
  children: ReactNode
}>) {
  const painel = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const { area, emPe } = usePreencher(congelada, painel, dentro)
  // "Menos movimento" põe uma transição curtinha em tudo: aqui ela atrasaria a medida.
  const parado = { transitionProperty: 'none' }
  return (
    <div
      ref={painel}
      className="fg-stage relative mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col justify-center"
      style={parado}
    >
      {/* A largura de montagem (mais larga que a caixa ao diminuir) não alarga a caixa: senão a
          próxima medida leria outra largura e a área ficaria trocando de tamanho. */}
      <div style={area ? { ...parado, height: area.altura, contain: 'inline-size' } : parado}>
        <div
          ref={dentro}
          data-fg-palco=""
          data-fg-escala={area ? area.escala.toFixed(2) : undefined}
          style={
            area && area.escala !== 1
              ? ({
                  ...parado,
                  '--fg-escala': area.escala,
                  width: area.montagem,
                  marginLeft: (area.largura - area.montagem * area.escala) / 2,
                  transform: `scale(${area.escala})`,
                  transformOrigin: 'top left',
                } as CSSProperties)
              : parado
          }
        >
          <FormatoDoPalco.Provider value={emPe ? 'emPe' : 'deitado'}>
            <FaiscaEscala.Provider value={area?.escala ?? 1}>{children}</FaiscaEscala.Provider>
          </FormatoDoPalco.Provider>
        </div>
      </div>
    </div>
  )
}
