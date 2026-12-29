'use client'

import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, LearningAreaView } from '@sistemazero/core/band-authoring'
import {
  BAND_TRACK_LOOSE_ACTIVITIES_LIMIT,
  type BandTrackLooseActivity,
  type BandTrackMatrixView,
  type BandTrackSummary,
  bandTrackLibraryProgress,
} from '@sistemazero/core/band-tracks'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Route, Search } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useMemo, useState } from 'react'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { bandName, trackHref, trackSummaryLine, tracksForItem } from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'
import { canWriteRole } from '@/lib/types'
import { FaixasHeader, Loading, Panel, useRead } from '../faixas-shared'

type Catalog = { bands: AgeBandSettingsView[]; areas: LearningAreaView[] }
type Tab = 'activity' | 'library'

/** "2 de março" (a data de publicação, sem o ano). */
export function publishedLabel(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso))
}

/** Os filtros da lista: o texto (no nome da atividade), a biblioteca e a faixa. */
export function filterLoose(
  items: readonly BandTrackLooseActivity[],
  filter: { tab: Tab; query: string; libraryId: string; band: string },
): BandTrackLooseActivity[] {
  const term = filter.query.trim().toLocaleLowerCase('pt-BR')
  return items.filter(
    (item) =>
      item.kind === filter.tab &&
      (term === '' || item.title.toLocaleLowerCase('pt-BR').includes(term)) &&
      (filter.libraryId === '' || item.libraryId === filter.libraryId) &&
      (filter.band === '' ||
        (filter.band === 'sem-faixa' ? item.ageBand === null : item.ageBand === filter.band)),
  )
}

/**
 * Atividades fora de trilha (Marco B, prancha ADM-2). A criança só chega a uma atividade pela
 * trilha (sozinha ou com a biblioteca inteira): esta lista mostra o que ainda falta encaixar, com
 * filtros, a aba das bibliotecas inteiras e o diálogo "Pôr numa trilha" com as trilhas da faixa.
 * Escolher a trilha abre o editor dela com a etapa no fim, para salvar.
 */
