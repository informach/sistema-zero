'use client'

import {
  type BusinessStats,
  CANCELLATION_ORIGIN_LABELS,
  type CampaignConversion,
  EXIT_REASON_LABELS,
  intervalLabel,
} from '@sistemazero/core/business-metrics'
import {
  ACTIVITY_STEP_LABELS,
  type LearningIndicators,
} from '@sistemazero/core/learning-indicators'
import {
  type TeamHoursView,
  type TeamSettingsView,
  teamCapacity,
  teamHoursLimit,
} from '@sistemazero/core/team-operations'
import { Badge } from '@sistemazero/ui/badge'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { IndicatorBarChart } from '@/components/admin/indicator-bar-chart'
import { apiGet } from '@/lib/api'
import type { CaixaResponse } from '@/lib/caixa'
import {
  activationState,
  activeFamilies,
  brl,
  centsLabel,
  cohortRetention,
  conversionRate,
  countLabel,
  currentMonthSaoPaulo,
  dropLabel,
  FAMILY_COST_REFERENCE_BRL,
  familyCost,
  INDICATOR_PERIODS,
  INDICATOR_TABS,
  type IndicatorTab,
  monthLabel,
  orderedBandCounts,
  PARENT_ACTIVATION_REFERENCE,
  percentLabel,
  periodQuery,
  queueHealth,
  type StudioCostRow,
  shortDayLabel,
} from '@/lib/indicators'
import { BOTH_COMMUNITIES_LABEL } from '@/lib/platform'
import { hoursLabel, REINFORCEMENT_TEXT } from '@/lib/team-hours'

interface OfferName {
  id: string
  name: string
  productName: string | null
}

interface BusinessReportView {
  stats: BusinessStats
  offers: OfferName[]
  catalogPartial: boolean
}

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
  return [load, useCallback(() => setTick((value) => value + 1), [])]
}

type StatusState = 'ok' | 'atencao' | 'critico' | 'sem_dados'

/** Na referência, fora dela, pedindo ação ou sem dados: sempre com texto, nunca só a cor. */
function Status({ state }: { state: StatusState }) {
  if (state === 'ok') return <Badge variant="success">Na referência</Badge>
  if (state === 'atencao') return <Badge variant="warning">Fora da referência</Badge>
  if (state === 'critico') return <Badge variant="destructive">Pede ação agora</Badge>
  return <Badge variant="muted">Sem dados suficientes</Badge>
}

/** Um cartão é uma pergunta: a resposta, a referência, a lista que forma o número e o "como ler". */
function IndicatorCard({
  question,
  answer,
  reference,
  status,
  howToRead,
  children,
}: {
  question: string
  answer: ReactNode
  reference?: string
  status?: StatusState
  howToRead: string
  children?: ReactNode
}) {
  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="font-display text-lg font-bold">{question}</h2>
          {status ? <Status state={status} /> : null}
        </div>
        <div className="text-[15px]">{answer}</div>
        {reference ? (
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold">Referência:</span> {reference}
          </p>
        ) : null}
      </div>
      {children}
      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium">Como ler</summary>
        <p className="mt-2">{howToRead}</p>
      </details>
    </Card>
  )
}

function Loading({
  state,
  what,
  onRetry,
}: {
  state: 'loading' | 'error'
  what: string
  onRetry: () => void
}) {
  return state === 'loading' ? <Spinner /> : <LoadError what={what} onRetry={onRetry} />
}

/**
 * Indicadores (proposta de melhoria do admin, Lote 13): "estamos indo bem?" em três abas. Negócio
 * lê o Payments e o funil; Aprendizagem lê o Members com o piso de 10 pessoas; Operação junta as
 * filas da Caixa e o custo de IA por família. Contas de teste ficam fora de tudo.
 */
