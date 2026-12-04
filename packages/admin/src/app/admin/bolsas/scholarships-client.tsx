'use client'

import type {
  ScholarshipBudgetView,
  ScholarshipFinanceSummary,
} from '@sistemazero/core/scholarships'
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
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { useCommunityRequests } from '@/components/admin/community-page'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { FamiliasTabs } from '@/components/admin/section-tabs'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import {
  BudgetDialog,
  type Decision,
  DecisionDialog,
  DetailsDialog,
  NominateDialog,
  ProgramDialog,
} from './scholarship-dialogs'
import {
  AWARD_STATE,
  type Award,
  type AwardTab,
  canDecide,
  canWithdraw,
  day,
  errorMessage,
  localDay,
  operationKeeper,
  PROGRAM_STATE,
  type Program,
  scopeLabel,
  shortId,
  TABS,
  type Tab,
  usage,
} from './scholarship-model'

type Dialog =
  | { kind: 'program'; program: Program | null }
  | { kind: 'budget'; program: Program; budget: ScholarshipBudgetView | null }
  | { kind: 'nominate' }
  | { kind: 'decision'; award: Award; decision: Decision }
  | { kind: 'details'; award: Award }

type Requests = ReturnType<typeof useCommunityRequests>

/**
 * Bolsas próprias do Sistema Zero (P1-09): programas, orçamento, análise, concessões, vencimento e
 * resumo financeiro. A equipe lê e indica; a administração decide, e quem indicou não aprova.
 * A justificativa aparece só no histórico aberto pela administração.
 */
