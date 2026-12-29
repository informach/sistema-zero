import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { desde, Linha, Lista, Recolhivel } from '@sistemazero/member-shell/components/kids'
import { History } from 'lucide-react'
import Link from 'next/link'
import { areaDaTrilha } from '@/lib/aprender'
import { bandName, etapasLine, nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { Parte } from '../moldura/parte'

/**
 * As trilhas das faixas de antes. No Explorador são uma linha que abre no lugar; do Construtor em
 * diante, a lista fica à vista, com a faixa de cada uma.
 */
export function ParaRelembrar({
  faixa,
  tracks,
  catalogo,
}: {
  faixa: AgeBand
  tracks: readonly LearnerTrackView[]
  catalogo: AgeBandsCatalog | null
}) {
  if (!tracks.length) return null
  const linhas = tracks.map((track) => {
    const conta = etapasLine(track.done, track.total)
    return (
      <Linha
        key={track.id}
        como={Link}
        href={`/trilhas/${track.id}`}
        prefetch={false}
        {...areaDaTrilha(track.areaSlug)}
        nome={nomeCurtoDaTrilha(track.name)}
        frase={track.ageBand ? `Faixa ${bandName(track.ageBand, catalogo)} · ${conta}` : conta}
      />
    )
  })
  const frase = 'Abertas para rever quando quiser.'
  if (!desde(faixa, 'construtor'))
    return (
      <Recolhivel
        icone={History}
        acao={tracks.length === 1 ? 'Ver a trilha' : `Ver as ${tracks.length} trilhas`}
        cor="cinza"
        titulo={
          <>
            Para relembrar
            <span className="kz-apoio block">As trilhas de antes. {frase}</span>
          </>
        }
      >
        <Lista juntas>{linhas}</Lista>
      </Recolhivel>
    )
  return (
    <Parte id="aprender-relembrar" titulo="Para relembrar">
      <p className="kz-apoio">Trilhas das faixas de antes. {frase}</p>
      <Lista>{linhas}</Lista>
    </Parte>
  )
}
