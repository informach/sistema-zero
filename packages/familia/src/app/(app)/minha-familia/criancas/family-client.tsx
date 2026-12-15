'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { SchoolFamilyChildView } from '@sistemazero/core/institutions'
import {
  canAddProfile,
  type ProfileAllowance,
} from '@sistemazero/member-shell/lib/profile-allowance'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import Link from 'next/link'
import { PrecisaDeVoce } from '@/components/familia/home/precisa-de-voce'
import { mainEnrollment } from '@/lib/child-school'
import type { ProfileView } from '@/lib/types'
import { ArquipelagoLimitCard } from '../_components/arquipelago-limit-card'
import { attentionItems } from '../_components/attention-list'
import { AddChildCard, ChildCard } from '../_components/child-card'
import { GuardedChildCard } from '../_components/guarded-child-card'
import { PendingRemovals } from '../_components/learner-removal'
import { SECONDARY_ACTION } from '../_components/parent-actions'
import { ParentShell } from '../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../_components/parent-ui'
import { useChildrenStats } from '../_components/use-children-stats'
import { guardianAttention } from '../parent-directory-presentation'
import { FAMILY_CHILD_HREF } from '../parent-routes'
import { type ExtraProfileOffer, ProfileAllowanceNote } from '../profile-allowance-note'

/**
 * A Família (redesenho de 14/11/2026): os cartões dos filhos, com o acesso, os números e a
 * semana; o lugar de mais um (com o limite do plano); e as regras do Arquipélago Vagalume.
 */
export function FamilyClient({
  parentName,
  profiles,
  guardedProfiles = [],
  profileAllowance,
  avatarPhotoByProfile,
  access,
  schoolByProfile = {},
  studentDestination,
  semAreaDaCrianca = false,
  extraProfile = null,
}: {
  parentName?: string
  profiles: ProfileView[]
  guardedProfiles?: readonly GuardedProfileSummary[]
  profileAllowance: ProfileAllowance
  avatarPhotoByProfile: Record<string, string | null>
  /** Autorizações de cada filho lidas no servidor; `null` = a consulta falhou. */
  access: Record<string, StudyGrantView[] | null>
  /** Lote F: a escola de cada filho (o selo); `null` = sem escola ou sem leitura. */
  schoolByProfile?: Record<string, SchoolFamilyChildView | null>
  /** A aula do link que trouxe o responsável: segue até a página do filho. */
  studentDestination?: string
  /** Quem comprou só um curso para pais: sem área da criança para abrir. */
  semAreaDaCrianca?: boolean
  /** O perfil extra que a família pode incluir agora (lote 15); `null` = não pode ou não se sabe. */
  extraProfile?: ExtraProfileOffer | null
}) {
  // A criança da guarda nova tem números para quem acompanha o progresso dela.
  const follows = (profile: GuardedProfileSummary) =>
    profile.guardian.permissions.includes('read_progress')
  const stats = useChildrenStats(profiles.length > 0 || guardedProfiles.some(follows))
  // A guardian directory cannot establish consumption of this account's legacy paid allowance.
  const usesLegacyAllowance = guardedProfiles.length === 0
  const canCreateProfile = usesLegacyAllowance && canAddProfile(profileAllowance, profiles.length)
  const limited = profileAllowance.kind === 'limited'
  const addNote = limited
    ? `Seu plano tem ${profileAllowance.maxProfiles} perfis. Você usa ${profiles.length}.`
    : undefined
  return (
    <ParentShell
      active="familia"
      parentName={parentName}
      studentNext={studentDestination}
      semAreaDaCrianca={semAreaDaCrianca}
    >
      <ParentPageTitle
        title="Minha família"
        text="Cada filho tem a sua página: o que aprendeu, os aparelhos, os limites, as autorizações e o perfil."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={FAMILY_CHILD_HREF} className={SECONDARY_ACTION}>
              Adicionar pela família
            </Link>
            <Link href="/minha-familia/responsaveis" className={SECONDARY_ACTION}>
              Gerenciar responsáveis
            </Link>
          </div>
        }
      />
      <PrecisaDeVoce
        titulo="Precisa da sua atenção"
        esconderVazio
        aluno={studentDestination}
        aparelhos={attentionItems(
          [
            ...profiles.filter((profile) => profile.id in access),
            ...guardedProfiles
              .filter((profile) => profile.profileId in access)
              .map((profile) => ({ id: profile.profileId, name: profile.label })),
          ],
          access,
        ).map((item) => ({ profileId: item.profile.id, title: item.title, action: item.action }))}
        filhos={[
          ...profiles.map((profile) => ({ id: profile.id, name: profile.name })),
          ...guardedProfiles.map((profile) => ({
            id: profile.profileId,
            name: profile.label,
            attention: guardianAttention(profile),
          })),
        ]}
      />
      <PendingRemovals />
      <ParentSection title="Seus filhos" id="children-title">
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile) => (
            <ChildCard
              key={profile.id}
              profile={profile}
              photoUrl={avatarPhotoByProfile[profile.id] ?? null}
              grants={access[profile.id]}
              school={mainEnrollment(schoolByProfile[profile.id])}
              stats={stats}
              studentDestination={studentDestination}
            />
          ))}
          {guardedProfiles.map((profile) => (
            <GuardedChildCard
              key={profile.profileId}
              profile={profile}
              school={mainEnrollment(schoolByProfile[profile.profileId])}
              studentDestination={studentDestination}
              photoUrl={avatarPhotoByProfile[profile.profileId] ?? null}
              grants={access[profile.profileId]}
              stats={follows(profile) ? stats : undefined}
            />
          ))}
          {canCreateProfile ? <AddChildCard note={addNote} /> : null}
        </ul>
        {/* O limite do plano já mora no cartão de adicionar; o recado só aparece no limite,
            ilimitado ou quando a consulta falhou. */}
        {usesLegacyAllowance && (!canCreateProfile || !limited) ? (
          <ProfileAllowanceNote
            allowance={profileAllowance}
            profilesCount={profiles.length}
            extraProfile={extraProfile}
          />
        ) : null}
      </ParentSection>
      {usesLegacyAllowance ? <ArquipelagoLimitCard /> : null}
    </ParentShell>
  )
}
