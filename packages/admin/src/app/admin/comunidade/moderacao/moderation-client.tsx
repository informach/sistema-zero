'use client'

import type { WallRemovedBy } from '@sistemazero/core/institutions'
import { AttachmentList } from '@sistemazero/member-shell/components/attachment-list'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Pagination } from '@sistemazero/ui/pagination'
import { Select } from '@sistemazero/ui/select'
import { Skeleton } from '@sistemazero/ui/skeleton'
import { Tabs } from '@sistemazero/ui/tabs'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { usePlatform } from '@/components/admin/platform-provider'
import { refreshProfessorCounts } from '@/components/admin/professor-counts-store'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { ComunidadeTabs } from '@/components/admin/section-tabs'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { readLegacyReports } from '@/lib/hub-legacy-reports'
import { canHideReportedContent } from '@/lib/hub-moderation'
import type {
  HubAppealView,
  HubContentStatus,
  HubModerationExcerptView,
  HubModerationIdentity,
  HubMuteBanView,
  HubPendingItemView,
  HubReportedContentView,
  HubReportView,
  HubSpaceView,
} from '@/lib/hub-types'
import {
  createForegroundPriority,
  createScopeAuthority,
  runLatestForeground,
} from '@/lib/latest-wins'
import { platformTransition } from '@/lib/platform-transition'
import { canWriteRole, type Paginated } from '@/lib/types'
import { ReasonField } from './reason-field'

const PAGE = 20

type ModerationTab = 'aprovar' | 'denuncias' | 'recursos' | 'silenciados'

/** `?aba=` (o link da Home): a aba que a tela abre. */
export function moderationTabFrom(value: string | null): ModerationTab {
  return value === 'denuncias' || value === 'recursos' || value === 'silenciados'
    ? value
    : 'aprovar'
}

/**
 * Quem tirou do ar, no pedido de revisão (Famílias e Escolas, lote 17, seção 5.3). Valor que não
 * está aqui (hub antigo sem o campo, ou vocabulário novo) não mostra a linha: melhor não dizer do
 * que dizer errado.
 */
const REMOVED_BY_LABEL: Readonly<Record<WallRemovedBy, string>> = {
  equipe: 'a equipe',
  escola: 'a escola',
  clinica: 'a clínica',
  parceira: 'o projeto',
}

export function removedByLabel(by: unknown): string | null {
  return typeof by === 'string' && Object.hasOwn(REMOVED_BY_LABEL, by)
    ? REMOVED_BY_LABEL[by as WallRemovedBy]
    : null
}

const CONTENT_STATUS_LABEL: Record<HubContentStatus, string> = {
  pending: 'Esperando aprovação',
  visible: 'Publicado',
  hidden: 'Escondido',
  deleted: 'Apagado',
  rejected: 'Não publicado',
}

function preview(text: string, max = 240): string {
  const t = text.trim().replace(/\s+/g, ' ')
  return t.length > max ? `${t.slice(0, max)}…` : t
}

/** O nome que a equipe lê: a criança no Kids, o titular no Adultos. */
function personName(
  kind: 'adult_account' | 'learner_profile' | 'unknown',
  identity: HubModerationIdentity | undefined,
  displayName: string | null,
): string | null {
  const childName = identity?.childName ?? displayName
  return (
    (kind === 'learner_profile'
      ? childName
      : kind === 'adult_account'
        ? (identity?.accountName ?? displayName)
        : displayName) || null
  )
}

function authorOf(content: HubPendingItemView): string {
  return (
    personName(content.authorKind, content.authorIdentity, content.authorDisplayName) ??
    'quem escreveu'
  )
}

function reporterOf(report: HubReportView): string {
  return (
    personName(report.reporterKind, report.reporterIdentity, report.reporterDisplayName) ??
    'quem denunciou'
  )
}

/** "o tópico “Meu jogo”" / "o comentário": o que a confirmação nomeia. */
function contentPhrase(content: { type: 'thread' | 'comment'; title: string | null }): string {
  const kind = content.type === 'thread' ? 'o tópico' : 'o comentário'
  return content.title ? `${kind} “${content.title}”` : kind
}

