import { Check } from 'lucide-react'
import { activityPage, Conversation, flow, Steps } from '../flow'
import { Art, Next, Outcome, type Props, Reveal, Say } from '../shared'
import { clues, sources } from './content'

const titles = ['Vídeo de 15 segundos', 'Página de um zoológico', 'Inteligência artificial']
const quotes = [
  '“Avestruz enterra a cabeça quando tem medo!”',
  '“De longe parece. Ele abaixa a cabeça pra virar os ovos, que ficam num buraco no chão.”',
  '“Não, isso é um mito. Ele abaixa a cabeça pra cuidar dos ovos.”',
]
const questions = [
  'Quem tá dizendo isso?',
  'O que essa pessoa mostrou?',
  'O que ainda falta saber?',
]
const conclusions = [
  'Ainda não dá pra concluir. Um desenho mostra o que alguém imaginou. Não prova que acontece.',
  'Já ajuda bastante. Quem escreveu cuida do bicho e mostrou o ninho. Com mais alguém dizendo o mesmo, dá pra confiar ainda mais.',
  'Combina, mas falta conferir. A resposta bate com a do zoológico. Só que ela não mostrou de onde veio. Mesmo quando parece boa, vale pedir.',
]
export default function Research(activity: Props) {
  const { answers, step, go, update } = flow(activity)
  const source = sources[step]
  const done = source?.every((_, i) => answers['q' + step + i] === 0)
  return activityPage(activity, 8, 'busca', () => (
    <>
      <Say text="É verdade que o avestruz enfia a cabeça na areia quando tem medo?" />
      <Steps
        at={step}
        labels={['Vídeo', 'Zoológico', 'Inteligência artificial', 'A sua pista']}
        go={go}
      />
      {source ? (
        <div className="fa-two" key={step}>
          <div className="fa-stack" style={{ alignContent: 'start' }}>
            <div className={step === 0 ? 'fa-media' : 'fa-summary fa-stack'}>
              {step < 2 && (
                <Art
                  id={step ? 'ninho' : 'avestruz'}
                  size={720}
                  alt={
                    step
                      ? 'Avestruz sobre os ovos no ninho'
                      : 'Desenho de um avestruz com a cabeça na areia'
                  }
                />
              )}
              <b data-read="">{quotes[step]}</b>
              <p>{titles[step]}</p>
              {step === 1 && <p>Escrito pela equipe que cuida dos avestruzes</p>}
            </div>
          </div>
          <div className="fa-stack">
            {source.map(([yes, no, hint], i) => {
              const key = 'q' + step + i
              return (
                <div key={yes}>
                  <h3>{questions[i]}</h3>
                  <div className="fa-line">
                    {((step + i) % 2 ? [0, 1] : [1, 0]).map((j) => (
                      <button
                        type="button"
                        className="fa-chip"
                        key={j}
                        aria-pressed={answers[key] === j}
                        onClick={() => update({ [key]: j, completed: false })}
                      >
                        {answers[key] === j && <Check size={16} />}
                        {j ? no : yes}
                      </button>
                    ))}
                  </div>
                  {answers[key] === 1 && <p role="status">{hint}</p>}
                </div>
              )
            })}
            {done && (
              <Reveal>
                <p className="fa-info">{conclusions[step]}</p>
                <Next
                  label={
                    ['Ver a segunda resposta', 'Ver a terceira resposta', 'Agora, a sua pista'][
                      step
                    ] ?? ''
                  }
                  go={() => go(step + 1)}
                />
              </Reveal>
            )}
          </div>
        </div>
      ) : (
        <>
          <h3>As três respostas, com as mesmas três perguntas</h3>
          <div className="fa-recap">
            {sources.map((rows, i) => (
              <details key={titles[i]} className="fa-summary">
                <summary style={{ cursor: 'pointer', minHeight: 44 }}>
                  <b>{titles[i]}</b>
                  <p>{quotes[i]}</p>
                </summary>
                {rows.map(([yes], j) => (
                  <p key={yes}>
                    <strong>{questions[j]}</strong>
                    <br />
                    {yes}
                  </p>
                ))}
              </details>
            ))}
          </div>
          <p>Você já descobriu a resposta. O Dedé ainda não, e acreditou no vídeo.</p>
          <Conversation
            question="O que você diz pra ele?"
            value={answers.reply}
            choose={(reply) => update({ reply, completed: true })}
            rows={clues}
            after={(i) => clues[i]?.line && <p>{clues[i]?.line}</p>}
          />
          {typeof answers.reply === 'number' && (
            <Outcome
              adult={!clues[answers.reply]?.independent}
              texts={[
                'Colocar três respostas lado a lado e voltar em cada uma pra conferir.',
                'Pensamento crítico. Comparou as provas e desconfiou do vídeo.',
                'Num trabalho da escola e quando chega uma notícia no grupo.',
              ]}
            />
          )}
        </>
      )}
    </>
  ))
}