export function IndicadoresClient({
  initialTab,
  tabs = INDICATOR_TABS.map((tab) => tab.key),
}: {
  initialTab: IndicatorTab
  /** As abas que a pessoa abre (o professor, Lote 16, só a Aprendizagem). */
  tabs?: readonly IndicatorTab[]
}) {
  const [tab, setTab] = useState<IndicatorTab>(initialTab)
  const [days, setDays] = useState<number>(30)
  const query = periodQuery(days)

  function choose(next: IndicatorTab) {
    setTab(next)
    const url = new URL(window.location.href)
    url.searchParams.set('aba', next)
    window.history.replaceState(null, '', url)
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Indicadores"
        description="Estamos indo bem? Cada cartão responde uma pergunta, com a referência e os números que formam a resposta. Contas de teste ficam fora."
        community={BOTH_COMMUNITIES_LABEL}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Partes dos indicadores" className="flex flex-wrap gap-2">
          {INDICATOR_TABS.filter((item) => tabs.includes(item.key)).map((item) => (
            <Button
              key={item.key}
              role="tab"
              aria-selected={tab === item.key}
              variant={tab === item.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => choose(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {tab === 'operacao' ? (
          <p className="text-sm text-muted-foreground">Filas de agora e custos do mês até hoje.</p>
        ) : (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Período</span>
            <Select value={String(days)} onChange={(event) => setDays(Number(event.target.value))}>
              {INDICATOR_PERIODS.map((period) => (
                <option key={period.days} value={period.days}>
                  {period.label}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>
      {tab === 'negocio' ? (
        <BusinessTab query={query} />
      ) : tab === 'aprendizagem' ? (
        <LearningTab query={query} />
      ) : (
        <OperationTab />
      )}
    </div>
  )
}

// ── Negócio ────────────────────────────────────────────────────────────────────────────────

function BusinessTab({ query }: { query: string }) {
  const [report, reloadReport] = useLoad<BusinessReportView>(`/api/admin/business/stats?${query}`)
  const [conversion, reloadConversion] = useLoad<CampaignConversion>(
    `/api/admin/business/conversion?${query}`,
  )
  if (report.state !== 'ready')
    return <Loading state={report.state} what="a leitura de negócio" onRetry={reloadReport} />
  const { stats, offers, catalogPartial } = report.data
  const offerName = (id: string | null) => {
    const offer = offers.find((item) => item.id === id)
    return offer ? offer.name : 'Oferta sem nome no catálogo'
  }
  const active = activeFamilies(stats)
  return (
    <div className="space-y-4">
      {catalogPartial ? (
        <p role="note" className="rounded-lg border border-border bg-muted p-3 text-sm">
          O catálogo não respondeu: as ofertas aparecem sem nome e os planos pagos à vista entram
          como avulso.
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {stats.excludedAccounts === 1
          ? '1 conta de teste fica fora destas contas.'
          : `${stats.excludedAccounts} contas de teste ficam fora destas contas.`}
      </p>
      <IndicatorCard
        question="Quantas famílias estão com a gente?"
        answer={
          <>
            <span className="font-mono text-3xl font-bold">{active.families}</span> famílias ativas,
            com {centsLabel(active.monthlyCents)} por mês de receita equivalente.
          </>
        }
        howToRead="Conta as assinaturas ativas e os planos pagos à vista dos últimos 12 meses. O plano de 12 meses entra com o valor dividido por 12 em cada mês."
      >
        {active.families === 0 ? (
          <EmptyState title="Nenhuma família ativa ainda." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Oferta</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead className="text-right">Famílias</TableHead>
                <TableHead className="text-right">Por mês</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.activeByPlan.map((row) => (
                <TableRow key={`${row.offerId}:${row.intervalMonths}`}>
                  <TableCell>{offerName(row.offerId)}</TableCell>
                  <TableCell>{intervalLabel(row.intervalMonths)}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.families}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {centsLabel(row.monthlyEquivalentCents)}
                  </TableCell>
                </TableRow>
              ))}
              {stats.prepaid.map((row) => (
                <TableRow key={`prepaid:${row.offerId}`}>
                  <TableCell>{offerName(row.offerId)}</TableCell>
                  <TableCell>12 meses à vista</TableCell>
                  <TableCell className="text-right tabular-nums">{row.families}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {centsLabel(row.monthlyEquivalentCents)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
      <IndicatorCard
        question="As famílias que entram ficam?"
        answer="Quanto de cada turma de entrada segue ativa hoje."
        howToRead="Cada barra é o mês em que a família pagou o primeiro ciclo. A porcentagem é quantas daquelas famílias continuam com a assinatura ativa. Mês sem entrada fica sem barra."
      >
        {stats.cohorts.length === 0 ? (
          <EmptyState title="Ainda sem famílias que pagaram o primeiro ciclo." />
        ) : (
          <IndicatorBarChart
            categoryHeader="Mês de entrada"
            measure="Seguem ativas"
            points={stats.cohorts.map((cohort) => {
              const rate = cohortRetention(cohort)
              return {
                label: monthLabel(cohort.month),
                value: rate === null ? null : Math.round(rate * 100),
                display:
                  rate === null
                    ? 'Sem entradas'
                    : `${Math.round(rate * 100)}% (${cohort.active} de ${cohort.started})`,
              }
            })}
          />
        )}
      </IndicatorCard>
      <IndicatorCard
        question="Por que as famílias saem?"
        answer={`${stats.exits.total} ${stats.exits.total === 1 ? 'saída' : 'saídas'} no período.`}
        howToRead="O motivo é o que a família escolheu ao cancelar pela conta (é opcional). A origem diz quem cancelou: a própria família, a equipe ou a operadora do cartão."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right">Saídas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.exits.byReason.map((row) => (
                <TableRow key={row.reason ?? 'sem'}>
                  <TableCell>
                    {row.reason ? EXIT_REASON_LABELS[row.reason] : 'Não disse o motivo'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quem cancelou</TableHead>
                <TableHead className="text-right">Saídas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.exits.byOrigin.map((row) => (
                <TableRow key={row.origin ?? 'sem'}>
                  <TableCell>
                    {row.origin ? CANCELLATION_ORIGIN_LABELS[row.origin] : 'Sem registro'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </IndicatorCard>
      <IndicatorCard
        question="As cobranças estão em dia?"
        answer={
          <>
            {stats.charges.failed} recusadas, {stats.charges.expired} expiradas e{' '}
            {stats.charges.refunded} devolvidas no período. {stats.charges.openRecoveryCases} casos
            de regularização abertos agora.
          </>
        }
        reference="nenhum caso de regularização parado"
        status={stats.charges.openRecoveryCases === 0 ? 'ok' : 'atencao'}
        howToRead="Recusada é o cartão que não passou; expirada é o Pix ou boleto que venceu sem pagamento; devolvida é o estorno. Os casos abertos estão em Vendas, na aba Regularização."
      />
      <IndicatorCard
        question="Quem compra um curso avulso vira assinante?"
        answer="Compras avulsas que viraram assinatura em até 180 dias, por oferta."
        howToRead="Conta quem comprou um curso avulso no período e, em até 180 dias, assinou. A última coluna só atribui crédito quando o recibo liga esta compra à assinatura. Crédito de carteira sem origem comprovada, legado sem ponte ou prova divergente aparece como origem não qualificada, nunca zero presumido."
      >
        {stats.oneTimeToSubscription.length === 0 ? (
          <EmptyState title="Nenhuma compra avulsa no período." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Oferta avulsa</TableHead>
                <TableHead className="text-right">Compraram</TableHead>
                <TableHead className="text-right">Assinaram em 180 dias</TableHead>
                <TableHead className="text-right">Usaram o crédito</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.oneTimeToSubscription.map((row) => (
                <TableRow key={row.offerId ?? 'sem'}>
                  <TableCell>{offerName(row.offerId)}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.buyers}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.subscribedWithin180}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.usedCredit === null ? 'Origem não qualificada' : row.usedCredit}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
      <ConversionCard conversion={conversion} onRetry={reloadConversion} />
    </div>
  )
}

function ConversionCard({
  conversion,
  onRetry,
}: {
  conversion: Load<CampaignConversion>
  onRetry: () => void
}) {
  const howToRead =
    'Visitas qualificadas são as sessões do funil que começaram no período; compras são as que vieram dessas sessões em até 7 dias. Origem sem visita registrada não tem taxa.'
  if (conversion.state !== 'ready')
    return (
      <IndicatorCard
        question="De onde vêm as compras?"
        answer={<Loading state={conversion.state} what="as visitas do funil" onRetry={onRetry} />}
        howToRead={howToRead}
      />
    )
  const data = conversion.data
  if (!data.available)
    return (
      <IndicatorCard
        question="De onde vêm as compras?"
        answer="Ainda sem visitas registradas no período: a taxa aparece quando o funil registrar visitas."
        status="sem_dados"
        howToRead={howToRead}
      />
    )
  const total = conversionRate(data.summary.sessions, data.summary.paid)
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  return (
    <IndicatorCard
      question="De onde vêm as compras?"
      answer={`${data.summary.paid} compras de ${data.summary.sessions} visitas qualificadas (${percentLabel(total)}), de ${day(data.window.from)} a ${day(data.window.to)}. O funil lê até 92 dias, mesmo quando o período escolhido é maior.`}
      howToRead={howToRead}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Origem</TableHead>
            <TableHead>Campanha</TableHead>
            <TableHead className="text-right">Visitas</TableHead>
            <TableHead className="text-right">Compras</TableHead>
            <TableHead className="text-right">Taxa</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.campaigns.map((row) => (
            <TableRow key={`${row.source}:${row.campaign}`}>
              <TableCell>{row.source ?? 'Direto'}</TableCell>
              <TableCell>{row.campaign ?? 'Sem campanha'}</TableCell>
              <TableCell className="text-right tabular-nums">{row.sessions}</TableCell>
              <TableCell className="text-right tabular-nums">{row.paid}</TableCell>
              <TableCell className="text-right tabular-nums">
                {row.sessions > 0
                  ? percentLabel(conversionRate(row.sessions, row.paid))
                  : 'Sem visitas'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </IndicatorCard>
  )
}

// ── Aprendizagem ───────────────────────────────────────────────────────────────────────────

function LearningTab({ query }: { query: string }) {
  const [learning, reload] = useLoad<LearningIndicators>(`/api/admin/indicators/learning?${query}`)
  if (learning.state !== 'ready')
    return <Loading state={learning.state} what="os indicadores de aprendizagem" onRetry={reload} />
  const data = learning.data
  const activation = activationState(data.parentActivation)
  const bands = orderedBandCounts(data.bandCounts)
  // O professor (Lote 16) lê só o que é dos cursos dele: os números da plataforma não aparecem.
  const platformWide = data.scope === 'tudo'
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {platformWide
          ? 'Grupos com menos de 10 pessoas não aparecem, e nada aqui é listado por pessoa.'
          : 'Só os cursos em que você é autor ou revisor. Grupos com menos de 10 pessoas não aparecem, e nada aqui é listado por pessoa. As contas de teste da equipe podem entrar nestes números.'}
      </p>
      {platformWide && data.familyTrial ? (
        <IndicatorCard
          question="Como as famílias aproveitaram os sete dias?"
          answer="Famílias que ativaram o presente no período e já completaram os sete dias."
          howToRead="O uso considera o último registro diário de atividade no Kids dentro dos sete dias. A contratação conta o início de um pacote mensal ou anual nesse intervalo. Grupos pequenos ficam ocultos."
        >
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>Ativaram o presente</TableCell>
                <TableCell className="text-right tabular-nums">
                  {countLabel(data.familyTrial.activated)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Usaram o Kids</TableCell>
                <TableCell className="text-right tabular-nums">
                  {countLabel(data.familyTrial.used)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Iniciaram um pacote</TableCell>
                <TableCell className="text-right tabular-nums">
                  {countLabel(data.familyTrial.subscribed)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </IndicatorCard>
      ) : null}
      {platformWide ? <PlatformLearning data={data} activation={activation} bands={bands} /> : null}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
        <div className="min-w-0 space-y-1">
          <h2 className="font-display text-lg font-bold">Perfis pedagógicos</h2>
          <p className="text-sm text-muted-foreground">
            Consulte faixas no evento, objetivos do guia, registros humanos, apoios e cobertura.
          </p>
        </div>
        <Link className={buttonVariants({ variant: 'outline' })} href="/admin/indicadores/perfis">
          Ver recortes pedagógicos
        </Link>
      </Card>
      {data.coverage ? (
        <p className="text-sm text-muted-foreground">
          Os fatos das aulas abaixo exigem identidade canônica. A coorte comercial é legada; o
          histórico de faixas começa nos novos eventos. Fatos legados sem vínculo comprovado não
          recebem uma identidade por suposição.
        </p>
      ) : null}
      {data.coverage?.unqualifiedLessonFacts !== null &&
      data.coverage?.unqualifiedLessonFacts !== undefined &&
      data.coverage.unqualifiedLessonPeople !== null ? (
        <p className="text-sm text-muted-foreground">
          Pendentes de vínculo canônico neste período:{' '}
          {data.coverage.unqualifiedLessonFacts.toLocaleString('pt-BR')} fatos de{' '}
          {data.coverage.unqualifiedLessonPeople.toLocaleString('pt-BR')} pessoas. Esses fatos não
          comprovam ativação ou conclusão no recorte canônico.
        </p>
      ) : null}
      <CourseLearning data={data} />
    </div>
  )
}

function PlatformLearning({
  data,
  activation,
  bands,
}: {
  data: LearningIndicators
  activation: ReturnType<typeof activationState>
  bands: ReturnType<typeof orderedBandCounts>
}) {
  return (
    <>
      <IndicatorCard
        question="Os pais começam em até 7 dias?"
        answer={
          data.parentActivation.rate === null ? (
            'A ativação não está disponível: vínculo não comprovado ou proteção de privacidade neste recorte.'
          ) : (
            <>
              <span className="font-mono text-3xl font-bold">
                {percentLabel(data.parentActivation.rate)}
              </span>{' '}
              dos pais novos abriram ou concluíram uma aula em até 7 dias.
            </>
          )
        }
        reference={`${Math.round(PARENT_ACTIVATION_REFERENCE * 100)}% dos pais novos`}
        status={
          activation === 'sem_dados'
            ? 'sem_dados'
            : activation === 'na_referencia'
              ? 'ok'
              : 'atencao'
        }
        howToRead="Esta é uma medição parcial dos acessos legados por entitlement, não de toda a ativação nativa. Pai novo é o adulto cujo primeiro acesso legado a um curso da Família começou no período e já passou dos 7 dias (quem entrou nesta semana espera a próxima leitura). Ele começou se abriu ou concluiu uma aula de curso da Família em até 7 dias. O uso só da criança não conta. O total precisa alcançar 10 pais. Numerador e porcentagem ficam ocultos quando revelariam um grupo positivo menor que 10, inclusive por subtração."
      >
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Pais novos</TableCell>
              <TableCell className="text-right tabular-nums">
                {countLabel(data.parentActivation.newParents)}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Começaram em até 7 dias</TableCell>
              <TableCell className="text-right tabular-nums">
                {countLabel(data.parentActivation.activated)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </IndicatorCard>
      <IndicatorCard
        question="As crianças estão usando a plataforma?"
        answer="Minutos de uso da área da criança, por semana."
        howToRead="Cada barra soma o tempo das crianças na área delas naquela semana (de segunda a domingo). Semana com menos de 10 crianças ativas fica sem número."
      >
        <IndicatorBarChart
          categoryHeader="Semana que começa em"
          measure="Minutos"
          points={data.weeklyUsage.map((week) => ({
            label: shortDayLabel(week.weekStart),
            value: week.minutes,
            display:
              week.minutes === null
                ? 'Menos de 10 crianças'
                : `${week.minutes.toLocaleString('pt-BR')} min, ${countLabel(week.activeChildren)} crianças`,
          }))}
        />
      </IndicatorCard>
      <IndicatorCard
        question="Em que faixa estão as crianças?"
        answer="Quantas crianças em cada faixa, hoje."
        howToRead="Cada criança aparece na faixa que vale para ela agora: a da idade ou, numa turma vigente, a da turma. A criança sem data de nascimento não entra. Faixa com menos de 10 crianças fica sem número."
      >
        {bands.length === 0 ? (
          <EmptyState title="Nenhuma criança com faixa ainda." />
        ) : (
          <IndicatorBarChart
            categoryHeader="Faixa"
            measure="Crianças"
            points={bands.map((row) => ({
              label: row.label,
              value: row.children,
              display: countLabel(row.children),
            }))}
          />
        )}
      </IndicatorCard>
      <IndicatorCard
        question="As atividades chegam ao fim?"
        answer="As atividades das bibliotecas começadas no período, pela etapa em que estão."
        howToRead="Conta as tentativas, não as pessoas: a mesma criança pode começar mais de uma. O número de tentativas só aparece quando pelo menos 10 pessoas distintas sustentam a etapa."
      >
        {data.activitySteps.length === 0 ? (
          <EmptyState title="Nenhuma atividade começada no período." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Etapa</TableHead>
                <TableHead className="text-right">Tentativas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.activitySteps.map((step) => (
                <TableRow key={step.state}>
                  <TableCell>{ACTIVITY_STEP_LABELS[step.state] ?? step.state}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {countLabel(step.attempts)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
    </>
  )
}

function CourseLearning({ data }: { data: LearningIndicators }) {
  return (
    <>
      <IndicatorCard
        question="Que nota as famílias dão aos cursos?"
        answer="A nota média de cada curso com pelo menos 10 avaliações nativas, das menores para as maiores."
        howToRead="A nota vai de 0,5 a 5. São consideradas opiniões nativas por pessoa e curso; candidatas legadas sem classificação não entram. Curso com menos de 10 avaliações qualificadas não aparece."
      >
        {data.courseRatings.length === 0 ? (
          <EmptyState title="Nenhum curso com 10 avaliações nativas qualificadas." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Curso</TableHead>
                <TableHead className="text-right">Nota média</TableHead>
                <TableHead className="text-right">Avaliações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.courseRatings.map((row) => (
                <TableRow key={row.courseId}>
                  <TableCell>{row.title}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.average.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.ratings}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
      <IndicatorCard
        question="Em que aula os alunos param?"
        answer="Em cada curso, a aula com a maior queda de quem chega ao fim, da aula anterior para ela."
        howToRead="A queda está em pontos: se 80% de quem começou o curso concluiu a aula anterior e 60% concluiu esta, a queda é de 20 pontos. Quando menos de 10 pessoas concluíram a aula, o número exato não aparece e a queda vem como o mínimo garantido (pelo menos). A aba Saúde do curso mostra o caminho inteiro."
      >
        {data.biggestDrops.length === 0 ? (
          <EmptyState title="Nenhuma queda para mostrar (ou cursos com menos de 10 alunos)." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Curso</TableHead>
                <TableHead>Aula</TableHead>
                <TableHead className="text-right">Queda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.biggestDrops.map((row) => (
                <TableRow key={row.courseId}>
                  <TableCell>
                    <Link
                      className="underline-offset-2 hover:underline"
                      href={`/admin/membros/cursos/${row.courseId}?aba=saude`}
                    >
                      {row.courseTitle}
                    </Link>
                  </TableCell>
                  <TableCell>{row.lessonTitle}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.atLeast ? `pelo menos ${dropLabel(row.drop)}` : dropLabel(row.drop)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
      <IndicatorCard
        question="Sobre o que são as dúvidas?"
        answer={
          data.questionsAsked === null
            ? 'O volume de perguntas não é exibido neste recorte para preservar grupos pequenos.'
            : `${data.questionsAsked.toLocaleString('pt-BR')} ${data.questionsAsked === 1 ? 'pergunta' : 'perguntas'} nas aulas no período. Abaixo, os assuntos da triagem com mais perguntas.`
        }
        howToRead="O assunto é o que a equipe escreveu ao agrupar as perguntas em Dúvidas das aulas. Pergunta ainda sem grupo não entra na lista de assuntos. A contagem exige ao menos 10 pessoas; um assunto também fica oculto se o complemento permitir reconstruir um grupo positivo menor que 10."
      >
        {data.questionTopics.length === 0 ? (
          <EmptyState title="Nenhum assunto com volume suficiente para exibição neste recorte." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assunto</TableHead>
                <TableHead>Aula</TableHead>
                <TableHead className="text-right">Perguntas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.questionTopics.map((row) => (
                <TableRow key={row.groupId}>
                  <TableCell>{row.subject}</TableCell>
                  <TableCell>
                    {row.lessonTitle} ({row.courseTitle})
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.questions}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </IndicatorCard>
    </>
  )
}

// ── Operação ───────────────────────────────────────────────────────────────────────────────

function OperationTab() {
  const [caixa, reloadCaixa] = useLoad<CaixaResponse>('/api/admin/caixa')
  const [usage, reloadUsage] = useLoad<{ studioCosts?: StudioCostRow[] }>(
    `/api/members/ai-usage?month=${currentMonthSaoPaulo()}&excludeTests=true`,
  )
  const [settings, reloadSettings] = useLoad<TeamSettingsView>('/api/team/settings')
  const [hours, reloadHours] = useLoad<TeamHoursView>('/api/team/hours')
  const [report, reloadReport] = useLoad<BusinessReportView>(
    `/api/admin/business/stats?${periodQuery(30)}`,
  )
  const rows = caixa.state === 'ready' ? queueHealth(caixa.data.queues, caixa.data.items) : []
  const overdue = rows.reduce((sum, row) => sum + row.overdue, 0)
  const configurationUnknown = caixa.state === 'ready' && caixa.data.teamConfigPartial
  const partial =
    caixa.state === 'ready' &&
    (caixa.data.totalPartial || configurationUnknown || rows.some((row) => row.partial))
  const queueAnswer = () => {
    if (caixa.state !== 'ready')
      return <Loading state={caixa.state} what="as filas da Caixa" onRetry={reloadCaixa} />
    if (configurationUnknown)
      return 'Leitura incompleta: não foi possível conferir os prazos configurados das filas.'
    if (partial && overdue === 0)
      return 'Leitura incompleta: não é possível confirmar que todas as filas estão no prazo.'
    const observed =
      overdue === 0
        ? 'Nenhum item passou do prazo.'
        : `${overdue} ${overdue === 1 ? 'item passou' : 'itens passaram'} do prazo da fila.`
    return partial
      ? `Leitura incompleta: pelo menos ${observed} Pode haver outros itens vencidos.`
      : observed
  }
  return (
    <div className="space-y-4">
      <IndicatorCard
        question="As filas estão dentro do prazo?"
        answer={queueAnswer()}
        reference="zero itens vencidos"
        status={
          caixa.state === 'ready'
            ? configurationUnknown || (partial && overdue === 0)
              ? 'sem_dados'
              : overdue === 0
                ? 'ok'
                : 'atencao'
            : undefined
        }
        howToRead="Cada fila da Caixa tem um prazo em horas (Equipe e filas). Vencido é o item que esperou mais que o prazo. Fila marcada como incompleta teve alguma fonte fora do ar."
      >
        {caixa.state === 'ready' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fila</TableHead>
                <TableHead className="text-right">Esperando</TableHead>
                <TableHead className="text-right">Vencidos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell>
                    <Link className="underline-offset-2 hover:underline" href="/admin/caixa">
                      {row.label}
                    </Link>
                    {row.partial ? (
                      <span className="ml-2 text-xs text-muted-foreground">(incompleta)</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {configurationUnknown ? 'Não conferido' : row.overdue}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </IndicatorCard>
      <HoursCard hours={hours} onRetry={reloadHours} />
      <CostCard
        usage={usage}
        settings={settings}
        report={report}
        onRetry={() => {
          reloadUsage()
          reloadSettings()
          reloadReport()
        }}
      />
    </div>
  )
}

function HoursCard({ hours, onRetry }: { hours: Load<TeamHoursView>; onRetry: () => void }) {
  const question = 'A equipe está dentro das horas?'
  const howToRead =
    'A primeira submissão da semana corrente congela a capacidade da equipe; alterações posteriores no cadastro passam à base da próxima semana. O histórico sem captura permanece sem capacidade conhecida. Zero também precisa ser submetido. A carga abaixo de 80% só é confirmada quando toda a coorte submeteu; carga já acima do limite pode alertar mesmo incompleta. Duas semanas consecutivas acima pedem reforço.'
  if (hours.state !== 'ready')
    return (
      <IndicatorCard
        question={question}
        answer={<Loading state={hours.state} what="as horas da equipe" onRetry={onRetry} />}
        howToRead={howToRead}
      />
    )
  const view = hours.data
  const current = view.weeks.at(-1)
  const planned = current?.planned ?? null
  const text = REINFORCEMENT_TEXT[view.reinforcement]
  return (
    <IndicatorCard
      question={question}
      answer={`${text.label}. Nesta semana, ${current?.recorded ? `${hoursLabel(current.hours)} registradas até agora` : 'ainda não há submissões'}.`}
      reference={
        planned === null
          ? 'Sem capacidade histórica qualificada para esta semana'
          : `até ${hoursLabel(teamHoursLimit(planned))} por semana (80% de ${hoursLabel(teamCapacity(planned))} planejadas)`
      }
      status={
        view.reinforcement === 'indisponivel'
          ? 'sem_dados'
          : view.reinforcement === 'ok'
            ? 'ok'
            : view.reinforcement === 'reforco'
              ? 'critico'
              : 'atencao'
      }
      howToRead={howToRead}
    >
      <IndicatorBarChart
        categoryHeader="Semana que começa em"
        measure="Horas da equipe"
        points={view.weeks.map((week) => ({
          label: shortDayLabel(week.weekStart),
          value: week.recorded ? week.hours : null,
          display: week.recorded
            ? `${hoursLabel(week.hours)}${week.planned === null ? ' — capacidade desconhecida' : ` de ${hoursLabel(teamHoursLimit(week.planned))}`}${week.complete ? '' : ' — submissões incompletas'}`
            : 'Sem registro',
        }))}
      />
    </IndicatorCard>
  )
}

function CostCard({
  usage,
  settings,
  report,
  onRetry,
}: {
  usage: Load<{ studioCosts?: StudioCostRow[] }>
  settings: Load<TeamSettingsView>
  report: Load<BusinessReportView>
  onRetry: () => void
}) {
  const question = 'Quanto custa o Studio por família?'
  const reference = `até ${brl(FAMILY_COST_REFERENCE_BRL)} por família no mês, e nunca prejuízo`
  const howToRead =
    'Soma o que a chave do Sistema Zero pagou no Estúdio no mês até hoje (ajuda do Zappy e construção), sem o uso da equipe, das contas marcadas como teste e sem o que o responsável paga com a própria chave. Converte pela cotação de Equipe e filas e divide pelas famílias ativas. Os créditos do Pensa e do Mural não têm custo em dólar registrado e ficam fora.'
  const failed = [usage, settings, report].some((load) => load.state === 'error')
  if (failed || [usage, settings, report].some((load) => load.state === 'loading'))
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        answer={
          <Loading
            state={failed ? 'error' : 'loading'}
            what="o custo de IA por família"
            onRetry={onRetry}
          />
        }
        howToRead={howToRead}
      />
    )
  if (usage.state !== 'ready' || settings.state !== 'ready' || report.state !== 'ready') return null
  if (report.data.catalogPartial)
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        status="sem_dados"
        answer="O catálogo não respondeu por inteiro; a população de famílias ainda não pode ser conferida."
        howToRead={howToRead}
      />
    )
  // Sem a leitura de custos do Estúdio neste ambiente, o custo não é zero: é desconhecido.
  if (!usage.data.studioCosts)
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        status="sem_dados"
        answer="O custo do Estúdio não está disponível neste ambiente."
        howToRead={howToRead}
      />
    )
  const families = activeFamilies(report.data.stats)
  const cost = familyCost({
    studioCosts: usage.data.studioCosts,
    families: families.families,
    rateCents: settings.data.usdBrlRateCents,
  })
  const dollars = (cost.microUsd / 1_000_000).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'USD',
  })
  if (cost.state === 'incompleto')
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        status="sem_dados"
        answer={`${dollars} confirmados no Studio; ainda há chamadas com custo incerto. O custo por família não está confirmado.`}
        howToRead={howToRead}
      />
    )
  if (cost.state === 'sem_cotacao')
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        status="sem_dados"
        answer={
          <>
            {dollars} no mês até hoje. Para ver em reais, a administração configura a cotação do
            dólar em{' '}
            <Link className="underline" href="/admin/equipe">
              Equipe e filas
            </Link>
            .
          </>
        }
        howToRead={howToRead}
      />
    )
  if (cost.state === 'sem_familias')
    return (
      <IndicatorCard
        question={question}
        reference={reference}
        status="sem_dados"
        answer={`${dollars} no mês até hoje, e nenhuma família ativa para dividir.`}
        howToRead={howToRead}
      />
    )
  const revenuePerFamily = families.monthlyCents / 100 / cost.families
  const loss = cost.perFamilyBrl > revenuePerFamily
  return (
    <IndicatorCard
      question={question}
      reference={reference}
      status={cost.withinReference && !loss ? 'ok' : 'atencao'}
      answer={
        <>
          <span className="font-mono text-3xl font-bold">{brl(cost.perFamilyBrl)}</span> por família
          no mês até hoje.
          {loss ? ' O custo passou da receita por família.' : null}
        </>
      }
      howToRead={howToRead}
    >
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Custo do Estúdio no mês, em dólar</TableCell>
            <TableCell className="text-right tabular-nums">{dollars}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Cotação</TableCell>
            <TableCell className="text-right tabular-nums">{centsLabel(cost.rateCents)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Custo em reais</TableCell>
            <TableCell className="text-right tabular-nums">{brl(cost.totalBrl)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Famílias ativas</TableCell>
            <TableCell className="text-right tabular-nums">{cost.families}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Receita por família no mês</TableCell>
            <TableCell className="text-right tabular-nums">{brl(revenuePerFamily)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </IndicatorCard>
  )
}
