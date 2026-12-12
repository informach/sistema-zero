import type { CreativeToolId } from '@sistemazero/core/journey'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { ToolArt } from '../tool-art'
import { FAISCA_COR, FaiscaBloco, type FaiscaParte } from './faisca-parts'

const COR_DA_FERRAMENTA: Record<CreativeToolId, FaiscaParte> = {
  pinta: 'pinta',
  molda: 'molda',
  'estudio-completo': 'estudio',
  pensa: 'pensa',
}

/**
 * O desenho de cada ferramenta no bloco do Criar: só a imagem aprovada da ferramenta, num ladrilho
 * branco sem relevo (é desenho, não botão), sem enfeites ao lado (decisão da dona, 12/12).
 */
function desenho(id: CreativeToolId, pequeno = false): ReactNode {
  return pequeno ? (
    <span className="fx-peca fx-peca--plana h-32 w-[7.5rem] rounded-[1.75rem]">
      <ToolArt tool={id} className="size-24" />
    </span>
  ) : (
    <span className="fx-peca fx-peca--plana h-40 w-36 rounded-[2rem]">
      <ToolArt tool={id} className="size-28" />
    </span>
  )
}

/**
 * Os blocos das ferramentas na Faísca: cada um na cor da ferramenta, com desenho e frase. No
 * Explorador (`cartas`), o mesmo desenho numa faixa de cor no alto de um cartão branco, com o nome
 * e a frase embaixo (proposta visual de 11/12/2026, prancha P8).
 */
export function FaiscaFerramentas({
  ferramentas,
  cartas = false,
}: {
  ferramentas: readonly { id: CreativeToolId; nome: string; frase: string; href: string | null }[]
  cartas?: boolean
}) {
  if (cartas)
    return (
      <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
        {ferramentas.map((ferramenta) => {
          const { cor } = FAISCA_COR[COR_DA_FERRAMENTA[ferramenta.id]]
          const corpo = (
            <>
              <span
                className="grid h-40 place-items-center [zoom:0.72]"
                style={{ background: `color-mix(in oklab, ${cor} 16%, white)` }}
              >
                {desenho(ferramenta.id, true)}
              </span>
              <span className="flex flex-col gap-1.5 p-5">
                <span className="sz-display text-3xl">{ferramenta.nome}</span>
                <span className="font-bold text-(--sz-ink-muted)">{ferramenta.frase}</span>
              </span>
            </>
          )
          return (
            <li key={ferramenta.id}>
              {ferramenta.href ? (
                <Link
                  href={ferramenta.href}
                  prefetch={false}
                  className="fx-carta flex h-full flex-col overflow-hidden"
                >
                  {corpo}
                </Link>
              ) : (
                <div className="fx-carta flex h-full flex-col overflow-hidden opacity-55">
                  {corpo}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    )
  return (
    <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 xl:grid-cols-4">
      {ferramentas.map((ferramenta) => (
        <li key={ferramenta.id}>
          {ferramenta.href ? (
            <FaiscaBloco
              href={ferramenta.href}
              parte={COR_DA_FERRAMENTA[ferramenta.id]}
              titulo={ferramenta.nome}
              frase={ferramenta.frase}
              desenho={desenho(ferramenta.id)}
              className="h-full"
            />
          ) : (
            <div
              className="fx-bloco h-full min-h-56 opacity-50 lg:min-h-72"
              style={{ '--fx-cor': '#8e9bba', '--fx-degrau': '#6e7ba0' } as CSSProperties}
            >
              <span className="grid flex-1 place-items-center px-5 pt-6">
                {desenho(ferramenta.id)}
              </span>
              <span className="sz-display px-6 pb-6 text-3xl">{ferramenta.nome}</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
