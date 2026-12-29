'use client'

import type { FamilyDirectoryDetail } from '@sistemazero/core/family-directory'
import type { AcquisitionView } from '@sistemazero/core/referrals'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { CircleAlert, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { GrantAccessDialog } from '@/components/admin/grant-access-dialog'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { TestAccountToggle } from '@/components/admin/test-account-toggle'
import { apiGet } from '@/lib/api'
import { familyTimeline, paymentsOfEmails, whatHappened } from '@/lib/family-facts'
import {
  ACCESS_SOURCE_LABELS,
  FAMILY_PERMISSION_LABELS,
  FAMILY_STATE_LABELS,
  familyTitle,
  PAYMENT_STATUS_LABELS,
  TICKET_STATUS_LABELS,
} from '@/lib/family-format'
import { formatCents, formatDate } from '@/lib/format'
import type { Paginated, PaymentView } from '@/lib/types'
import { ProfileRights } from '../../membros/direitos/access-rights-client'
import { EarlyExitPanel } from './early-exit-panel'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function useLoad<T>(path: string | null): [Load<T>, () => void] {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<T>(path, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [path, tick])
  return [load, () => setTick((value) => value + 1)]
}

/** Várias leituras, uma por e-mail ou conta; a falha de uma vira aviso só naquela parte. */
function useMany<T>(paths: readonly string[]): { data: T[]; failed: number; loading: boolean } {
  const key = paths.join('|')
  const [state, setState] = useState<{ data: T[]; failed: number; loading: boolean }>({
    data: [],
    failed: 0,
    loading: true,
  })
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave junta os caminhos
  useEffect(() => {
    const controller = new AbortController()
    setState({ data: [], failed: 0, loading: true })
    Promise.allSettled(paths.map((path) => apiGet<T>(path, { signal: controller.signal }))).then(
      (results) => {
        if (controller.signal.aborted) return
        setState({
          data: results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])),
          failed: results.filter((result) => result.status === 'rejected').length,
          loading: false,
        })
      },
    )
    return () => controller.abort()
  }, [key])
  return state
}

interface FamilyAccess {
  truncated: boolean
  sources: {
    kind: string
    id: string
    state: string
    profileCapacity: number | null
    updatedAt: string
    ending: { cause: string; endedAt: string } | null
  }[]
  allocations: { profileId: string; source: { kind: string; id: string }; state: string }[]
}

interface CreditSummary {
  accountId: string
  balances: { consumerId: string; availableCents: number; reservedCents: number }[]
}

/**
 * A ficha da família (proposta de melhoria do admin, 03/12/2026). Tudo o que a equipe precisa
 * para responder sem trocar de tela: quem responde pela família e as crianças, os aparelhos, o
 * que aconteceu nos últimos dias, de onde vem cada acesso (e é aqui, e só aqui, que se concede e
 * revoga), cobranças e crédito, indicação, atendimento e a linha do tempo.
 */
