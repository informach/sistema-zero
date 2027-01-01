import { Check, ChevronDown, CircleCheck, CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { Again, activityPage, Context, Conversation, flow, Steps } from '../flow'
import { Art, Next, Outcome, type Props, Reveal, Say } from '../shared'
import { clues, sources } from './content'

const titles = [
  'Vídeo de 15 segundos',
  'Página de um zoológico',
  'Inteligência artificial',
] as const
const sourceNames = [titles[0], titles[1], 'Resposta de uma inteligência artificial'] as const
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
function Verdict({ index, compact = false }: { index: number; compact?: boolean }) {
  const Icon = [CircleHelp, CircleCheck, CircleHelp][index] ?? CircleHelp
  const message = conclusions[index] ?? ''
  const end = message.indexOf('.') + 1
  return (
    <div className="fa-info fa-verdict" data-ok={index === 1}>
      <Icon size={22} />
      <p>
        <strong>
          {compact
            ? ['Ainda não dá', 'Já ajuda bastante', 'Falta conferir'][index]
            : message.slice(0, end)}
        </strong>
        {!compact && message.slice(end)}
      </p>
    </div>
  )
}
function Compare({ index }: { index: number }) {
  const [open, toggle] = useState(false)
  const rows = sources[index]
  if (!rows) return null
  return (
    <article className="fa-summary fa-stack fa-source" data-expanded={open}>
      <div className="fa-line">
        <Art id={['filme', 'ambiente', 'robo'][index] ?? 'fala'} size={42} />
        <strong>{sourceNames[index]}</strong>
      </div>
      <div className="fa-compact">
        <p>
          Mostrou:{' '}
          <strong>
            {
              ['só um desenho', 'fotos do ninho e dos ovos', 'nada. Só respondeu com certeza'][
                index
              ]
            }
          </strong>
        </p>
      </div>
      <div className="fa-stack fa-full">
        <p>{quotes[index]}</p>
        {rows.map(([yes], j) => (
          <p key={yes}>
            <strong>{questions[j]}</strong>
            <br />
            {yes}
          </p>
        ))}
        <Verdict index={index} />
      </div>
      <div className="fa-line fa-toggle">
        {!open && <Verdict index={index} compact />}
        <button
          className="fa-link"
          type="button"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <ChevronDown size={17} />
          {open ? 'Fechar' : 'Abrir'}
        </button>
      </div>
    </article>
  )
}
export default function Research(activity: Props) {
  const { answers, step, go, update } = flow(activity)
  const source = sources[step]
  const done = source?.every((_, i) => answers['q' + step + i] === 0)
  return activityPage(activity, 8, 'busca', () => (
    <>
      {source && <Say text="É verdade que o avestruz enfia a cabeça na areia quando tem medo?" />}
      <Steps at={step} labels={['Vídeo', 'Zoológico', titles[2], 'A sua pista']} go={go} />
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
                <Verdict index={step} />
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
            {sources.map((_, i) => (
              <Compare key={titles[i]} index={i} />
            ))}
          </div>
          <Context kind={1} text="" />
          <p>Você já descobriu a resposta. O Dedé ainda não, e acreditou no vídeo.</p>
          <Conversation
            question="O que você diz pra ele?"
            value={answers.reply}
            choose={(reply) => update({ reply, completed: true })}
            rows={clues}
            after={(i) => clues[i]?.line && <p>{clues[i]?.line}</p>}
          />
          {typeof answers.reply === 'number' && (
            <>
              <Outcome
                skill="Pensamento crítico."
                adult={!clues[answers.reply]?.independent}
                texts={[
                  'Colocar três respostas lado a lado e voltar em cada uma pra conferir.',
                  'Pensamento crítico. Comparou as provas e desconfiou do vídeo.',
                  'Num trabalho da escola e quando chega uma notícia no grupo.',
                ]}
              />
              <Again activity={activity} />
            </>
          )}
        </>
      )}
    </>
  ))
}
