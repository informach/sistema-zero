'use client'

import {
  CustomerHelpdeskPortal,
  mergeCustomerTicketPages,
} from '@sistemazero/member-shell/components/customer-helpdesk-portal'
import type { CustomerTicketPage } from '@sistemazero/member-shell/lib/customer-helpdesk'
import { ArrowRight, CreditCard, Flag, KeyRound, TriangleAlert } from 'lucide-react'
import { type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  type AbertoNaAjuda,
  abertoDoEndereco,
  hrefDoAberto,
  SITUACAO_DO_CHAMADO,
  tipoDoChamado,
} from '@/lib/ajuda'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { Read } from '@/lib/home-data'
import { useInterativo } from '@/lib/use-interativo'
import { AjudaBusca, type BuscaDaAjuda } from './ajuda-busca'

const assuntos = [
  {
    destino: { kind: 'fila', fila: 'acesso_conta_compra' },
    icone: KeyRound,
    tom: 'sz-parte-aprender',
    titulo: 'Conta e acesso',
    texto: 'Não consigo entrar ou abrir meu curso.',
  },
  {
    destino: { kind: 'financeiro' },
    icone: CreditCard,
    tom: 'sz-parte-conta',
    titulo: 'Pagamento e assinatura',
    texto: 'Tenho uma dúvida sobre cobrança, renovação ou cancelamento.',
  },
  {
    destino: { kind: 'fila', fila: 'incidente_tecnico' },
    icone: TriangleAlert,
    tom: 'sz-parte-familia',
    titulo: 'Problema técnico',
    texto: 'O vídeo não carrega ou uma ferramenta parou de funcionar.',
  },
  {
    destino: { kind: 'fila', fila: 'denuncia_comunidade' },
    icone: Flag,
    tom: 'sz-parte-comunidade',
    titulo: 'Denúncia ou segurança',
    texto: 'Quero relatar um conteúdo ou contato pelo canal protegido.',
  },
] as const
const data = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function mostrar(id: string) {
  const destino = document.getElementById(id)
  destino?.focus({ preventScroll: true })
  destino?.scrollIntoView({ block: 'start' })
}

