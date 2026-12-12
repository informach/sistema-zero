import { type PensaOpenQuestion, PensaOpenQuestionSchema } from '@sistemazero/core/pensa'
import { useEffect, useState } from 'react'
import type { PensaTransport } from '../core/types'

/**
 * "Dúvidas em aberto" na galeria do Pensa (proposta visual do Arquiteto, prancha G9): os registros
 * do tipo Dúvida ainda não resolvidos, de todos os quadros. Abrir leva ao quadro. Best-effort: sem
 * resposta, o cartão some.
 */
export function DuvidasAbertas({
  transport,
  onOpen,
}: {
  transport: PensaTransport
  onOpen: (boardId: string) => void
}) {
  const [itens, setItens] = useState<PensaOpenQuestion[]>([])
  useEffect(() => {
    let vivo = true
    transport
      .request('/boards/open-questions')
      .then((body) => {
        const parsed = PensaOpenQuestionSchema.array().safeParse(body)
        if (vivo && parsed.success) setItens(parsed.data)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [transport])
  if (!itens.length) return null
  return (
    <section
      className="pz-card pz-stack"
      aria-labelledby="pz-duvidas-abertas"
      style={{ gridColumn: '1 / -1' }}
    >
      <h2 id="pz-duvidas-abertas" className="pz-title">
        Dúvidas em aberto
      </h2>
      <ul className="pz-stack" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {itens.map((item) => (
          <li key={`${item.boardId}:${item.nodeId}`}>
            <button
              type="button"
              className="pz-btn pz-btn--card"
              style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => onOpen(item.boardId)}
            >
              <span>
                <b>{item.text}</b>
                <br />
                <span className="pz-muted">{item.boardTitle} · dúvida</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
