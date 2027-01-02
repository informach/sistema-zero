import { Pause, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Again, activityPage, Context, Conversation, flow, Recap, Steps } from '../flow'
import { Picture, useFilm } from '../motion'
import { Art, Outcome, type Props, Say } from '../shared'
import { moments } from './content'

const labels = ['Do lado dela', 'De passagem', 'Mais tarde']
const ends = [25, 41, 60]
const next = ['Continuar o desenho', 'Ver o fim do desenho', 'Ver os três momentos']
const questions = ['O que você diz?', 'O que você diz antes de ir?', 'Como você pergunta?']
const situations = [
  'Você sentou do lado dela.',
  'O interfone tocou. Você tem dez segundos.',
  'O desenho acabou. Mais tarde, no carro, você puxa o assunto.',
]
function Truck({ t }: { t: number }) {
  const close = t >= 8 && t < 22
  const b = t < 22 ? (t < 15 ? 11 : 18) : t < 48 ? 37 : 52
  const phase = Math.min(1, Math.max(0, (t - b) / 2))
  const jump = Math.sin(phase * Math.PI)
  const count = t < 22 ? 5 : t < 38 ? 3 : t < 53 ? 2 : 1
  const x =
    t < 25
      ? 70 + Math.min(302, t * 14)
      : t < 41
        ? 372 - (t - 25) * 8
        : t < 56
          ? 244 + (t - 41) * 6
          : 334 + (t - 56) * 14
  const drop = Math.min(1, Math.max(0, (t - b - 1) / 1.5))
  const view = close ? x + 161 + ' ' + (222 - jump * 58) + ' 146 82.125' : '0 0 720 405'
  return (
    <svg
      viewBox={view}
      role="img"
      aria-label={close ? 'A cabine pula na lombada' : count + ' no caminhão'}
      preserveAspectRatio="xMidYMid slice"
      style={{ aspectRatio: '16/9' }}
    >
      <Picture id={t < 56 ? 'estrada' : 'feira'} />
      {t >= 22 &&
        t < 28 &&
        [50, 190].map((u) => (
          <Picture key={u} id="melancia" x={u - Math.max(0, t - 25) * 100} y={317} w={50} h={50} />
        ))}
      <g transform={'translate(' + x + ' ' + (352 - 42 * jump) + ') rotate(' + -7 * jump + ')'}>
        <Picture id={'carga' + count} x={-40} y={-165} w={340} h={180} />
        <path
          d="M12-92l-42 34 10 12 34-26z"
          fill="#ff9f43"
          stroke="#142d53"
          strokeWidth="4"
          transform={'rotate(' + jump * 39 + ' 12 -92)'}
        />
      </g>
      {t >= 38 && t < 56 && drop > 0 && (
        <Picture
          id="melancia"
          x={x + 20 - drop * 214 - Math.max(0, t - 41) * (t < 48 ? 36 : 0)}
          y={239 + 76 * drop - 48 * Math.sin(drop * Math.PI)}
          w={52}
          h={52}
        />
      )}
    </svg>
  )
}
function Movie({ activity }: { activity: Props }) {
  const { step, go, answers, update } = flow(activity)
  const end = ends[step] ?? 60
  const rows = moments[step] ?? moments[0]
  const current = answers['pick' + step]
  const [seen, setSeen] = useState(typeof current === 'number')
  const { time, play, seek, run, reduced } = useFilm(seen ? end : (ends[step - 1] ?? 0), end)
  const done = time >= end
  return (
    <>
      <Steps labels={labels} at={step} go={go} />
      <div className="fa-two">
        <div>
          <div className="fa-media fa-movie">
            <div className="fa-film">
              <b>O caminhão das melancias</b>
              {reduced ? (
                <Art
                  size={720}
                  id={time < 22 ? 'cinco' : time < 38 ? 'tres' : time < 56 ? 'pulo' : 'uma'}
                  alt="O caminhão das melancias"
                />
              ) : (
                <Truck t={time} />
              )}
            </div>
            <div
              className="fa-track"
              style={{
                background:
                  'linear-gradient(to right,white ' + (time / 60) * 100 + '%,#ffffff38 0)',
              }}
            >
              <span style={{ left: (time / 60) * 100 + '%' }} />
            </div>
            <div className="fa-line">
              {!done &&
                (reduced ? (
                  <button
                    type="button"
                    onClick={() => seek([25, 41, 60].find((v) => v > time) ?? end)}
                  >
                    Próximo quadro
                  </button>
                ) : (
                  <button type="button" onClick={() => run(!play)}>
                    {play ? <Pause size={17} /> : <Play size={17} />}
                    {play ? 'Pausar' : 'Continuar'}
                  </button>
                ))}
              <button
                type="button"
                onClick={() => {
                  setSeen(done || seen)
                  seek(Math.max(0, time - 5))
                  run(true)
                }}
              >
                <RotateCcw size={17} /> Voltar um pouco
              </button>
            </div>
          </div>
          <p>O desenho não tem som.</p>
        </div>
        <div className="fa-stack">
          <Context kind={step === 2 ? 3 : step} text={situations[step] ?? ''} />
          {done && step === 0 && <Say girl text="Ué! Tinha um monte de melancia ali!" />}
        </div>
      </div>
      {(done || seen) && (
        <Conversation
          girl
          question={questions[step] ?? ''}
          rows={rows}
          value={current}
          choose={(i) => update({ ['pick' + step]: i })}
          before={(i) => (
            <>
              {step === 0 && i === 1 && (
                <>
                  <b>A Debinha voltou o desenho e comparou</b>
                  <div className="fa-pair">
                    {['cinco', 'tres'].map((id, n) => (
                      <figure key={id}>
                        <Art id={id} size={720} />
                        <figcaption>{n ? 'Depois: três' : 'Antes: cinco'}</figcaption>
                      </figure>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          after={(i) => rows[i]?.line && <p>{rows[i]?.line}</p>}
          next={next[step]}
          go={() => go(step + 1, step === 2)}
        />
      )}
    </>
  )
}
export default function Watch(activity: Props) {
  const { step, answers } = flow(activity)
  const items = moments.map((rows, i) => rows[Number(answers['pick' + i])] ?? rows[0])
  const n = items.filter((x) => x.independent).length
  return activityPage(activity, 5, 'filme', () =>
    step < 3 ? (
      <Movie activity={activity} key={step} />
    ) : (
      <>
        <h3 data-step="">O mesmo desenho, três conversas</h3>
        <Recap
          shortQuotes={[
            '“Sumiu melancia? Onde é que tinha mais?”',
            '“Fica de olho na parte de trás do caminhão.”',
            '“Como é que as melancias sumiam?”',
          ]}
          short={['Peraí que eu volto!', 'A tampa tá aberta!', 'Pulava na lombada e caía uma!']}
          items={items}
          methods={[0, 1, 3]}
          girls={[true, true, true]}
        />
        <p>
          {n === 3
            ? 'Nas três, você falou pouco. Quem reparou, descobriu e explicou foi ela.'
            : n
              ? 'Compare as respostas dela. A mais comprida veio depois de qual frase?'
              : 'Ela respondeu pouquinho nas três. Toque em “Fazer de novo” e experimente outra frase.'}
        </p>
        <Outcome
          skill="Interpretação."
          female
          texts={[
            'Voltar a cena e comparar o antes com o depois.',
            'Interpretação. Juntou a lombada, a tampa aberta e a conta das melancias.',
            'Num texto da escola, quando a resposta não tá escrita.',
          ]}
        />
        <Again activity={activity} />
      </>
    ),
  )
}
