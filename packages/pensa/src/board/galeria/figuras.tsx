import { svgDataUrl } from '@sistemazero/core/cena-art'
import { faiscaSketchSprite } from '@sistemazero/core/pensa/faisca'
import { Plus } from '@sistemazero/ui/creator-gallery-band-icones'
import { useEffect, useRef } from 'react'
import { QUADROS } from './nomes-dos-quadros'
import type { CoisaDoQuadro, QuadroDaIdeia, QuadrosDaIdeia } from './quadros'

/** O que está dentro de um quadro: o lugar ao fundo, quem aparece na frente, ou as palavras. */
export function CenaDoQuadro({ quadro }: { quadro: QuadroDaIdeia }) {
  const lugar = quadro.coisas.find((coisa) => coisa.lugar)?.lugar
  const naFrente = quadro.coisas.flatMap((coisa) => {
    const src = desenhoDa(coisa)
    return src ? [{ id: coisa.id, src }] : []
  })
  const texto = quadro.coisas.find((coisa) => coisa.texto && !coisa.lugar && !coisa.figura)?.texto
  return (
    <span className="xg-cena" data-com-lugar={lugar ? '' : undefined}>
      {lugar ? <img className="xg-cena__lugar" src={svgDataUrl(lugar.svg)} alt="" /> : null}
      {naFrente.length ? (
        <span className="xg-cena__frente">
          {naFrente.slice(0, 2).map(({ id, src }) => (
            <img key={id} src={src} alt="" />
          ))}
        </span>
      ) : texto ? (
        <span className="xg-cena__texto">{texto}</span>
      ) : null}
    </span>
  )
}

function desenhoDa(coisa: CoisaDoQuadro): string | null {
  if (coisa.figura) return svgDataUrl(coisa.figura.svg)
  if (coisa.imagem) return coisa.imagem
  if (coisa.tracos) return faiscaSketchSprite(coisa.tracos)
  return coisa.icone
}

/** Os três quadros pequenos do cartão, numerados; o vazio espera com o "+". */
export function TiraDeQuadros({
  quadros,
  aoAparecer,
}: {
  /** `undefined` = ainda não foi lida. */
  quadros: QuadrosDaIdeia | undefined
  aoAparecer: () => void
}) {
  const tira = useRef<HTMLSpanElement>(null)
  const aparecer = useRef(aoAparecer)
  aparecer.current = aoAparecer
  const lida = quadros !== undefined
  // A ideia só é lida quando o cartão chega à tela: a lista pode ter cem.
  useEffect(() => {
    const alvo = tira.current
    if (!alvo || lida) return
    if (typeof IntersectionObserver === 'undefined') {
      aparecer.current()
      return
    }
    const olho = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((entrada) => entrada.isIntersecting)) return
        olho.disconnect()
        aparecer.current()
      },
      { rootMargin: '200px' },
    )
    olho.observe(alvo)
    return () => olho.disconnect()
  }, [lida])
  return (
    <span ref={tira} className="xg-tira" aria-hidden>
      {QUADROS.map((nome, i) => {
        const quadro = quadros?.[i]
        const cheio = Boolean(quadro?.coisas.length)
        return (
          <span
            key={nome.id}
            className="xg-tira__quadro"
            data-vazio={quadro && !cheio ? '' : undefined}
          >
            {quadro && cheio ? <CenaDoQuadro quadro={quadro} /> : null}
            {quadro && !cheio ? <Plus className="size-8" strokeWidth={3} /> : null}
            {quadro && !cheio ? null : <span className="xg-tira__numero sz-display">{i + 1}</span>}
          </span>
        )
      })}
    </span>
  )
}
