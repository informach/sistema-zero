'use client'

import { mergeConversationPage } from '@sistemazero/helpdesk-contracts'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowLeft, CircleHelp, Plus, RefreshCw, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '../lib/api'
import {
  CUSTOMER_TICKET_CATEGORIES,
  CUSTOMER_TICKET_CATEGORY_LABEL,
  type CustomerTicketCategory,
  type CustomerTicketDetail,
  type CustomerTicketMessageView,
  type CustomerTicketPage,
  type CustomerTicketQueue,
  type CustomerTicketView,
  customerTicketQueueTarget,
  TICKET_PURPOSE_LABELS,
  TICKET_PURPOSES,
  type TicketPurpose,
} from '../lib/customer-helpdesk'
import {
  CustomerConversationMessage,
  CustomerTicketList,
  CustomerTicketStatusBadge,
} from './customer-helpdesk-content'

const EMPTY_PAGE: CustomerTicketPage = { items: [], total: 0, hasMore: false, nextCursor: null }
const PORTAL_PAGE_SIZE = 50

/** Junta páginas consecutivas e atualiza uma eventual duplicata com dados novos. */
export function mergeCustomerTicketPages(
  current: CustomerTicketPage,
  next: CustomerTicketPage,
): CustomerTicketPage {
  const nextById = new Map(next.items.map((ticket) => [ticket.id, ticket]))
  const currentIds = new Set(current.items.map((ticket) => ticket.id))
  return {
    total: next.total,
    hasMore: next.hasMore,
    nextCursor: next.nextCursor,
    items: [
      ...current.items.map((ticket) => nextById.get(ticket.id) ?? ticket),
      ...next.items.filter((ticket) => !currentIds.has(ticket.id)),
    ],
  }
}

function messageError(error: unknown): { text: string; parentGateExpired: boolean } {
  const apiError = error as Partial<ApiError> | null
  if (apiError?.code === 'PARENT_GATE_REQUIRED' || apiError?.code === 'ACCOUNT_SESSION_REQUIRED') {
    return {
      text: 'A confirmação da Área dos Pais expirou. Confirme sua senha novamente para continuar.',
      parentGateExpired: true,
    }
  }
  if (apiError?.status === 429) {
    return {
      text: 'Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.',
      parentGateExpired: false,
    }
  }
  return {
    text: 'Não foi possível concluir agora. Verifique a conexão e tente novamente.',
    parentGateExpired: false,
  }
}

/**
 * P1-14: para onde vai cada canal, mostrado antes de enviar. Prazos são os da proposta comercial
 * (primeira resposta ou triagem em até um dia útil), sem promessa de solução.
 */
const CANAL_FAMILIA: Record<TicketPurpose, string> = {
  support: 'Atendimento',
  privacy: 'Privacidade',
  financial: 'Financeiro',
  safety: 'Segurança',
}
const PURPOSE_HINT: Record<TicketPurpose, string> = {
  support: 'Vai para a equipe de atendimento do Sistema Zero.',
  financial:
    'Cobrança, pagamento ou cancelamento. Vai para o atendimento financeiro do Sistema Zero, nunca para escola ou professor.',
  privacy:
    'Acesso, correção, cópia ou exclusão de dados. Só a equipe autorizada lê. O atendimento é feito por pessoas. Respondemos em até um dia útil com o próximo passo.',
  safety:
    'Denúncia de conteúdo, contato ou abuso. Canal protegido: só a equipe autorizada lê, nunca a pessoa citada. Triagem em até um dia útil.',
}

/**
 * Central de conversa do cliente. A identidade continua no BFF e no Helpdesk;
 * este componente recebe apenas o snapshot serializável do primeiro render e
 * conversa exclusivamente com os endpoints same-origin do app.
 */
