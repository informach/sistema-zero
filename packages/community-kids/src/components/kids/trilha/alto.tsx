import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { Desenho, Estrelas, Progresso } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Route } from 'lucide-react'
import { estrelasDoCurso } from '@/lib/faisca-stars'

/** O bloco verde da trilha: de quem ela é, o nome (o título da página), o objetivo e o andamento. */
export function AltoDaTrilha({
  track,
  nome,
  rotulo,
  faixa,
}: {
  track: LearnerTrackView
  nome: string
  /** "Sua trilha" ou "Faixa Construtor". */
  rotulo: string
  faixa: AgeBand
}) {
  const conta = `${track.done} de ${track.total} ${track.total === 1 ? 'feito' : 'feitos'}`
  return (
    <section aria-label={`Trilha ${nome}`} className="kz-trilha-alto">
      <div className="kz-trilha-alto__texto">
        <span className="kz-trilha-alto__rotulo">
          <Desenho icone={Route} />
          {rotulo}
        </span>
        <div className="kz-trilha-alto__nome">
          <h1 className="kz-titulo">{nome}</h1>
          <ZappyOuvirButton textos={[`${nome}.`, track.objective ?? '']} />
        </div>
        {track.objective ? <p>{track.objective}</p> : null}
      </div>
      {track.total === 0 ? null : faixa === 'faisca' ? (
        <div className="kz-trilha-alto__conta" data-estrelas>
          <Estrelas acesas={estrelasDoCurso(track.done, track.total)} />
          <b>{conta}</b>
        </div>
      ) : (
        <div className="kz-trilha-alto__conta">
          <b aria-hidden>{conta}</b>
          <Progresso feito={track.done} total={track.total} rotulo={conta} cor="amarelo" />
        </div>
      )}
    </section>
  )
}
