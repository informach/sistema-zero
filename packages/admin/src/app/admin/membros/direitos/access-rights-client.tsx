'use client'

import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { useCommunityRequests } from '@/components/admin/community-page'
import { LoadError } from '@/components/admin/empty-state'
import { TransicaoTabs } from '@/components/admin/section-tabs'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { kidsMuralGrant } from '@/lib/kids-mural-grant'
import { COMMUNITY_NAMES } from '@/lib/platform'

type Resource = Record<string, unknown> & { kind: string }
type ProfileState = {
  profileId: string
  sources: {
    kind: string
    id: string
    version: number
    state: string
    updatedAt: string
    ending: { cause: string; endedAt: string } | null
    manual: {
      reason: string
      createdAt: string
      revokedAt: string | null
      revokeReason: string | null
    } | null
  }[]
  grants: {
    id: string
    source: { kind: string; id: string }
    resource: Resource
    actions: string[]
    startsAt: string
    endsAt: string | null
    status: string
  }[]
  allocations: {
    id: string
    source: { kind: string }
    state: string
    startsAt: string
    endsAt: string | null
  }[]
  works: {
    id: string
    work: Resource
    startedAt: string
    continuity: { cause: string; coveredUntil: string; issuedGrantIds: string[] }[]
  }[]
  decisions: {
    id: string
    resource: Resource
    action: string
    decision: { status: string; reason?: string }
    decidedAt: string
  }[]
}
type Shadow = {
  counts: { surface: string; outcome: string; total: number }[]
  samples: {
    surface: string
    resource: Resource
    legacyAllowed: boolean
    outcome: string
    observedAt: string
  }[]
}
type Inventory = {
  generatedAt: string
  totals: Record<string, { rights: number; groups: number }>
  groups: {
    accessType: string
    courseRef: string | null
    rights: number
    accounts: number
    class: string
  }[]
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const RESOURCES: { label: string; resource: Resource; actions: string[] }[] = [
  {
    label: 'Arquipélago Vagalume',
    resource: { kind: 'arquipelago', worldRef: 'vagalume' },
    actions: ['start', 'continue', 'execute', 'read'],
  },
  {
    label: 'Cursos das trilhas (Kids)',
    resource: { kind: 'journey', audience: 'kids' },
    actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
  },
  ...(['studio', 'pinta', 'molda', 'pensa'] as const).map((tool) => ({
    label: `${{ studio: 'Estúdio', pinta: 'Pinta', molda: 'Molda', pensa: 'Pensa' }[tool]} livre`,
    resource: { kind: 'free_tool', tool },
    actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
  })),
]
const SOURCE_KIND: Record<string, string> = {
  purchase: 'Compra',
  scholarship: 'Bolsa',
  manual: 'Concessão da equipe',
  legacy: 'Direito antigo',
  work_continuity: 'Continuidade',
  institution_contract: 'Contrato da instituição',
  institution_link: 'Vínculo institucional',
}
const OUTCOME: Record<string, string> = {
  agree_allowed: 'Os dois liberam',
  agree_denied: 'Os dois negam',
  legacy_only: 'Só a regra antiga libera',
  license_only: 'Só a licença nova libera',
  license_unavailable: 'Licença indisponível',
}
const CLASS: Record<string, string> = {
  kids_journey: 'Cursos Kids (acesso da antiga Jornada)',
  kids_course: 'Curso Kids',
  kids_free_tool: 'Ferramenta livre Kids',
  adult_scope: 'Adulto (fora da fase 1)',
  institution_origin: 'Origem institucional (fase 2)',
  visitor_neutral: 'Visita ao Mural (neutra)',
  community_space: 'Espaço de comunidade',
  not_access: 'Não é direito de acesso',
  needs_review: 'Precisa de revisão',
}
const DECISION: Record<string, string> = {
  allowed: 'Liberado',
  denied: 'Negado',
  temporarily_unavailable: 'Indisponível',
}

function resourceLabel(resource: Resource) {
  const known = RESOURCES.find((item) => JSON.stringify(item.resource) === JSON.stringify(resource))
  if (known) return known.label
  if (resource.kind === 'profile_native') return resource.feature === 'avatar' ? 'Avatar' : 'Quarto'
  if (resource.kind === 'created_work') return `Criação no ${String(resource.tool)}`
  if (resource.kind === 'activity_library') return 'Biblioteca de atividades'
  if (resource.kind === 'community') return 'Espaço de comunidade'
  return resource.kind
}
const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(new Date(value))
    : 'sem fim'
function message(error: unknown, fallback: string) {
  return error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message
    ? error.message
    : fallback
}

/**
 * Direitos de acesso (P1-03): o que cobre cada perfil, por fonte positiva. A equipe consulta; só a
 * administração concede acesso manual (homologação e suporte, sempre com prazo e motivo) e revoga.
 */
/**
 * Direitos de um perfil, com a leitura, a concessão e a revogação (P1-03). A ficha da família
 * (melhoria do admin) é o único lugar que concede e revoga: ela usa este componente com
 * `canWrite`. A tela de Direitos, em Transição, mostra o mesmo estado só para consulta.
 */
export function ProfileRights({
  profileId,
  canWrite,
  allowMural = false,
}: {
  profileId: string
  canWrite: boolean
  allowMural?: boolean
}) {
  const { get, send } = useCommunityRequests('kids')
  const [state, setState] = useState<ProfileState | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [dialog, setDialog] = useState<
    { kind: 'grant' } | { kind: 'revoke'; sourceId: string } | null
  >(null)
  // Só a resposta do último pedido entra na tela.
  const latest = useRef(0)
  // As operações sobrevivem ao fechar o diálogo: reabrir e repetir não cria segunda concessão.
  const operations = useRef(new Map<string, string>())
  const load = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    setFailed(null)
    try {
      const next = await get<ProfileState>(`/api/access-rights/profiles/${profileId}`)
      if (request === latest.current) setState(next)
    } catch (error) {
      if (request === latest.current && !isCanceledCommunityRequest(error))
        setFailed(message(error, 'Não foi possível ler os direitos deste perfil.'))
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [get, profileId])
  useEffect(() => {
    void load()
  }, [load])
  return (
    <div className="space-y-4">
      {failed ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          {failed}
        </p>
      ) : null}
      {state ? (
        <ProfileView
          key={state.profileId}
          state={state}
          loading={loading}
          canWrite={canWrite}
          onGrant={() => setDialog({ kind: 'grant' })}
          onRevoke={(sourceId) => setDialog({ kind: 'revoke', sourceId })}
          onReload={() => void load()}
          send={send}
        />
      ) : loading ? (
        <Spinner />
      ) : null}
      {dialog && state ? (
        <ManualDialog
          allowMural={allowMural}
          get={get}
          dialog={dialog}
          profileId={state.profileId}
          operations={operations.current}
          send={send}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null)
            void load()
          }}
        />
      ) : null}
    </div>
  )
}

