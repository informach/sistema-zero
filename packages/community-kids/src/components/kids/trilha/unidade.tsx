import { bandTrackUnitLine, type LearnerTrackUnitView } from '@sistemazero/core/band-tracks'
import type { ReactNode } from 'react'

/** O começo da unidade: "Unidade 2 de 4 · 1 de 3", o nome e o resumo. */
export function TituloDaUnidade({
  unidade,
  ordem,
  total,
  figura,
}: {
  unidade: LearnerTrackUnitView
  ordem: number
  total: number
  /** A animação da unidade, que na lista vai ao lado do nome. */
  figura?: ReactNode
}) {
  return (
    <header className="kz-carta kz-carta--cheia kz-unidade">
      <div className="min-w-0 flex-1">
        <p className="kz-unidade__conta">
          {bandTrackUnitLine(ordem, total)} · {unidade.done} de {unidade.count}
        </p>
        <h2 id={`unidade-${unidade.id}`} className="kz-nome">
          {unidade.title}
        </h2>
        {unidade.summary ? <p className="kz-apoio m-0">{unidade.summary}</p> : null}
      </div>
      {figura}
    </header>
  )
}
