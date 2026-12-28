import { useEffect, useState } from 'react'
import { apiGet } from '../lib/api-fetch'
import type { CourseEntry } from '../lib/course-entry'
import { CourseFrame } from './CourseFrame'

export default function CourseReceipt({
  course: c,
  email,
  approved,
  granted,
  expired,
  until,
  total,
  payment,
  terms,
}: {
  course: CourseEntry
  email: string | null
  approved: boolean
  granted: boolean
  expired: boolean
  until: string | null
  total: string | null
  payment: string | null
  terms: string
}) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const available = approved && granted && !expired
  const checking = !available && !expired && !!payment
  useEffect(() => {
    if (!checking || !payment) return
    let stopped = false
    let checks = 0
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      if (stopped) return
      try {
        const order = await apiGet<{ status: string }>('/api/checkout/' + payment)
        if (stopped) return
        if (order.status === 'PAID' && !approved) {
          window.location.reload()
          return
        }
        if (['FAILED', 'CANCELED', 'EXPIRED'].includes(order.status)) {
          setProblem(
            'Este pagamento não foi aprovado. Se o valor saiu da conta, fale com a equipe antes de tentar novamente.',
          )
          return
        }
        if (approved) {
          const page = await fetch(window.location.pathname, { method: 'HEAD', cache: 'no-store' })
          if (!stopped && page.ok && page.headers.get('x-course-granted') === '1') {
            window.location.reload()
            return
          }
        }
      } catch {
        if (!stopped)
          setProblem('Não conseguimos verificar o pedido agora. Tente consultar novamente.')
      }
      if (!stopped && ++checks < 10) timer = setTimeout(refresh, 10000)
    }
    timer = setTimeout(refresh, 4500)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [checking, payment, approved])
  async function check() {
    if (busy) return
    setBusy(true)
    try {
      if (payment) await apiGet('/api/checkout/' + payment)
      window.location.reload()
    } catch {
      setProblem(
        'Não conseguimos verificar o pedido agora. Se o valor já saiu da sua conta, não pague de novo.',
      )
      setBusy(false)
    }
  }
  return (
    <CourseFrame step={2} terms={terms}>
      <div className="box full" data-curso-liberado={available ? 'sim' : 'nao'}>
        <aside className="stack pad aside">
          <img className="photo" src={c.photo} alt={c.name} />
          <div>
            <div className="tag">Seu curso · Família</div>
            <h2>{c.title}</h2>
          </div>
        </aside>
        <div className="stack maincol">
          <div className="tag">
            {approved
              ? 'Pagamento aprovado' + (total ? ' · ' + total : '')
              : 'Etapa 3 de 3 · Acesso'}
          </div>
          {available ? (
            <>
              <h1>Seu curso com a {c.name} já está disponível!</h1>
              <p className="note">{c.question}</p>
              {email ? (
                <>
                  <p>
                    Vamos enviar o código de entrada para <strong>{email}</strong>.
                  </p>
                  <form
                    className="stack"
                    method="post"
                    action={c.otp}
                    onSubmit={(e) => {
                      if (busy) e.preventDefault()
                      else setBusy(true)
                    }}
                  >
                    <input type="hidden" name="email" value={email} />
                    <input type="hidden" name="next" value={c.start} />
                    <button type="submit" disabled={busy} className="btn">
                      {busy ? 'Pedindo código…' : 'Receber código para começar'}
                    </button>
                  </form>
                  <a className="link" href={c.begin + '&modo=senha'}>
                    Já tenho senha
                  </a>
                </>
              ) : (
                <a className="btn" href={c.begin}>
                  Começar a primeira aula
                </a>
              )}
              <a className="link" href={c.login}>
                Ver todas as aulas
              </a>
              <p className="small">{until && 'Acesso até ' + until + ' · '}Aprender no Família</p>
              <a href="#ajuda" className="link">
                Errei o e-mail na compra
              </a>
            </>
          ) : expired ? (
            <>
              <h1>O prazo deste curso terminou</h1>
              <p>
                Você teve acesso até {until}. Se fez outra compra, confira o e-mail da confirmação.
              </p>
              <a className="btn" href={c.login}>
                Conferir minha conta
              </a>
            </>
          ) : !payment && !approved ? (
            <>
              <h1>Já comprou este curso?</h1>
              <p>
                Entre no Família com o e-mail da compra para conferir seu acesso. Se o valor já saiu
                da sua conta, não pague outra vez.
              </p>
              <a className="btn" href={c.login}>
                Abrir meu curso
              </a>
            </>
          ) : (
            <>
              <h1>
                {approved ? 'Estamos liberando seu curso' : 'Estamos aguardando a confirmação'}
              </h1>
              <p>
                {approved ? 'O pagamento deu certo.' : 'Se você já pagou, não pague outra vez.'}{' '}
                Você pode fechar esta página. Assim que o curso estiver liberado, o link chegará{' '}
                {email ? 'em ' + email : 'no e-mail da compra'}.
              </p>
              {problem && (
                <p className="note bad" role="alert">
                  {problem}
                </p>
              )}
              <button className="btn" type="button" disabled={busy} onClick={check}>
                {busy ? 'Consultando…' : approved ? 'Verificar acesso' : 'Consultar pagamento'}
              </button>
            </>
          )}
          {payment && <p className="small">Pedido {payment}</p>}
          <a className="link" href="#ajuda">
            Preciso de ajuda
          </a>
        </div>
      </div>
    </CourseFrame>
  )
}
