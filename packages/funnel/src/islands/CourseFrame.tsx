import type { ReactNode } from 'react'
import { Fragment } from 'react'
import type { CourseEntry } from '../lib/course-entry'

export function CourseFrame({
  step,
  children,
  terms,
}: {
  step: number
  children: ReactNode
  terms: string
}) {
  return (
    <div id="acFam">
      <header className="head">
        <div className="w r spread">
          <img className="logo" src="/comercial/233e3fd112981a57.svg" alt="Sistema Zero Família" />
          <div className="r trail">
            {['Seus dados', 'Pagamento', 'Acesso'].map((name, i) => (
              <Fragment key={name}>
                {i > 0 && <em />}
                <span
                  aria-current={i === step ? 'step' : undefined}
                  className={step === i ? 'on' : step > i ? 'done' : ''}
                >
                  <i>{step > i ? '✓' : i + 1}</i>
                  {name}
                </span>
              </Fragment>
            ))}
          </div>
          <a href="#ajuda" className="link">
            Ajuda
          </a>
        </div>
      </header>
      <main className="w">{children}</main>
      <footer className="foot w">
        <section id="ajuda" className="help">
          <details>
            <summary>Já paguei. Onde está meu curso?</summary>
            <p>
              Confira o e-mail da compra, inclusive a pasta de spam. Entre com esse endereço e abra
              Aprender no Família. Se o valor já saiu da conta, não pague outra vez.
            </p>
          </details>
          <details>
            <summary>Errei o e-mail ou não recebi o código</summary>
            <p>
              Confira o endereço e use o código mais recente. Se digitou o e-mail errado, informe a
              data e o número do pedido à equipe. Nunca envie senha, código ou dados do cartão.
            </p>
          </details>
          <details>
            <summary>Como peço o reembolso?</summary>
            <p>
              Escreva para a equipe com o e-mail da compra e o número do pedido dentro do prazo de
              garantia.
            </p>
          </details>
          <p>
            Fale com a equipe pelo e-mail{' '}
            <a href="mailto:contato@sistemazero.com.br">contato@sistemazero.com.br</a>.
          </p>
        </section>
        Informach — Núcleo de Aprendizagem Ltda. · CNPJ 43.588.758/0001-03
        <br />
        <a href={terms} target="_blank" rel="noreferrer">
          Termos de Uso
        </a>{' '}
        ·{' '}
        <a href="/privacidade" target="_blank" rel="noreferrer">
          Política de Privacidade
        </a>
      </footer>
    </div>
  )
}
export function OrderSummary({
  course: c,
  price,
  access,
  days,
}: {
  course: CourseEntry
  price: string
  access: string | null
  days: number
}) {
  const info = (
    <>
      Sem renovação automática.{' '}
      {days > 0 && <>Você pode pedir reembolso em até {days} dias após a compra.</>}
    </>
  )
  return (
    <>
      <section className="box sum">
        <div className={c.name === 'Vivi' ? 'art vivi' : 'art'}>
          <img src={c.art} alt="" />
        </div>
        <div className="pad">
          <div className="tag">Curso avulso · Família</div>
          <h2>{c.title}</h2>
          <p className="small">Com {c.teacher}</p>
          <ul>
            <li>
              ✓　{c.lessons} aulas em vídeo · {c.parts} partes curtas
            </li>
            {access && <li>✓　{access} de acesso a partir da aprovação</li>}
            <li>✓　Apostila e certificado de conclusão</li>
          </ul>
          <div className="r spread total">
            <b>Pagamento único</b>
            <span className="price">{price}</span>
          </div>
          <p className="small">{info}</p>
        </div>
      </section>
      <div className="tinyTotal">
        <div className="minihead">
          <img src={c.art} alt="" />
          <div>
            <div className="tag">Curso com a {c.name}</div>
            <h3>{c.title}</h3>
          </div>
        </div>
        <div className="minitotal">
          <b>{price} · Pagamento único</b>
          {access && <b>{access} de acesso</b>}
        </div>
        <details>
          <summary>Ver o que está incluído</summary>
          <p className="small">
            {c.lessons} aulas em vídeo, apostila e certificado de conclusão. O prazo começa na
            aprovação. {info}
          </p>
        </details>
      </div>
    </>
  )
}
