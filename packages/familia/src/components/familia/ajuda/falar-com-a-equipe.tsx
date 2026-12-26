'use client'

import { CustomerHelpdeskPortal } from '@sistemazero/member-shell/components/customer-helpdesk-portal'
import {
  CUSTOMER_TICKET_QUEUE_HINT,
  CUSTOMER_TICKET_QUEUE_LABEL,
  CUSTOMER_TICKET_QUEUES,
  type CustomerTicketPage,
  type CustomerTicketQueue,
} from '@sistemazero/member-shell/lib/customer-helpdesk'
import { CreditCard, Flag, TriangleAlert } from 'lucide-react'
import { type MouseEvent, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { type AbertoNaAjuda, hrefDoAberto, SITUACAO_DO_CHAMADO, tipoDoChamado } from '@/lib/ajuda'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { Read } from '@/lib/home-data'

const ICONE: Record<CustomerTicketQueue, typeof CreditCard> = {
  acesso_conta_compra: CreditCard,
  denuncia_comunidade: Flag,
  incidente_tecnico: TriangleAlert,
}
const TOM: Record<CustomerTicketQueue, string> = {
  acesso_conta_compra: 'bg-(--parte-conta-suave) text-(--parte-conta)',
  denuncia_comunidade: 'bg-(--parte-comunidade-suave) text-(--parte-comunidade)',
  incidente_tecnico: 'bg-(--erro-suave) text-(--erro)',
}

const VAZIA: CustomerTicketPage = { items: [], total: 0, hasMore: false, nextCursor: null }

/**
 * "Falar com a equipe" (Mesa da família, lote 6): os três assuntos (as filas do Helpdesk, cada uma
 * vai para quem cuida dela), o pedido sobre os dados num link discreto e "Seus chamados" na
 * tabela da prancha. Escrever e ler um chamado é o portal de sempre (`CustomerHelpdeskPortal`), que
 * abre aqui mesmo com a fila escolhida (`initialQueue`) ou com o chamado (`initialTicketId`); ao
 * voltar (`onClose`), a tabela é lida de novo.
 */
export function FalarComAEquipe({
  chamados,
  inicial = null,
}: {
  chamados: Read<CustomerTicketPage>
  inicial?: AbertoNaAjuda
}) {
  const [aberto, setAberto] = useState<AbertoNaAjuda>(inicial)
  const [pagina, setPagina] = useState<Read<CustomerTicketPage>>(chamados)
  const [lendo, setLendo] = useState(false)

  async function relerChamados() {
    setLendo(true)
    try {
      const page = await apiGet<CustomerTicketPage>('/api/helpdesk/portal/tickets?limit=50')
      setPagina({ state: 'ok', value: page })
    } catch {
      setPagina({ state: 'falhou' })
    } finally {
      setLendo(false)
    }
  }

  function abrir(event: MouseEvent<HTMLAnchorElement>, proximo: Exclude<AbertoNaAjuda, null>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    setAberto(proximo)
    window.history.replaceState(window.history.state, '', hrefDoAberto(proximo))
  }

  function fechar() {
    setAberto(null)
    window.history.replaceState(window.history.state, '', '/ajuda#falar')
    void relerChamados()
  }

  return (
    <section
      id="falar"
      aria-labelledby="ajuda-falar"
      className="sz-card flex scroll-mt-24 flex-col gap-3.5 p-5 md:p-6"
    >
      <h2 id="ajuda-falar" className="sz-h2">
        Falar com a equipe
      </h2>
      {aberto ? (
        <div className="[&>section]:mx-0 [&>section]:max-w-none [&_h2]:font-(family-name:--font-display) [&_h2]:text-[1.35rem]">
          <CustomerHelpdeskPortal
            key={JSON.stringify(aberto)}
            initialPage={pagina.state === 'ok' ? pagina.value : VAZIA}
            initialLoadFailed={pagina.state !== 'ok'}
            headingLevel="h2"
            {...(aberto.kind === 'fila' ? { initialQueue: aberto.fila } : {})}
            {...(aberto.kind === 'dados' ? { initialPurpose: 'privacy' as const } : {})}
            {...(aberto.kind === 'chamado' ? { initialTicketId: aberto.id } : {})}
            onClose={fechar}
          />
        </div>
      ) : (
        <>
          <p className="m-0 text-[0.9rem] text-muted-foreground">
            Escolha o assunto. Cada um vai para quem cuida dele.
          </p>
          <ul className="m-0 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(8rem,100%),1fr))]">
            {CUSTOMER_TICKET_QUEUES.map((fila) => {
              const Icone = ICONE[fila]
              return (
                <li key={fila} className="flex">
                  <a
                    href={hrefDoAberto({ kind: 'fila', fila })}
                    onClick={(event) => abrir(event, { kind: 'fila', fila })}
                    className="flex w-full min-w-0 flex-col gap-2 rounded-2xl [overflow-wrap:anywhere] border-[1.5px] border-(--linha-forte) bg-card p-4 text-foreground no-underline hover:border-(--pen-tinta-suave)"
                  >
                    <span className={cn('sz-ico', TOM[fila])}>
                      <Icone aria-hidden />
                    </span>
                    <b>{CUSTOMER_TICKET_QUEUE_LABEL[fila]}</b>
                    <span className="text-[0.85rem] text-muted-foreground">
                      {CUSTOMER_TICKET_QUEUE_HINT[fila]}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
          <a
            href={hrefDoAberto({ kind: 'dados' })}
            onClick={(event) => abrir(event, { kind: 'dados' })}
            className="-my-1.5 inline-block self-start py-3 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
          >
            Pedido sobre os seus dados
          </a>
          <h3 className="sz-h3 mt-2">Seus chamados</h3>
          {pagina.state !== 'ok' ? (
            <NaoDeuParaLer onRetry={() => void relerChamados()} retrying={lendo}>
              Os seus chamados não vieram. Abrir um chamado novo continua funcionando.
            </NaoDeuParaLer>
          ) : pagina.value.items.length === 0 ? (
            <p className="m-0 text-[0.9rem] text-muted-foreground">
              Nenhum chamado ainda. Quando você escrever para a equipe, a conversa aparece aqui.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="sz-tabela">
                <thead>
                  <tr>
                    <th scope="col">Assunto</th>
                    <th scope="col" className="max-sm:hidden">
                      Tipo
                    </th>
                    <th scope="col">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {pagina.value.items.map((ticket) => {
                    const situacao = SITUACAO_DO_CHAMADO[ticket.status]
                    return (
                      <tr key={ticket.id}>
                        <td>
                          <a
                            href={hrefDoAberto({ kind: 'chamado', id: ticket.id })}
                            onClick={(event) => abrir(event, { kind: 'chamado', id: ticket.id })}
                            className="-my-3 inline-block break-words py-3 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
                          >
                            {ticket.subject}
                          </a>
                          {/* No celular, o tipo vem embaixo do assunto (a coluna sairia espremida). */}
                          <span className="block text-[0.85rem] text-muted-foreground sm:hidden">
                            {tipoDoChamado(ticket)}
                          </span>
                        </td>
                        <td className="text-[0.85rem] text-muted-foreground max-sm:hidden">
                          {tipoDoChamado(ticket)}
                        </td>
                        <td>
                          <span className={cn('sz-tag whitespace-nowrap', situacao.tag)}>
                            {situacao.rotulo}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}
