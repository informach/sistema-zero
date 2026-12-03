'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'

type RouteView = {
  route: {
    purpose: 'activity_help' | 'general_help'
    originKind: string
    owner: { kind: 'platform' } | { kind: 'institution'; institutionId: string }
    reason: 'origin_owner' | 'no_active_affiliation' | 'principal_selected'
    decidedAt: string
  } | null
  events: { kind: string; reason: string | null; actorKind: string; occurredAt: string }[]
}

const ORIGIN: Record<string, string> = {
  lesson_section: 'Parte de uma aula',
  activity: 'Atividade de biblioteca',
  workshop_occurrence: 'Oficina',
  institution_assignment: 'Tarefa de instituição',
  general: 'Dúvida geral',
}
const REASON: Record<string, string> = {
  no_active_affiliation: 'sem vínculo ativo com instituição',
  origin_owner: 'responsável pela origem',
  principal_selected: 'instituição principal escolhida pela família',
  principal_required: 'vínculo sem escolha de destino',
  principal_not_active: 'principal escolhida não está ativa',
}
const EVENT: Record<string, string> = {
  pending: 'Guardado com a família',
  routed: 'Destino decidido',
  delivered: 'Entregue',
  retried: 'Nova tentativa',
  canceled: 'Cancelado',
}
const ACTOR: Record<string, string> = {
  learner: 'criança',
  guardian: 'responsável',
  system: 'sistema',
}
const time = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })

/**
 * P1-14: de onde veio o pedido, quem atende e o histórico do roteamento. Recados anteriores ao
 * roteamento não ganham destino inventado.
 */
export function HelpRoutePanel({ threadId }: { threadId: string }) {
  const [view, setView] = useState<RouteView | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    setView(null)
    setFailed(false)
    apiGet<RouteView>(`/api/members/teacher-threads/${threadId}/roteamento`)
      .then((value) => {
        if (alive) setView(value)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [threadId])
  if (failed)
    return <p className="text-sm text-muted-foreground">Origem e destino indisponíveis agora.</p>
  if (!view) return null
  return (
    <section aria-label="Origem e destino" className="rounded border p-3 text-sm">
      <strong>Origem e destino</strong>
      {view.route ? (
        <p>
          {ORIGIN[view.route.originKind] ?? view.route.originKind} ·{' '}
          {view.route.owner.kind === 'platform' ? 'Equipe Sistema Zero' : 'Instituição'} (
          {REASON[view.route.reason] ?? view.route.reason}) · {time(view.route.decidedAt)}
        </p>
      ) : (
        <p className="text-muted-foreground">Recado anterior ao roteamento da ajuda.</p>
      )}
      {view.events.length ? (
        <ol className="mt-1 list-inside list-decimal text-muted-foreground">
          {view.events.map((event) => (
            <li key={`${event.kind}-${event.occurredAt}-${event.actorKind}-${event.reason ?? ''}`}>
              {EVENT[event.kind] ?? event.kind}
              {event.reason ? ` (${REASON[event.reason] ?? event.reason})` : ''} ·{' '}
              {ACTOR[event.actorKind] ?? event.actorKind} · {time(event.occurredAt)}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}