function PersonDetails({
  kind,
  identity,
  displayName,
  userId,
  who = 'author',
}: {
  kind: 'adult_account' | 'learner_profile' | 'unknown'
  identity?: HubModerationIdentity
  displayName: string | null
  userId: string
  who?: 'author' | 'reporter'
}) {
  const primaryName = personName(kind, identity, displayName),
    label =
      who === 'reporter'
        ? 'Quem denunciou'
        : kind === 'learner_profile'
          ? 'Criança'
          : 'Quem escreveu'
  return (
    <div className="space-y-0.5 text-sm text-muted-foreground">
      <p>
        <span className="font-medium text-foreground">{label}:</span>{' '}
        {primaryName || 'Nome não disponível'}
      </p>
      {kind === 'adult_account' && identity?.accountEmail ? <p>{identity.accountEmail}</p> : null}
      {kind !== 'adult_account' && kind !== 'learner_profile' ? (
        <p>Identidade aguardando conferência.</p>
      ) : null}
      {!primaryName ? (
        <details className="text-xs">
          <summary className="cursor-pointer">Detalhes técnicos</summary>
          <p className="mt-1 font-mono">
            {kind === 'learner_profile'
              ? 'Perfil'
              : kind === 'adult_account'
                ? 'Conta'
                : 'Registro'}{' '}
            (ID): {userId}
          </p>
        </details>
      ) : null}
    </div>
  )
}

function Location({ content }: { content: HubPendingItemView }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{content.context.spaceName}</span>
      <span aria-hidden="true">›</span>
      <span>{content.context.channelName}</span>
    </div>
  )
}

function ContextExcerpt({ label, excerpt }: { label: string; excerpt: HubModerationExcerptView }) {
  return (
    <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <time className="text-xs text-muted-foreground" dateTime={excerpt.createdAt}>
          {formatDate(excerpt.createdAt)}
        </time>
      </div>
      {excerpt.title ? <p className="text-sm font-medium">{excerpt.title}</p> : null}
      <p className="whitespace-pre-wrap text-sm text-muted-foreground">{preview(excerpt.body)}</p>
      <PersonDetails
        kind={excerpt.authorKind}
        identity={excerpt.authorIdentity}
        displayName={excerpt.authorDisplayName}
        userId={excerpt.authorId}
      />
      <AttachmentList attachments={excerpt.attachments} />
    </div>
  )
}

function ContentContext({ content }: { content: HubPendingItemView }) {
  return content.context.thread || content.context.replyTo ? (
    <div className="grid gap-2 lg:grid-cols-2">
      {content.context.thread ? (
        <ContextExcerpt label="Tópico relacionado" excerpt={content.context.thread} />
      ) : null}
      {content.context.replyTo ? (
        <ContextExcerpt label="Em resposta a" excerpt={content.context.replyTo} />
      ) : null}
    </div>
  ) : null
}

function ModeratedContent({ content }: { content: HubPendingItemView | HubReportedContentView }) {
  return (
    <div className="space-y-3">
      <Location content={content} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="muted">{content.type === 'thread' ? 'Tópico' : 'Comentário'}</Badge>
            {'status' in content ? (
              <Badge variant="outline">
                {CONTENT_STATUS_LABEL[content.status] ?? content.status}
              </Badge>
            ) : null}
            {content.title ? <h3 className="font-semibold">{content.title}</h3> : null}
          </div>
          <PersonDetails
            kind={content.authorKind}
            identity={content.authorIdentity}
            displayName={content.authorDisplayName}
            userId={content.authorId}
          />
        </div>
        <time className="text-xs text-muted-foreground" dateTime={content.createdAt}>
          {formatDate(content.createdAt)}
        </time>
      </div>
      <div className="rich-text-content rounded-xl border bg-background px-4 py-3 text-sm">
        {renderUgcMarkdown(content.body)}
      </div>
      <AttachmentList attachments={content.attachments} />
      <ContentContext content={content} />
    </div>
  )
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function ListSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-2" role="status" aria-label={label}>
      <Skeleton className="h-40 w-full rounded-[18px]" />
      <Skeleton className="h-40 w-full rounded-[18px]" />
    </div>
  )
}

/**
 * Moderação (Turma → Moderação): as publicações que esperam aprovação, as denúncias abertas e,
 * com um servidor escolhido, quem está silenciado. Cada ação confirma antes, dizendo de quem é o
 * conteúdo e o que acontece. Quem é da Equipe vê tudo com os botões apagados (o gateway
 * reautoriza cada escrita).
 */
