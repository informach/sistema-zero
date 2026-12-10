'use client'

import {
  type FamilyContinuityDirectoryPage,
  FamilyContinuityDirectoryPageSchema,
} from '@sistemazero/core/family-continuity'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { SECONDARY_ACTION } from '@/app/(app)/minha-familia/_components/parent-actions'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { apiGet } from '@/lib/api'
import { continuityFailure } from './continuity-errors'
import { ContinuityInvitation } from './continuity-invitation'

/** A falha de atualização conserva a lista anterior e é mostrada; nunca simula lista vazia. */
export function ContinuityDirectory({
  initial,
}: {
  initial: FamilyContinuityDirectoryPage | null
}) {
  const [pages, setPages] = useState<FamilyContinuityDirectoryPage[]>(initial ? [initial] : [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(
    initial ? null : 'Não foi possível conferir os perfis agora. Tente de novo.',
  )
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const items = pages.flatMap((page) => page.items)
  const cursor = pages.at(-1)?.nextCursor ?? null
  async function load(append = false) {
    if (pending.current || (append && !cursor)) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError(null)
    try {
      const query = append && cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''
      const page = FamilyContinuityDirectoryPageSchema.parse(
        await apiGet<unknown>(`/api/familia/continuidade/perfis${query}`, undefined, {
          signal: controller.signal,
        }),
      )
      if (controller.signal.aborted) return
      if (
        append &&
        page.items.some((item) => items.some((existing) => existing.profileId === item.profileId))
      )
        throw new Error('Diretório inconsistente.')
      setPages(append ? [...pages, page] : [page])
    } catch (cause) {
      if (!controller.signal.aborted) setError(continuityFailure(cause).message)
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  function changed() {
    // Uma leitura iniciada antes da escrita não pode recolocar o convite já retirado.
    pending.current?.abort()
    pending.current = null
    void load()
  }
  return (
    <section className="space-y-6" aria-labelledby="continuity-heading" aria-busy={busy}>
      <div className="space-y-3">
        <h1 id="continuity-heading" className="font-bold text-2xl">
          Continuidade com acesso próprio
        </h1>
        <p>
          A partir dos 18 anos, o titular confirma seu próprio contato e assume o acesso ao mesmo
          perfil. Histórico, projetos e autoria ficam preservados.
        </p>
        <p>
          Você confirma o vínculo familiar. Depois, o titular escolhe se deseja acompanhamento e
          quais permissões quer conceder. Ele pode retirá-las a qualquer momento.
        </p>
        <p className="text-muted-foreground text-sm">
          O benefício familiar pode continuar até os 24 anos completos. Aos 25, o histórico segue na
          área Família, sem criar outra conta ou contratar um plano automaticamente.
        </p>
      </div>
      <button
        type="button"
        className={SECONDARY_ACTION}
        disabled={busy}
        onClick={() => void load()}
      >
        {busy ? 'Atualizando…' : 'Atualizar perfis'}
      </button>
      {error ? <AuthAlert>{error}</AuthAlert> : null}
      {pages.length > 0 && items.length === 0 ? (
        <p>Não há perfis aguardando confirmação do vínculo nesta conta.</p>
      ) : null}
      {items.map((item) => (
        <ContinuityInvitation key={item.profileId} item={item} onChanged={changed} />
      ))}
      {cursor ? (
        <button
          type="button"
          className={SECONDARY_ACTION}
          disabled={busy}
          onClick={() => void load(true)}
        >
          Ver mais perfis
        </button>
      ) : null}
      <p className="text-muted-foreground text-sm">
        O vínculo está diferente ou o titular precisa recuperar o acesso?{' '}
        <Link className="underline underline-offset-4" href="/ajuda">
          Peça ajuda para conferir o caso.
        </Link>
      </p>
    </section>
  )
}
