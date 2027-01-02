import { ArrowDown, Check, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { activityPage, childInfo, flow, Steps } from '../flow'
import { Next, Options, type Props } from '../shared'
import { Finish } from './finish'
import { endings, type Game, game, obstacles, places, togglePath } from './game'
import { Paths, Scene } from './scene'
import './forest.css'

function MapView({ model }: { model: Game }) {
  return (
    <section
      aria-label="O mapa do jogo"
      className="fa-summary fa-stack forest-map"
      aria-live="polite"
    >
      <figure>
        <Scene model={model} />
        <figcaption>
          <strong>Primeira tela</strong>
          <p>Dois caminhos na floresta.</p>
        </figcaption>
      </figure>
      <div className="fa-pair">
        {model.paths.map((id) => {
          const won = id === model.good
          const filled = won ? model.prize : model.other
          return (
            <div key={id}>
              <strong className="forest-label">
                <ArrowDown aria-hidden="true" size={16} />
                {places[Number(id)]?.[0]}
              </strong>
              <figure>
                {model.good && filled ? (
                  <Scene model={model} side={won ? 'won' : 'lost'} />
                ) : (
                  <div className="forest-empty">Vem daqui a pouco</div>
                )}
                <figcaption>
                  <strong>{model.good ? (won ? 'Se acertar' : 'Se errar') : 'Caminho'}</strong>
                  {model.good && (
                    <p>
                      {won
                        ? model.prize?.[1]
                        : model.other?.[0] + (model.fixed ? ' e uma seta pra voltar.' : '')}
                    </p>
                  )}
                </figcaption>
              </figure>
            </div>
          )
        })}
      </div>
    </section>
  )
}
function Test({ activity, model, to }: { activity: Props; model: Game; to: string }) {
  const { answers, update, go } = flow(activity)
  const [side, set] = useState<'start' | 'won' | 'lost'>('start')
  const place = model.away
  const item = model.other?.[1] ?? ''
  const name = place[0].toLowerCase()
  const solved = answers.fix === 1
  return (
    <div className="fa-stack">
      <h3>Antes de passar {to}, jogue você</h3>
      {side === 'start' ? (
        <Paths model={model} select={(id) => set(id === model.good ? 'won' : 'lost')} />
      ) : side === 'won' ? (
        <>
          <Scene model={model} side="won" />
          <p>{model.prize?.[1]}</p>
          <p>
            Você achou de primeira! Agora vá pelo outro caminho, pra ver se tá tudo funcionando.
          </p>
          <Next label={'Ir ' + place[2]} go={() => set('lost')} />
        </>
      ) : (
        <>
          <Scene model={model} side="lost" back={solved ? () => set('start') : undefined} />
          <p>
            Você foi {place[3]} e achou {item}. {!solved && 'Só que não dá pra sair daqui.'}
          </p>
          <h3>O que falta nessa tela?</h3>
          <Options
            options={[
              'Tirar ' + item + ' ' + place[4],
              'Uma seta pra pessoa voltar',
              'Apagar tudo e começar outro jogo',
            ]}
            choose={(fix) => update({ fix })}
            value={answers.fix}
          />
          {typeof answers.fix === 'number' && (
            <p className="fa-info" role="status">
              {
                [
                  'A ' + name + ' ficou vazia, e a pessoa continua presa lá dentro.',
                  <span key="fixed">
                    <strong style={{ display: 'block' }}>
                      Agora dá pra voltar e tentar a {model.home[0].toLowerCase()}
                    </strong>
                    Todo jogo trava em algum lugar. Você refez o caminho, achou onde parou e mudou
                    uma coisa só.
                  </span>,
                  'Não precisa. O resto do jogo tá funcionando. Falta uma coisa só nesta tela.',
                ][answers.fix]
              }
            </p>
          )}
          {solved && <Next label="Ver o que você usou" go={() => go(4, true)} />}
        </>
      )}
    </div>
  )
}
export default function Hide(activity: Props) {
  const { answers, step, go, update } = flow(activity)
  const [hint, show] = useState(-1)
  const model = game(answers)
  const { paths, home, away, good, prize, other } = model
  return activityPage(activity, 10, 'dino', (profile) => {
    const { who, girl } = childInfo(profile)
    const to = who === 'seu filho' ? 'pro seu filho' : (girl ? 'pra ' : 'pro ') + who.slice(2)
    if (step === 4 && good && prize && other && answers.fix === 1)
      return <Finish activity={activity} model={model} to={to} girl={girl} />
    return (
      <>
        <Steps at={step} go={go} labels={['Começo', 'Se acertar', 'Se errar', 'Testar']} />
        <div className="fa-two">
          <div className="fa-stack">
            {step === 0 && (
              <>
                <h3>O que a pessoa vê primeiro?</h3>
                <p>Um filhote de dinossauro se escondeu na floresta. Escolha dois caminhos.</p>
                <div className="fa-line">
                  {places.map(([name], i) => {
                    const id = String(i)
                    return (
                      <button
                        key={id}
                        type="button"
                        className="fa-chip"
                        aria-pressed={paths.includes(id)}
                        onClick={() =>
                          update({ paths: togglePath(paths, id), good: null, fix: null })
                        }
                      >
                        {paths.includes(id) && <Check size={17} />}
                        {name}
                      </button>
                    )
                  })}
                </div>
                {paths.length === 2 && (
                  <>
                    <h3>Em qual deles o filhote tá?</h3>
                    <Options
                      options={paths.map((k) => places[Number(k)]?.[0] ?? '')}
                      value={paths.indexOf(good ?? '')}
                      choose={(i) => update({ good: paths[i] ?? null, fix: null })}
                    />
                  </>
                )}
                {good && <Next label="E se ela acertar?" go={() => go(1)} />}
              </>
            )}
            {step === 1 && (
              <>
                <h3>E se ela acertar?</h3>
                <p>A pessoa foi pelo caminho do filhote. O que ele faz quando ela chega?</p>
                <Options
                  options={endings.map((x) => x[0])}
                  value={answers.ending}
                  choose={(ending) => update({ ending, fix: null })}
                />
                {prize && <Next label="E se ela errar?" go={() => go(2)} />}
              </>
            )}
            {step === 2 && (
              <>
                <h3>E se ela errar?</h3>
                <p>
                  O filhote tá {home[1]}. Quem for {away[2]} encontra o quê?
                </p>
                <Options
                  options={obstacles.map((x) => x[0])}
                  value={answers.other}
                  choose={(other) => update({ other, fix: null })}
                />
                {other && <Next label="Testar o jogo" go={() => go(3)} />}
              </>
            )}
            {step === 3 && <Test model={model} activity={activity} to={to} />}
            <button
              className="fa-link"
              type="button"
              aria-expanded={hint === step}
              onClick={() => show(hint === step ? -1 : step)}
            >
              <Lightbulb size={19} />
              Me dá uma pista
            </button>
            {hint === step && (
              <p className="fa-info" role="status">
                {
                  [
                    'Pense em qual lugar ninguém ia imaginar.',
                    'Pense no que faz ' + (girl ? 'sua filha' : 'seu filho') + ' rir.',
                    'Não precisa dar medo. Pode ser engraçado.',
                    'Olhe a tela ' + away[4] + '. Tem algum jeito de sair de lá?',
                  ][step]
                }
              </p>
            )}
          </div>
          <MapView model={model} />
        </div>
      </>
    )
  })
}
