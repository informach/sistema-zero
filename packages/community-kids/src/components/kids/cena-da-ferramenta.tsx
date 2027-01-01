import { Foto } from '@sistemazero/member-shell/components/kids'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'

/** Cenas de apresentação. As galerias continuam mostrando as criações de cada pessoa. */
export const cenas = {
  'estudio-completo': '/ilustra/ferramentas/estudio.webp',
  pinta: '/ilustra/ferramentas/pinta.webp',
  molda: '/ilustra/ferramentas/molda.webp',
  pensa: '/ilustra/ferramentas/pensa.webp',
  sonora: '/ilustra/ferramentas/sonora.webp',
  'meu-computador': '/ilustra/ferramentas/computador.webp',
} satisfies Record<FerramentaDoCriar, string>

export function CenaDaFerramenta({
  ferramenta,
  noBotao = false,
}: {
  ferramenta: FerramentaDoCriar
  noBotao?: boolean
}) {
  const src = cenas[ferramenta]
  return noBotao ? (
    <img src={src} alt="" className="object-contain p-[4%]" />
  ) : (
    <Foto src={src} className="bg-(--sz-card) [&>img]:object-contain [&>img]:p-[4%]" />
  )
}
