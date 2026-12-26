import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A capa de curso que ocupa o cartão inteiro (17/12/2026, pedido da dona sobre a prancha Aprender):
 * a ilustração de ponta a ponta, "N aulas" numa pílula no canto de cima, o título e uma linha
 * pequena sobre o escuro de baixo e, por cima, o marcador da "Minha lista". Aparece em "Meus cursos"
 * e nas capas do Início.
 *
 * - O marcador é IRMÃO do link, posto por cima no canto (botão dentro de link não vale).
 * - Com foto, o degradê acompanha o tamanho do título, mesmo com várias linhas.
 * - A pílula clareia no tom marinho (`sz-parte-conta`), onde o escuro dela sumiria.
 * - `faixa`: o cartão da faixa que rola no celular (abaixo de 768 px, menor e sem o 16:10, que
 *   vale para a coluna única).
 */
export function CapaCheia({
  href,
  titulo,
  capaUrl,
  aulas,
  linha,
  tom,
  marcador,
  faixa = false,
}: {
  href: string
  titulo: string
  capaUrl: string | null
  /** O rótulo das aulas ("7 aulas"); sem ele, a pílula não aparece. */
  aulas: string | null
  /** A linha pequena embaixo do título ("com Helena", "Segue o mesmo tema"). */
  linha?: ReactNode
  /** A classe do tom da capa sem imagem (`sz-parte-*`). */
  tom: string
  marcador?: ReactNode
  faixa?: boolean
}) {
  return (
    <div className="relative flex w-full min-w-0">
      <Link
        href={href}
        prefetch={false}
        className={cn(
          'sz-capa aspect-[7/6] min-h-[11rem] w-full justify-between rounded-[18px] p-4 text-(--pen-cartao) no-underline shadow-sm transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
          faixa
            ? 'max-md:min-h-[9.5rem] max-md:rounded-[16px] max-md:p-3.5'
            : 'max-sm:aspect-[16/10] max-sm:min-h-[10rem]',
          // Com foto, a sombra fica na legenda em vez de cobrir a imagem toda.
          capaUrl && 'before:hidden',
          tom,
        )}
      >
        {capaUrl ? <img src={capaUrl} alt="" loading="lazy" /> : null}
        {aulas ? (
          <span
            className={cn(
              'self-start rounded-full bg-(--topo) px-3 py-1 font-extrabold text-[0.85rem] text-(--pen-cartao) uppercase tracking-wide',
              // A imagem pode ser branca. Clareie o fundo apenas nos cartões sem foto.
              !capaUrl &&
                'in-[.sz-parte-conta]:bg-[color-mix(in_oklab,var(--pen-cartao)_20%,transparent)]',
            )}
          >
            {aulas}
          </span>
        ) : (
          <span />
        )}
        <span
          className={cn(
            'flex flex-col gap-1 pr-1',
            capaUrl &&
              'relative isolate before:absolute before:-inset-x-5 before:-top-8 before:-bottom-5 before:-z-1 before:bg-[linear-gradient(to_bottom,transparent,color-mix(in_oklab,var(--topo)_82%,transparent)_2rem,var(--topo))]',
          )}
        >
          <h3
            className={cn(
              'sz-h3 [overflow-wrap:anywhere] [text-shadow:0_1px_2px_color-mix(in_oklab,var(--topo)_60%,transparent)]',
              faixa && 'max-md:text-[0.95rem]',
            )}
          >
            {titulo}
          </h3>
          {linha ? <span className="text-[0.85rem] text-(--texto-claro-2)">{linha}</span> : null}
        </span>
      </Link>
      {marcador ? <div className="absolute top-3 right-3 flex">{marcador}</div> : null}
    </div>
  )
}
