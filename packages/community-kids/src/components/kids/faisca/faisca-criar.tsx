import type { CreativeToolId } from '@sistemazero/core/journey'
import { Blocks, Box, Lightbulb, Pencil } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { figura } from './cena-art'
import { FAISCA_COR, FaiscaBloco, type FaiscaParte } from './faisca-parts'

const COR_DA_FERRAMENTA: Record<CreativeToolId, FaiscaParte> = {
  pinta: 'pinta',
  molda: 'molda',
  'estudio-completo': 'estudio',
  pensa: 'pensa',
}

/** O desenho de cada ferramenta no bloco do Criar (proposta visual de 11/12/2026, prancha P7). */
function desenho(id: CreativeToolId): ReactNode {
  const { cor } = FAISCA_COR[COR_DA_FERRAMENTA[id]]
  const peca = (icone: ReactNode) => (
    <span className="fx-peca size-28 rounded-[1.9rem]" style={{ color: cor }}>
      {icone}
    </span>
  )
  if (id === 'pinta')
    return (
      <span className="flex items-center gap-4">
        {peca(<Pencil className="size-16" strokeWidth={2.2} />)}
        <span className="grid grid-cols-2 gap-2.5">
          {['#ff5a4e', '#ffc02e', '#2fbf71', '#4fc3f7'].map((c) => (
            <i
              key={c}
              className="size-9 rounded-full shadow-[0_0_0_4px_#fff]"
              style={{ background: c }}
            />
          ))}
        </span>
      </span>
    )
  if (id === 'molda') return peca(<Box className="size-16" strokeWidth={2.2} />)
  if (id === 'estudio-completo')
    return (
      <span className="flex items-center gap-3">
        {peca(<Blocks className="size-16" strokeWidth={2.2} />)}
        <img src={figura('gato')} alt="" width={84} height={84} />
      </span>
    )
  return (
    <span className="flex items-center gap-3">
      {peca(<Lightbulb className="size-16" strokeWidth={2.2} />)}
      <img src={figura('estrela')} alt="" width={76} height={76} />
    </span>
  )
}

/** Os blocos das ferramentas na Faísca: cada um na cor da ferramenta, com desenho e frase. */
export function FaiscaFerramentas({
  ferramentas,
}: {
  ferramentas: readonly { id: CreativeToolId; nome: string; frase: string; href: string | null }[]
}) {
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