export function ModerationClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const searchParams = useSearchParams()
  const abaParam = searchParams.get('aba')
  const [tab, setTab] = useState<ModerationTab>(() => moderationTabFrom(abaParam))
  // Um link novo com `?aba=` (a Home, com a tela já aberta) troca a aba também.
  useEffect(() => {
    setTab(moderationTabFrom(abaParam))
  }, [abaParam])
  const [spaces, setSpaces] = useState<HubSpaceView[]>([])
  const [spaceId, setSpaceId] = useState('')
  const [pending, setPending] = useState<HubPendingItemView[]>([])
  const [pendingTotal, setPendingTotal] = useState(0)
  const [pendingOffset, setPendingOffset] = useState(0)
  const [reports, setReports] = useState<HubReportView[]>([])
  const [reportsState, setReportsState] = useState<'loading' | 'available' | 'protected_hold'>(
    'loading',
  )
  const [reportsTotal, setReportsTotal] = useState(0)
  const [reportsOffset, setReportsOffset] = useState(0)
  // Pedidos de revisão (lote 7).
  const [appeals, setAppeals] = useState<HubAppealView[]>([])
  const [appealsTotal, setAppealsTotal] = useState(0)
  const [appealsOffset, setAppealsOffset] = useState(0)
  /** O motivo ou a nota escrita na confirmação aberta (o `ReasonField` atualiza). */
  const noteRef = useRef('')
  const platform = usePlatform()
  const [mutesBans, setMutesBans] = useState<HubMuteBanView[]>([])
  const [busy, setBusy] = useState(false)
  /** A primeira leitura (ou a da troca de lente): o vazio só aparece depois dela. */
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const loadAuthority = useRef(createForegroundPriority()).current
  const mutationScope = useRef(createScopeAuthority(platform)).current
  mutationScope.update(platform)
  const { confirm, confirmDialog } = useConfirm()

  // ban/mute form
  const [mbUserId, setMbUserId] = useState('')
  const [mbSubjectKind, setMbSubjectKind] = useState<'adult_account' | 'learner_profile'>(
    'learner_profile',
  )
  const [mbKind, setMbKind] = useState<'mute' | 'ban'>('mute')
  const [mbReason, setMbReason] = useState('')

  useEffect(() => {
    apiGet<Paginated<HubSpaceView>>('/api/hub/admin/spaces?limit=100')
      .then((p) => setSpaces(p.items))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const transition = platformTransition(platform).moderation
    loadAuthority.invalidate()
    setSpaceId(transition.spaceId)
    setPendingOffset(transition.offset)
    setReportsOffset(transition.offset)
    setAppealsOffset(transition.offset)
    setPending([])
    setReports([])
    setReportsState('loading')
    setAppeals([])
    setMutesBans([])
    setStatus('loading')
  }, [platform, loadAuthority])

  const load = useCallback(async () => {
    // URLSearchParams (e não interpolação): sem servidor selecionado a versão
    // antiga gerava `…/pending&limit=100` (sem `?`) → o limit virava parte do
    // PATH e o upstream caía no default 20, truncando a fila (achado do review).
    const pendQs = new URLSearchParams({
      audience: platform,
      limit: String(PAGE),
      offset: String(pendingOffset),
    })
    if (spaceId) pendQs.set('spaceId', spaceId)
    const repQs = new URLSearchParams({
      audience: platform,
      status: 'open',
      limit: String(PAGE),
      offset: String(reportsOffset),
    })
    if (spaceId) repQs.set('spaceId', spaceId)
    const appealQs = new URLSearchParams({
      audience: platform,
      status: 'open',
      limit: String(PAGE),
      offset: String(appealsOffset),
    })
    if (spaceId) appealQs.set('spaceId', spaceId)
    await runLatestForeground(
      loadAuthority,
      () =>
        Promise.all([
          apiGet<Paginated<HubPendingItemView>>(`/api/hub/admin/pending?${pendQs}`),
          readLegacyReports(`/api/hub/admin/reports?${repQs}`),
          // Sem os pedidos, o resto da moderação segue (a aba mostra vazio).
          apiGet<Paginated<HubAppealView>>(`/api/hub/admin/appeals?${appealQs}`).catch(() => ({
            items: [] as HubAppealView[],
            total: 0,
            limit: PAGE,
            offset: 0,
          })),
          spaceId
            ? apiGet<{ items: HubMuteBanView[] }>(
                `/api/hub/admin/mutes-bans?spaceId=${spaceId}`,
              ).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
        ]),
      {
        onSuccess: ([pend, rep, app, mutes]) => {
          setPending(pend.items)
          setPendingTotal(pend.total)
          setReportsState(rep.state)
          setReports(rep.state === 'available' ? rep.page.items : [])
          setReportsTotal(rep.state === 'available' ? rep.page.total : 0)
          setAppeals(app.items)
          setAppealsTotal(app.total)
          setMutesBans(mutes.items)
          setStatus('ready')
        },
        onError: (error) => {
          setStatus((current) => (current === 'ready' ? current : 'error'))
          toast.error((error as ApiError).message ?? 'Não conseguimos carregar a moderação.')
        },
        onSettled: () => {},
      },
    )
  }, [spaceId, platform, pendingOffset, reportsOffset, appealsOffset, loadAuthority])

  useEffect(() => {
    void load()
    return () => loadAuthority.invalidate()
  }, [load, loadAuthority])

  const pendingOperations = useRef(new Map<string, string>())
  async function sendOperation(path: string, method: 'POST', body: Record<string, unknown> = {}) {
    const key = JSON.stringify([platform, path, body]),
      prior = pendingOperations.current.get(key),
      operationId = prior ?? crypto.randomUUID()
    pendingOperations.current.set(key, operationId)
    const result = await apiSend(path, method, { ...body, operationId })
    pendingOperations.current.delete(key)
    return result
  }
  async function run(fn: () => Promise<unknown>, okMsg?: string) {
    const scope = mutationScope.capture()
    setBusy(true)
    try {
      await fn()
      if (okMsg) toast.success(okMsg)
      // A closure de `load` pertence ao render do clique. Se a plataforma
      // mudou enquanto a mutação estava em voo, o effect atual já carregou a
      // audiência correta e esta recarga antiga não pode voltar a publicá-la.
      if (mutationScope.isCurrent(scope)) await load()
      // Aprovar/rejeitar/resolver muda as pendências → badge da sidebar re-busca já.
      refreshProfessorCounts()
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não deu certo. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  const target = (t: HubPendingItemView | HubReportView): 'threads' | 'comments' =>
    ('type' in t ? t.type : t.targetType) === 'thread' ? 'threads' : 'comments'

  function removeUnknown(item: HubPendingItemView) {
    confirm({
      title: 'Remover este conteúdo?',
      message:
        'O conteúdo sai da comunidade; a identidade legada continua pendente de conferência.',
      confirmText: 'Remover conteúdo',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(
          () => sendOperation(`/api/hub/admin/${target(item)}/${item.id}/delete`, 'POST', {}),
          'Conteúdo removido.',
        ),
    })
  }

  function approve(item: HubPendingItemView) {
    confirm({
      title: 'Aprovar e publicar?',
      message: `${capitalize(contentPhrase(item))} de ${authorOf(item)} aparece para a comunidade agora.`,
      confirmText: 'Aprovar e publicar',
      onConfirm: () =>
        run(
          () => sendOperation(`/api/hub/admin/${target(item)}/${item.id}/approve`, 'POST', {}),
          'Publicado.',
        ),
    })
  }

  /** O motivo que o autor lê em Avisos da equipe (lote 7): só vai quando foi escrito. */
  const reasonBody = () => {
    const reason = noteRef.current.trim()
    return reason ? { reason } : undefined
  }
  const reasonField = (
    <ReasonField
      label="Motivo para quem publicou (opcional)"
      hint="Aparece em Avisos da equipe, e a pessoa pode pedir revisão."
      onChange={(value) => {
        noteRef.current = value
      }}
    />
  )

  function reject(item: HubPendingItemView) {
    noteRef.current = ''
    confirm({
      title: 'Não publicar?',
      message: (
        <>
          {capitalize(contentPhrase(item))} de {authorOf(item)} não vai aparecer para a comunidade.
          {reasonField}
        </>
      ),
      confirmText: 'Não publicar',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/${target(item)}/${item.id}/reject`, 'POST', {
              ...reasonBody(),
            }),
          'Não vai ser publicado.',
        ),
    })
  }

  function hide(report: HubReportView & { content: HubReportedContentView }) {
    noteRef.current = ''
    confirm({
      title: 'Esconder o conteúdo?',
      message: (
        <>
          {capitalize(contentPhrase(report.content))} de {authorOf(report.content)} deixa de
          aparecer para a comunidade. A denúncia fecha junto, e quem avisou vê o desfecho.
          {reasonField}
        </>
      ),
      confirmText: 'Esconder o conteúdo',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/${target(report)}/${report.targetId}/hide`, 'POST', {
              ...reasonBody(),
            }),
          'Conteúdo escondido.',
        ),
    })
  }

  function decideAppeal(appeal: HubAppealView, action: 'accept' | 'deny') {
    noteRef.current = ''
    const who = appeal.authorDisplayName ?? 'a pessoa'
    confirm({
      title: action === 'accept' ? 'Voltar a publicação ao ar?' : 'Manter fora do ar?',
      message: (
        <>
          {action === 'accept'
            ? `A publicação de ${who} volta a aparecer para a comunidade.`
            : `A publicação de ${who} continua fora do ar, e o pedido fica decidido.`}
          <ReasonField
            label="Recado para quem pediu (opcional)"
            hint="Aparece em Avisos da equipe."
            onChange={(value) => {
              noteRef.current = value
            }}
          />
        </>
      ),
      confirmText: action === 'accept' ? 'Voltar ao ar' : 'Manter fora do ar',
      confirmVariant: action === 'accept' ? undefined : 'destructive',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/appeals/${appeal.id}/resolve`, 'POST', {
              action,
              ...(noteRef.current.trim() ? { note: noteRef.current.trim() } : {}),
            }),
          action === 'accept' ? 'A publicação voltou ao ar.' : 'O pedido foi decidido.',
        ),
    })
  }

  function resolve(report: HubReportView) {
    confirm({
      title: 'Resolver sem esconder?',
      message: report.content
        ? `A denúncia de ${reporterOf(report)} sai da lista e ${contentPhrase(report.content)} de ${authorOf(report.content)} continua como está.`
        : `A denúncia de ${reporterOf(report)} sai da lista como resolvida.`,
      confirmText: 'Resolver sem esconder',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/reports/${report.id}/resolve`, 'POST', {
              action: 'resolve',
            }),
          'Denúncia resolvida.',
        ),
    })
  }

  function dismiss(report: HubReportView) {
    confirm({
      title: 'Descartar a denúncia?',
      message: `A denúncia de ${reporterOf(report)} é descartada, sem mudar nada no conteúdo.`,
      confirmText: 'Descartar a denúncia',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/reports/${report.id}/resolve`, 'POST', {
              action: 'dismiss',
            }),
          'Denúncia descartada.',
        ),
    })
  }

  const visibleSpaces = spaces.filter((space) => space.audience === platform)
  const spaceName = visibleSpaces.find((space) => space.id === spaceId)?.name ?? 'este espaço'

  function muteBan() {
    if (!spaceId) {
      toast.error('Escolha um espaço primeiro.')
      return
    }
    const userId = mbUserId.trim()
    if (!userId) {
      toast.error('Informe o ID do perfil ou da conta selecionada.')
      return
    }
    const kind = mbKind,
      who = mbSubjectKind === 'learner_profile' ? 'Este perfil' : 'Esta conta'
    confirm({
      title:
        kind === 'mute'
          ? `Silenciar ${mbSubjectKind === 'learner_profile' ? 'este perfil' : 'esta conta'}?`
          : `Afastar ${mbSubjectKind === 'learner_profile' ? 'este perfil' : 'esta conta'}?`,
      message:
        kind === 'mute'
          ? `${who} não pode postar em ${spaceName} até alguém da equipe tirar o silêncio.`
          : `${who} não posta nem reage em ${spaceName} até alguém da equipe tirar o afastamento.`,
      confirmText: kind === 'mute' ? 'Silenciar' : 'Afastar',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(
          async () => {
            await sendOperation(`/api/hub/admin/${kind === 'mute' ? 'mutes' : 'bans'}`, 'POST', {
              subject:
                mbSubjectKind === 'learner_profile'
                  ? { kind: 'learner_profile', profileId: userId }
                  : { kind: 'adult_account', accountId: userId },
              spaceId,
              reason: mbReason.trim() || null,
            })
            setMbUserId('')
            setMbReason('')
          },
          kind === 'mute' ? 'Conta silenciada.' : 'Conta afastada.',
        ),
    })
  }

  function lift(mb: HubMuteBanView) {
    if (!mb.subject) {
      toast.error('Este registro aguarda conferência de identidade.')
      return
    }
    const mute = mb.kind === 'mute',
      who = mb.subject.kind === 'learner_profile' ? 'Este perfil' : 'Esta conta'
    confirm({
      title: mute ? 'Tirar o silêncio?' : 'Tirar o afastamento?',
      message: mute
        ? `${who} volta a poder postar em ${spaceName}.`
        : `${who} volta a postar e reagir em ${spaceName}.`,
      confirmText: mute ? 'Tirar o silêncio' : 'Tirar o afastamento',
      onConfirm: () =>
        run(
          () =>
            sendOperation(`/api/hub/admin/${mute ? 'mutes' : 'bans'}/remove`, 'POST', {
              subject: mb.subject,
              spaceId,
            }),
          mute ? 'Silêncio tirado.' : 'Afastamento tirado.',
        ),
    })
  }

  // Silenciados só existe para quem escreve. A lista vale por espaço: sem um escolhido, a aba
  // pede para escolher primeiro (`?aba=silenciados` chega aqui antes de haver espaço).
  const showSilenced = canWrite
  const activeTab: ModerationTab = tab === 'silenciados' && !showSilenced ? 'aprovar' : tab
  const ready = status === 'ready'
  const tabs = [
    { value: 'aprovar', label: `Para aprovar${ready ? ` (${pendingTotal})` : ''}` },
    {
      value: 'denuncias',
      label: `Denúncias${ready && reportsState === 'available' ? ` (${reportsTotal})` : ''}`,
    },
    { value: 'recursos', label: `Pedidos de revisão${ready ? ` (${appealsTotal})` : ''}` },
    ...(showSilenced ? [{ value: 'silenciados', label: 'Silenciados' }] : []),
  ]
  const off = busy || !canWrite
  const readOnlyHint = canWrite ? undefined : 'Só Admin muda a moderação.'

  return (
    <div className="space-y-6">
      {confirmDialog}
      <AdminHeader
        title="Moderação"
        description="As publicações que esperam aprovação e as denúncias da comunidade. Cada ação pede confirmação antes de valer."
      />
      <ComunidadeTabs />
      {!canWrite ? <ReadOnlyNotice /> : null}

      <Field label="Espaço" htmlFor="mod-space">
        <Select
          id="mod-space"
          value={spaceId}
          onChange={(event) => {
            setSpaceId(event.target.value)
            setPendingOffset(0)
            setReportsOffset(0)
            setAppealsOffset(0)
          }}
        >
          <option value="">Todos os espaços</option>
          {visibleSpaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>

      <Tabs value={activeTab} onChange={(value) => setTab(value as ModerationTab)} items={tabs} />

      {status === 'error' && activeTab !== 'silenciados' ? (
        <div className="rounded-[18px] border border-border bg-card">
          <LoadError what="a moderação" onRetry={() => void load()} />
        </div>
      ) : null}

      {activeTab === 'aprovar' && status !== 'error' ? (
        <section aria-label="Para aprovar" className="space-y-3">
          {status === 'loading' ? (
            <ListSkeleton label="Carregando o que espera aprovação" />
          ) : pending.length === 0 ? (
            <div className="rounded-[18px] border border-border bg-card">
              <EmptyState zappy="celebrating" title="Nada esperando aprovação." />
            </div>
          ) : (
            pending.map((item) => (
              <Card key={item.id} className="space-y-4 rounded-[18px] p-5">
                <ModeratedContent content={item} />
                {item.authorKind !== 'adult_account' && item.authorKind !== 'learner_profile' ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Identidade legada ainda não conferida. A equipe pode remover este conteúdo
                      concreto por segurança.
                    </p>
                    <Button variant="outline" disabled={off} onClick={() => removeUnknown(item)}>
                      Remover conteúdo
                    </Button>
                  </>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="min-h-11 px-4"
                    disabled={
                      off ||
                      (item.authorKind !== 'adult_account' && item.authorKind !== 'learner_profile')
                    }
                    title={
                      item.authorKind !== 'adult_account' && item.authorKind !== 'learner_profile'
                        ? 'Aguarda conferência de identidade.'
                        : readOnlyHint
                    }
                    onClick={() => approve(item)}
                  >
                    Aprovar e publicar
                  </Button>
                  <Button
                    className="min-h-11 px-4"
                    variant="outline"
                    disabled={
                      off ||
                      (item.authorKind !== 'adult_account' && item.authorKind !== 'learner_profile')
                    }
                    title={
                      item.authorKind !== 'adult_account' && item.authorKind !== 'learner_profile'
                        ? 'Aguarda conferência de identidade.'
                        : readOnlyHint
                    }
                    onClick={() => reject(item)}
                  >
                    Não publicar
                  </Button>
                </div>
              </Card>
            ))
          )}
          <Pagination
            total={pendingTotal}
            limit={PAGE}
            offset={pendingOffset}
            onChange={setPendingOffset}
          />
        </section>
      ) : null}

      {activeTab === 'denuncias' && status !== 'error' ? (
        <section aria-label="Denúncias" className="space-y-3">
          {status === 'loading' ? (
            <ListSkeleton label="Carregando as denúncias" />
          ) : reportsState === 'protected_hold' ? (
            <Card className="space-y-2 rounded-[18px] p-5" role="status">
              <p className="font-semibold">Histórico reservado ao canal protegido de segurança</p>
              <p className="text-sm text-muted-foreground">
                Os relatos não ficam na fila comum. O histórico está em qualificação para
                encaminhamento protegido. As publicações para aprovar e os pedidos de revisão
                continuam disponíveis nas outras abas.
              </p>
            </Card>
          ) : reports.length === 0 ? (
            <div className="rounded-[18px] border border-border bg-card">
              <EmptyState zappy="celebrating" title="Nenhuma denúncia aberta." />
            </div>
          ) : (
            reports.map((r) => {
              const audience = r.spaceAudience
              const content = r.content
              return (
                <Card key={r.id} className="space-y-4 rounded-[18px] p-5">
                  <div className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">Denúncia</span>
                        {audience === 'unknown' ? (
                          <Badge variant="outline">Espaço que não existe mais</Badge>
                        ) : null}
                      </div>
                      <time className="text-xs text-muted-foreground" dateTime={r.createdAt}>
                        {formatDate(r.createdAt)}
                      </time>
                    </div>
                    <p className="whitespace-pre-wrap text-sm">
                      <span className="font-medium">Motivo:</span> {r.reason}
                    </p>
                    <PersonDetails
                      kind={r.reporterKind}
                      identity={r.reporterIdentity}
                      displayName={r.reporterDisplayName}
                      userId={r.reporterId}
                      who="reporter"
                    />
                  </div>
                  {content ? (
                    <ModeratedContent content={content} />
                  ) : (
                    <div className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                      O conteúdo denunciado não existe mais. Ainda dá para resolver ou descartar a
                      denúncia.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {canHideReportedContent(content) ? (
                      <Button
                        className="min-h-11 px-4"
                        variant="outline"
                        disabled={off}
                        title={readOnlyHint}
                        onClick={() => hide({ ...r, content })}
                      >
                        Esconder o conteúdo
                      </Button>
                    ) : null}
                    <Button
                      className="min-h-11 px-4"
                      disabled={off}
                      title={readOnlyHint}
                      onClick={() => resolve(r)}
                    >
                      Resolver sem esconder
                    </Button>
                    <Button
                      className="min-h-11 px-4"
                      variant="ghost"
                      disabled={off}
                      title={readOnlyHint}
                      onClick={() => dismiss(r)}
                    >
                      Descartar a denúncia
                    </Button>
                  </div>
                </Card>
              )
            })
          )}
          {reportsState === 'available' ? (
            <Pagination
              total={reportsTotal}
              limit={PAGE}
              offset={reportsOffset}
              onChange={setReportsOffset}
            />
          ) : null}
        </section>
      ) : null}

      {activeTab === 'recursos' && status !== 'error' ? (
        <section aria-label="Pedidos de revisão" className="space-y-3">
          {status === 'loading' ? (
            <ListSkeleton label="Carregando os pedidos de revisão" />
          ) : appeals.length === 0 ? (
            <div className="rounded-[18px] border border-border bg-card">
              <EmptyState zappy="celebrating" title="Nenhum pedido de revisão aberto." />
            </div>
          ) : (
            appeals.map((a) => (
              <Card key={a.id} className="space-y-4 rounded-[18px] p-5">
                <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      Pedido de {a.authorDisplayName ?? 'quem publicou'}
                    </span>
                    <time className="text-xs text-muted-foreground" dateTime={a.createdAt}>
                      {formatDate(a.createdAt)}
                    </time>
                  </div>
                  <p className="whitespace-pre-wrap text-sm">{a.message}</p>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Motivo da remoção:</span>{' '}
                    {a.moderationReason ?? 'sem motivo escrito'}
                  </p>
                  {removedByLabel(a.removedBy) ? (
                    <p className="text-sm text-muted-foreground" data-testid="recurso-quem-tirou">
                      <span className="font-medium text-foreground">Quem tirou do ar:</span>{' '}
                      {removedByLabel(a.removedBy)}
                    </p>
                  ) : null}
                </div>
                {a.content ? (
                  <div className="space-y-1 rounded-xl border p-4 text-sm">
                    <p className="text-xs text-muted-foreground">
                      {a.content.spaceName} · {a.content.channelName} ·{' '}
                      {a.targetType === 'thread' ? 'tópico' : 'comentário'}
                    </p>
                    {a.content.title ? <p className="font-semibold">{a.content.title}</p> : null}
                    <div className="lesson-prose">{renderUgcMarkdown(preview(a.content.body))}</div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                    O conteúdo não existe mais.
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="min-h-11 px-4"
                    disabled={off || !a.content}
                    title={readOnlyHint}
                    onClick={() => decideAppeal(a, 'accept')}
                  >
                    Voltar ao ar
                  </Button>
                  <Button
                    className="min-h-11 px-4"
                    variant="outline"
                    disabled={off}
                    title={readOnlyHint}
                    onClick={() => decideAppeal(a, 'deny')}
                  >
                    Manter fora do ar
                  </Button>
                </div>
              </Card>
            ))
          )}
          <Pagination
            total={appealsTotal}
            limit={PAGE}
            offset={appealsOffset}
            onChange={setAppealsOffset}
          />
        </section>
      ) : null}

      {/* ── Silenciar / afastar (por servidor) ── */}
      {activeTab === 'silenciados' && showSilenced && !spaceId ? (
        <section aria-label="Silenciados" className="rounded-[18px] border border-border bg-card">
          <EmptyState
            zappy="thinking"
            title="Escolha um espaço primeiro."
            description="Quem está silenciado ou afastado vale para um espaço. Escolha o espaço no campo Espaço, aqui em cima."
          />
        </section>
      ) : null}

      {activeTab === 'silenciados' && showSilenced && spaceId ? (
        <section aria-label="Silenciados" className="space-y-3">
          <Card className="space-y-3 rounded-[18px] p-5">
            <Field label="Tipo de identidade" htmlFor="mb-subject-kind">
              <Select
                id="mb-subject-kind"
                value={mbSubjectKind}
                onChange={(event) =>
                  setMbSubjectKind(
                    event.target.value === 'adult_account' ? 'adult_account' : 'learner_profile',
                  )
                }
              >
                <option value="learner_profile">Perfil da criança</option>
                <option value="adult_account">Conta adulta</option>
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <Field
                label="Sujeito (ID)"
                htmlFor="mb-user"
                hint="Escolha o tipo exato e copie o ID da ficha correspondente. O servidor confere a identidade atual."
              >
                <Input
                  id="mb-user"
                  value={mbUserId}
                  onChange={(e) => setMbUserId(e.target.value)}
                />
              </Field>
              <Field label="O que fazer" htmlFor="mb-kind">
                <Select
                  id="mb-kind"
                  value={mbKind}
                  onChange={(e) => setMbKind(e.target.value as 'mute' | 'ban')}
                >
                  <option value="mute">Silenciar: não pode postar</option>
                  <option value="ban">Afastar: não posta nem reage</option>
                </Select>
              </Field>
              <div className="flex items-end">
                <Button className="min-h-11 px-4" onClick={muteBan} disabled={busy}>
                  Aplicar
                </Button>
              </div>
            </div>
            <Field label="Motivo, se quiser" htmlFor="mb-reason" hint="Fica só para a equipe.">
              <Input
                id="mb-reason"
                value={mbReason}
                onChange={(e) => setMbReason(e.target.value)}
              />
            </Field>
          </Card>

          {mutesBans.length === 0 ? (
            <div className="rounded-[18px] border border-border bg-card">
              <EmptyState title="Ninguém silenciado neste espaço." />
            </div>
          ) : (
            mutesBans.map((mb) => (
              <Card
                key={mb.id}
                className="flex items-center justify-between gap-3 rounded-[18px] p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="muted">{mb.kind === 'ban' ? 'Afastado' : 'Silenciado'}</Badge>
                    <span className="text-sm text-muted-foreground">
                      Desde {formatDate(mb.createdAt)}
                    </span>
                  </div>
                  {mb.reason ? (
                    <p className="truncate text-sm text-muted-foreground">{mb.reason}</p>
                  ) : null}
                  <details className="text-xs text-muted-foreground">
                    <summary className="cursor-pointer">Detalhes técnicos</summary>
                    <p className="mt-1 break-all font-mono">
                      {mb.subject?.kind === 'learner_profile'
                        ? 'Perfil (ID)'
                        : mb.subject?.kind === 'adult_account'
                          ? 'Conta (ID)'
                          : 'Identidade pendente'}
                      : {mb.userId}
                    </p>
                  </details>
                </div>
                <Button
                  className="min-h-11 px-4"
                  variant="outline"
                  disabled={busy || !mb.subject}
                  title={!mb.subject ? 'Aguarda conferência de identidade.' : undefined}
                  onClick={() => lift(mb)}
                >
                  {mb.kind === 'mute' ? 'Tirar o silêncio' : 'Tirar o afastamento'}
                </Button>
              </Card>
            ))
          )}
        </section>
      ) : null}
    </div>
  )
}