export function CustomerHelpdeskPortal({
  initialPage = EMPTY_PAGE,
  initialLoadFailed = false,
  parentAreaHref,
  headingLevel = 'h1',
  initialPurpose = 'support',
  initialQueue,
  initialTicketId,
  onTicketCreated,
  onClose,
}: {
  initialPage?: CustomerTicketPage
  initialLoadFailed?: boolean
  /** Presente apenas no Kids, caso o portão parental expire enquanto a página está aberta. */
  parentAreaHref?: string
  /** `h2` quando a página já tem o próprio título (a Ajuda adulta): um `h1` só por página. */
  headingLevel?: 'h1' | 'h2'
  /** P1-14: canal já escolhido por um atalho (ex.: "Denúncia ou segurança" na Ajuda dos pais). */
  initialPurpose?: TicketPurpose
  /**
   * Lote 6 (Família, 16/12/2026): fila escolhida num cartão "Falar com a equipe". Abre o
   * formulário com Canal e Categoria já marcados (`customerTicketQueueTarget`); vence o
   * `initialPurpose`. Ausente (o Kids), nada muda.
   */
  initialQueue?: CustomerTicketQueue
  /**
   * Lote 6 (Família): o chamado clicado na tabela "Seus chamados" da Ajuda já abre a conversa
   * dele. Ausente (o Kids), nada muda.
   */
  initialTicketId?: string
  /**
   * Lote 6 (Família): a Ajuda tem a própria lista de chamados; "Voltar" e "Cancelar" devolvem a
   * ela em vez de abrir a lista do portal. Ausente (o Kids), nada muda.
   */
  onClose?: () => void
  /** Permite à Ajuda atualizar o endereço sem remontar a conversa. */
  onTicketCreated?: (id: string) => void
}) {
  const Heading = headingLevel
  const queueTarget = initialQueue ? customerTicketQueueTarget(initialQueue) : null
  const [page, setPage] = useState(initialPage)
  const [mode, setMode] = useState<'list' | 'new' | 'detail'>(
    onClose && !initialTicketId && (queueTarget || initialPurpose !== 'support') ? 'new' : 'list',
  )
  const [detail, setDetail] = useState<CustomerTicketDetail | null>(null)
  const [loadingList, setLoadingList] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(
    initialLoadFailed ? 'Não foi possível carregar seus chamados.' : null,
  )
  const [gateExpired, setGateExpired] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState<CustomerTicketCategory | ''>(
    queueTarget?.purpose === 'support' ? (queueTarget.category ?? '') : '',
  )
  const [purpose, setPurpose] = useState<TicketPurpose>(queueTarget?.purpose ?? initialPurpose)
  // Atalho de canal (ou de fila) abre direto o formulário do chamado novo; o chamado escolhido
  // fora do portal (`initialTicketId`) abre a conversa dele.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só na montagem.
  useEffect(() => {
    if (initialTicketId) void openTicket(initialTicketId)
    else if (queueTarget || initialPurpose !== 'support') setMode('new')
  }, [])
  const [firstMessage, setFirstMessage] = useState('')
  const [reply, setReply] = useState('')
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const commands = useRef(new Map<string, { payload: string; key: string }>())
  const detailRef = useRef(detail)
  detailRef.current = detail
  const [loadingOlder, setLoadingOlder] = useState(false)
  function commandKey(scope: string, payload: unknown) {
    const encoded = JSON.stringify(payload),
      previous = commands.current.get(scope)
    if (previous?.payload === encoded) return previous.key
    const key = crypto.randomUUID()
    commands.current.set(scope, { payload: encoded, key })
    return key
  }
  useEffect(() => {
    if (mode !== 'detail' || !detail?.ticket.id) return
    const id = detail.ticket.id,
      controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>,
      stopped = false,
      failures = 0
    async function poll() {
      let delay = detailRef.current?.ticket.handlingMode === 'assistant' ? 3000 : 15000
      if (!document.hidden)
        try {
          const cursor = detailRef.current?.latestCursor ?? null
          const next = await apiGet<CustomerTicketDetail>(
            `/api/helpdesk/portal/tickets/${id}/messages?limit=50${cursor ? `&after=${encodeURIComponent(cursor)}` : ''}`,
            undefined,
            { signal: controller.signal },
          )
          if (stopped) return
          setDetail((current) => mergeConversationPage(current, next, cursor))
          failures = 0
          if (next.hasMore) delay = 200
        } catch (reason) {
          if (stopped) return
          const failure = reason as Partial<ApiError>
          if (failure.status === 401 || failure.status === 403) {
            const nextError = messageError(reason)
            setError(nextError.text)
            setGateExpired(nextError.parentGateExpired)
            return
          }
          failures++
          delay = Math.max(failure.retryAfterMs ?? 0, Math.min(60000, 3000 * 2 ** failures))
        }
      if (!stopped) timer = setTimeout(poll, delay)
    }
    timer = setTimeout(poll, 1000)
    return () => {
      stopped = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [mode, detail?.ticket.id])

  async function loadOlder() {
    if (!detail?.olderCursor || loadingOlder) return
    setLoadingOlder(true)
    try {
      const next = await apiGet<CustomerTicketDetail>(
        `/api/helpdesk/portal/tickets/${detail.ticket.id}/messages?before=${encodeURIComponent(detail.olderCursor)}&limit=50`,
      )
      setDetail((current) =>
        current?.ticket.id === next.ticket.id
          ? {
              ...current,
              messages: [
                ...new Map([...next.messages, ...current.messages].map((m) => [m.id, m])).values(),
              ],
              hasOlder: next.hasOlder,
              olderCursor: next.olderCursor,
            }
          : current,
      )
    } catch (reason) {
      registerError(reason)
    } finally {
      setLoadingOlder(false)
    }
  }
  async function customerAction(action: 'handoff' | 'resolve') {
    if (!detail || saving) return
    const id = detail.ticket.id
    setSaving(true)
    clearFeedback()
    try {
      const result = await apiSend<{ ticket: CustomerTicketView }>(
        `/api/helpdesk/portal/tickets/${id}/${action}`,
        'POST',
        { idempotencyKey: commandKey(`${id}:${action}`, { id, action }) },
      )
      setDetail((current) =>
        current?.ticket.id === id && result.ticket.version >= current.ticket.version
          ? { ...current, ticket: result.ticket }
          : current,
      )
      commands.current.delete(`${id}:${action}`)
      setNotice(
        action === 'resolve'
          ? 'Obrigado por confirmar. Se precisar, envie outra mensagem.'
          : 'A equipe recebeu seu pedido e continuará por aqui.',
      )
    } catch (reason) {
      registerError(reason)
    } finally {
      setSaving(false)
    }
  }

  // A ação de abrir o formulário é deliberada; só movemos foco em desktop com
  // ponteiro preciso para não abrir teclado virtual nem deslocar telas pequenas.
  useEffect(() => {
    if (mode !== 'new' || !window.matchMedia('(min-width: 768px) and (pointer: fine)').matches) {
      return
    }
    const frame = requestAnimationFrame(() => {
      document.getElementById('support-subject')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [mode])

  const sortedMessages = useMemo(
    () =>
      [...(detail?.messages ?? [])].sort(
        (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
      ),
    [detail?.messages],
  )

  function clearFeedback() {
    setError(null)
    setGateExpired(false)
    setNotice(null)
  }

  function registerError(reason: unknown) {
    const next = messageError(reason)
    setError(next.text)
    setGateExpired(next.parentGateExpired)
  }

  async function reloadList() {
    setLoadingList(true)
    clearFeedback()
    try {
      const next = await apiGet<CustomerTicketPage>(
        `/api/helpdesk/portal/tickets?limit=${PORTAL_PAGE_SIZE}`,
      )
      setPage(next)
    } catch (reason) {
      registerError(reason)
    } finally {
      setLoadingList(false)
    }
  }

  async function loadMore() {
    if (loadingMore || !page.hasMore || !page.nextCursor) return
    setLoadingMore(true)
    clearFeedback()
    try {
      const next = await apiGet<CustomerTicketPage>(
        `/api/helpdesk/portal/tickets?limit=${PORTAL_PAGE_SIZE}&cursor=${encodeURIComponent(page.nextCursor)}`,
      )
      setPage((current) => mergeCustomerTicketPages(current, next))
    } catch (reason) {
      registerError(reason)
    } finally {
      setLoadingMore(false)
    }
  }

  /**
   * `keepDraft`: o "Atualizar" do detalhe recarrega a conversa (a resposta da
   * equipe chega por aqui também) sem apagar o que o cliente digitava.
   */
  async function openTicket(id: string, options: { keepDraft?: boolean } = {}) {
    setLoadingDetail(true)
    clearFeedback()
    try {
      const cursor = detailRef.current?.ticket.id === id ? detailRef.current.latestCursor : null
      const next = await apiGet<CustomerTicketDetail>(
        cursor
          ? `/api/helpdesk/portal/tickets/${id}/messages?limit=50&after=${encodeURIComponent(cursor)}`
          : `/api/helpdesk/portal/tickets/${id}`,
      )
      setDetail((current) =>
        current?.ticket.id === id ? mergeConversationPage(current, next, cursor) : next,
      )
      if (!options.keepDraft) setReply('')
      setMode('detail')
    } catch (reason) {
      registerError(reason)
    } finally {
      setLoadingDetail(false)
    }
  }

  function showList() {
    if (onClose) {
      if (saving) return
      if (
        (mode === 'new' ? subject.trim() || firstMessage.trim() : reply.trim()) &&
        !window.confirm('Descartar o texto que você ainda não enviou?')
      )
        return
      onClose()
      return
    }
    setMode('list')
    setDetail(null)
    clearFeedback()
  }

  function showNewTicket() {
    setMode('new')
    setFormErrors({})
    clearFeedback()
  }

  async function createTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (subject.trim().length < 3)
      nextErrors.subject = 'Escreva um assunto com pelo menos 3 caracteres.'
    if (!firstMessage.trim()) nextErrors.body = 'Conte para a equipe como podemos ajudar.'
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors)
      return
    }

    setSaving(true)
    clearFeedback()
    try {
      const created = await apiSend<{
        ticket: CustomerTicketView
        message: CustomerTicketMessageView
      }>('/api/helpdesk/portal/tickets', 'POST', {
        idempotencyKey: commandKey('create', {
          subject: subject.trim(),
          body: firstMessage.trim(),
          category,
          purpose,
        }),
        subject: subject.trim(),
        body: firstMessage.trim(),
        ...(category && purpose === 'support' ? { category } : {}),
        ...(purpose === 'support' ? {} : { purpose }),
      })
      setPage((current) => ({
        ...current,
        items: [
          created.ticket,
          ...current.items.filter((ticket) => ticket.id !== created.ticket.id),
        ],
        total: current.total + 1,
      }))
      setDetail({
        ticket: created.ticket,
        messages: [created.message],
        hasOlder: false,
        hasMore: false,
        olderCursor: null,
        latestCursor: null,
      })
      commands.current.delete('create')
      setSubject('')
      setCategory('')
      setFirstMessage('')
      setMode('detail')
      setNotice(
        onClose
          ? 'Chamado enviado. Para voltar a esta conversa, abra Ajuda e escolha Seus chamados.'
          : 'Chamado enviado. Acompanhe a resposta nesta conversa.',
      )
      onTicketCreated?.(created.ticket.id)
    } catch (reason) {
      registerError(reason)
    } finally {
      setSaving(false)
    }
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    if (!reply.trim()) {
      setFormErrors({ reply: 'Escreva uma mensagem antes de enviar.' })
      return
    }

    setSaving(true)
    setFormErrors({})
    clearFeedback()
    try {
      const created = await apiSend<{
        ticket: CustomerTicketView
        message: CustomerTicketMessageView
      }>(`/api/helpdesk/portal/tickets/${detail.ticket.id}/messages`, 'POST', {
        idempotencyKey: commandKey(`reply:${detail.ticket.id}`, reply.trim()),
        body: reply.trim(),
      })
      setDetail((current) =>
        current?.ticket.id === created.ticket.id
          ? {
              ...current,
              ticket:
                created.ticket.version >= current.ticket.version ? created.ticket : current.ticket,
              messages: current.messages.some((message) => message.id === created.message.id)
                ? current.messages
                : [...current.messages, created.message],
            }
          : current,
      )
      setPage((current) => ({
        ...current,
        items: [
          created.ticket,
          ...current.items.filter((ticket) => ticket.id !== created.ticket.id),
        ],
      }))
      commands.current.delete(`reply:${detail.ticket.id}`)
      setReply('')
      setNotice('Mensagem enviada.')
    } catch (reason) {
      registerError(reason)
    } finally {
      setSaving(false)
    }
  }

  const feedback = error ? (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <p>{error}</p>
      {gateExpired && parentAreaHref ? (
        <a
          href={parentAreaHref}
          className="mt-1 inline-block font-semibold underline underline-offset-4"
        >
          Voltar para a Área dos Pais
        </a>
      ) : null}
    </div>
  ) : notice ? (
    <p
      role="status"
      className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-foreground"
    >
      {notice}
    </p>
  ) : null

  if (onClose && initialTicketId && mode === 'list') {
    return (
      <section className="space-y-4">
        {feedback}
        {error && !loadingDetail ? (
          <Button variant="outline" onClick={() => void openTicket(initialTicketId)}>
            Tentar de novo
          </Button>
        ) : (
          <p role="status">Abrindo chamado…</p>
        )}
        <Button variant="ghost" onClick={showList}>
          Voltar aos chamados
        </Button>
      </section>
    )
  }

  if (mode === 'new') {
    return (
      <section className="mx-auto max-w-2xl space-y-5" aria-labelledby="support-title">
        <header className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            className={onClose ? 'max-sm:w-auto max-sm:px-1' : undefined}
            onClick={showList}
            disabled={!!onClose && saving}
            aria-label="Voltar aos chamados"
          >
            <ArrowLeft className="size-4" />
            {onClose ? <span className="sm:hidden">Voltar</span> : null}
          </Button>
          <div>
            <Heading id="support-title" className="text-2xl font-bold tracking-tight">
              Abrir chamado
            </Heading>
            <p className="mt-1 text-sm text-muted-foreground">
              {onClose
                ? 'Escolhemos o canal pelo assunto que você selecionou. Confira antes de enviar.'
                : 'Descreva o que aconteceu. Quanto mais contexto você enviar, mais rápido conseguimos ajudar.'}
            </p>
          </div>
        </header>
        {feedback}
        <Card>
          <CardContent className="pt-6">
            <form noValidate onSubmit={createTicket} className="space-y-4">
              <Field label="Assunto" htmlFor="support-subject" error={formErrors.subject}>
                <Input
                  id="support-subject"
                  disabled={!!onClose && saving}
                  value={subject}
                  maxLength={300}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder={
                    !onClose
                      ? 'Ex.: não consigo acessar meu curso'
                      : purpose === 'financial'
                        ? 'Cobrança do mês'
                        : purpose === 'privacy'
                          ? 'Corrigir meus dados'
                          : purpose === 'safety'
                            ? 'Relatar um contato'
                            : category === 'problema_tecnico'
                              ? 'O vídeo não carrega'
                              : 'Não encontro meu curso'
                  }
                />
              </Field>
              <Field label="Canal" htmlFor="support-purpose">
                <Select
                  id="support-purpose"
                  disabled={!!onClose && saving}
                  value={purpose}
                  onChange={(event) => setPurpose(event.target.value as TicketPurpose)}
                  aria-describedby="support-purpose-hint"
                >
                  {TICKET_PURPOSES.map((item) => (
                    <option key={item} value={item}>
                      {onClose
                        ? CANAL_FAMILIA[item]
                        : item === 'support'
                          ? 'Atendimento geral'
                          : TICKET_PURPOSE_LABELS[item]}
                    </option>
                  ))}
                </Select>
              </Field>
              <p id="support-purpose-hint" className="-mt-2 text-sm text-muted-foreground">
                {onClose && purpose === 'financial'
                  ? 'Para pagamentos, reembolsos, renovação ou cancelamento da assinatura.'
                  : PURPOSE_HINT[purpose]}
              </p>
              {purpose === 'support' ? (
                <Field label="Sobre o que você precisa de ajuda?" htmlFor="support-category">
                  <Select
                    id="support-category"
                    disabled={!!onClose && saving}
                    value={category}
                    onChange={(event) => {
                      const escolha = event.target.value as CustomerTicketCategory | ''
                      if (onClose && escolha === 'pagamento_reembolso') {
                        setPurpose('financial')
                        setCategory('')
                      } else setCategory(escolha)
                    }}
                  >
                    <option value="">Escolha uma categoria</option>
                    {CUSTOMER_TICKET_CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {CUSTOMER_TICKET_CATEGORY_LABEL[item]}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              <Field
                label="Como podemos ajudar?"
                htmlFor="support-first-message"
                error={formErrors.body}
              >
                <Textarea
                  id="support-first-message"
                  disabled={!!onClose && saving}
                  value={firstMessage}
                  maxLength={10_000}
                  rows={7}
                  onChange={(event) => setFirstMessage(event.target.value)}
                  placeholder={
                    onClose && purpose !== 'support'
                      ? 'Descreva o que aconteceu e o que você precisa. Não envie senhas nem códigos.'
                      : 'Conte o que você tentou fazer e o que apareceu na tela.'
                  }
                />
              </Field>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" type="button" onClick={showList} disabled={saving}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? <Spinner className="size-4" /> : <Send className="size-4" />}
                  Enviar chamado
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>
    )
  }

  if (mode === 'detail' && detail) {
    const respondeu = sortedMessages.some((m) => m.direction === 'outbound')
    const humano = detail.ticket.assistantState === 'human'
    const acoes =
      detail.ticket.assistantState !== 'resolved' ? (
        <div className="flex flex-wrap gap-2">
          {!onClose || (!humano && !respondeu) ? (
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => void customerAction('handoff')}
            >
              Falar com a equipe
            </Button>
          ) : null}
          {respondeu ? (
            <>
              <Button disabled={saving} onClick={() => void customerAction('resolve')}>
                Resolveu meu problema
              </Button>
              {!onClose || !humano ? (
                <Button
                  variant="ghost"
                  disabled={saving}
                  onClick={() => void customerAction('handoff')}
                >
                  {onClose ? 'Preciso falar com a equipe' : 'Não ajudou'}
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null

    return (
      <section className="mx-auto max-w-2xl space-y-5" aria-labelledby="support-title">
        <header className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            className={onClose ? 'max-sm:w-auto max-sm:px-1' : undefined}
            onClick={showList}
            disabled={!!onClose && saving}
            aria-label="Voltar aos chamados"
          >
            <ArrowLeft className="size-4" />
            {onClose ? <span className="sm:hidden">Voltar</span> : null}
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Heading id="support-title" className="truncate text-2xl font-bold tracking-tight">
                {detail.ticket.subject}
              </Heading>
              <CustomerTicketStatusBadge status={detail.ticket.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {onClose && detail.ticket.purpose !== 'support'
                ? TICKET_PURPOSE_LABELS[detail.ticket.purpose]
                : detail.ticket.category
                  ? CUSTOMER_TICKET_CATEGORY_LABEL[detail.ticket.category]
                  : 'Atendimento'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void openTicket(detail.ticket.id, { keepDraft: true })}
            disabled={loadingDetail}
            aria-label="Atualizar a conversa"
          >
            {loadingDetail ? <Spinner className="size-4" /> : <RefreshCw className="size-4" />}
            Atualizar
          </Button>
        </header>
        {feedback}
        <p role="status" className="text-sm text-muted-foreground">
          {detail.ticket.assistantState === 'thinking'
            ? 'O assistente está consultando a base de conhecimento.'
            : detail.ticket.assistantState === 'waiting_customer'
              ? 'O assistente respondeu. A resposta ajudou?'
              : (detail.ticket.handoffMessage ??
                (onClose && detail.ticket.status === 'waiting'
                  ? 'Leia a última mensagem e responda abaixo.'
                  : detail.ticket.assistantState === 'resolved'
                    ? 'Chamado resolvido.'
                    : 'Atendimento com a equipe.'))}
        </p>
        {onClose ? null : acoes}
        {detail.hasOlder ? (
          <Button variant="outline" disabled={loadingOlder} onClick={() => void loadOlder()}>
            Carregar mensagens anteriores
          </Button>
        ) : null}
        <div className="space-y-3">
          {sortedMessages.map((message) => (
            <CustomerConversationMessage key={message.id} message={message} />
          ))}
        </div>
        {onClose ? acoes : null}
        <Card>
          <CardHeader>
            <CardTitle>Enviar uma mensagem</CardTitle>
            <CardDescription>
              {onClose
                ? 'Continue por aqui para manter o histórico do atendimento.'
                : 'Se a equipe estava aguardando você, esta resposta reabre o chamado automaticamente.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={sendReply} className="space-y-3">
              <Field label="Sua mensagem" htmlFor="support-reply" error={formErrors.reply}>
                <Textarea
                  id="support-reply"
                  disabled={!!onClose && saving}
                  value={reply}
                  rows={5}
                  maxLength={10_000}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Escreva sua resposta para a equipe."
                />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? <Spinner className="size-4" /> : <Send className="size-4" />}
                  Enviar mensagem
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5" aria-labelledby="support-title">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Heading
            id="support-title"
            className="flex items-center gap-2 text-2xl font-bold tracking-tight"
          >
            <CircleHelp className="size-6 text-primary" /> Atendimento
          </Heading>
          <p className="mt-1 text-sm text-muted-foreground">
            Acompanhe seus chamados e fale diretamente com a equipe da Sistema Zero.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reloadList()}
            disabled={loadingList}
          >
            {loadingList ? <Spinner className="size-4" /> : <RefreshCw className="size-4" />}
            Atualizar
          </Button>
          <Button size="sm" onClick={showNewTicket}>
            <Plus className="size-4" /> Abrir chamado
          </Button>
        </div>
      </header>
      {feedback}
      <CustomerTicketList
        page={page}
        loadingDetail={loadingDetail}
        loadingMore={loadingMore}
        onOpen={(ticketId) => void openTicket(ticketId)}
        onLoadMore={() => void loadMore()}
        onOpenNew={showNewTicket}
      />
    </section>
  )
}
