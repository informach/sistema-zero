'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsView,
  BandCoverageView,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import { useState } from 'react'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import {
  bandName,
  COVERAGE_BANDS,
  coverageCards,
  coverageRatio,
  coverageReference,
  coverageRows,
  SOCIO_COVERAGE_KEY,
} from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'
import { FaixasHeader, Loading, Panel, useRead } from '../faixas-shared'

const PILL = 'inline-flex h-10 items-center rounded-full border px-4 text-[15px] font-bold'
const PILL_ON = 'border-foreground bg-foreground text-background'
const PILL_OFF = 'border-border bg-card text-foreground hover:bg-muted'

/**
 * Faixas e trilhas › Cobertura da BNCC (prancha Adm-Cobertura): por faixa, quantas habilidades dos
 * anos de referência têm item nas trilhas no ar da faixa, por componente, e as competências
 * socioemocionais. A conta vem do Members (aulas, cursos e atividades das trilhas publicadas).
 */
export function CoberturaClient() {
  const [band, setBand] = useState<AgeBand>(COVERAGE_BANDS[0] ?? 'faisca')
  const [key, setKey] = useState<string | null>(null)
  const [onlyMissing, setOnlyMissing] = useState(false)
  const catalog = useRead<{ bands: AgeBandSettingsView[]; areas: LearningAreaView[] }>(
    '/api/members/faixas',
  )
  const coverage = useRead<BandCoverageView>(`/api/members/faixas/cobertura/${band}`)
  const bands = catalog.load.state === 'ready' ? catalog.load.data.bands : null
  const reference = coverageReference(band)
  // A leitura antiga (de outra faixa) não aparece enquanto a nova carrega.
  const view =
    coverage.load.state === 'ready' && coverage.load.data.band === band ? coverage.load.data : null
  const cards = view ? coverageCards(view) : []
  const current = cards.find((card) => card.key === key) ?? cards[0] ?? null
  const rows = view && current ? coverageRows(view, current.key, onlyMissing) : []

  return (
    <div className="space-y-6">
      <FaixasHeader />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Faixa" className="flex flex-wrap gap-2">
          {COVERAGE_BANDS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === band}
              onClick={() => {
                setBand(item)
                setOnlyMissing(false)
              }}
              className={cn(PILL, item === band ? PILL_ON : PILL_OFF)}
            >
              {bandName(bands, item)}
            </button>
          ))}
        </div>
        {reference ? (
          <p className="text-sm text-muted-foreground">
            {bandName(bands, band)} usa a referência {reference}
          </p>
        ) : null}
      </div>
      {coverage.load.state === 'error' ? (
        <LoadError what="a cobertura desta faixa" onRetry={coverage.reload} />
      ) : !view ? (
        <Loading what="a cobertura" />
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const ratio = coverageRatio(card)
              const selected = card.key === current?.key
              return (
                <li key={card.key}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setKey(card.key)}
                    className={cn(
                      'w-full space-y-3 rounded-2xl border bg-card p-5 text-left transition-colors',
                      selected ? 'border-primary' : 'border-border hover:border-foreground/30',
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-bold">{card.label}</span>
                      <span className="whitespace-nowrap font-bold">
                        {card.covered} de {card.total}
                      </span>
                    </span>
                    <span
                      className="block h-2 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-label={`${card.label}: ${card.covered} de ${card.total}`}
                      aria-valuemin={0}
                      aria-valuemax={card.total}
                      aria-valuenow={card.covered}
                    >
                      <span
                        className={cn(
                          'block h-full rounded-full',
                          ratio >= 0.7 ? 'bg-success' : 'bg-[#f5b400]',
                        )}
                        style={{ width: `${Math.round(ratio * 100)}%` }}
                      />
                    </span>
                    <span className="block text-sm text-muted-foreground">{card.note}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {current ? (
            <Panel
              title={`${current.label} · ${bandName(bands, band)}`}
              titleId="cobertura-detalhe"
              action={
                <div role="group" aria-label="Mostrar" className="flex gap-2">
                  <button
                    type="button"
                    aria-pressed={!onlyMissing}
                    onClick={() => setOnlyMissing(false)}
                    className={cn(PILL, !onlyMissing ? PILL_ON : PILL_OFF)}
                  >
                    Todas
                  </button>
                  <button
                    type="button"
                    aria-pressed={onlyMissing}
                    onClick={() => setOnlyMissing(true)}
                    className={cn(PILL, onlyMissing ? PILL_ON : PILL_OFF)}
                  >
                    Só as que faltam
                  </button>
                </div>
              }
            >
              {rows.length === 0 ? (
                <EmptyState
                  zappy="celebrating"
                  title={onlyMissing ? 'Nada faltando aqui' : 'Nenhuma habilidade nesta lista'}
                  description={
                    onlyMissing
                      ? 'Todas as habilidades desta lista têm pelo menos um item numa trilha no ar.'
                      : undefined
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[15px]">
                    <thead>
                      <tr className="border-b border-border text-left text-[13px] font-bold">
                        {current.key === SOCIO_COVERAGE_KEY ? null : (
                          <th className="px-3 py-2">Código</th>
                        )}
                        <th className="px-3 py-2">
                          {current.key === SOCIO_COVERAGE_KEY ? 'Competência' : 'Habilidade'}
                        </th>
                        <th className="px-3 py-2">Itens que trabalham</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.code ?? row.text}
                          className="border-b border-border last:border-0"
                        >
                          {row.code === null ? null : (
                            <td className="whitespace-nowrap px-3 py-3 font-bold">{row.code}</td>
                          )}
                          <td className="px-3 py-3">{row.text}</td>
                          <td className="px-3 py-3">
                            {row.items.length > 0 ? (
                              row.items.join(' · ')
                            ) : (
                              <span className="inline-flex rounded-full bg-[#fff3c4] px-3 py-1 text-[13px] font-bold text-[#7a4100]">
                                sem item
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                A cobertura soma as habilidades das aulas, dos cursos e das atividades que estão nas
                trilhas no ar desta faixa. A lista completa de habilidades vem dos anos de
                referência da faixa no guia de perfis pedagógicos.
              </p>
            </Panel>
          ) : null}
        </>
      )}
    </div>
  )
}