/**
 * Transição › Direitos: consulta do estado de um perfil, a sombra e o inventário dos direitos
 * antigos. Conceder e revogar acesso mudaram para a ficha da família (melhoria do admin).
 */
export function AccessRightsClient(_props: { canWrite: boolean }) {
  const formId = useId()
  const [profileId, setProfileId] = useState('')
  const [selected, setSelected] = useState<{ id: string; round: number } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const id = profileId.trim().toLowerCase()
    if (!UUID.test(id)) {
      setFailed('Informe o identificador do perfil (UUID).')
      return
    }
    setFailed(null)
    // Consultar de novo o mesmo perfil recarrega (a rodada muda a chave do componente).
    setSelected((current) => ({ id, round: (current?.round ?? 0) + 1 }))
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Direitos de acesso"
        description="O que cada perfil pode usar, por fonte: compra, bolsa, concessão da equipe ou continuidade."
        community={COMMUNITY_NAMES.kids}
      />
      <TransicaoTabs />
      <p className="rounded-2xl bg-muted/60 px-4 py-3 text-[15px]">
        Para conceder ou revogar acesso, abra a ficha da família em{' '}
        <a href="/admin/familias" className="font-bold text-primary">
          Famílias
        </a>
        . Aqui fica a consulta, a sombra e o inventário dos direitos antigos.
      </p>
      <Card className="space-y-4 p-5 md:p-6">
        <form id={formId} onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <label
            htmlFor={`${formId}-profile`}
            className="block min-w-0 flex-1 space-y-2 text-sm font-medium"
          >
            Perfil da criança
            <Input
              id={`${formId}-profile`}
              value={profileId}
              onChange={(event) => setProfileId(event.target.value)}
              placeholder="00000000-0000-4000-8000-000000000000"
              autoComplete="off"
              className="font-mono"
            />
          </label>
          <Button type="submit">Consultar perfil</Button>
        </form>
        <p className="text-sm text-muted-foreground">
          Avatar e quarto são do perfil admitido e não aparecem aqui: não dependem de compra.
        </p>
        {failed ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            {failed}
          </p>
        ) : null}
        {selected ? (
          <ProfileRights
            key={`${selected.id}:${selected.round}`}
            profileId={selected.id}
            canWrite={false}
          />
        ) : null}
      </Card>
      <ShadowCard />
      <InventoryCard />
    </div>
  )
}

