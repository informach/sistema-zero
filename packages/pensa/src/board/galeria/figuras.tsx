import { svgDataUrl } from '@sistemazero/core/cena-art'
import type { PensaBoardListSchema } from '@sistemazero/core/pensa'
import { faiscaSketchSprite } from '@sistemazero/core/pensa/faisca'
import { FiguraDaFerramenta } from '@sistemazero/ui/kids'
import { Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { faiscaFigure } from '../faisca/model'
import { QUADROS } from './nomes-dos-quadros'
import type { CoisaDoQuadro, QuadroDaIdeia, QuadrosDaIdeia } from './quadros'

export type IdeiaDaLista = ReturnType<typeof PensaBoardListSchema.parse>[number]

function coisa(id: string): CoisaDoQuadro {
  const figura = faiscaFigure(id)
  return {
    id,
    lugar: figura?.kind === 'place' ? figura : null,
    figura: figura?.kind === 'char' ? figura : null,
    imagem: null,
    icone: null,
    tracos: null,
    texto: '',
  }
}

const quadros = (...cenas: readonly (readonly string[])[]): QuadrosDaIdeia => {
  const de = (i: 0 | 1 | 2): QuadroDaIdeia => ({
    id: QUADROS[i].id,
    coisas: (cenas[i] ?? []).map(coisa),
  })
  return [de(0), de(1), de(2)]
}

/** Uma ideia que ainda vai começar: os três quadros à espera. */
export const TRES_VAZIOS = quadros()

/** As histórias da figura de "Mudar uma pronta": só para mostrar, elas não abrem nada. */
export const HISTORIAS_DE_MOSTRA: readonly QuadrosDaIdeia[] = [
  quadros(['lagoa', 'sapo'], ['lagoa', 'sapo', 'robo'], ['lagoa', 'sapo', 'estrela']),
  quadros(['noite', 'foguete'], ['noite', 'foguete', 'estrela'], ['noite', 'estrela']),
  quadros(['floresta', 'cachorro'], ['floresta', 'cachorro', 'passaro'], ['floresta', 'passaro']),
]

/** O que está dentro de um quadro: o lugar ao fundo, quem aparece na frente, ou as palavras. */
function DentroDoQuadro({ quadro }: { quadro: QuadroDaIdeia }) {
  const lugar = quadro.coisas.find((coisa) => coisa.lugar)?.lugar
  const naFrente = quadro.coisas.flatMap((coisa) => {
    const src = desenhoDa(coisa)
    return src ? [{ id: coisa.id, src }] : []
  })
  const texto = quadro.coisas.find((coisa) => coisa.texto && !coisa.lugar && !coisa.figura)?.texto
  return (
    <span className="pz-cena" data-com-lugar={lugar ? '' : undefined}>
      {lugar ? <img className="pz-cena__lugar" src={svgDataUrl(lugar.svg)} alt="" /> : null}
      {naFrente.length ? (
        <span className="pz-cena__frente">
          {naFrente.slice(0, 2).map(({ id, src }) => (
            <img key={id} src={src} alt="" />
          ))}
        </span>
      ) : texto ? (
        <span className="pz-cena__texto">{texto}</span>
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

/** Quem brinca, no lugar da história: a capa das ideias da Faísca e das histórias prontas. */
export function CapaDaHistoria({ quem, onde }: { quem: string | null; onde: string | null }) {
  const coisas = [onde, quem].flatMap((id) => (id ? [coisa(id)] : []))
  return <DentroDoQuadro quadro={{ id: 'comeco', coisas }} />
}

/** A ideia em três quadros, ligados um no outro; o vazio espera com o "+". */
export function TresQuadros({
  quadros,
  aoAparecer,
}: {
  /** `undefined` = ainda não foi lida. */
  quadros: QuadrosDaIdeia | undefined
  aoAparecer?: () => void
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
      aparecer.current?.()
      return
    }
    const olho = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((entrada) => entrada.isIntersecting)) return
        olho.disconnect()
        aparecer.current?.()
      },
      { rootMargin: '200px' },
    )
    olho.observe(alvo)
    return () => olho.disconnect()
  }, [lida])
  return (
    <span ref={tira} className="pz-tres" aria-hidden>
      {QUADROS.map(({ id }, i) => {
        const quadro = quadros?.[i]
        const cheio = Boolean(quadro?.coisas.length)
        return (
          <span key={id} className="pz-tres__quadro" data-vazio={quadro && !cheio ? '' : undefined}>
            <span className="pz-tres__cena">
              {quadro && cheio ? <DentroDoQuadro quadro={quadro} /> : null}
              {quadro && !cheio ? <Plus aria-hidden /> : null}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/** A capa feita no aparelho é uma imagem pequena; a miniatura de blocos do servidor é um SVG. */
const ehCapa = (thumb: string) => /^data:image\/(webp|jpeg|png);base64,/.test(thumb)

/** O quadro inteiro visto de longe, como o servidor o desenhou. Sem ele, a figura do Pensa. */
export function MiniaturaDoQuadro({ thumb }: { thumb: string | null | undefined }) {
  return (
    <span className="pz-miniatura">
      {thumb?.startsWith('data:image/') ? (
        <img src={thumb} alt="" data-inteira={ehCapa(thumb) ? undefined : ''} />
      ) : (
        <FiguraDaFerramenta ferramenta="pensa" />
      )}
    </span>
  )
}

/**
 * A foto da ideia na Faísca. A capa feita no aparelho tem o desenho da criança, e por isso vale mais
 * que as figuras prontas de Quem e Onde.
 */
export function FotoDaFaisca({ ideia: { thumb, faisca } }: { ideia: IdeiaDaLista }) {
  return !(thumb && ehCapa(thumb)) && (faisca?.quem || faisca?.onde) ? (
    <CapaDaHistoria quem={faisca.quem} onde={faisca.onde} />
  ) : (
    <MiniaturaDoQuadro thumb={thumb} />
  )
}