export function FalarComAEquipe({
  chamados,
  inicial = null,
  busca,
  seguranca,
  children,
}: {
  chamados: Read<CustomerTicketPage>
  inicial?: AbertoNaAjuda
  busca: BuscaDaAjuda
  seguranca: ReactNode
  children: ReactNode
}) {
  const pronto = useInterativo()
  const [aberto, setAberto] = useState(inicial)
  const [pagina, setPagina] = useState(chamados)
  const [lendo, setLendo] = useState(false)
  const [falha, setFalha] = useState(false)
  const primeira = useRef(true)
  const sequencia = useRef(0)
  const itens = pagina.state === 'ok' ? pagina.value.items : []
  const prioritarios = itens.filter((item) => item.status === 'waiting')
  const ordenados = [...prioritarios, ...itens.filter((item) => item.status !== 'waiting')]

  useEffect(() => {
    if (aberto || !primeira.current) mostrar(aberto ? 'falar' : 'chamados')
    primeira.current = false
  }, [aberto])

  useEffect(() => {
    setPagina(chamados)
    setFalha(false)
  }, [chamados])

  const reler = useCallback(async (cursor?: string) => {
    const pedido = ++sequencia.current
    setLendo(true)
    setFalha(false)
    try {
      const next = await apiGet<CustomerTicketPage>(
        '/api/helpdesk/portal/tickets?limit=50' +
          (cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''),
      )
      if (pedido !== sequencia.current) return
      setPagina((anterior) => ({
        state: 'ok',
        value:
          cursor && anterior.state === 'ok' ? mergeCustomerTicketPages(anterior.value, next) : next,
      }))
    } catch {
      if (pedido === sequencia.current) setFalha(true)
    } finally {
      if (pedido === sequencia.current) setLendo(false)
    }
  }, [])

  useEffect(() => {
    function navegar() {
      if (window.location.pathname !== '/ajuda') return
      const proximo = abertoDoEndereco(
        Object.fromEntries(new URLSearchParams(window.location.search)),
      )
      setAberto(proximo)
      if (!proximo && aberto) void reler()
    }
    window.addEventListener('popstate', navegar)
    return () => window.removeEventListener('popstate', navegar)
  }, [aberto, reler])

  function abrir(event: MouseEvent<HTMLAnchorElement>, proximo: NonNullable<AbertoNaAjuda>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return
    event.preventDefault()
    window.history.pushState(null, '', hrefDoAberto(proximo))
    setAberto(proximo)
  }
  function fechar() {
    window.history.replaceState(null, '', '/ajuda#chamados')
    setAberto(null)
    void reler()
  }
  return (
    <>
      <div hidden={!!aberto} className="space-y-6">
        <AjudaBusca {...busca} esperando={prioritarios.length > 0} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 scroll-mt-24 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <section
            tabIndex={-1}
            id="falar"
            aria-labelledby="ajuda-falar"
            className="sz-card flex min-w-0 scroll-mt-24 flex-col gap-3.5 p-4 md:p-6"
          >
            {aberto ? (
              <>
                <h1 id="ajuda-falar" className="sz-h2">
                  Ajuda
                </h1>
                <div className="min-w-0 [overflow-wrap:anywhere] max-sm:[&_form]:-mx-3 max-sm:[&>section>header>div]:basis-full max-sm:[&>section>header>div]:order-last max-sm:[&>section>header]:justify-between max-sm:[&>section>header]:gap-2 [&>section]:mx-0 [&>section]:max-w-none [&_h2]:font-(family-name:--font-display) [&_h2]:text-[1.35rem] [&_header]:flex-wrap [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:h-auto [&_button]:whitespace-normal [&_input]:min-h-11 [&_select]:min-h-11 [&_select]:max-w-full [&_form]:min-w-0 [&_.text-sm]:text-[0.9rem] [&_.text-xs]:text-[0.85rem] [&_.truncate]:whitespace-normal [&_.truncate]:overflow-visible">
                  <CustomerHelpdeskPortal
                    key={JSON.stringify(aberto)}
                    headingLevel="h2"
                    initialQueue={aberto.kind === 'fila' ? aberto.fila : undefined}
                    initialPurpose={
                      aberto.kind === 'dados'
                        ? 'privacy'
                        : aberto.kind === 'financeiro'
                          ? 'financial'
                          : 'support'
                    }
                    initialTicketId={aberto.kind === 'chamado' ? aberto.id : undefined}
                    onTicketCreated={(id) => {
                      window.history.replaceState(null, '', hrefDoAberto({ kind: 'chamado', id }))
                      mostrar('falar')
                    }}
                    onClose={fechar}
                  />
                </div>
              </>
            ) : (
              <>
                <h2 className="sz-h2" id="ajuda-falar">
                  <span className="scroll-mt-32" id="atendimento">
                    Falar com a equipe
                  </span>
                </h2>
                <p>
                  Escolha um assunto para abrir um chamado. A resposta fica aqui, em{' '}
                  <a className="sz-link" href="#chamados">
                    Seus chamados
                  </a>
                  .
                </p>
                <ul className="grid list-none gap-3 p-0 sm:grid-cols-2">
                  {assuntos.map(({ destino, icone: Icone, tom, titulo, texto }) => (
                    <li key={titulo} className="flex">
                      <a
                        href={hrefDoAberto(destino)}
                        onClick={(e) => abrir(e, destino)}
                        className={cn(
                          'flex w-full min-w-0 flex-col gap-1.5 rounded-2xl border border-(--linha-forte) p-4 text-foreground hover:border-(--parte)',
                          tom,
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span className="sz-ico">
                            <Icone aria-hidden />
                          </span>
                          <b>{titulo}</b>
                        </span>
                        <span className="text-[0.9rem] text-muted-foreground">{texto}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <a
                  href={hrefDoAberto({ kind: 'dados' })}
                  onClick={(e) => abrir(e, { kind: 'dados' })}
                  className="sz-link inline-flex min-h-11 items-center self-start"
                >
                  Pedido sobre os seus dados
                </a>
              </>
            )}
          </section>
          {!aberto ? (
            <section
              id="chamados"
              tabIndex={-1}
              aria-labelledby="titulo-chamados"
              className={cn(
                'sz-card flex scroll-mt-24 flex-col gap-3 p-4 md:p-6',
                prioritarios.length > 0 && 'order-first',
              )}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 id="titulo-chamados" className="sz-h2">
                  Seus chamados
                </h2>
                {pagina.state === 'ok' ? (
                  <button
                    className="sz-link min-h-11"
                    type="button"
                    disabled={!pronto || lendo}
                    onClick={() => void reler()}
                  >
                    {!pronto || lendo ? 'Carregando…' : 'Atualizar'}
                  </button>
                ) : null}
              </div>
              {pagina.state !== 'ok' ? (
                <NaoDeuParaLer onRetry={() => void reler()} retrying={lendo} parte="seus chamados">
                  Você ainda pode abrir um chamado.
                </NaoDeuParaLer>
              ) : (
                <>
                  {falha ? (
                    <p role="alert">
                      Não foi possível atualizar a lista. Mantivemos os chamados que já estavam
                      aqui. Tente de novo.
                    </p>
                  ) : null}
                  {prioritarios.length ? (
                    <p>
                      A equipe precisa de uma resposta sua. Abra o chamado marcado com “Aguardando
                      você” e continue a conversa por lá.
                    </p>
                  ) : null}
                  {itens.length === 0 ? (
                    <p>
                      Você ainda não abriu um chamado. Se enviou uma dúvida durante a aula, confira
                      os{' '}
                      <a className="sz-link" href="/recados">
                        Recados
                      </a>
                      .
                    </p>
                  ) : null}
                  <ul className="m-0 list-none divide-y p-0">
                    {ordenados.map((ticket) => {
                      const situacao = SITUACAO_DO_CHAMADO[ticket.status]
                      const proximo = { kind: 'chamado', id: ticket.id } as const
                      return (
                        <li key={ticket.id}>
                          <a
                            className="flex flex-col gap-2 py-4 hover:bg-muted"
                            href={hrefDoAberto(proximo)}
                            onClick={(e) => abrir(e, proximo)}
                          >
                            <span className="flex items-center gap-2 text-(--link)">
                              <b className="min-w-0 [overflow-wrap:anywhere] max-sm:[&_form]:-mx-3 max-sm:[&>section>header>div]:basis-full max-sm:[&>section>header>div]:order-last max-sm:[&>section>header]:justify-between max-sm:[&>section>header]:gap-2">
                                {ticket.subject}
                              </b>
                              <ArrowRight aria-hidden className="size-4 shrink-0" />
                            </span>
                            <span className="flex items-center justify-between flex-wrap gap-2">
                              <span className="text-[0.86rem] text-muted-foreground">
                                {tipoDoChamado(ticket)} ·{' '}
                                {data.format(new Date(ticket.lastMessageAt ?? ticket.createdAt))}
                              </span>
                              <span className={cn('sz-tag', situacao.tag)}>{situacao.rotulo}</span>
                            </span>
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                  {pagina.value.hasMore && pagina.value.nextCursor ? (
                    <button
                      className="sz-btn-outline min-h-11"
                      type="button"
                      disabled={!pronto || lendo}
                      onClick={() => void reler(pagina.value.nextCursor ?? undefined)}
                    >
                      Ver chamados anteriores
                    </button>
                  ) : null}
                </>
              )}
            </section>
          ) : null}
        </div>
        {seguranca}
      </div>
      {aberto ? null : children}
    </>
  )
}
