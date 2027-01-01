import { ArrowLeft, Phone } from 'lucide-react'
import { ToolPath } from '../tool-header'
import { pronome } from './frase'
import '../game.css'
import './dizer.css'

const steps = [
  ['Diga primeiro', '“Ainda bem que você me contou.”'],
  ['Parem a conversa', 'Nada de responder, mandar foto, clicar ou pagar.'],
  [
    'Guardem as provas',
    'Anote o nome de quem escreveu, o endereço da página e o horário. Não copie nem reenvie imagens íntimas.',
  ],
  ['Denunciem e bloqueiem', 'Usem juntos os botões do próprio aplicativo.'],
]
export function Protecao({
  slug,
  course,
  girl = false,
  back,
}: {
  slug: string
  course: string
  girl?: boolean
  back?: () => void
}) {
  return (
    <div className="sz-page gj dizer">
      <ToolPath slug={slug} course={course} name="Aconteceu algo estranho" />
      <section className="sz-card gj-main">
        <h1 className="dz-shield" tabIndex={-1}>
          <img src="/dizer/escudo.svg" width="56" alt="" />
          Aconteceu algo estranho
        </h1>
        <div className="dz-help">
          <ol>
            {steps.map(([title, body], i) => (
              <li key={title}>
                <span>{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  {body}
                </div>
              </li>
            ))}
          </ol>
          <section>
            <h2>Quem pode ajudar</h2>
            <p>Risco agora</p>
            <a className="sz-btn-outline" href="tel:190">
              <Phone />
              Ligue 190
            </a>
            <p>Violação de direitos da criança</p>
            <a className="sz-btn-outline" href="tel:100">
              <Phone />
              Disque 100
            </a>
            <p>
              <strong>Ameaça, chantagem ou exploração</strong>
              <br />
              Procure a Polícia Civil.
            </p>
            <p>
              {pronome(
                'Se ele já respondeu ou já mandou alguma coisa, acolha do mesmo jeito. A responsabilidade de proteger é nossa, nunca dele.',
                girl,
              )}
            </p>
            {back && (
              <button type="button" className="sz-btn-outline" onClick={back}>
                <ArrowLeft />
                Voltar
              </button>
            )}
          </section>
        </div>
      </section>
    </div>
  )
}
