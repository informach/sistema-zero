import { Check, RotateCcw } from 'lucide-react'
import { useContext, useEffect, useState } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import { Again, activityPage, Context, Conversation, childInfo, flow, Steps } from '../flow'
import { feminine } from '../language'
import { Picture, useFilm } from '../motion'
import { Art, Next, Options, Outcome, type Props, Reveal, Say } from '../shared'
import { GameGate } from '../suggestions'
import { genres, observations, phrases } from './content'

function Shot({
  shot,
  delay = 0,
  short = false,
  finish,
}: {
  shot: number
  delay?: number
  short?: boolean
  finish?: (v: boolean) => void
}) {
  const { time, reduced } = useFilm(0, delay + 2.2, true)
  const t = Math.min(1, Math.max(0, (time - delay - 0.55) / 1.5))
  useEffect(() => {
    if (reduced || t === 1) finish?.(true)
  }, [reduced, t, finish])
  const pull = Math.min(1, Math.max(0, (time - delay) / 0.55))
  const x = shot === 3 ? 360 : shot === 2 ? 640 : short ? 228 : 282
  const y = shot === 3 ? 226 : 374
  const arc = shot === 2 ? -90 : shot === 3 ? 40 : 150
  const start = 168 + (1 - pull) * 28
  const bx = (1 - t) ** 2 * start + (2 * (1 - t) * t * (168 + x)) / 2 + t * t * x
  const by = (1 - t) ** 2 * (246 - (1 - pull) * 22) + 2 * (1 - t) * t * arc + t * t * y
  if ((reduced || t === 1) && !short)
    return (
      <Art
        size={720}
        id={'cesta' + shot}
        alt={['', 'Caiu antes da cesta', 'Passou da cesta', 'Entrou na cesta'][shot]}
      />
    )
  return (
    <svg viewBox="0 0 720 405" role="img" aria-label="Arremesso de basquete">
      <Picture id={'quadra' + shot} />
      <path
        d={'M168 246 Q' + (168 + x) / 2 + ' ' + arc + ' ' + x + ' ' + y}
        fill="none"
        stroke="white"
        strokeWidth="6"
        strokeDasharray="5 14"
        opacity={t || reduced ? 1 : 0}
      />
      <Picture
        id="bola-cesta"
        x={(reduced ? x : bx) - 20}
        y={(reduced ? y : by) - 20}
        w={40}
        h={40}
      />
    </svg>
  )
}
export default function Basketball(activity: Props) {
  const { step, go, answers, update } = flow(activity)
  const [key, replay] = useState(0)
  const [watched, setWatched] = useState(false)
  const gate = useContext(GameGate)
  const genre = genres[Number(answers.genre)]
  return activityPage(activity, 6, 'jogar', (profile) => {
    const { girl, of, who } = childInfo(profile)
    const text = (s: string) => (girl ? feminine(s).replace(/^Ele /, 'Ela ') : s)
    return (
      <>
        <Steps at={step} go={go} labels={['Olhar', 'Perguntar', 'O jogo ' + of]} />
        {step === 0 && (
          <>
            <div className="fa-two">
              <div className="fa-stack">
                <div className="fa-tablet">
                  <Shot key={key} shot={1} finish={setWatched} />
                </div>
                <button
                  type="button"
                  className="sz-btn-outline"
                  style={{ justifySelf: 'start' }}
                  onClick={() => {
                    setWatched(false)
                    replay(key + 1)
                  }}
                >
                  <RotateCcw size={18} />
                  Ver a rodada de novo
                </button>
              </div>
              <div className="fa-stack">
                {watched && (
                  <>
                    <Say text="Ah, não! Errei de novo!" />
                    <h3>Repare numa coisa só. Onde a bola caiu?</h3>
                    <Options
                      options={observations.map((x) => x[0])}
                      value={answers.look}
                      choose={(look) => update({ look })}
                    />
                    {typeof answers.look === 'number' && (
                      <p className="fa-response">{observations[answers.look]?.[1]}</p>
                    )}
                  </>
                )}
              </div>
            </div>
            {watched && typeof answers.look === 'number' && (
              <Next label="Agora, o que dizer?" go={() => go(1)} />
            )}
          </>
        )}
        {step === 1 && (
          <>
            <Context kind={1} text="" />
            <Conversation
              renderOption={(s) => (
                <div>
                  <small style={{ display: 'block', fontSize: '0.94rem', color: '#516180' }}>
                    {s.slice(0, s.indexOf(':'))}
                  </small>
                  {s.slice(s.indexOf(':') + 2)}
                </div>
              )}
              summary={(i) => (
                <Outcome
                  adult={!phrases[i]?.independent}
                  skill="Flexibilidade."
                  texts={[
                    'Errar, ver na hora onde a bola caiu e tentar outra vez.',
                    'Flexibilidade. Mudou uma coisa de cada vez, até dar.',
                    'Quando a conta não bate e ele precisa achar onde errou.',
                  ]}
                />
              )}
              rows={phrases}
              question="O Dedé vai tentar outra vez. Escolha a hora e a frase."
              value={answers.reply}
              choose={(reply) => update({ reply })}
              after={(i) =>
                i === 1 ? (
                  <div className="fa-two">
                    <figure>
                      <div className="fa-tablet">
                        <Shot shot={2} />
                      </div>
                      <figcaption>
                        Passou da cesta. Ele mesmo achou o motivo: “Puxei demais!”
                      </figcaption>
                    </figure>
                    <figure>
                      <div className="fa-tablet">
                        <Shot shot={3} delay={2.2} />
                      </div>
                      <figcaption>Nem pouco, nem muito. “Entrou!”</figcaption>
                    </figure>
                  </div>
                ) : (
                  <div key={i}>
                    <div className="fa-tablet">
                      <Shot shot={i === 0 ? 1 : 3} short={i === 0} />
                    </div>
                    <p>
                      {i === 0
                        ? 'Ele tentou ouvir e jogar ao mesmo tempo.'
                        : 'Entrou. Quem jogou foi você.'}
                    </p>
                  </div>
                )
              }
              next={'Agora, o jogo ' + of}
              go={() => go(2)}
            />{' '}
          </>
        )}
        {step === 2 && (
          <>
            <h3>Que tipo de jogo {who} mais escolhe?</h3>
            <div className="fa-line">
              {genres.map((g, i) => (
                <button
                  key={g.label}
                  type="button"
                  className="fa-chip"
                  aria-pressed={g === genre}
                  onClick={() => update({ genre: i, completed: true })}
                >
                  <Art
                    size={30}
                    id={
                      ['pecas', 'carro', 'puzzle', 'trilha', 'amizade', 'desenho'][i] ?? 'desenho'
                    }
                  />
                  {text(g.label)}
                  {g === genre && <Check size={18} style={{ flexShrink: 0 }} />}
                </button>
              ))}
            </div>
            {genre && (
              <Reveal>
                <h3>
                  As três coisas pra olhar{' '}
                  {
                    [
                      'num jogo de construção',
                      'num jogo de corrida ou esporte',
                      'num quebra-cabeça',
                      'num jogo de fases',
                      'numa partida com outras pessoas',
                      'num desafio na tela',
                    ][Number(answers.genre)]
                  }
                </h3>
                {genre.answers.map((s, i) => (
                  <div className="fa-summary fa-numbered" key={s}>
                    <span>{i + 1}</span>
                    <div>
                      <strong>
                        {text(
                          [
                            'O que ele precisa descobrir?',
                            'O que acontece quando ele erra?',
                            'O que aparece quando ele pede ajuda?',
                          ][i] ?? '',
                        )}
                      </strong>
                      <p>{text(s)}</p>
                    </div>
                  </div>
                ))}
                <p>
                  {text(
                    answers.genre === 5
                      ? 'Na próxima vez que ele usar a tela, sente do lado dele por um minuto e confira as três.'
                      : 'Na próxima partida, sente do lado dele por uma rodada e confira as três.',
                  )}
                </p>
                {answers.genre === 4 && (
                  <div className="fa-info">
                    <h3>Três cuidados antes de jogar com outras pessoas</h3>
                    <ol>
                      <li>A idade indicada do jogo.</li>
                      <li>{text('Com quem ele pode conversar ali.')}</li>
                      <li>Se as compras pedem a sua senha.</li>
                    </ol>
                    <p>
                      {text(
                        'Combine com ele: se alguém pedir foto, telefone ou mandar um link, ele não manda nada, não abre e te chama.',
                      )}
                    </p>
                  </div>
                )}
                <Outcome
                  skill={
                    [
                      'Planejamento.',
                      'Controle do impulso.',
                      'Raciocínio.',
                      'Persistência.',
                      'Flexibilidade.',
                      'Raciocínio.',
                    ][Number(answers.genre)]
                  }
                  labels={[
                    'A tela permite',
                    girl ? 'Ela exercita' : 'Ele exercita',
                    'Onde isso ajuda',
                  ]}
                  texts={genre.outcome.map(text)}
                />
                <Again activity={activity}>
                  {gate && (gate.open || gate.lessonId === activity.lessonId) && (
                    <div className="fa-summary fa-blue fa-line">
                      <Art id="puzzle" size={54} />
                      <div className="fa-stack">
                        <h3>Quer um jogo do jeito {of}?</h3>
                        {gate.open ? (
                          <>
                            <p>O “Criar um jogo” já tá aberto pra você.</p>
                            <a
                              className="sz-btn"
                              href={cursoHref(activity.courseSlug) + '/ferramentas/criar-um-jogo'}
                            >
                              Abrir o Criar um jogo
                            </a>
                          </>
                        ) : (
                          <p>
                            Conclua a aula e libere o “Criar um jogo”. Você responde três perguntas,
                            e ele sai pronto.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </Again>
              </Reveal>
            )}
          </>
        )}
      </>
    )
  })
}