export function ForaDeTrilhaClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const catalog = useRead<Catalog>('/api/members/faixas')
  const matrix = useRead<BandTrackMatrixView>('/api/members/faixas/trilhas')
  const [tab, setTab] = useState<Tab>('activity')
  const [query, setQuery] = useState('')
  const [libraryId, setLibraryId] = useState('')
  const [band, setBand] = useState('')
  const [placing, setPlacing] = useState<BandTrackLooseActivity | null>(null)
  const searchId = useId()

  const bands = catalog.load.state === 'ready' ? catalog.load.data.bands : null
  const all = matrix.load.state === 'ready' ? (matrix.load.data.activitiesWithoutTrack ?? []) : []
  const libraries = useMemo(
    () =>
      [...new Map(all.map((item) => [item.libraryId, item.libraryTitle])).entries()].sort((a, b) =>
        a[1].localeCompare(b[1], 'pt-BR'),
      ),
    [all],
  )
  const counts = {
    activity: all.filter((item) => item.kind === 'activity').length,
    library: all.filter((item) => item.kind === 'library').length,
  }
  const shown = filterLoose(all, { tab, query, libraryId, band })

  return (
    <div className="space-y-6">
      <FaixasHeader
        action={
          <Link href="/admin/faixas/matriz" className={buttonVariants({ variant: 'outline' })}>
            <Route aria-hidden />
            Abrir a matriz
          </Link>
        }
      />
      <div className="space-y-1">
        <h2 className="font-display text-3xl font-bold">Atividades fora de trilha</h2>
        <p className="max-w-3xl text-muted-foreground">
          Atividades publicadas que ainda não estão em nenhuma trilha. A criança só vê uma atividade
          quando ela entra numa trilha, sozinha ou com a biblioteca inteira.
        </p>
      </div>
      {canWrite ? null : <ReadOnlyNotice />}
      {catalog.load.state === 'loading' || matrix.load.state === 'loading' ? (
        <Loading what="as atividades fora de trilha" />
      ) : catalog.load.state === 'error' || matrix.load.state === 'error' ? (
        <LoadError
          what="as atividades fora de trilha"
          onRetry={() => {
            catalog.reload()
            matrix.reload()
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={searchId} className="relative min-w-[16rem] flex-1">
              <span className="sr-only">Procurar atividade</span>
              <Search
                aria-hidden
                className="-translate-y-1/2 absolute top-1/2 left-3 size-4 text-muted-foreground"
              />
              <Input
                id={searchId}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Procurar atividade"
                className="pl-9"
              />
            </label>
            <Select
              aria-label="Biblioteca"
              value={libraryId}
              onChange={(event) => setLibraryId(event.target.value)}
              className="w-auto min-w-[14rem]"
            >
              <option value="">Biblioteca: todas</option>
              {libraries.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Faixa"
              value={band}
              onChange={(event) => setBand(event.target.value)}
              className="w-auto min-w-[12rem]"
            >
              <option value="">Faixa: todas</option>
              {AGE_BANDS.map((item) => (
                <option key={item} value={item}>
                  {bandName(bands, item)}
                </option>
              ))}
              <option value="sem-faixa">Sem faixa ainda</option>
            </Select>
            <div role="tablist" aria-label="O que mostrar" className="flex gap-1">
              {(
                [
                  ['activity', `Atividades (${counts.activity})`],
                  ['library', `Bibliotecas inteiras (${counts.library})`],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className={cn(
                    'border-b-2 px-4 py-2 font-bold text-sm',
                    tab === value
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Panel>
            {shown.length === 0 ? (
              <EmptyState
                title={
                  all.length === 0
                    ? 'Tudo encaixado'
                    : tab === 'library'
                      ? 'Nenhuma biblioteca com estes filtros'
                      : 'Nenhuma atividade com estes filtros'
                }
                description={
                  all.length === 0
                    ? 'Todas as atividades no ar estão em alguma trilha.'
                    : 'Mude a busca, a biblioteca ou a faixa.'
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-[15px]">
                  <thead>
                    <tr className="border-border border-b text-left text-[13px] font-bold uppercase tracking-wide">
                      <th className="px-3 py-2">
                        {tab === 'library' ? 'Biblioteca' : 'Atividade'}
                      </th>
                      <th className="px-3 py-2">
                        {tab === 'library' ? 'Atividades' : 'Biblioteca'}
                      </th>
                      <th className="px-3 py-2">Faixa</th>
                      <th className="px-3 py-2">Publicada em</th>
                      <th className="px-3 py-2">
                        <span className="sr-only">Ação</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((item) => (
                      <tr
                        key={`${item.kind}:${item.id}`}
                        className="border-border border-b last:border-0"
                      >
                        <th scope="row" className="px-3 py-3 text-left font-bold">
                          {item.title}
                        </th>
                        <td className="px-3 py-3">
                          {item.kind === 'library'
                            ? bandTrackLibraryProgress(0, item.activities ?? 0)
                            : item.libraryTitle}
                        </td>
                        <td className="px-3 py-3">
                          {item.ageBand ? (
                            <span className="rounded-full bg-muted px-2.5 py-1 text-[13px] font-bold">
                              {bandName(bands, item.ageBand)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#fff3c4] px-2.5 py-1 text-[#7a4100] text-[13px] font-bold">
                              {item.kind === 'library' ? 'várias faixas' : 'sem faixa ainda'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">{publishedLabel(item.publishedAt)}</td>
                        <td className="px-3 py-3 text-right">
                          {item.ageBand || item.kind === 'library' ? (
                            <Button
                              variant="outline"
                              disabled={!canWrite}
                              onClick={() => setPlacing(item)}
                            >
                              <Route aria-hidden />
                              Pôr numa trilha
                            </Button>
                          ) : (
                            <Link
                              href="/admin/bibliotecas"
                              className={buttonVariants({ variant: 'outline' })}
                            >
                              Dar faixa
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {all.length >= BAND_TRACK_LOOSE_ACTIVITIES_LIMIT ? (
              <p className="text-muted-foreground text-xs">
                A lista mostra as {BAND_TRACK_LOOSE_ACTIVITIES_LIMIT} primeiras, em ordem
                alfabética.
              </p>
            ) : null}
          </Panel>
        </>
      )}
      {placing && matrix.load.state === 'ready' ? (
        <PlaceInTrackDialog
          item={placing}
          tracks={matrix.load.data.tracks}
          bands={bands}
          onClose={() => setPlacing(null)}
        />
      ) : null}
    </div>
  )
}

/** As trilhas onde a etapa pode entrar: as do Kids da faixa dela (na biblioteca sem faixa única, todas). */
export function placeCandidates(
  tracks: readonly BandTrackSummary[],
  item: Pick<BandTrackLooseActivity, 'kind' | 'ageBand'>,
): BandTrackSummary[] {
  if (item.ageBand) return tracksForItem(tracks, { kind: item.kind, ageBand: item.ageBand })
  return item.kind === 'library'
    ? tracks.filter((track) => !track.archived && track.audience === 'kids')
    : []
}

function PlaceInTrackDialog({
  item,
  tracks,
  bands,
  onClose,
}: {
  item: BandTrackLooseActivity
  tracks: readonly BandTrackSummary[]
  bands: readonly AgeBandSettingsView[] | null
  onClose: () => void
}) {
  const router = useRouter()
  const candidates = placeCandidates(tracks, item)
  const [chosen, setChosen] = useState<string | null>(candidates[0]?.id ?? null)
  const bandLabel = item.ageBand ? bandName(bands, item.ageBand as AgeBand) : null
  const append = `${item.kind}:${item.id}`
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Pôr numa trilha: ${item.title}`}
      description={
        bandLabel
          ? `Trilhas da faixa ${bandLabel}. ${item.kind === 'library' ? 'A biblioteca' : 'A atividade'} entra no fim; a ordem muda no editor da trilha.`
          : 'Trilhas do Kids. Numa trilha com faixa, a criança vê as atividades da faixa da trilha; o servidor confere ao salvar.'
      }
      footer={
        <>
          <Link
            href={
              item.ageBand
                ? `/admin/faixas/trilhas/nova?${new URLSearchParams({ faixa: item.ageBand })}`
                : '/admin/faixas/trilhas/nova'
            }
            className={buttonVariants({ variant: 'outline' })}
          >
            Nova trilha
          </Link>
          <Button
            disabled={!chosen}
            onClick={() => {
              if (chosen)
                router.push(`${trackHref(chosen)}?${new URLSearchParams({ acrescentar: append })}`)
            }}
          >
            Escolher
          </Button>
        </>
      }
    >
      {candidates.length === 0 ? (
        <p className="text-sm">
          {bandLabel
            ? `Ainda não há trilha do Kids na faixa ${bandLabel}.`
            : 'Ainda não há trilha do Kids.'}
        </p>
      ) : (
        <fieldset className="space-y-2">
          <legend className="sr-only">Trilhas</legend>
          {candidates.map((track) => (
            <label
              key={track.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3',
                chosen === track.id ? 'border-primary bg-primary/5' : 'border-border',
              )}
            >
              <input
                type="radio"
                name="trilha"
                value={track.id}
                checked={chosen === track.id}
                onChange={() => setChosen(track.id)}
                className="size-5 accent-primary"
              />
              <span className="min-w-0">
                <span className="block font-bold">{track.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {trackSummaryLine(track)}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </Dialog>
  )
}
