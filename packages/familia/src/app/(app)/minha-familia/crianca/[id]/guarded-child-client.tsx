'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { SchoolFamilyChildView } from '@sistemazero/core/institutions'
import { PERMISSION_LABELS } from '@sistemazero/member-shell/components/family/guardian-ui'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import type { ParentDashboardRead } from '@sistemazero/member-shell/server/parent-dashboard'
import {
  ArrowLeft,
  FileCheck,
  Monitor,
  Pencil,
  School,
  ShieldCheck,
  Sparkles,
  TreePalm,
  UserRound,
} from 'lucide-react'
import Link from 'next/link'
import { type KeyboardEvent, useRef, useState } from 'react'
import { StudyDeviceManager } from '@/components/familia/parents/study-device-manager'
import { ChildSchoolPanel } from '@/components/familia/school/child-school-panel'
import { ProfileMergeCard } from '@/components/familia/school/profile-merge-card'
import { SchoolBadge } from '@/components/familia/school/school-badge'
import { SchoolTabletsRow } from '@/components/familia/school/school-tablets-row'
import { mainEnrollment } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { ArquipelagoDoFilho } from '../../_components/arquipelago-do-filho'
import { ChildAuthorizations, ChildLimits } from '../../_components/child-limits'
import { GuardedChildProgress } from '../../_components/guarded-child-progress'
import { LearnerRemovalCard } from '../../_components/learner-removal'
import { SECONDARY_ACTION } from '../../_components/parent-actions'
import { ParentShell } from '../../_components/parent-shell'
import { ProfileEditor } from '../../_components/profile-editor'
import { type ChildTab, childHref, familyHref } from '../../parent-routes'