export function ScholarshipsClient({ isAdmin, userId }: { isAdmin: boolean; userId: string }) {
  const requests = useCommunityRequests('kids')
  const [tab, setTab] = useState<Tab>('programs')
  const [programs, setPrograms] = useState<Program[] | null>(null)
  const [programsFailed, setProgramsFailed] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [refresh, setRefresh] = useState(0)
  const keep = useRef(operationKeeper()).current
  const { get } = requests

  const loadPrograms = useCallback(async () => {
    setProgramsFailed(false)
    try {
      setPrograms(await get<Program[]>('/api/scholarships/programs'))
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setProgramsFailed(true)
    }
  }, [get])
  useEffect(() => {
    void loadPrograms()
  }, [loadPrograms])

  const done = () => {
    setDialog(null)
    setRefresh((value) => value + 1)
    void loadPrograms()
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Bolsas"
        description="Programas próprios do Sistema Zero, com orçamento, análise e concessões. Bolsa não é venda: não gera cobrança, nota nem comissão."
        community={false}
        action={<Button onClick={() => setDialog({ kind: 'nominate' })}>Indicar criança</Button>}
      />
      <FamiliasTabs />
      {isAdmin ? null : (
        <ReadOnlyNotice>
          A equipe pode indicar crianças e acompanhar; aprovar, recusar e revogar é da
          administração.
        </ReadOnlyNotice>
      )}
      <div role="tablist" aria-label="Seções das bolsas" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            variant={tab === item.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {tab === 'programs' ? (
        <ProgramsView
          programs={programs}
          failed={programsFailed}
          isAdmin={isAdmin}
          onRetry={() => void loadPrograms()}
          onDialog={setDialog}
          send={requests.send}
          keep={keep}
          onChanged={done}
        />
      ) : tab === 'finance' ? (
        <FinanceView key={refresh} get={get} />
      ) : (
        <AwardsView
          key={`${tab}-${refresh}`}
          tab={tab}
          get={get}
          isAdmin={isAdmin}
          userId={userId}
          onDialog={setDialog}
        />
      )}
      {dialog?.kind === 'program' ? (
        <ProgramDialog
          program={dialog.program}
          send={requests.send}
          keep={keep}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      ) : null}
      {dialog?.kind === 'budget' ? (
        <BudgetDialog
          program={dialog.program}
          budget={dialog.budget}
          send={requests.send}
          keep={keep}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      ) : null}
      {dialog?.kind === 'nominate' ? (
        <NominateDialog
          programs={programs ?? []}
          send={requests.send}
          keep={keep}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      ) : null}
      {dialog?.kind === 'decision' ? (
        <DecisionDialog
          award={dialog.award}
          decision={dialog.decision}
          send={requests.send}
          keep={keep}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      ) : null}
      {dialog?.kind === 'details' ? (
        <DetailsDialog
          award={dialog.award}
          isAdmin={isAdmin}
          get={get}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  )
}

function ProgramsView({
  programs,
  failed,
  isAdmin,
  onRetry,
  onDialog,
  send,
  keep,
  onChanged,
}: {
  programs: Program[] | null
  failed: boolean
  isAdmin: boolean
  onRetry: () => void
  onDialog: (dialog: Dialog) => void
  send: Requests['send']
  keep: (fingerprint: string) => string
  onChanged: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const transition = async (program: Program, state: 'active' | 'closed') => {
    setError(null)
    const body = { expectedVersion: program.version, state }
    try {
      await send(`/api/scholarships/programs/${program.id}/state`, 'POST', {
        ...body,
        operationId: keep(JSON.stringify(['state', program.id, body])),
      })
      onChanged()
    } catch (failure) {
      if (!isCanceledCommunityRequest(failure))
        setError(errorMessage(failure, 'Não foi possível mudar o programa.'))
    }
  }
  if (failed) return <LoadError what="os programas de bolsa" onRetry={onRetry} />
  if (!programs) return <Spinner />
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Cada programa tem critérios, cobertura, duração e orçamento próprios.
        </p>
        <Button
          variant="outline"
          disabled={!isAdmin}
          onClick={() => onDialog({ kind: 'program', program: null })}
        >
          Novo programa
        </Button>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          {error}
        </p>
      ) : null}
      {programs.length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground">
          Nenhum programa ainda. A administração cria o primeiro programa e o orçamento.
        </Card>
      ) : null}
      {programs.map((program) => (
        <Card key={program.id} className="space-y-4 p-5 md:p-6" data-program={program.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-lg font-bold break-words">{program.name}</h2>
              <p className="text-sm text-muted-foreground">{scopeLabel(program.scope)}</p>
              <p className="text-sm text-muted-foreground">
                {program.renewal.kind === 'review'
                  ? `Renovação pela equipe, até ${program.renewal.maxRenewals} vez(es)`
                  : 'Sem renovação'}{' '}
                · {program.counts.active} ativa(s) · {program.counts.pending} em análise
              </p>
            </div>
            <Badge
              variant={
                program.state === 'active'
                  ? 'success'
                  : program.state === 'draft'
                    ? 'warning'
                    : 'muted'
              }
            >
              {PROGRAM_STATE[program.state]}
            </Badge>
          </div>
          <p className="text-sm break-words">{program.criteria}</p>
          {program.budgets.length === 0 ? (
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
              Sem orçamento: nenhuma bolsa deste programa pode ser aprovada.
            </p>
          ) : (
            <div className="relative overflow-x-auto rounded-lg border border-border">
              <Table>
                <caption className="sr-only">Orçamentos do programa {program.name}.</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Janela</TableHead>
                    <TableHead>Vagas usadas</TableHead>
                    <TableHead>Valor usado</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {program.budgets.map((budget) => (
                    <TableRow key={budget.id} data-budget={budget.id}>
                      <TableCell>
                        {localDay(budget.startsOn)} a {localDay(budget.endsOn)}
                      </TableCell>
                      <TableCell>{usage(budget.placesReserved, budget.placesLimit)}</TableCell>
                      <TableCell>
                        {usage(budget.amountReservedCents, budget.amountLimitCents, true)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!isAdmin || program.state === 'closed'}
                          onClick={() => onDialog({ kind: 'budget', program, budget })}
                        >
                          Ajustar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!isAdmin || program.state === 'closed'}
              onClick={() => onDialog({ kind: 'program', program })}
            >
              Editar
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!isAdmin || program.state === 'closed'}
              onClick={() => onDialog({ kind: 'budget', program, budget: null })}
            >
              Novo orçamento
            </Button>
            {program.state === 'draft' ? (
              <Button
                size="sm"
                disabled={!isAdmin}
                onClick={() => void transition(program, 'active')}
              >
                Abrir para indicações
              </Button>
            ) : null}
            {program.state !== 'closed' ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={!isAdmin}
                onClick={() => void transition(program, 'closed')}
              >
                Encerrar programa
              </Button>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  )
}

const EMPTY: Record<AwardTab, string> = {
  pending: 'Nenhuma indicação esperando análise.',
  active: 'Nenhuma bolsa ativa.',
  expiring: 'Nenhuma bolsa vence nos próximos sete dias.',
  closed: 'Nenhuma bolsa encerrada, recusada ou retirada.',
}

function AwardsView({
  tab,
  get,
  isAdmin,
  userId,
  onDialog,
}: {
  tab: AwardTab
  get: Requests['get']
  isAdmin: boolean
  userId: string
  onDialog: (dialog: Dialog) => void
}) {
  const [items, setItems] = useState<Award[] | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)
  const load = useCallback(
    async (after: string | null) => {
      setLoading(true)
      setFailed(false)
      try {
        const query = new URLSearchParams({ filter: tab, limit: '50' })
        if (after) query.set('cursor', after)
        const page = await get<{ items: Award[]; nextCursor: string | null }>(
          `/api/scholarships/awards?${query}`,
        )
        setItems((current) => (after ? [...(current ?? []), ...page.items] : page.items))
        setCursor(page.nextCursor)
      } catch (error) {
        if (!isCanceledCommunityRequest(error)) setFailed(true)
      } finally {
        setLoading(false)
      }
    },
    [get, tab],
  )
  useEffect(() => {
    void load(null)
  }, [load])
  if (failed && !items) return <LoadError what="as bolsas" onRetry={() => void load(null)} />
  if (!items) return <Spinner />
  if (items.length === 0)
    return <Card className="p-5 text-sm text-muted-foreground">{EMPTY[tab]}</Card>
  return (
    <div className="space-y-3">
      <div className="relative overflow-x-auto rounded-lg border border-border">
        <Table>
          <caption className="sr-only">Bolsas: {EMPTY[tab]}</caption>
          <TableHeader>
            <TableRow>
              <TableHead>Programa</TableHead>
              <TableHead>Família e perfis</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Período</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((award) => (
              <TableRow key={award.id} data-award={award.id} data-state={award.state}>
                <TableCell className="min-w-40">{award.programName}</TableCell>
                <TableCell className="font-mono text-xs">
                  {shortId(award.familyId)} · {award.profileIds.map(shortId).join(', ')}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      award.state === 'active'
                        ? 'success'
                        : award.state === 'pending'
                          ? 'warning'
                          : 'muted'
                    }
                  >
                    {AWARD_STATE[award.state]}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {award.period
                    ? `${day(award.period.startsAt)} a ${day(award.period.endsAt)}`
                    : `Indicada em ${day(award.createdAt)}`}
                  {award.renewalsUsed ? ` · ${award.renewalsUsed} renovação(ões)` : ''}
                </TableCell>
                <TableCell>
                  <AwardActions
                    award={award}
                    isAdmin={isAdmin}
                    userId={userId}
                    onDialog={onDialog}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar mais. Tente de novo.
        </p>
      ) : null}
      {cursor ? (
        <Button variant="outline" disabled={loading} onClick={() => void load(cursor)}>
          {loading ? <Spinner /> : null}
          Carregar mais
        </Button>
      ) : null}
    </div>
  )
}

function AwardActions({
  award,
  isAdmin,
  userId,
  onDialog,
}: {
  award: Award
  isAdmin: boolean
  userId: string
  onDialog: (dialog: Dialog) => void
}) {
  const decide = canDecide(award, userId, isAdmin)
  const own = award.state === 'pending' && award.requestedBy === userId
  const open = (decision: Decision) => onDialog({ kind: 'decision', award, decision })
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {award.state === 'pending' ? (
        <>
          <Button
            size="sm"
            disabled={!decide}
            title={own ? 'Quem indicou não aprova a própria indicação.' : undefined}
            onClick={() => open('approve')}
          >
            Aprovar
          </Button>
          <Button variant="outline" size="sm" disabled={!decide} onClick={() => open('reject')}>
            Recusar
          </Button>
          {canWithdraw(award, userId, isAdmin) ? (
            <Button variant="ghost" size="sm" onClick={() => open('cancel')}>
              Retirar
            </Button>
          ) : null}
        </>
      ) : null}
      {award.state === 'active' ? (
        <>
          <Button
            variant="outline"
            size="sm"
            disabled={!isAdmin || !award.renewable}
            onClick={() => open('renew')}
          >
            Renovar
          </Button>
          <Button variant="ghost" size="sm" disabled={!isAdmin} onClick={() => open('revoke')}>
            Revogar
          </Button>
        </>
      ) : null}
      <Button variant="ghost" size="sm" onClick={() => onDialog({ kind: 'details', award })}>
        Histórico
      </Button>
    </div>
  )
}

function FinanceView({ get }: { get: Requests['get'] }) {
  const [summary, setSummary] = useState<ScholarshipFinanceSummary | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    try {
      setSummary(await get<ScholarshipFinanceSummary>('/api/scholarships/finance'))
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setFailed(true)
    }
  }, [get])
  useEffect(() => {
    void load()
  }, [load])
  if (failed) return <LoadError what="o resumo financeiro" onRetry={() => void load()} />
  if (!summary) return <Spinner />
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <p className="text-sm text-muted-foreground">
        Só totais por programa e orçamento. Nada de família, criança ou justificativa. Bolsa não é
        receita: os valores são referência do orçamento.
      </p>
      {summary.programs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum programa ainda.</p>
      ) : (
        <div className="relative overflow-x-auto rounded-lg border border-border">
          <Table>
            <caption className="sr-only">Resumo financeiro das bolsas.</caption>
            <TableHeader>
              <TableRow>
                <TableHead>Programa</TableHead>
                <TableHead>Ativas</TableHead>
                <TableHead>Em análise</TableHead>
                <TableHead>Janela</TableHead>
                <TableHead>Vagas usadas</TableHead>
                <TableHead>Valor usado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.programs.flatMap((program) =>
                (program.budgets.length ? program.budgets : [null]).map((budget, index) => (
                  <TableRow
                    key={`${program.programId}-${budget?.budgetId ?? 'none'}`}
                    data-finance={program.programId}
                  >
                    <TableCell>{index === 0 ? program.name : ''}</TableCell>
                    <TableCell>{index === 0 ? program.activeAwards : ''}</TableCell>
                    <TableCell>{index === 0 ? program.pendingAwards : ''}</TableCell>
                    <TableCell>
                      {budget
                        ? `${localDay(budget.startsOn)} a ${localDay(budget.endsOn)}`
                        : 'Sem orçamento'}
                    </TableCell>
                    <TableCell>
                      {budget ? usage(budget.placesReserved, budget.placesLimit) : ''}
                    </TableCell>
                    <TableCell>
                      {budget
                        ? usage(budget.amountReservedCents, budget.amountLimitCents, true)
                        : ''}
                    </TableCell>
                  </TableRow>
                )),
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  )
}
