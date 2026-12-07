'use client'

import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { levelInfo } from '@sistemazero/member-shell/lib/level-info'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { Skeleton } from '@sistemazero/ui/skeleton'
import { ChevronRight, Flame, Medal, Monitor, Pencil, Plus, Star } from 'lucide-react'
import Link from 'next/link'
import { SchoolBadge } from '@/components/familia/school/school-badge'
import type { ProfileView } from '@/lib/types'
import { ChildAccessStatus } from '../child-access-status'
import { childEditHref, childHref, NEW_CHILD_HREF } from '../parent-routes'
import { LevelChip, OptionsMenu, PRIMARY_ACTION, SECONDARY_ACTION, StatTile } from './parent-ui'
import { type ChildrenStats, statsFor, weekWithPractice } from './use-children-stats'

/** Os números do filho (dias seguidos, XP e medalhas), comuns aos dois formatos de cartão. */
export function Numbers({ child, stats }: { child: ParentDashboard | null; stats: ChildrenStats }) {
  if (stats.state === 'loading')
    return (
      <div className="grid grid-cols-3 gap-2" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-[3.9rem] rounded-2xl" />
        ))}
      </div>
    )
  if (!child) return null
  return (
    <div className="grid grid-cols-3 gap-2">
      {child.gamification.state === 'recorded' ? (
        <>
          <StatTile
            icon={Flame}
            value={child.gamification.streak.current}
            label="dias seguidos"
            color="var(--sz-hot)"
          />
          <StatTile
            icon={Star}
            value={child.gamification.xp.toLocaleString('pt-BR')}
            label="XP"
            color="var(--primary)"
          />
        </>
      ) : (
        <p className="col-span-2 text-sm text-muted-foreground">
          XP e dias seguidos ainda não têm registro neste perfil.
        </p>
      )}
      <StatTile
        icon={Medal}
        value={child.counts.badges}
        label="medalhas"
        color="var(--aviso-texto)"
      />
    </div>
  )
}

/**
 * Uma linha por filho no Início (redesenho de 14/11/2026): nome, nível, a frase da semana e os
 * números, levando à página dele.
 */
export function ChildSummaryRow({
  profile,
  photoUrl,
  stats,
  studentDestination,
}: {
  /** Só o id e o nome: serve aos dois formatos (o antigo e a guarda nova). */
  profile: Pick<ProfileView, 'id' | 'name'>
  photoUrl: string | null
  stats: ChildrenStats
  studentDestination?: string
}) {
  const child = statsFor(stats, profile.id)
  const level = child ? levelInfo(child.journey.level) : null
  const week = weekWithPractice(child)
  return (
    <li className="border-(--border) border-t first:border-t-0">
      <Link
        href={childHref(profile.id, undefined, studentDestination)}
        className="flex items-center gap-4 py-4 text-foreground"
      >
        <UserAvatar avatarUrl={photoUrl} firstName={profile.name} size="lg" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <strong className="sz-display text-xl leading-tight">{profile.name}</strong>
            {level ? (
              <LevelChip label={level.label} color={level.colorVar} icon={level.icon} />
            ) : null}
          </span>
          {stats.state === 'ready' && child ? (
            <span className="text-muted-foreground text-sm">
              {week ? `Esta semana: ${week}` : 'Sem prática registrada neste resumo da semana.'}
            </span>
          ) : null}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

/** O cartão de um filho na Família: quem é, se pode entrar e como foi a semana. */
export function ChildCard({
  profile,
  photoUrl,
  grants,
  stats,
  studentDestination,
  school = null,
}: {
  profile: ProfileView
  photoUrl: string | null
  grants: StudyGrantView[] | null | undefined
  stats: ChildrenStats
  /** Lote F: a matrícula ativa numa escola (o selo); `null` = sem escola. */
  school?: SchoolFamilyEnrollmentView | null
  /** A aula do link que trouxe o responsável: segue para a página da criança. */
  studentDestination?: string
}) {
  const child = statsFor(stats, profile.id)
  const level = child ? levelInfo(child.journey.level) : null
  const week = weekWithPractice(child)
  return (
    <li className="sz-card flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <UserAvatar avatarUrl={photoUrl} firstName={profile.name} size="xl" />
        <div className="min-w-0 flex-1 pt-1">
          <h3 className="sz-display break-words text-2xl leading-tight">{profile.name}</h3>
          {profile.identityConfirmed !== true ? (
            <Link
              href={childEditHref(profile.id)}
              className="mt-2 block text-sm text-primary underline underline-offset-4"
            >
              Confirme o nome completo e o apelido público para os próximos certificados.
            </Link>
          ) : null}
          {level ? (
            <div className="mt-1.5">
              <LevelChip label={level.label} color={level.colorVar} icon={level.icon} />
            </div>
          ) : null}
          <SchoolBadge enrollment={school} className="mt-2" />
        </div>
        <OptionsMenu
          label={`Mais opções de ${profile.name}`}
          items={[{ label: 'Editar perfil', href: childEditHref(profile.id), icon: Pencil }]}
        />
      </div>
      <ChildAccessStatus grants={grants} />
      <Numbers child={child} stats={stats} />
      {stats.state === 'ready' && child ? (
        <p className="text-muted-foreground text-sm">
          <strong className="text-foreground">Esta semana:</strong>{' '}
          {week ?? 'sem prática registrada neste resumo da semana.'}
        </p>
      ) : null}
      <div className="mt-auto flex flex-col gap-2">
        <Link
          href={childHref(profile.id, undefined, studentDestination)}
          className={PRIMARY_ACTION}
        >
          Ver a página de {profile.name}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href={childHref(profile.id, 'aparelhos', studentDestination)}
          data-access-for={profile.id}
          className={SECONDARY_ACTION}
        >
          <Monitor className="size-4" aria-hidden="true" />
          Acesso nos aparelhos
        </Link>
      </div>
    </li>
  )
}

/** O lugar de mais uma criança, dentro da grade (o limite do plano mora nele). */
export function AddChildCard({ note }: { note?: string }) {
  return (
    <li className="flex">
      <Link
        href={NEW_CHILD_HREF}
        className="flex min-h-64 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-(--border) border-dashed p-6 text-center text-muted-foreground transition-colors hover:border-primary hover:text-primary"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-card">
          <Plus className="size-6" aria-hidden="true" />
        </span>
        <span className="font-extrabold text-foreground">Adicionar filho(a)</span>
        {note ? <span className="text-sm">{note}</span> : null}
      </Link>
    </li>
  )
}
