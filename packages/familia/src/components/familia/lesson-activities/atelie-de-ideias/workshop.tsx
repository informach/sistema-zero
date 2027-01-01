import { Context, flow } from '../flow'
import { Art, Bar, Next, Options, type Props, Reveal, Say } from '../shared'
import { descriptions, requests, responses } from './content'
import './workshop.css'

function Plane({ index }: { index: number }) {
  return <Art id={'aviao-' + index} size={400} alt={descriptions[index]} />
}
export function Requests({ activity }: { activity: Props }) {
  const { answers, go, update } = flow(activity)
  const chosen = requests[Number(answers.request)]
  return (
    <>
      <div>
        <h3>Em qual pedido a ideia foi da criança?</h3>
        <p>Cada pedido foi pra três crianças, num aplicativo de desenho.</p>
      </div>
      <div className="fa-requests">
        {requests.map(([title], i) => (
          <article key={title} className="fa-summary fa-stack">
            <h4>{title}</h4>
            <div>
              {[0, 1, 2].map((j) => (
                <Plane key={j} index={i * 3 + j} />
              ))}
            </div>
            <button
              className="sz-btn-outline"
              aria-pressed={answers.request === i}
              type="button"
              aria-label={'Escolher ' + title}
              onClick={() => update({ request: i })}
            >
              {answers.request === i ? 'Você escolheu' : 'Escolher'}
            </button>
          </article>
        ))}
      </div>
      {chosen && (
        <Reveal>
          <div className="fa-info">
            <h3>Se outra criança usasse, ia sair igualzinho?</h3>
            <p>{chosen[1]}</p>
          </div>
          <Next label="Ver o desenho da Debinha" go={() => go(1)} />
        </Reveal>
      )}
    </>
  )
}
export function ReviewDrawing({ activity, next }: { activity: Props; next: string }) {
  const { answers, update } = flow(activity)
  const pick = Number(answers.response)
  const result = responses[pick]
  return (
    <>
      <Context kind={1} text="Você tá lavando a louça, e a Debinha chega com o tablet na mão." />
      <div className="fa-two">
        <Plane index={6} />
        <div className="fa-stack">
          <Say girl text="Olha o meu avião de girafa! Ficou bom?" />
          <h3>O que você diz?</h3>
          <Options
            options={responses.map((r) => r.phrase)}
            value={pick}
            choose={(response) => update({ response })}
          />
        </div>
      </div>
      {result && (
        <Reveal>
          <div className="fa-response fa-stack">
            {pick === 2 && <Say text="Ué, ela não entra! Por onde ela vai subir?" />}
            <Say girl text={result.reaction} />
            {pick > 0 && (
              <div className="fa-pair">
                <figure>
                  <Plane index={6} />
                  <figcaption>Primeira ideia</figcaption>
                </figure>
                <figure>
                  <Plane index={pick === 1 ? 9 : 10} />
                  <figcaption>{pick === 1 ? 'Com a porta' : 'A cópia, com rampa'}</figcaption>
                </figure>
              </div>
            )}
            <p>{result.line}</p>
            <Bar parts={result.parts} />
          </div>
          <Next
            label={next}
            go={() =>
              activity.onChange({
                ...answers,
                step: 2,
                partner: answers.partner ?? 0,
                completed: true,
              })
            }
          />
        </Reveal>
      )}
    </>
  )
}