export function FamiliaClient({
  familyId,
  canWrite,
  allowMural = false,
  helpdeskAppUrl,
}: {
  familyId: string
  canWrite: boolean
  allowMural?: boolean
  helpdeskAppUrl: string | null
}) {
  const [family, retryFamily] = useLoad<FamilyDirectoryDetail>(`/api/familias/${familyId}`)
  const [access, retryAccess] = useLoad<FamilyAccess>(`/api/familias/${familyId}/acesso`)
  const detail = family.state === 'ready' ? family.data : null
  const emails = detail?.guardians.map((guardian) => guardian.email) ?? []
  const accounts = detail?.guardians.map((guardian) => guardian.userId) ?? []
  const payments = useMany<Paginated<PaymentView>>(
    emails.map(
      (email) =>
        `/api/payments/transactions?${new URLSearchParams({ customerEmail: email, limit: '10' })}`,
    ),
  )
  const credits = useMany<CreditSummary>(accounts.map((id) => `/api/familias/creditos/${id}`))
  const acquisitions = useMany<{ items: AcquisitionView[] }>(
    emails.map((email) => `/api/admin/referrals/acquisitions?${new URLSearchParams({ email })}`),
  )
  const tickets = useMany<{
    tickets: { id: string; subject: string; status: string; createdAt: string }[]
  }>(emails.map((email) => `/api/familias/atendimento?${new URLSearchParams({ email })}`))
  const [grantFor, setGrantFor] = useState<string | null>(null)

  const paymentRows = paymentsOfEmails(
    payments.data.flatMap((page) => page.items ?? []),
    emails,
  )
    .filter((row, index, all) => all.findIndex((other) => other.id === row.id) === index)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const ticketRows = tickets.data.flatMap((entry) => entry.tickets)
  const acquisitionRows = acquisitions.data.flatMap((entry) => entry.items ?? [])
  const facts = detail
    ? whatHappened({ family: detail, payments: paymentRows, now: new Date() })
    : []

  if (family.state === 'loading') return <Spinner />
  if (family.state === 'error' || !detail)
    return <LoadError what="a ficha da família" onRetry={retryFamily} />

  return (
    <div className="space-y-6">
      <AdminHeader
        title={familyTitle(detail)}
        description={`${FAMILY_STATE_LABELS[detail.state]} desde ${formatDate(detail.createdAt)}.`}
        community={false}
      />
      {canWrite ? null : (
        <ReadOnlyNotice>Conceder e revogar acesso é com a administração.</ReadOnlyNotice>
      )}
      {facts.length > 0 ? (
        <Card className="space-y-2 border-warning/40 p-5" aria-label="O que aconteceu">
          <h2 className="font-display text-lg font-bold">O que aconteceu</h2>
          <ul className="space-y-1.5">
            {facts.map((fact) => (
              <li key={`${fact.at}-${fact.text}`} className="flex items-start gap-2 text-[15px]">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                {fact.text}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="space-y-4 p-5 md:p-6">
        <h2 className="font-display text-xl font-bold">Pessoas</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Responsáveis
            </h3>
            {detail.guardians.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">Ninguém com vínculo ativo.</p>
            ) : (
              <ul className="space-y-3">
                {detail.guardians.map((guardian) => (
                  <li key={guardian.userId} className="space-y-1">
                    <p className="font-semibold">
                      {guardian.name}{' '}
                      {guardian.principal ? <Badge variant="muted">Titular</Badge> : null}
                    </p>
                    <p className="break-words text-sm text-muted-foreground">{guardian.email}</p>
                    {/* Conta de teste (Lote 12): cada responsável é uma conta; a marcação é de cada um. */}
                    <TestAccountToggle
                      accountUserId={guardian.userId}
                      email={guardian.email}
                      canWrite={canWrite}
                    />
                    <p className="text-sm">
                      {guardian.permissions
                        .map((p) => FAMILY_PERMISSION_LABELS[p] ?? p)
                        .join(' · ') || 'Sem permissões de gestão'}
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm">
                      <Link
                        href={`/admin/membros/${guardian.userId}`}
                        className="font-bold text-primary"
                      >
                        Ficha da conta
                      </Link>
                      <button
                        type="button"
                        className="font-bold text-primary disabled:text-muted-foreground"
                        disabled={!canWrite}
                        onClick={() => setGrantFor(guardian.userId)}
                      >
                        Conceder curso
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Crianças
            </h3>
            {detail.children.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">Nenhuma criança cadastrada.</p>
            ) : (
              <ul className="space-y-2">
                {detail.children.map((child) => (
                  <li key={child.profileId}>
                    <p className="font-semibold">
                      {child.nickname ?? child.name}
                      {child.nickname ? (
                        <span className="font-normal text-muted-foreground"> ({child.name})</span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {child.ageYears !== null ? `${child.ageYears} anos` : 'Idade não informada'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5 md:p-6">
        <h2 className="font-display text-xl font-bold">Aparelhos de estudo</h2>
        {detail.devices.length === 0 ? (
          <p className="text-[15px] text-muted-foreground">Nenhum aparelho liberado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Liberado em</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>Crianças neste aparelho</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.devices.map((device) => (
                <TableRow key={device.deviceId}>
                  <TableCell>{formatDate(device.createdAt)}</TableCell>
                  <TableCell>
                    {device.retiredAt
                      ? `Desligado em ${formatDate(device.retiredAt)}`
                      : Date.parse(device.expiresAt) < Date.now()
                        ? `Venceu em ${formatDate(device.expiresAt)}`
                        : `Ligado até ${formatDate(device.expiresAt)}`}
                  </TableCell>
                  <TableCell>
                    {device.profiles.length === 0
                      ? '—'
                      : device.profiles
                          .map(
                            (grant) =>
                              `${grant.name}${grant.label ? ` ("${grant.label}")` : ''}${grant.revokedAt ? `, desligado em ${formatDate(grant.revokedAt)}` : grant.lastUsedAt ? `, último uso ${formatDate(grant.lastUsedAt)}` : ''}`,
                          )
                          .join(' · ')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Card className="space-y-4 p-5 md:p-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold">De onde vem cada acesso</h2>
          <p className="text-[15px] text-muted-foreground">
            As fontes da família (assinatura, compra, bolsa) e, em cada criança, o que ela usa.
            Conceder e revogar acesso acontecem só aqui.
          </p>
        </div>
        {access.state === 'loading' ? (
          <Spinner />
        ) : access.state === 'error' ? (
          <LoadError what="as fontes de acesso da família" onRetry={retryAccess} />
        ) : access.data.sources.length === 0 ? (
          <p className="text-[15px] text-muted-foreground">
            Nenhuma fonte com a família como beneficiária.
          </p>
        ) : (
          <ul className="space-y-2">
            {access.data.sources.map((source) => (
              <li key={`${source.kind}:${source.id}`} className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  {ACCESS_SOURCE_LABELS[source.kind] ?? source.kind}
                </span>
                <Badge variant={source.ending ? 'muted' : 'success'}>
                  {source.ending ? `Terminou em ${formatDate(source.ending.endedAt)}` : 'Em vigor'}
                </Badge>
                {source.profileCapacity !== null ? (
                  <span className="text-sm text-muted-foreground">
                    até {source.profileCapacity}{' '}
                    {source.profileCapacity === 1 ? 'criança' : 'crianças'}
                  </span>
                ) : null}
              </li>
            ))}
            {access.data.truncated ? (
              <li className="text-sm text-warning">
                A família tem mais fontes do que esta leitura mostra.
              </li>
            ) : null}
          </ul>
        )}
        {detail.children.map((child) => (
          <ChildRights
            key={child.profileId}
            profileId={child.profileId}
            allowMural={allowMural}
            title={`${child.nickname ?? child.name}: fontes e concessões`}
            canWrite={canWrite}
          />
        ))}
      </Card>

      <Card className="space-y-4 p-5 md:p-6">
        <h2 className="font-display text-xl font-bold">Cobranças e crédito</h2>
        {payments.failed > 0 || credits.failed > 0 ? (
          <p role="status" className="text-sm text-warning">
            Parte das cobranças ou do crédito não carregou.
          </p>
        ) : null}
        {credits.data.some((summary) => summary.balances.length > 0) ? (
          <ul className="space-y-1 text-[15px]">
            {credits.data.flatMap((summary) =>
              summary.balances.map((balance) => (
                <li key={`${summary.accountId}:${balance.consumerId}`}>
                  Crédito disponível: <strong>{formatCents(balance.availableCents)}</strong>
                  {balance.reservedCents > 0
                    ? ` (mais ${formatCents(balance.reservedCents)} reservado num pedido)`
                    : ''}
                </li>
              )),
            )}
          </ul>
        ) : null}
        {payments.loading ? (
          <Spinner />
        ) : emails.length > 0 && payments.failed === emails.length ? (
          <p className="text-[15px] text-muted-foreground">
            — As cobranças não carregaram agora. Tente atualizar a ficha.
          </p>
        ) : paymentRows.length === 0 ? (
          <p className="text-[15px] text-muted-foreground">Nenhuma cobrança dos responsáveis.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quando</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>O que</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentRows.slice(0, 15).map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.paidAt ?? payment.createdAt)}</TableCell>
                  <TableCell className="font-mono">
                    {formatCents(Number(payment.amountInCents))}
                  </TableCell>
                  <TableCell>{PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}</TableCell>
                  <TableCell className="text-sm">{payment.description ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <EarlyExitPanel familyId={familyId} canWrite={canWrite} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3 p-5 md:p-6">
          <h2 className="font-display text-xl font-bold">Indicação</h2>
          {acquisitions.loading ? (
            <Spinner />
          ) : acquisitionRows.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">
              {acquisitions.failed > 0
                ? 'A origem não carregou.'
                : 'Nenhuma compra com origem registrada.'}
            </p>
          ) : (
            <ul className="space-y-1.5 text-[15px]">
              {acquisitionRows.slice(0, 8).map((acquisition) => (
                <li key={acquisition.id}>
                  {formatDate(acquisition.acquiredAt)} ·{' '}
                  {acquisition.ambassadorName
                    ? `indicada por ${acquisition.ambassadorName}`
                    : acquisition.campaignTitle
                      ? `campanha ${acquisition.campaignTitle}`
                      : 'sem indicação'}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="space-y-3 p-5 md:p-6">
          <h2 className="font-display text-xl font-bold">Atendimento</h2>
          {tickets.loading ? (
            <Spinner />
          ) : ticketRows.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">
              {tickets.failed > 0
                ? 'O Atendimento não respondeu.'
                : 'Nenhum pedido dos responsáveis.'}
            </p>
          ) : (
            <ul className="space-y-1.5 text-[15px]">
              {ticketRows.slice(0, 8).map((ticket) => (
                <li key={ticket.id} className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1 break-words">{ticket.subject}</span>
                  <Badge variant="muted">
                    {TICKET_STATUS_LABELS[ticket.status] ?? ticket.status}
                  </Badge>
                  {helpdeskAppUrl ? (
                    <a
                      href={`${helpdeskAppUrl}/tickets/${encodeURIComponent(ticket.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-bold text-primary"
                    >
                      Abrir <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="space-y-3 p-5 md:p-6">
        <h2 className="font-display text-xl font-bold">Linha do tempo</h2>
        <ol className="space-y-1.5 text-[15px]">
          {familyTimeline({
            family: detail,
            payments: paymentRows,
            acquisitions: acquisitionRows,
            tickets: ticketRows,
          }).map((event) => (
            <li key={`${event.at}-${event.text}`} className="flex gap-3">
              <span className="w-32 shrink-0 font-mono text-sm text-muted-foreground">
                {formatDate(event.at)}
              </span>
              <span>{event.text}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" onClick={retryFamily}>
          Atualizar a ficha
        </Button>
      </div>

      <GrantAccessDialog
        open={grantFor !== null}
        userId={grantFor ?? ''}
        onClose={() => setGrantFor(null)}
        onGranted={() => {
          setGrantFor(null)
          retryAccess()
          retryFamily()
        }}
      />
    </div>
  )
}

/** Os direitos de uma criança, lidos só quando a seção abre (a ficha não busca todos de uma vez). */
function ChildRights({
  profileId,
  title,
  canWrite,
  allowMural = false,
}: {
  profileId: string
  title: string
  canWrite: boolean
  allowMural?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <details
      className="rounded-xl border border-border p-4"
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer font-semibold">{title}</summary>
      {open ? (
        <div className="pt-3">
          <ProfileRights allowMural={allowMural} profileId={profileId} canWrite={canWrite} />
        </div>
      ) : null}
    </details>
  )
}
