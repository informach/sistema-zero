'use client'

import { AGE_BANDS } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, LearningAreaView } from '@sistemazero/core/band-authoring'
import type { BandTrackMatrixView, BandTrackSummary } from '@sistemazero/core/band-tracks'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import Link from 'next/link'
import { useState } from 'react'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import {
  bandName,
  buildTrackMatrix,
  cellLines,
  type MatrixCell,
  trackHref,
  trackSummaryLine,
  tracksForItem,
} from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'
import { canWriteRole } from '@/lib/types'
import { FaixasHeader, Loading, Panel, useRead } from '../faixas-shared'

type Catalog = { bands: AgeBandSettingsView[]; areas: LearningAreaView[] }
type LooseItem = BandTrackMatrixView['itemsWithoutTrack'][number]

const CHIP =
  'inline-flex min-w-[88px] flex-col items-center rounded-lg px-2.5 py-1.5 text-[13px] font-bold leading-snug'
const CHIP_LIVE = 'bg-success/15 text-success-foreground'
const CHIP_DRAFT = 'bg-[#fff3c4] text-[#7a4100]'
const CHIP_EMPTY = 'bg-muted text-muted-foreground'

/**
 * Faixas e trilhas › Matriz de trilhas (prancha Adm-Matriz): área × faixa, cada célula com a
 * trilha (no ar ou rascunho), "criar" onde a área tem faixa e ainda não há trilha, e "não se
 * aplica" fora das faixas da área. Embaixo, os itens no ar ainda sem trilha e as trilhas que
 * ficam fora da matriz das crianças (para pais e livres).
 */