type Send = ReturnType<typeof useCommunityRequests>['send']

function ProfileView({
  state,
  loading,
  canWrite,
  onGrant,
  onRevoke,
  onReload,
  send,
}: {
  state: ProfileState
  loading: boolean
  canWrite: boolean
  onGrant: () => void
  onRevoke: (sourceId: string) => void
  onReload: () => void
  send: Send
}) {
  const active = state.grants.filter((grant) => grant.status === 'active')
  return (
    <div className="space-y-5" data-profile={state.profileId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Fontes e concessões</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onReload} disabled={loading}>
            Atualizar
          </Button>
          {canWrite ? <Button onClick={onGrant}>Conceder acesso manual</Button> : null}
        </div>
      </div>
      {state.sources.length === 0 ? (
        <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Nenhuma fonte de acesso para este perfil. Sem fonte, nada é liberado por inferência.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <caption className="sr-only">
              Fontes de acesso do perfil e o que cada uma concede.
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead>Fonte</TableHead>
                <TableHead>Concede</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.sources.map((source) => {
                const grants = active.filter((grant) => grant.source.id === source.id)
                return (
                  <TableRow key={`${source.kind}:${source.id}`} data-source={source.kind}>
                    <TableCell className="whitespace-normal align-top">
                      <p className="font-bold">{SOURCE_KIND[source.kind] ?? source.kind}</p>
                      {source.manual ? (
                        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                          {source.manual.reason}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-normal align-top">
                      {grants.length === 0
                        ? '—'
                        : grants.map((grant) => (
                            <p key={grant.id} className="text-sm">
                              {resourceLabel(grant.resource)} · até {date(grant.endsAt)}
                            </p>
                          ))}
                    </TableCell>
                    <TableCell className="align-top">
                      <Badge variant={source.state === 'confirmed' ? 'success' : 'muted'}>
                        {source.state === 'confirmed'
                          ? 'Vigente'
                          : source.ending?.cause === 'security_revoked'
                            ? 'Revogada por segurança'
                            : 'Encerrada'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right align-top">
                      {canWrite && source.kind === 'manual' && source.state === 'confirmed' ? (
                        <Button variant="outline" size="sm" onClick={() => onRevoke(source.id)}>
                          Revogar
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {state.works.length > 0 ? (
        <div className="space-y-2">
          <h3 className="font-bold">Trabalhos iniciados e continuidade</h3>
          <ul className="space-y-1 text-sm">
            {state.works.map((work) => (
              <li key={work.id}>
                {resourceLabel(work.work)}, iniciado em {date(work.startedAt)}
                {work.continuity.map((item) => (
                  <span key={item.coveredUntil} className="text-muted-foreground">
                    {' '}
                    ·{' '}
                    {item.issuedGrantIds.length
                      ? `continuidade desde ${date(item.coveredUntil)} (30 dias para editar, 90 para exportar)`
                      : 'sem continuidade (revogação por segurança)'}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <CoverageCheck profileId={state.profileId} send={send} />
      {state.decisions.length > 0 ? (
        <div className="space-y-2">
          <h3 className="font-bold">Últimas decisões</h3>
          <ul className="space-y-1 text-sm">
            {state.decisions.map((decision) => (
              <li key={decision.id}>
                {date(decision.decidedAt)} · {resourceLabel(decision.resource)} ({decision.action}):{' '}
                {DECISION[decision.decision.status] ?? decision.decision.status}
                {decision.decision.reason ? ` (${decision.decision.reason})` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function CoverageCheck({ profileId, send }: { profileId: string; send: Send }) {
  const id = useId()
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState<string | null>(null)
  const check = async () => {
    const choice = RESOURCES[index]
    if (!choice) return
    try {
      const coverage = await send<{ state: string; validUntil?: string | null }>(
        '/api/access-rights/coverage',
        'POST',
        {
          profileId,
          resource: choice.resource,
          action: choice.actions.includes('start') ? 'start' : 'execute',
        },
      )
      setResult(
        coverage.state === 'covered'
          ? `Coberto até ${date(coverage.validUntil ?? null)}.`
          : coverage.state === 'unavailable'
            ? 'Leitura indisponível agora.'
            : 'Sem cobertura atual.',
      )
    } catch (error) {
      if (!isCanceledCommunityRequest(error))
        setResult(message(error, 'Não foi possível conferir.'))
    }
  }
  return (
    <div className="space-y-2 rounded-lg border border-border p-4">
      <h3 className="font-bold">Conferir cobertura</h3>
      <p className="text-sm text-muted-foreground">
        Só a licença. A decisão de uso também confere a sessão, a admissão e os controles dos pais.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={`${id}-resource`} className="block space-y-1 text-sm font-medium">
          Recurso
          <select
            id={`${id}-resource`}
            className="min-h-11 w-full rounded-lg border bg-background p-2"
            value={index}
            onChange={(event) => setIndex(Number(event.target.value))}
          >
            {RESOURCES.map((item, position) => (
              <option key={item.label} value={position}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={() => void check()}>
          Conferir
        </Button>
      </div>
      {result ? (
        <p role="status" className="text-sm">
          {result}
        </p>
      ) : null}
    </div>
  )
}

function ManualDialog({
  allowMural,
  get,
  dialog,
  profileId,
  operations,
  send,
  onClose,
  onDone,
}: {
  dialog: { kind: 'grant' } | { kind: 'revoke'; sourceId: string }
  profileId: string
  allowMural: boolean
  get: ReturnType<typeof useCommunityRequests>['get']
  operations: Map<string, string>
  send: Send
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const [index, setIndex] = useState(0)
  const [ends, setEnds] = useState(() =>
    new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  )
  const [reason, setReason] = useState('')
  const [cause, setCause] = useState<'commercial_end' | 'security_revoked'>('commercial_end')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A mesma operação no retry (resposta perdida não cria segunda concessão).
  const operationFor = (fingerprint: string) => {
    const known = operations.get(fingerprint)
    if (known) return known
    const fresh = crypto.randomUUID()
    operations.set(fingerprint, fresh)
    return fresh
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (reason.trim().length < 3) {
      setError('Escreva o motivo (pelo menos 3 letras).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (dialog.kind === 'grant') {
        const choice =
          allowMural && index === RESOURCES.length ? await kidsMuralGrant(get) : RESOURCES[index]
        if (!choice) return
        const endsAt = new Date(`${ends}T23:59:59-03:00`).toISOString()
        const fingerprint = JSON.stringify([
          profileId,
          choice.resource,
          choice.actions,
          endsAt,
          reason.trim(),
        ])
        await send('/api/access-rights/manual-grants', 'POST', {
          operationId: operationFor(fingerprint),
          profileId,
          resource: choice.resource,
          actions: choice.actions,
          endsAt,
          reason: reason.trim(),
        })
      } else {
        const fingerprint = JSON.stringify([dialog.sourceId, cause, reason.trim()])
        await send(`/api/access-rights/manual-grants/${dialog.sourceId}/revoke`, 'POST', {
          operationId: operationFor(fingerprint),
          reason: reason.trim(),
          cause,
        })
      }
      onDone()
    } catch (failure) {
      if (!isCanceledCommunityRequest(failure))
        setError(
          message(failure, 'Não foi possível salvar. Tente de novo: o mesmo pedido não duplica.'),
        )
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={dialog.kind === 'grant' ? 'Conceder acesso manual' : 'Revogar concessão'}
      description={
        dialog.kind === 'grant'
          ? 'Para homologação e suporte. A concessão tem prazo e fica registrada com o seu nome e o motivo.'
          : 'Fim comercial abre 30 dias para editar e 90 para exportar o que a criança começou. Segurança não abre.'
      }
      className="max-w-xl"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={saving}>
            {saving ? <Spinner /> : null}
            {dialog.kind === 'grant' ? 'Conceder' : 'Revogar'}
          </Button>
        </div>
      }
    >
      <form id={`${id}-form`} onSubmit={(event) => void submit(event)} className="space-y-4">
        {dialog.kind === 'grant' ? (
          <>
            <label htmlFor={`${id}-resource`} className="block space-y-2 text-sm font-medium">
              Recurso
              <select
                id={`${id}-resource`}
                className="min-h-11 w-full rounded-lg border bg-background p-2"
                value={index}
                onChange={(event) => setIndex(Number(event.target.value))}
              >
                {RESOURCES.map((item, position) => (
                  <option key={item.label} value={position}>
                    {item.label}
                  </option>
                ))}
                {allowMural ? (
                  <option value={RESOURCES.length}>
                    Mural dos Criadores (Kids) · somente leitura
                  </option>
                ) : null}
              </select>
            </label>
            <label htmlFor={`${id}-ends`} className="block space-y-2 text-sm font-medium">
              Termina em (até um ano)
              <Input
                id={`${id}-ends`}
                type="date"
                value={ends}
                onChange={(event) => setEnds(event.target.value)}
              />
            </label>
          </>
        ) : (
          <label htmlFor={`${id}-cause`} className="block space-y-2 text-sm font-medium">
            Causa
            <select
              id={`${id}-cause`}
              className="min-h-11 w-full rounded-lg border bg-background p-2"
              value={cause}
              onChange={(event) => setCause(event.target.value as typeof cause)}
            >
              <option value="commercial_end">Fim da concessão</option>
              <option value="security_revoked">Segurança</option>
            </select>
          </label>
        )}
        <label htmlFor={`${id}-reason`} className="block space-y-2 text-sm font-medium">
          Motivo
          <Textarea
            id={`${id}-reason`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}

function ShadowCard() {
  // Pedido próprio: o efeito do filho roda antes do efeito da página que abre o canal.
  const { get } = useCommunityRequests('kids')
  const [shadow, setShadow] = useState<Shadow | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    try {
      setShadow(await get<Shadow>('/api/access-rights/shadow?days=7'))
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setFailed(true)
    }
  }, [get])
  useEffect(() => {
    void load()
  }, [load])
  return (
    <Card className="space-y-3 p-5 md:p-6">
      <h2 className="font-display text-lg font-bold">Comparação em sombra (7 dias)</h2>
      <p className="text-sm text-muted-foreground">
        As telas das ferramentas livres ainda decidem pela regra antiga. A licença nova é comparada
        sem mudar a resposta. "Só a regra antiga libera" é o esperado até a migração dos direitos
        antigos.
      </p>
      {failed ? (
        <LoadError what="a comparação em sombra" onRetry={() => void load()} />
      ) : !shadow ? (
        <Spinner />
      ) : shadow.counts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma observação no período.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {shadow.counts.map((row) => (
            <li key={`${row.surface}:${row.outcome}`}>
              {OUTCOME[row.outcome] ?? row.outcome}: <strong>{row.total}</strong>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function InventoryCard() {
  // Pedido próprio: o efeito do filho roda antes do efeito da página que abre o canal.
  const { get } = useCommunityRequests('kids')
  const [inventory, setInventory] = useState<Inventory | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    try {
      setInventory(await get<Inventory>('/api/access-rights/legacy-inventory'))
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setFailed(true)
    }
  }, [get])
  useEffect(() => {
    void load()
  }, [load])
  return (
    <Card className="space-y-3 p-5 md:p-6">
      <h2 className="font-display text-lg font-bold">Direitos antigos (inventário)</h2>
      <p className="text-sm text-muted-foreground">
        Matrículas ativas classificadas para a migração explícita. Nada aqui concede acesso.
      </p>
      {failed ? (
        <LoadError what="o inventário" onRetry={() => void load()} />
      ) : !inventory ? (
        <Spinner />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <caption className="sr-only">Matrículas ativas por classe.</caption>
            <TableHeader>
              <TableRow>
                <TableHead>Classe</TableHead>
                <TableHead className="text-right">Matrículas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(inventory.totals)
                .filter(([, total]) => total.rights > 0)
                .map(([name, total]) => (
                  <TableRow key={name} data-class={name}>
                    <TableCell>{CLASS[name] ?? name}</TableCell>
                    <TableCell className="text-right">{total.rights}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  )
}
