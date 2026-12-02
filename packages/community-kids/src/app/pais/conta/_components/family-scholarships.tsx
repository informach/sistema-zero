'use client'

import {
  FamilyScholarshipsResponseSchema,
  type FamilyScholarshipView,
} from '@sistemazero/core/scholarships'
import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod'
import { apiGet } from '@/lib/api'
import { SECONDARY_ACTION } from '../../_components/parent-actions'
import { ParentSection } from '../../_components/parent-ui'

const Families = z.object({
  families: z.array(z.object({ id: z.string().uuid(), state: z.string() })).max(100),
})

function date(instant: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(instant),
  )
}

/** O que a bolsa cobre, na língua da família. */
export function scholarshipCovers(item: FamilyScholarshipView) {
  const parts: string[] = []
  if (item.covers.journey) parts.push('a Jornada')
  if (item.covers.freeTools) parts.push('as ferramentas de criação')
  if (item.covers.game) parts.push('o jogo Arquipélago')
  if (item.covers.library) parts.push('a biblioteca de atividades')
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`
}

export function scholarshipStatus(item: FamilyScholarshipView) {
  if (item.state === 'active') return `Ativa até ${date(item.period.endsAt)}`
  if (item.state === 'ended') return `Terminou em ${date(item.period.endsAt)}`
  return 'Encerrada pela equipe'
}

/**
 * "Bolsas da família" (P1-09): bolsas do Sistema Zero concedidas aos filhos, com o que cobrem, o
 * período e se a equipe pode renovar. Sem bolsa, o cartão não aparece. Nunca mostra o motivo da
 * decisão: ele é restrito à equipe. O fim de uma bolsa não apaga projetos nem outras compras.
 */
export function FamilyScholarships({ names }: { names: ReadonlyMap<string, string> }) {
  const [items, setItems] = useState<FamilyScholarshipView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async (signal: AbortSignal) => {
    setFailed(false)
    try {
      const { families } = Families.parse(
        await apiGet<unknown>('/api/parents/familias', undefined, { signal }),
      )
      // Cada família responde sozinha: a que esta conta não gere (403) é só ignorada, e as bolsas
      // das outras continuam aparecendo. A falha só aparece quando nada pôde ser lido.
      const pages = await Promise.allSettled(
        families
          .filter((family) => family.state !== 'closed')
          .slice(0, 10)
          .map(async (family) =>
            FamilyScholarshipsResponseSchema.parse(
              await apiGet<unknown>(`/api/parents/familias/${family.id}/bolsas`, undefined, {
                signal,
              }),
            ),
          ),
      )
      if (signal.aborted) return
      const read = pages.flatMap((page) => (page.status === 'fulfilled' ? [page.value] : []))
      const unavailable = pages.some(
        (page) =>
          page.status === 'rejected' &&
          !(
            page.reason &&
            typeof page.reason === 'object' &&
            'status' in page.reason &&
            page.reason.status === 403
          ),
      )
      if (unavailable && read.length === 0) return setFailed(true)
      setItems(read.flatMap((page) => page.items))
    } catch {
      if (!signal.aborted) setFailed(true)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  if (failed)
    return (
      <ParentSection title="Bolsas da família" id="conta-bolsas">
        <div className="kids-carta flex flex-col items-start gap-3 p-6 text-sm" role="status">
          <p className="m-0">
            Não conseguimos ver as bolsas agora. Nada mudou no acesso dos seus filhos.
          </p>
          <button
            type="button"
            className={SECONDARY_ACTION}
            onClick={() => void load(new AbortController().signal)}
          >
            Tentar de novo
          </button>
        </div>
      </ParentSection>
    )
  if (!items || items.length === 0) return null
  return (
    <ParentSection title="Bolsas da família" id="conta-bolsas">
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item) => (
          <li
            key={item.awardId}
            className="kids-carta flex flex-col gap-2 p-6 text-sm"
            data-scholarship={item.awardId}
            data-state={item.state}
          >
            <strong className="text-base">{item.programName}</strong>
            <span>
              Cobre {scholarshipCovers(item)} para{' '}
              {item.profileIds.map((id) => names.get(id) ?? 'seu filho').join(', ')}.
            </span>
            <span>{scholarshipStatus(item)}.</span>
            {item.state === 'active' && item.renewable ? (
              <span className="text-muted-foreground">A equipe pode renovar antes do fim.</span>
            ) : null}
            {item.state !== 'active' ? (
              <span className="text-muted-foreground">
                Os projetos continuam com a criança, e as outras compras da família seguem valendo.
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </ParentSection>
  )
}