export function MatrizClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const catalog = useRead<Catalog>('/api/members/faixas')
  const matrix = useRead<BandTrackMatrixView>('/api/members/faixas/trilhas')
  const [placing, setPlacing] = useState<LooseItem | null>(null)

  const loading = catalog.load.state === 'loading' || matrix.load.state === 'loading'
  const failed = catalog.load.state === 'error' || matrix.load.state === 'error'
  const bands = catalog.load.state === 'ready' ? catalog.load.data.bands : null
  const data =
    catalog.load.state === 'ready' && matrix.load.state === 'ready'
      ? {
          built: buildTrackMatrix(catalog.load.data.areas, matrix.load.data.tracks),
          tracks: matrix.load.data.tracks,
          loose: matrix.load.data.itemsWithoutTrack,
        }
      : null

  return (
    <div className="space-y-6">
      <FaixasHeader
        action={
          canWrite ? (
            <Link href="/admin/faixas/trilhas/nova" className={buttonVariants({ size: 'lg' })}>
              Nova trilha
            </Link>
          ) : (
            <Button size="lg" disabled>
              Nova trilha
            </Button>
          )
        }
      />
      <Link href="/admin/faixas/importar" className="underline font-medium">
        Importar trilhas de um acervo
      </Link>
      {canWrite ? null : <ReadOnlyNotice />}
      {loading ? (
        <Loading what="a matriz de trilhas" />
      ) : failed || !data ? (
        <LoadError
          what="a matriz de trilhas"
          onRetry={() => {
            catalog.reload()
            matrix.reload()
          }}
        />
      ) : (
        <>
          <Panel
            title="Uma trilha por área em cada faixa"
            titleId="matriz-titulo"
            action={
              <ul aria-label="Legenda" className="flex flex-wrap gap-2 text-[13px] font-bold">
                <li className={cn('rounded-lg px-3 py-1', CHIP_LIVE)}>no ar</li>
                <li className={cn('rounded-lg px-3 py-1', CHIP_DRAFT)}>rascunho</li>
                <li className={cn('rounded-lg px-3 py-1', CHIP_EMPTY)}>sem trilha</li>
              </ul>
            }
          >
            {data.built.rows.length === 0 ? (
              <EmptyState
                title="Nenhuma área em uso"
                description="Crie as áreas na aba Faixas para montar as trilhas."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-[15px]">
                  <thead>
                    <tr className="border-b border-border text-[13px] font-bold">
                      <th className="px-3 py-2 text-left">Área</th>
                      {AGE_BANDS.map((band) => (
                        <th key={band} className="px-2 py-2 text-center">
                          {bandName(bands, band)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.built.rows.map((row) => (
                      <tr key={row.area.slug} className="border-b border-border last:border-0">
                        <th scope="row" className="px-3 py-3 text-left font-medium">
                          {row.area.name}
                          {row.area.archived ? (
                            <span className="block text-xs text-muted-foreground">arquivada</span>
                          ) : null}
                        </th>
                        {row.cells.map((cell) => (
                          <td key={cell.band} className="px-2 py-2 text-center align-middle">
                            <Cell
                              cell={cell}
                              areaName={row.area.name}
                              bandLabel={bandName(bands, cell.band)}
                              canWrite={canWrite}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              O número de desafios de uma faixa é quantos itens da trilha seguinte (no ar) estão
              marcados como desafio para ela. Clique numa trilha para editar.
            </p>
          </Panel>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Panel title="Itens ainda sem trilha" titleId="matriz-soltos">
              {data.loose.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Todos os cursos e atividades no ar estão em alguma trilha.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.loose.map((item) => (
                    <li key={`${item.kind}:${item.id}`} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{item.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.kind === 'course' ? 'Curso' : 'Atividade'} ·{' '}
                          {item.ageBand
                            ? `faixa ${bandName(bands, item.ageBand)}`
                            : 'sem faixa ainda'}
                        </p>
                      </div>
                      {item.ageBand ? (
                        <Button
                          variant="outline"
                          disabled={!canWrite}
                          onClick={() => setPlacing(item)}
                        >
                          Pôr numa trilha
                        </Button>
                      ) : (
                        <Link
                          href={
                            item.kind === 'course'
                              ? `/admin/membros/cursos/${item.id}?aba=faixa`
                              : '/admin/bibliotecas'
                          }
                          className={buttonVariants({ variant: 'outline' })}
                        >
                          Dar faixa
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {data.loose.length >= 50 ? (
                <p className="text-xs text-muted-foreground">
                  A lista mostra os 50 primeiros, em ordem alfabética.
                </p>
              ) : null}
            </Panel>
            <div className="space-y-6">
              <Panel title="Trilhas para adultos" titleId="matriz-adultos">
                <p className="text-sm text-muted-foreground">
                  Na faixa Realizador ficam também as trilhas para pais. Elas não têm desafio.
                </p>
                <TrackList tracks={data.built.parents} empty="Nenhuma trilha para pais ainda." />
              </Panel>
              {data.built.free.length > 0 ? (
                <Panel title="Trilhas livres" titleId="matriz-livres">
                  <p className="text-sm text-muted-foreground">
                    Sem faixa: aparecem em "Para todas as idades" de qualquer faixa.
                  </p>
                  <TrackList tracks={data.built.free} empty="" showApp />
                </Panel>
              ) : null}
              {data.built.others.length > 0 ? (
                <Panel title="Outras trilhas" titleId="matriz-outras">
                  <p className="text-sm text-muted-foreground">
                    Trilhas com faixa numa área que não está na matriz. Abra cada uma para conferir
                    a área.
                  </p>
                  <TrackList tracks={data.built.others} empty="" showApp />
                </Panel>
              ) : null}
            </div>
          </div>
        </>
      )}
      {placing && data ? (
        <PlaceDialog
          item={placing}
          candidates={tracksForItem(data.tracks, placing)}
          bandLabel={placing.ageBand ? bandName(bands, placing.ageBand) : ''}
          onClose={() => setPlacing(null)}
        />
      ) : null}
    </div>
  )
}

function Cell({
  cell,
  areaName,
  bandLabel,
  canWrite,
}: {
  cell: MatrixCell
  areaName: string
  bandLabel: string
  canWrite: boolean
}) {
  if (cell.kind === 'not-applicable')
    return <span className={cn(CHIP, CHIP_EMPTY, 'font-medium')}>não se aplica</span>
  if (cell.kind === 'empty')
    return canWrite ? (
      <Link
        href={cell.createHref}
        aria-label={`Criar a trilha de ${areaName} na faixa ${bandLabel}`}
        className={cn(CHIP, CHIP_EMPTY, 'hover:bg-muted/70')}
      >
        criar
      </Link>
    ) : (
      <span className={cn(CHIP, CHIP_EMPTY)}>sem trilha</span>
    )
  const [first, second] = cellLines(cell)
  return (
    <div className="flex flex-col items-center gap-1">
      <Link
        href={trackHref(cell.track.id)}
        aria-label={`${cell.track.name}: ${first}, ${second}`}
        className={cn(CHIP, cell.track.status === 'published' ? CHIP_LIVE : CHIP_DRAFT)}
      >
        <span>{first}</span>
        <span>
          {cell.band === 'realizador'
            ? `${cell.track.audience === 'kids' ? 'Kids' : 'Família'} · `
            : ''}
          {second}
        </span>
      </Link>
      {cell.others.map((other) => (
        <Link
          key={other.id}
          href={trackHref(other.id)}
          className="max-w-[110px] truncate text-xs text-muted-foreground underline"
          title={other.name}
        >
          mais: {other.name}
          {cell.band === 'realizador' ? ` · ${other.audience === 'kids' ? 'Kids' : 'Família'}` : ''}
        </Link>
      ))}
    </div>
  )
}

function TrackList({
  tracks,
  empty,
  showApp = false,
}: {
  tracks: readonly BandTrackSummary[]
  empty: string
  showApp?: boolean
}) {
  if (tracks.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="divide-y divide-border">
      {tracks.map((track) => (
        <li key={track.id} className="py-3">
          <Link href={trackHref(track.id)} className="font-bold hover:underline">
            {track.name}
          </Link>
          <p className="text-sm text-muted-foreground">
            {showApp ? `${track.audience === 'kids' ? 'Kids' : 'Família'} · ` : ''}
            {trackSummaryLine(track)}
          </p>
        </li>
      ))}
    </ul>
  )
}

function PlaceDialog({
  item,
  candidates,
  bandLabel,
  onClose,
}: {
  item: LooseItem
  candidates: readonly BandTrackSummary[]
  bandLabel: string
  onClose: () => void
}) {
  const append = `${item.kind}:${item.id}`
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Pôr numa trilha: ${item.title}`}
      description={`As trilhas da faixa ${bandLabel}. O item entra no fim da lista; a trilha só muda quando você salvar.`}
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      {candidates.length === 0 ? (
        <div className="space-y-3 text-sm">
          <p>
            {item.kind === 'activity' && item.ageBand === 'realizador'
              ? 'Crie uma trilha Kids na faixa Realizador para receber esta atividade.'
              : `Ainda não há trilha na faixa ${bandLabel}.`}
          </p>
          {item.ageBand && !(item.kind === 'activity' && item.ageBand === 'realizador') ? (
            <Link
              href={`/admin/faixas/trilhas/nova?${new URLSearchParams({ faixa: item.ageBand })}`}
              className={buttonVariants()}
            >
              Nova trilha
            </Link>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {candidates.map((track) => (
            <li key={track.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{track.name}</p>
                <p className="text-sm text-muted-foreground">{trackSummaryLine(track)}</p>
              </div>
              <Link
                href={`${trackHref(track.id)}?${new URLSearchParams({ acrescentar: append })}`}
                className={buttonVariants({ variant: 'outline' })}
              >
                Escolher
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
