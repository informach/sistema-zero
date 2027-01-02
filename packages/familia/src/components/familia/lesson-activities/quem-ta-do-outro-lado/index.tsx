import { Check, Circle } from 'lucide-react'
import { Again, activityPage, Context, Conversation, flow, Recap, Steps } from '../flow'
import { Art, Outcome, type Props, Say } from '../shared'
import { conversations } from './content'

const situations = [
  'A Debinha ligou pra avó com uma novidade, e você segura o celular.',
  'Você tá no alto da escada, trocando uma lâmpada, e o Dedé chega com o celular.',
  'Você trabalhou a tarde toda. O Dedé fez uma atividade em que treina preparar uma foto antes de mandar.',
]
const questions = [
  'O que você diz?',
  'O que você diz, lá da escada?',
  'No fim do dia, como você puxa o assunto?',
]
export default function Messages(activity: Props) {
  const { step, go, answers, update } = flow(activity)
  const rows = conversations[step]
  const pick = Number(answers['pick' + step])
  const results = conversations.map((row, i) => row[Number(answers['pick' + i])] ?? row[0])
  const count = [3, 4, 1][pick] ?? 1
  return activityPage(activity, 7, 'telefone', () =>
    !rows ? (
      <>
        <h3 data-step="">
          {results.every((x) => x.independent)
            ? 'Três conversas, e quem pensou no outro lado foi a criança'
            : 'Três conversas, e o que a criança respondeu'}
        </h3>
        <Recap
          shortQuotes={[
            '“A vó tá achando que é uma pessoa!”',
            '“Se você recebesse ‘pode ficar’, ia entender o quê?”',
            '“O que mais aparecia na foto?”',
          ]}
          short={[
            'Não, vó! Foi a minha pipa!',
            'Faltou dizer até quando.',
            'O nome da escola! Aí eu cortei.',
          ]}
          items={results}
          methods={[0, 1, 2]}
          girls={[true, false, false]}
        />
        <Outcome
          skill="Organizar as ideias"
          labels={['A tela permitiu', 'Eles exercitaram', 'Onde isso ajuda']}
          texts={[
            'Ver a cara da avó, reler a mensagem e cortar a foto antes de mandar.',
            'Organizar as ideias e pensar em quem vai receber.',
            'Quando explica pro médico onde dói ou escreve um texto pra professora.',
          ]}
        />
        <Again activity={activity} />
      </>
    ) : (
      <>
        <Steps labels={['Uma chamada', 'Uma mensagem', 'Uma foto']} at={step} go={go} />
        <Context kind={step} text={situations[step] ?? ''} />
        {step === 0 && (
          <div className="fa-two">
            <div className="fa-stack">
              <Say girl text="Vó, ela ficou presa lá em cima!" />
              <div className="fa-call">
                <Art id="avo" size={700} alt="Avó na chamada" />
                <span>
                  <Art id="debinha" size={120} />
                </span>
                <p>Presa? Quem, minha filha? Tá todo mundo bem aí?</p>
              </div>
            </div>
            <div className="fa-summary fa-stack fa-known">
              <h3>O que a avó já sabe</h3>
              {[
                'Alguma coisa ficou presa.',
                'Foi a pipa.',
                'Ela prendeu na árvore.',
                'Vocês já tiraram de lá.',
              ].map((line, i) => (
                <div className="fa-line" data-known={i < count} key={line}>
                  {i < count ? (
                    <Check aria-label="Contou" />
                  ) : (
                    <Circle aria-label="Ainda não contou" />
                  )}
                  <div>
                    <p>{i < count ? <strong>{line}</strong> : line}</p>
                    {i < count && (
                      <span>{i && pick === 0 ? 'Você contou' : 'A Debinha contou'}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="fa-two">
            <div className="fa-messages">
              <p data-from="tito">
                <b>Tito</b>Ih, esqueci de devolver sua bola!
              </p>
              <p data-from="dede">
                <b>Dedé</b>Pode ficar
              </p>
              <p data-from="tito">
                <b>Tito</b>SÉRIO??? Valeu! Melhor presente!
              </p>
            </div>
            <Say text="Ih! O Tito acha que eu dei a minha bola pra ele!" />
          </div>
        )}
        {step === 2 && (
          <figure>
            <div className="fa-phone">
              <Art id="medalha" size={420} alt="Medalha na quadra com o nome da escola" />
            </div>
            <figcaption>A foto que a atividade deu pra ele preparar</figcaption>
          </figure>
        )}
        <Conversation
          key={step}
          girl={step === 0}
          question={questions[step] ?? ''}
          rows={rows}
          value={pick}
          choose={(i) => update({ ['pick' + step]: i })}
          after={(i) => (
            <>
              {step === 2 && i === 2 && (
                <figure>
                  <Art size={370} id="recorte" alt="Medalha sem o nome da escola" />
                  <figcaption>Como ele deixou</figcaption>
                </figure>
              )}
              {step === 1 && i !== 2 ? (
                <div className="fa-sent">
                  <b>O que ele mandou depois</b>
                  <p>{rows[i]?.line}</p>
                </div>
              ) : (
                <p>{rows[i]?.line.split('"').at(-2) ?? rows[i]?.line}</p>
              )}
            </>
          )}
          next={step === 2 ? 'Ver as três conversas' : 'Próxima conversa'}
          go={() => go(step + 1, step === 2)}
        />
      </>
    ),
  )
}
