'use client'

import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import type { FamilyScholarshipView } from '@sistemazero/core/scholarships'
import { PARENT_LEARNERS_PATH } from '@sistemazero/member-shell/lib/live/parent-endpoints'
import { collectParentLearnerDirectory } from '@sistemazero/member-shell/lib/parent-learner-directory'
import { studyRequest } from '@sistemazero/member-shell/lib/study-request'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from '@/lib/api'
import { loadFamilyScholarships } from './family-scholarships-load'

function date(instant: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(instant),
  )
}

/** O que a bolsa cobre, na língua da família. */
export function scholarshipCovers(item: FamilyScholarshipView) {
  const parts: string[] = []
  if (item.covers.journey) parts.push('as trilhas')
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
 * "Bolsas da família" (P1-09, vinda da Conta do Kids com o #32): as bolsas do Sistema Zero dos
 * filhos, com o que cobrem, o período e se a equipe pode renovar. Sem bolsa, nada aparece. Nunca
 * mostra o motivo da decisão (é da equipe). O fim de uma bolsa não apaga projetos nem outras
 * compras, e a bolsa nunca vira cobrança.
 */
export function FamilyScholarships({
  embutido = false,
}: {
  /**
   * Mesa da família, lote 6 (Compras): dentro do cartão "Bolsas e compras pendentes", com a
   * linha "Nenhuma bolsa nesta conta" quando a leitura deu certo e não há bolsa.
   */
  embutido?: boolean
} = {}) {
  const [items, setItems] = useState<FamilyScholarshipView[] | null>(null)
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map())
  const [failed, setFailed] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const load = useCallback(async () => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    setFailed(false)
    setItems(null)
    try {
      const found = await loadFamilyScholarships(
        (path, requestSignal) => apiGet<unknown>(path, undefined, { signal: requestSignal }),
        signal,
      )
      if (signal.aborted) return
      // Os nomes das crianças vêm do diretório da família (sem nome, "seu filho").
      const entries = found.length
        ? await collectParentLearnerDirectory(
            (page) => {
              const query = new URLSearchParams({ limit: String(page.limit) })
              if (page.after) query.set('after', page.after)
              return studyRequest(`${PARENT_LEARNERS_PATH}?${query}`, undefined, 'GET')
            },
            { signal },
          ).catch(() => [])
        : []
      if (signal.aborted) return
      setNames(
        new Map(
          entries.map((entry) => [
            parentDirectoryProfileId(entry),
            entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
          ]),
        ),
      )
      setItems(found)
    } catch {
      if (!signal.aborted) setFailed(true)
    }
  }, [])
  useEffect(() => {
    void load()
    return () => pending.current?.abort()
  }, [load])

  if (failed)
    return (
      <section aria-labelledby="conta-bolsas" className="flex flex-col gap-3">
        <h2 id="conta-bolsas" className="sz-h3">
          Bolsas da família
        </h2>
        <div className="sz-card flex flex-col items-start gap-3 p-6 text-sm" role="status">
          <p className="m-0">
            Não conseguimos ver as bolsas agora. Nada mudou no acesso dos seus filhos.
          </p>
          <button type="button" className="sz-btn-outline" onClick={() => void load()}>
            Tentar de novo
          </button>
        </div>
      </section>
    )
  if (!items) return null
  if (items.length === 0)
    return embutido ? (
      <p className="flex flex-wrap justify-between gap-2 border-border border-b pb-3">
        <span>Bolsas</span>
        <span className="text-muted-foreground">Nenhuma bolsa nesta conta</span>
      </p>
    ) : null
  return (
    <section aria-labelledby="conta-bolsas" className="flex flex-col gap-3">
      {embutido ? (
        <h3 id="conta-bolsas" className="sz-h4">
          Bolsas
        </h3>
      ) : (
        <h2 id="conta-bolsas" className="sz-h3">
          Bolsas da família
        </h2>
      )}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item) => (
          <li
            key={item.awardId}
            className={
              embutido
                ? 'sz-flat flex flex-col gap-2 p-4'
                : 'sz-card flex flex-col gap-2 p-6 text-sm'
            }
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
    </section>
  )
}
