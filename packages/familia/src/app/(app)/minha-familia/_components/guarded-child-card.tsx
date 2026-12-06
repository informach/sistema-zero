'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { SchoolBadge } from '@/components/familia/school/school-badge'
import { cn } from '@/lib/cn'
import { childHref } from '../parent-routes'
import { PRIMARY_ACTION } from './parent-actions'

/** Identity and delegated role only: admission is not a statement about a purchase or license. */
export function GuardedChildCard({
  profile,
  studentDestination,
  compact = false,
  school = null,
}: {
  profile: GuardedProfileSummary
  studentDestination?: string
  compact?: boolean
  /** Lote F: a matrícula ativa numa escola (o selo); `null` = sem escola. */
  school?: SchoolFamilyEnrollmentView | null
}) {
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
        className={`flex min-w-0 items-center gap-4 text-foreground ${compact ? 'py-4' : ''}`}
      >
        <UserAvatar
          avatarUrl={profile.avatarUrl}
          firstName={profile.label}
          size={compact ? 'lg' : 'xl'}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <strong className="sz-display break-words text-2xl leading-tight">{profile.label}</strong>
          <span className="text-muted-foreground text-sm">
            {profile.guardian.role === 'principal'
              ? 'Responsável principal'
              : 'Responsável acompanhante'}
          </span>
          {profile.admission === 'pending' ? (
            <span className="text-muted-foreground text-sm">Entrada em preparação</span>
          ) : null}
          <SchoolBadge enrollment={school} className="self-start" />
        </span>
        {compact ? (
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : null}
      </Link>
      {!compact ? (
        <Link
          href={childHref(profile.profileId, undefined, studentDestination)}
          className={cn(PRIMARY_ACTION, 'mt-auto h-auto min-h-11 py-3 text-center')}
        >
          Ver a página de {profile.label}
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      ) : null}
    </li>
  )
}
