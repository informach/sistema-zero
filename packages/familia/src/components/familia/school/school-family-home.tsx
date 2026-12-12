'use client'

import type { SchoolFamilyChildView } from '@sistemazero/core/institutions'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  statsFor,
  useChildrenStats,
} from '@/app/(app)/minha-familia/_components/use-children-stats'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import {
  activityState,
  activityTitle,
  type ChildSchoolThread,
  firstName,
  mainEnrollment,
  schoolBadgeText,
} from '@/lib/child-school'
import { practicedThisWeek } from '@/lib/child-week'

export interface SchoolFamilyChild {
  id: string
  name: string
  photoUrl: string | null
  school: SchoolFamilyChildView
}

/**
 * O Início da família que só tem o acesso da escola (lote F, F7 do canvas): a semana de cada filho na
 * escola, o que ele tem pela escola e o cartão comum do Sistema Zero Família. O cartão é o mesmo
 * para qualquer adulto sem assinatura e não usa nada do que a escola sabe do aluno.
 */
export function SchoolFamilySection({ items }: { items: readonly SchoolFamilyChild[] }) {
  const stats = useChildrenStats(items.length > 0)
  if (!items.length) return null
  const only = items.length === 1 ? items[0] : null
  return (
    <div className="flex flex-col gap-6">
      {items.map((item) => (
        <SchoolWeekCard key={item.id} item={item} stats={stats} />
      ))}
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="pela-escola" className="sz-card flex flex-col gap-3 p-6">
          <h2 id="pela-escola" className="sz-h3">
            {only ? `O que ${firstName(only.name)} tem pela escola` : 'O que eles têm pela escola'}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
            {[
              'As aulas dos cursos e as atividades que a professora passar',
              'No tablet da escola, com o crachá',
              'Aqui no Família: as atividades da escola e os recados da professora',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-(--pen-ok-texto)"
                  aria-hidden="true"
                />
                {line}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs">
            Já está pago pela escola. Você não precisa assinar nada para acompanhar.
          </p>
        </section>
        <FamiliaOfferCard />
      </div>
    </div>
  )
}

/**
 * O cartão comum do Sistema Zero Família para quem não assina. Não recebe nada do filho nem da escola
 * (regra do canvas): o mesmo texto para qualquer adulto. O preço não é escrito à mão; a página da
 * oferta é que diz.
 */
export function FamiliaOfferCard() {
  return (
    <section aria-labelledby="sistema-zero-familia" className="sz-card flex flex-col gap-3 p-6">
      <h2 id="sistema-zero-familia" className="sz-h3">
        Sistema Zero Família
      </h2>
      <p className="text-sm">
        Cursos para os pais sobre telas, rotina e aprendizagem, comunidade entre famílias, criação
        de jogos em casa e todas as bibliotecas de atividades.
      </p>
      <Link
        href="/aprender"
        prefetch={false}
        className="sz-btn-outline mt-auto min-h-11 self-start px-5"
      >
        Conhecer
      </Link>
    </section>
  )
}

function useTeacherNote(profileId: string) {
  const [note, setNote] = useState<{ body: string } | null | false>(null)
  useEffect(() => {
    let alive = true
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/escola/recados`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`recados ${res.status}`)
        const body = (await res.json()) as { threads?: ChildSchoolThread[] }
        // O recado mais novo da professora, em qualquer atividade (a leitura vem dos mais novos).
        const latest = (body.threads ?? [])
          .flatMap((thread) => thread.messages.filter((m) => m.author === 'professor'))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
        if (alive) setNote(latest ? { body: latest.body } : false)
      })
      .catch(() => alive && setNote(false))
    return () => {
      alive = false
    }
  }, [profileId])
  return note
}

function SchoolWeekCard({
  item,
  stats,
}: {
  item: SchoolFamilyChild
  stats: ReturnType<typeof useChildrenStats>
}) {
  const enrollment = mainEnrollment(item.school)
  const name = firstName(item.name)
  const open = enrollment?.activities.find((activity) => activity.status === 'ativa') ?? null
  const practiced = practicedThisWeek(statsFor(stats, item.id))
  const note = useTeacherNote(item.id)
  const titleId = `semana-escola-${item.id}`
  if (!enrollment) return null
  return (
    <section aria-labelledby={titleId} className="sz-card flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar avatarUrl={item.photoUrl} firstName={item.name} size="xl" />
        <div className="min-w-0 flex-1 basis-60">
          <h2 id={titleId} className="sz-h2">
            A semana de {name}
          </h2>
          <p className="text-muted-foreground">{schoolBadgeText(enrollment)}</p>
        </div>
        <Link href={childHref(item.id, 'escola')} className="sz-btn min-h-11 px-5">
          Acompanhar {name}
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-muted p-4">
          <span className="sz-kicker">Atividade da escola</span>
          {open ? (
            <>
              <p className="font-bold">{activityTitle(open)}</p>
              <p className="text-muted-foreground text-xs">{activityState(open).detail}</p>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">Nenhuma atividade aberta agora.</p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-muted p-4">
          <span className="sz-kicker">Praticou esta semana</span>
          {stats.state === 'loading' ? (
            <p className="text-muted-foreground text-sm" aria-busy="true">
              Lendo a semana…
            </p>
          ) : practiced.length ? (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {practiced.map((skill) => (
                <li key={skill.skill} className="sz-chip sz-chip-ok">
                  {skill.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">Sem prática registrada nesta semana.</p>
          )}
          <p className="text-muted-foreground text-xs">
            Mostra o que {name} fez, e não mede o quanto sabe.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-muted p-4">
          <span className="sz-kicker">Recado da professora</span>
          {note === null ? (
            <p className="text-muted-foreground text-sm" aria-busy="true">
              Abrindo os recados…
            </p>
          ) : note ? (
            <p className="line-clamp-3 text-sm">"{note.body}"</p>
          ) : (
            <p className="text-muted-foreground text-sm">Nenhum recado da professora ainda.</p>
          )}
          <Link href={childHref(item.id, 'escola')} className="sz-link self-start text-sm">
            Ler os recados
          </Link>
        </div>
      </div>
    </section>
  )
}
