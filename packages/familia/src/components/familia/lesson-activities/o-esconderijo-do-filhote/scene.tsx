import { ArrowLeft } from 'lucide-react'
import { Art } from '../shared'
import { type Game, places } from './game'
export function Scene({
  model,
  side = 'start',
  back,
  idea,
}: {
  model: Game
  side?: 'start' | 'won' | 'lost'
  back?: () => void
  idea?: string
}) {
  const id = side === 'start' ? 'inicio' : side === 'won' ? model.good : model.bad
  const sprite = side === 'won' ? model.prize : side === 'lost' ? model.other : undefined
  return (
    <div className="forest" data-place={id}>
      <Art
        size={720}
        id={'floresta-' + id}
        alt={side === 'start' ? 'Dois caminhos na floresta' : places[Number(id)]?.[0]}
      />
      {side === 'start' ? (
        [0, 1].map((i) => (
          <b key={i} className="forest-sign">
            {places[Number(model.paths[i])]?.[0] ?? '?'}
          </b>
        ))
      ) : idea ? (
        <p className="forest-idea">{idea}</p>
      ) : (
        sprite && (
          <div className="forest-sprite" data-action={sprite[2]}>
            <Art size={720} id={'floresta-' + sprite[2]} alt={sprite[0]} />
          </div>
        )
      )}
      {!back && side === 'lost' && model.fixed && (
        <span className="forest-arrow" aria-hidden="true">
          <ArrowLeft size="100%" />
        </span>
      )}
      {back && (
        <button type="button" className="forest-back" onClick={back}>
          <ArrowLeft />
          Voltar
        </button>
      )}
    </div>
  )
}
export function Paths({ model, select }: { model: Game; select: (path: string) => void }) {
  return (
    <>
      <Scene model={model} />
      <b>Ele se escondeu na floresta. Pra onde você vai?</b>
      <div className="fa-stack">
        {model.paths.map((id) => (
          <button type="button" className="sz-btn" key={id} onClick={() => select(id)}>
            Ir {places[Number(id)]?.[2]}
          </button>
        ))}
      </div>
    </>
  )
}
