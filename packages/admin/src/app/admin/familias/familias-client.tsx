'use client'

import type { FamilyDirectoryItem, FamilyDirectoryPage } from '@sistemazero/core/family-directory'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { type FormEvent, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { FamiliasTabs } from '@/components/admin/section-tabs'
import { apiGet } from '@/lib/api'
import { FAMILY_STATE_LABELS, familyTitle } from '@/lib/family-format'

const PAGE = 20

type Load =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'ready'; data: FamilyDirectoryPage }

/**
 * Pessoas › Famílias (proposta de melhoria do admin, 03/12/2026): uma busca só acha a família
 * pelo nome ou e-mail de quem responde por ela, pelo nome ou apelido de uma criança ou pelo
 * número de um pedido. Cada resultado abre a ficha da família.
 */
export function FamiliasClient() {
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [tick, setTick] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    const params = new URLSearchParams({ limit: String(PAGE), offset: String(offset) })
    if (query) params.set('q', query)
    apiGet<FamilyDirectoryPage>(`/api/familias?${params}`, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [query, offset, tick])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setOffset(0)
    setQuery(draft.trim())
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Famílias"
        description="Quem responde pela família, as crianças, os aparelhos, de onde vem cada acesso e o histórico, numa ficha só."
        community={false}
      />
      <FamiliasTabs />
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2" role="search">
        <label htmlFor="familias-busca" className="min-w-0 flex-1 space-y-1 text-sm font-semibold">
          <span className="block">Buscar</span>
          <Input
            id="familias-busca"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nome, e-mail, apelido da criança ou número do pedido"
            maxLength={120}
          />
        </label>
        <Button type="submit">Buscar</Button>
      </form>
      {load.state === 'loading' ? (
        <Spinner />
      ) : load.state === 'error' ? (
        <LoadError what="as famílias" onRetry={() => setTick((value) => value + 1)} />
      ) : load.data.items.length === 0 ? (
        <EmptyState
          title={
            query ? 'Nenhuma família com esse nome, apelido ou pedido.' : 'Nenhuma família ainda.'
          }
          zappy="thinking"
        />
      ) : (
        <>
          <ul className="space-y-2" aria-label="Famílias">
            {load.data.items.map((family) => (
              <li key={family.familyId}>
                <FamilyRow family={family} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">
              {load.data.total === 1 ? '1 família' : `${load.data.total} famílias`}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE))}
              >
                Anteriores
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={offset + PAGE >= load.data.total}
                onClick={() => setOffset(offset + PAGE)}
              >
                Próximas
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function FamilyRow({ family }: { family: FamilyDirectoryItem }) {
  return (
    <Card className="flex flex-wrap items-start gap-3 p-4">
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={`/admin/familias/${family.familyId}`}
          className="break-words font-display text-lg font-bold text-primary"
        >
          {familyTitle(family)}
        </Link>
        <p className="text-sm text-muted-foreground">
          {family.guardians.length === 0
            ? 'Sem responsável com vínculo ativo'
            : family.guardians.map((guardian) => guardian.email).join(' · ')}
        </p>
        <p className="text-sm">
          {family.children.length === 0
            ? 'Sem criança cadastrada'
            : family.children
                .map(
                  (child) =>
                    `${child.nickname ?? child.name}${child.ageYears !== null ? `, ${child.ageYears} anos` : ''}`,
                )
                .join(' · ')}
        </p>
      </div>
      {family.state === 'active' ? null : (
        <Badge variant="warning">{FAMILY_STATE_LABELS[family.state]}</Badge>
      )}
    </Card>
  )
}
