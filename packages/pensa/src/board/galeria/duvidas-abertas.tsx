import { type PensaOpenQuestion, PensaOpenQuestionSchema } from '@sistemazero/core/pensa'
import { Botao, Ladrilho, Linha, Lista } from '@sistemazero/ui/kids'
import { CircleHelp } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { PensaTransport } from '../../core/types'

/**
 * As dúvidas ainda não resolvidas de todos os quadros, só no Arquiteto. Sem resposta do servidor, a
 * parte some.
 */
export function DuvidasAbertas({
  transport,
  aoAbrir,
}: {
  transport: PensaTransport
  aoAbrir: (boardId: string) => void
}) {
  const [itens, setItens] = useState<PensaOpenQuestion[]>([])
  const tituloId = useId()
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
    <section className="kz-carta kz-galeria__grupo" aria-labelledby={tituloId}>
      <div className="kz-linha">
        <Ladrilho icone={CircleHelp} cor="laranja" />
        <h2 id={tituloId} className="kz-nome">
          Dúvidas abertas
        </h2>
      </div>
      <Lista juntas>
        {itens.map((item) => (
          <Linha
            key={`${item.boardId}:${item.nodeId}`}
            nome={item.text}
            frase={item.boardTitle}
            lado={
              <Botao
                papel="outro"
                aria-label={`Abrir quadro: ${item.boardTitle}`}
                onClick={() => aoAbrir(item.boardId)}
              >
                Abrir quadro
              </Botao>
            }
          />
        ))}
      </Lista>
    </section>
  )
}
