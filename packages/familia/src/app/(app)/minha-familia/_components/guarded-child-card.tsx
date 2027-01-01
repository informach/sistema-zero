'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { ChevronRight, Monitor } from 'lucide-react'
import Link from 'next/link'
import { SchoolBadge } from '@/components/familia/school/school-badge'
import { cn } from '@/lib/cn'
import { ChildAccessStatus } from '../child-access-status'
import { childHref } from '../parent-routes'
import { Numbers } from './child-card'
import { PRIMARY_ACTION, SECONDARY_ACTION } from './parent-actions'
import { ChildBandChip } from './parent-ui'
import { type ChildrenStats, statsFor, weekWithPractice } from './use-children-stats'

/**
 * O cartão da criança na guarda nova (desde a passagem das famílias, 07/12/2026, também a criança
 * que veio do formato antigo). A admissão não diz nada sobre compra ou licença. Com a foto, os
 * aparelhos e os números (lidos pelo `read_progress` atual de quem vê), mostra o mesmo que o cartão
 * do formato antigo; sem eles, só a identidade e o papel de quem vê.
 */
export function GuardedChildCard({
  profile,
  studentDestination,
  compact = false,
  school = null,
  photoUrl,
  grants,
  stats,
}: {
  profile: GuardedProfileSummary
  studentDestination?: string
  compact?: boolean
  /** Lote F: a matrícula ativa numa escola (o selo); `null` = sem escola. */
  school?: SchoolFamilyEnrollmentView | null
  /** A foto do avatar 3D; sem ela, a foto do cadastro. */
  photoUrl?: string | null
  /** As autorizações nos aparelhos; `undefined` = não lidas aqui, `null` = a consulta falhou. */
  grants?: StudyGrantView[] | null
  stats?: ChildrenStats
}) {
  const child = stats ? statsFor(stats, profile.profileId) : null
  const week = weekWithPractice(child)
  const rich = !compact && stats !== undefined
  // Os aparelhos são de quem organiza as atividades (a mesma régua da aba da página da criança).
  const organizes = profile.guardian.permissions.includes('organize_activities')
  return (
    <li
      className={
        compact
          ? 'border-(--border) border-t first:border-t-0'
          : 'sz-card flex flex-col gap-5 p-5 sm:p-6'
      }
    >
      <Link
        href={childHref(profile.profileId, undefined, studentDestination)}
        className={`flex min-w-0 items-center gap-4 text-foreground max-[359px]:gap-2.5 ${compact ? 'py-4' : ''}`}
      >
        <UserAvatar
          avatarUrl={photoUrl ?? profile.avatarUrl}
          firstName={profile.label}
          size={compact ? 'lg' : 'xl'}
          className={compact ? undefined : 'max-[359px]:size-14'}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <strong className="sz-display break-words text-2xl leading-tight max-[359px]:text-xl">
            {profile.label}
          </strong>
          <span className="text-muted-foreground text-sm">
            {profile.guardian.role === 'principal'
              ? 'Responsável principal'
              : 'Responsável acompanhante'}
          </span>
          {profile.admission === 'pending' ? (
            <span className="text-muted-foreground text-sm">Entrada em preparação</span>
          ) : null}
          {/* Trilhas por faixa: a faixa da criança no lugar do nível da Jornada (como no cartão antigo). */}
          {rich && child?.band.band ? (
            <span className="mt-0.5">
              <ChildBandChip view={child.band} />
            </span>
          ) : null}
          <SchoolBadge enrollment={school} className="self-start" />
        </span>
        {compact ? (
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : null}
      </Link>
      {rich && organizes && grants !== undefined ? <ChildAccessStatus grants={grants} /> : null}
      {rich && stats ? <Numbers child={child} stats={stats} /> : null}
      {rich && stats?.state === 'ready' && child ? (
        <p className="text-muted-foreground text-sm">
          <strong className="text-foreground">Esta semana:</strong>{' '}
          {week ?? 'sem prática registrada neste resumo da semana.'}
        </p>
      ) : null}
      {!compact ? (
        <div className="mt-auto flex flex-col gap-2">
          <Link
            href={childHref(profile.profileId, undefined, studentDestination)}
            className={cn(PRIMARY_ACTION, 'h-auto min-h-11 py-3 text-center')}
          >
            Ver a página de {profile.label}
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
          {rich && organizes ? (
            <Link
              href={childHref(profile.profileId, 'aparelhos', studentDestination)}
              data-access-for={profile.profileId}
              className={SECONDARY_ACTION}
            >
              <Monitor className="size-4" aria-hidden="true" />
              Acesso nos aparelhos
            </Link>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}
