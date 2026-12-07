'use client'

import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView } from '@sistemazero/core/band-authoring'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Pagination } from '@sistemazero/ui/pagination'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Download } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { FamiliasTabs } from '@/components/admin/section-tabs'
import { TableSkeletonRows } from '@/components/admin/table-skeleton'
import { type ApiError, apiGet } from '@/lib/api'
import {
  divisionLabel,
  leagueAbsenceLabel,
  monthLabel,
  positionHeader,
  positionLabel,
  rankingStateLabel,
  type ScoreboardPage,
  type ScoreboardPeriod,
  type ScoreboardRow,
  scoreboardCsvRows,
} from '@/lib/band-scoreboard'
import { bandName } from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'
import { relativeCivilDayLabel } from '@/lib/format'
import { createForegroundPriority, runLatestForeground } from '@/lib/latest-wins'
import { loadAllPages } from '@/lib/load-all-pages'
import { downloadCsv } from '@/lib/referral-origin'

const LIMIT = 50
const PILL = 'inline-flex h-10 items-center rounded-full border px-4 text-[15px] font-bold'
const PILL_ON = 'border-foreground bg-foreground text-background'
const PILL_OFF = 'border-border bg-card text-foreground hover:bg-muted'
const TAG = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold'
const DIVISION_TAG: Record<string, string> = {
  bronze: 'bg-orange-100 text-orange-900 dark:bg-orange-950/50 dark:text-orange-200',
  prata: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
  ouro: 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
  platina: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-200',
  diamante: 'bg-violet-100 text-violet-900 dark:bg-violet-950/50 dark:text-violet-200',
}
const TAG_MUTED = 'bg-muted text-muted-foreground'
const TAG_SHOWN = 'bg-success/15 text-success-foreground'

const SP_MONTH = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
})

/** O mês corrente em São Paulo (`m:2026-12`), para o rótulo do botão antes da primeira leitura. */
function currentMonthKey(now = new Date()): string {
  return `m:${SP_MONTH.format(now)}`
}

/**
 * Famílias › XP e liga (trilhas por faixa, U4, prancha GA-Liga): o placar de cada faixa, do jeito
 * que as crianças veem (o ranking do mês na faixa e a liga da semana), mais quem está fora do
 * ranking e por quê. Só leitura; a planilha baixa a faixa inteira no período escolhido.
 */
