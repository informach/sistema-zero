import { Check, RefreshCcw, Star } from 'lucide-react'
import { activityPage, childInfo, flow } from '../flow'
import { useAgreement } from '../home'
import { feminine } from '../language'
import { Art, Listen, Next, Options, Outcome, type Profile, type Props, Reveal } from '../shared'
import { ideas, scenes } from './content'
import { summary } from './summary'

function Scene({ i }: { i: number }) {
  if (i === 0)
    return (
      <div
        className="fa-tablet fa-memory"
        role="img"
        aria-label="Jogo da memória com dois gatos virados"
      >
        {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => (
          <span key={id}>{id === 'b' || id === 'g' ? <Art id="gato" size={56} /> : <Star />}</span>
        ))}
      </div>
    )
  return (
    <div className="fa-tablet">
      {i === 5 ? (
        <div
          className="fa-stack fa-over"
          style={{ justifyItems: 'center', background: '#dbf3ff', padding: 24 }}
        >
          <Art id="trofeu" size={90} />
          <h3>Fim de jogo</h3>
          <span className="fa-line fa-kind">
            <RefreshCcw size={19} />
            Tentar de novo
          </span>
        </div>
      ) : (
        <Art
          id={'memoria' + i}
          size={720}
          alt={
            [
              '',
              'Carrinho na largada, com sinal vermelho',
              'Uma pedra bloqueou a passagem da formiga',
              'Limões, jarra e copo, nessa ordem',
              'Peixe com quatro rodas na rua',
            ][i]
          }
        />
      )}
    </div>
  )
}
export default function Memory(activity: Props) {
  return activityPage(activity, 2, 'mochila', (profile) => (
    <MemorySteps profile={profile} activity={activity} />
  ))
}
function MemorySteps({ profile, activity }: { profile: Profile; activity: Props }) {
  const promise = useAgreement(profile, activity, 'memory')
  const { step, answers, go, update } = flow(activity)
  const scene = scenes[step]
  const chosen = answers['scene' + step]
  if (!scene) {
    const { who, girl } = childInfo(profile)
    const idea = ideas[Number(answers.idea)] ?? ideas[0]
    const text = idea.map((s) => (girl ? feminine(s) : s))
    const agreed = answers.agreed === true && answers.child === (profile.child?.id ?? null)
    return (
      <>
        <h3 data-step="">Seis cenas na tela, seis habilidades</h3>
        {summary.map(([art, label, title, allow, help], i) => (
          <article className="fa-recap fa-scene-card" key={art}>
            <button type="button" onClick={() => go(i)}>
              <Art id={art} />
              <span>
                <strong>{title}</strong>
                <br />
                {label}
              </span>
            </button>
            <p className="fa-summary">
              <b>A tela permitiu</b>
              <br />
              {allow}
            </p>
            <p className="fa-summary" style={{ background: '#def2e6' }}>
              <b>Na escola, serve pra</b>
              <br />
              {help}
            </p>
          </article>
        ))}
        <div className="fa-home fa-stack">
          <h3 className="fa-line">
            <Art id="lar" size={55} />
            Leve pra casa
          </h3>
          <p>Pra próxima vez que {who} jogar.</p>
          <div className="fa-paper fa-stack">
            <h3>{text[0]}</h3>
            <div className="fa-two">
              <p>
                <b>Depois</b>
                {text[1]}
              </p>
              <p>
                <b>Repare se</b>
                {text[2]}
              </p>
            </div>
            <div className="fa-line">
              <button
                type="button"
                className="sz-btn"
                disabled={agreed || promise.pending}
                onClick={() =>
                  promise.remember(ideas.indexOf(idea), true, () =>
                    update({
                      agreed: true,
                      child: profile.child?.id ?? null,
                      idea: ideas.indexOf(idea),
                    }),
                  )
                }
              >
                <Check size={17} />
                {agreed ? 'Combinado. A gente pergunta como foi.' : 'Vou tentar'}
              </button>
              <button
                className="sz-btn-outline"
                type="button"
                onClick={() =>
                  promise.remember(ideas.indexOf(idea), false, () =>
                    update({ agreed: false, idea: (ideas.indexOf(idea) + 1) % 3 }),
                  )
                }
              >
                Outra ideia
              </button>
              {promise.notice}
              <Listen read={() => text.join('. ')} />
            </div>
          </div>
        </div>
      </>
    )
  }
  return (
    <div className="fa-stack" key={step}>
      <b data-step="">Cena {step + 1} de 6</b>
      <div className="fa-two">
        <div className="fa-stack">
          <Scene i={step} />
          <p className="fa-question">{scene.scene}</p>
        </div>
        <div className="fa-stack">
          <h3>{scene.question}</h3>
          <Options
            options={scene.options.map((o) => o[0])}
            value={chosen}
            choose={(i) => update({ ['scene' + step]: i })}
          />
        </div>
      </div>
      {typeof chosen === 'number' && (
        <Reveal>
          {scene.options[chosen]?.[1] && <p>{scene.options[chosen]?.[1]}</p>}
          <div>
            <h3>{scene.title}</h3>
            <p>{scene.description}</p>
          </div>
          <Outcome female={step % 2 === 0} texts={scene.outcome} />
          <Next
            label={step === 5 ? 'Ver as seis juntas' : 'Próxima cena'}
            go={() => go(step + 1, step === 5)}
          />
        </Reveal>
      )}
    </div>
  )
}