/** Guardian summary stays separate from private registration and the purchasing account. */
export function GuardedChildClient({
  accountId,
  parentName,
  profile,
  dashboard,
  initialTab,
  studentDestination,
  school = null,
  multiplayerControls = false,
}: {
  accountId: string
  parentName?: string
  profile: GuardedProfileSummary
  /** Multiplayer aberto para as famílias: a aba Limites mostra as chaves de jogar online. */
  multiplayerControls?: boolean
  dashboard: ParentDashboardRead | null
  /** Lote F: as matrículas ativas do filho (`null` = sem escola ou sem leitura: sem a aba). */
  school?: SchoolFamilyChildView | null
  initialTab: ChildTab
  studentDestination?: string
}) {
  const permissions = profile.guardian.permissions
  const readsProgress = permissions.includes('read_progress')
  const organizes = permissions.includes('organize_activities')
  const managesConsents = permissions.includes('manage_consents')
  const editsDetails = organizes
  const tabs: { id: ChildTab; label: string; icon: typeof Monitor }[] = [
    ...(readsProgress ? [{ id: 'progresso' as const, label: 'Progresso', icon: Sparkles }] : []),
    ...(school ? [{ id: 'escola' as const, label: 'Escola', icon: School }] : []),
    ...(organizes ? [{ id: 'aparelhos' as const, label: 'Aparelhos', icon: Monitor }] : []),
    ...(managesConsents
      ? [
          { id: 'limites' as const, label: 'Limites', icon: ShieldCheck },
          { id: 'autorizacoes' as const, label: 'Autorizações', icon: FileCheck },
        ]
      : []),
    // O que a criança fez no Arquipélago (o mesmo da página do formato antigo), para quem acompanha.
    ...(readsProgress ? [{ id: 'jogo' as const, label: 'No jogo', icon: TreePalm }] : []),
    { id: 'perfil', label: 'Perfil', icon: editsDetails ? Pencil : UserRound },
  ]
  const [selected, setSelected] = useState<ChildTab>(initialTab)
  const tab = tabs.some((item) => item.id === selected) ? selected : (tabs[0]?.id ?? 'perfil')
  const refs = useRef(new Map<ChildTab, HTMLButtonElement>())
  function choose(value: ChildTab) {
    setSelected(value)
    const url = new URL(window.location.href)
    if (value === 'progresso') url.searchParams.delete('aba')
    else url.searchParams.set('aba', value)
    window.history.replaceState(window.history.state, '', url)
  }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : event.key === 'ArrowRight'
            ? (index + 1) % tabs.length
            : event.key === 'ArrowLeft'
              ? (index - 1 + tabs.length) % tabs.length
              : null
    const next = target === null ? undefined : tabs[target]
    if (!next) return
    event.preventDefault()
    choose(next.id)
    refs.current.get(next.id)?.focus()
  }
  return (
    <ParentShell
      active="familia"
      activeChildId={profile.profileId}
      parentName={parentName}
      studentNext={studentDestination}
      handoffChild={{ id: profile.profileId, name: profile.label }}
    >
      <Link
        href={familyHref(studentDestination)}
        className="-mb-4 inline-flex min-h-11 items-center gap-2 self-start font-bold text-muted-foreground text-sm hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Família
      </Link>
      <section className="sz-card flex flex-wrap items-center gap-5 p-6">
        <UserAvatar avatarUrl={profile.avatarUrl} firstName={profile.label} size="xl" />
        <div className="min-w-0 flex-1">
          <h1 className="sz-display break-words text-[2.25rem] leading-tight">{profile.label}</h1>
          <p className="mt-2 text-muted-foreground text-sm">
            {profile.guardian.role === 'principal'
              ? 'Responsável principal'
              : 'Responsável acompanhante'}
            {profile.admission === 'pending' ? ' · entrada em preparação' : ''}
          </p>
          <SchoolBadge enrollment={mainEnrollment(school)} className="mt-2" />
        </div>
        {organizes && (
          <Link
            href={`/minha-familia/crianca/${encodeURIComponent(profile.profileId)}/acessos`}
            className={SECONDARY_ACTION}
          >
            Gerenciar vagas
          </Link>
        )}
      </section>
      <div
        role="tablist"
        aria-label={`Acompanhamento de ${profile.label}`}
        className="flex flex-wrap gap-2"
      >
        {tabs.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              if (node) refs.current.set(item.id, node)
              else refs.current.delete(item.id)
            }}
            type="button"
            role="tab"
            id={`guarded-tab-${item.id}`}
            aria-controls={`guarded-panel-${item.id}`}
            aria-selected={tab === item.id}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => choose(item.id)}
            onKeyDown={(event) => keyboard(event, index)}
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-bold text-sm',
              tab === item.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-(--muted)',
            )}
          >
            <item.icon className="size-4" aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      {tabs.map((item) => (
        <section
          key={item.id}
          role="tabpanel"
          id={`guarded-panel-${item.id}`}
          aria-labelledby={`guarded-tab-${item.id}`}
          hidden={tab !== item.id}
        >
          {item.id === 'progresso' && dashboard ? (
            <GuardedChildProgress
              name={profile.label}
              read={dashboard}
              canEditDetails={editsDetails}
              decidePedidosDoMural={managesConsents}
            />
          ) : null}
          {item.id === 'escola' && school && tab === 'escola' ? (
            <ChildSchoolPanel profileId={profile.profileId} name={profile.label} school={school} />
          ) : null}
          {item.id === 'aparelhos' ? (
            <>
              <StudyDeviceManager
                profileId={profile.profileId}
                name={profile.label}
                accountId={accountId}
              />
              {school ? <SchoolTabletsRow name={profile.label} /> : null}
            </>
          ) : null}
          {item.id === 'limites' ? (
            <ChildLimits
              profileId={profile.profileId}
              name={profile.label}
              readUsage={readsProgress}
              multiplayerControls={multiplayerControls}
            />
          ) : null}
          {item.id === 'autorizacoes' && tab === 'autorizacoes' ? (
            <ChildAuthorizations profileId={profile.profileId} name={profile.label} />
          ) : null}
          {item.id === 'jogo' && tab === 'jogo' ? (
            <ArquipelagoDoFilho perfilId={profile.profileId} nome={profile.label} />
          ) : null}
          {item.id === 'perfil' &&
          tab === 'perfil' &&
          profile.guardian.permissions.includes('organize_activities') ? (
            // O espaço vai no próprio cartão: sem par para juntar (ou com a junção desligada), a
            // página fica igual à de antes, sem um vão vazio.
            <ProfileMergeCard
              className="mb-5"
              profileId={profile.profileId}
              confirmNext={childHref(profile.profileId, 'perfil')}
            />
          ) : null}
          {item.id === 'perfil' &&
          profile.guardian.role === 'principal' &&
          profile.guardian.permissions.includes('manage_consents') ? (
            <div className="mb-5">
              <LearnerRemovalCard profileId={profile.profileId} name={profile.label} />
            </div>
          ) : null}
          {item.id === 'perfil' ? (
            editsDetails ? (
              <ProfileEditor key={profile.profileId} guardedProfile={profile} embedded />
            ) : (
              <section className="sz-card flex flex-col gap-3 p-6">
                <h2 className="sz-display text-xl">Seu acompanhamento</h2>
                <p className="text-muted-foreground text-sm">
                  Você pode usar as ações que foram autorizadas para este perfil. A edição do
                  cadastro exige autorização para organizar as atividades e o cadastro desta
                  criança.
                </p>
                <ul className="list-disc pl-5 text-sm">
                  {permissions.map((permission) => (
                    <li key={permission}>{PERMISSION_LABELS[permission]}</li>
                  ))}
                </ul>
              </section>
            )
          ) : null}
        </section>
      ))}
    </ParentShell>
  )
}
