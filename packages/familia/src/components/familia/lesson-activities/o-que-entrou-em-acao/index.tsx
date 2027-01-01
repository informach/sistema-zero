import { Star } from 'lucide-react'
import { Art, Frame, Options, Outcome, type Props, Reveal } from '../shared'

const options = [
  'Guardar uma informação e usar logo depois.',
  'Segurar uma vontade.',
  'Mudar de caminho.',
  'Pensar no que vem primeiro.',
]
const replies = [
  '',
  'Ela até pode ter segurado a pressa. O que fez ela ir direto no gato foi outra coisa.',
  'Ela não precisou mudar. Já sabia pra onde ir.',
  'Aqui não tinha uma ordem pra montar. Ela foi direto na carta.',
]
export default function Memory(activity: Props) {
  const selected = activity.answers.scene0
  return (
    <Frame
      activity={activity}
      title="O que entrou em ação?"
      art="mochila"
      goal="Reconhecer, no que seu filho faz na tela, as habilidades que ele precisa desenvolver."
    >
      {() => (
        <>
          <b>Cena 1 de 6</b>
          <div className="fa-two">
            <div className="fa-stack">
              <div
                className="fa-tablet fa-memory"
                role="img"
                aria-label="Jogo da memória com dois gatos virados"
              >
                {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => (
                  <span key={id}>
                    {id === 'b' || id === 'g' ? <Art id="gato" size={56} /> : <Star />}
                  </span>
                ))}
              </div>
              <p className="fa-question">
                A Debinha virou um gato. Duas jogadas antes, ela tinha visto outro gato lá em cima.
                Foi direto nele.
              </p>
            </div>
            <div className="fa-stack">
              <h3>O que ela precisou fazer com a cabeça?</h3>
              <Options
                options={options}
                value={selected}
                choose={(scene0) => activity.onChange({ scene0 })}
              />
            </div>
          </div>
          {typeof selected === 'number' && (
            <Reveal>
              {replies[selected] && <p>{replies[selected]}</p>}
              <div>
                <h3>É a memória de trabalho.</h3>A mesma que ela usou pra não esquecer os chinelos
                enquanto resolvia a toalha. Aqui, ela tá treinando com um jogo.
              </div>
              <Outcome
                female
                texts={[
                  'Jogar sozinha. O jogo embaralha, confere o par na hora e topa outra rodada.',
                  'Lembrar onde tava o primeiro gato enquanto procurava o par.',
                  'Quando lê o problema e ainda precisa lembrar da pergunta na hora de responder.',
                ]}
              />
            </Reveal>
          )}
        </>
      )}
    </Frame>
  )
}