export function BandScoreboardContent() {
  const [band, setBand] = useState<AgeBand>(AGE_BANDS[0])
  const [period, setPeriod] = useState<ScoreboardPeriod>('month')
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<ScoreboardPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [bands, setBands] = useState<AgeBandSettingsView[] | null>(null)
  const loadAuthority = useRef(createForegroundPriority()).current

  // Os nomes das faixas como a autoria editou (sem eles, os nomes padrão do core).
  useEffect(() => {
    const controller = new AbortController()
    apiGet<{ bands: AgeBandSettingsView[] }>('/api/members/faixas', { signal: controller.signal })
      .then((catalog) => setBands(catalog.bands))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    await runLatestForeground(
      loadAuthority,
      () =>
        apiGet<ScoreboardPage>(
          `/api/admin/ranking/faixa?${new URLSearchParams({ band, period, limit: String(LIMIT), offset: String(offset) })}`,
        ),
      {
        onSuccess: (next) => {
          setPage(next)
          setLoadFailed(false)
        },
        onError: (error) => {
          setLoadFailed(true)
          toast.error((error as ApiError).message ?? 'Não conseguimos carregar o placar.')
        },
        onSettled: () => setLoading(false),
      },
    )
  }, [band, loadAuthority, offset, period])

  useEffect(() => {
    void load()
    return () => loadAuthority.invalidate()
  }, [load, loadAuthority])

  // A leitura de outra faixa ou de outro período não aparece enquanto a nova carrega.
  const view = page && page.band === band && page.period.kind === period ? page : null
  const name = bandName(bands, band)
  const monthName = monthLabel(view?.period.kind === 'month' ? view.period.key : currentMonthKey())
  const periodLabel = period === 'month' ? (monthName ?? 'Este mês') : 'Esta semana'

  async function download() {
    setDownloading(true)
    try {
      const rows = await loadAllPages<ScoreboardRow>(async (from, limit) => {
        const next = await apiGet<ScoreboardPage>(
          `/api/admin/ranking/faixa?${new URLSearchParams({ band, period, limit: String(limit), offset: String(from) })}`,
        )
        return { items: next.items, total: next.total }
      })
      downloadCsv(
        `xp-e-liga-${band}-${period === 'month' ? (view?.period.key ?? currentMonthKey()).slice(2) : 'semana'}.csv`,
        scoreboardCsvRows(rows, { bandName: name, period, periodLabel }),
      )
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não conseguimos montar a planilha.')
    } finally {
      setDownloading(false)
    }
  }

  const counts = view?.counts ?? null
  return (
    <div className="space-y-6">
      <AdminHeader
        title="XP e liga"
        description="O placar de cada faixa, do jeito que as crianças veem, mais quem está fora do ranking."
        action={
          <Button
            variant="outline"
            onClick={() => void download()}
            disabled={downloading || !view || view.total === 0}
          >
            <Download className="size-4" />
            {downloading ? 'Montando a planilha…' : 'Baixar planilha'}
          </Button>
        }
      />
      <FamiliasTabs />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Faixa" className="flex flex-wrap gap-2">
          {AGE_BANDS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === band}
              onClick={() => {
                setBand(item)
                setOffset(0)
              }}
              className={cn(PILL, item === band ? PILL_ON : PILL_OFF)}
            >
              {bandName(bands, item)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
          {(['month', 'week'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === period}
              onClick={() => {
                setPeriod(item)
                setOffset(0)
              }}
              className={cn(PILL, item === period ? PILL_ON : PILL_OFF)}
            >
              {item === 'month' ? (monthName ?? 'Este mês') : 'Esta semana'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatNumber value={counts?.inBand} label="crianças na faixa" />
        <StatNumber value={counts?.shown} label="no ranking" />
        <StatNumber
          value={counts?.hiddenByFamily}
          label="fora, por escolha da família"
          hint={
            counts && counts.hiddenByBandDefault > 0
              ? `e ${counts.hiddenByBandDefault} fora pelo padrão da faixa`
              : undefined
          }
        />
        <StatNumber
          value={counts?.inLeague}
          label="na liga nesta semana"
          hint={
            counts && counts.inLeague > 0
              ? `em ${counts.leagueDivisions} ${counts.leagueDivisions === 1 ? 'divisão' : 'divisões'}`
              : undefined
          }
        />
      </div>

      <Card className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">{positionHeader(period)}</TableHead>
              <TableHead>Criança</TableHead>
              <TableHead>{period === 'month' ? 'XP do mês' : 'XP da semana'}</TableHead>
              <TableHead>Liga</TableHead>
              <TableHead>XP total</TableHead>
              <TableHead>Ranking</TableHead>
              <TableHead>Última atividade</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && !view ? (
              <TableSkeletonRows columns={7} />
            ) : loadFailed && !view ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <LoadError what="o placar" onRetry={() => void load()} />
                </TableCell>
              </TableRow>
            ) : !view || view.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState
                    title={`Nenhuma criança na faixa ${name} por aqui.`}
                    description="Entram as crianças da faixa que já ganharam XP e têm a conta com acesso."
                  />
                </TableCell>
              </TableRow>
            ) : (
              view.items.map((row) => (
                <ScoreboardTableRow key={row.profileId} row={row} period={period} />
              ))
            )}
          </TableBody>
        </Table>
        <p className="border-border border-t px-4 py-3 text-muted-foreground text-xs">
          Quem está fora do ranking continua ganhando XP; aqui a equipe vê, as crianças não.
        </p>
      </Card>

      {view ? (
        <Pagination total={view.total} limit={LIMIT} offset={offset} onChange={setOffset} />
      ) : null}
    </div>
  )
}

function StatNumber({ value, label, hint }: { value?: number; label: string; hint?: string }) {
  return (
    <Card className="space-y-1 p-5">
      <div className="font-display text-[28px] font-bold tabular-nums leading-tight">
        {value === undefined ? '—' : value.toLocaleString('pt-BR')}
      </div>
      <div className="text-muted-foreground text-sm">{label}</div>
      {hint ? <div className="text-muted-foreground text-xs">{hint}</div> : null}
    </Card>
  )
}

function ScoreboardTableRow({ row, period }: { row: ScoreboardRow; period: ScoreboardPeriod }) {
  return (
    <TableRow className="hover:bg-muted/50">
      <TableCell
        className={cn('tabular-nums', row.position === null && 'text-muted-foreground text-sm')}
      >
        {positionLabel(row, period)}
      </TableCell>
      <TableCell>
        <Link href={row.href} className="block">
          <span className="block font-medium">{row.name ?? 'Nome não disponível'}</span>
          {row.accountName ? (
            <span className="block text-muted-foreground text-xs">{row.accountName}</span>
          ) : null}
        </Link>
      </TableCell>
      <TableCell className="tabular-nums">{row.periodXp.toLocaleString('pt-BR')}</TableCell>
      <TableCell>
        {row.division ? (
          <span className={cn(TAG, DIVISION_TAG[row.division] ?? TAG_MUTED)}>
            {divisionLabel(row.division)}
          </span>
        ) : (
          <span className={cn(TAG, TAG_MUTED)}>{leagueAbsenceLabel(row)}</span>
        )}
      </TableCell>
      <TableCell className="tabular-nums">{row.totalXp.toLocaleString('pt-BR')}</TableCell>
      <TableCell>
        <span className={cn(TAG, row.ranking.state === 'shown' ? TAG_SHOWN : TAG_MUTED)}>
          {rankingStateLabel(row.ranking.state)}
        </span>
      </TableCell>
      <TableCell className="text-muted-foreground">
        {relativeCivilDayLabel(row.lastActivityDate) ?? 'sem atividade'}
      </TableCell>
    </TableRow>
  )
}
