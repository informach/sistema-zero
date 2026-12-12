'use client'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { AdultPublicIdentityView } from '@sistemazero/core/family-membership'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import {
  canAddProfile,
  type ProfileAllowance,
} from '@sistemazero/member-shell/lib/profile-allowance'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { BookOpen, ChevronRight, Info } from 'lucide-react'
import { PublicIdentityCard } from '@/components/familia/parents/public-identity-card'
import type { ProfileView } from '@/lib/types'
import { AttentionList, attentionItems } from './_components/attention-list'
import { ChildSummaryRow } from './_components/child-card'
import { SkillOfTheWeekCard } from './_components/child-skills'
import { GuardedChildCard } from './_components/guarded-child-card'
import { ParentShell } from './_components/parent-shell'
import {
  ParentPageTitle,
  ParentSection,
  PRIMARY_ACTION,
  SECONDARY_ACTION,
} from './_components/parent-ui'
import { useChildrenStats } from './_components/use-children-stats'
import { VoiceNewsCard } from './_components/voice-news-card'
import { NEW_CHILD_HREF, PARENT_COURSES_HREF } from './parent-routes'
import { ProfileAllowanceNote } from './profile-allowance-note'

/**
 * Os cursos para pais ainda moram no Sistema Zero Kids (a Etapa 3 os traz para o Aprender): o
 * Resumo só aponta para lá, sem ler nem vender nada.
 */
function ParentCoursesCard() {
  return (
    <section aria-labelledby="parent-courses" className="sz-card flex flex-col gap-3 p-5 sm:p-6">
      <span className="flex items-center gap-2 font-extrabold text-muted-foreground text-xs uppercase tracking-[0.12em]">
        <BookOpen className="size-4" aria-hidden="true" /> Para você
      </span>
      <h2 id="parent-courses" className="sz-display text-[1.375rem] leading-tight">
        Cursos para pais
      </h2>
      <p className="text-muted-foreground text-sm">
        Como ajudar sem fazer pelos seus filhos e como transformar o que eles criam em conversa.
      </p>
      <Link href={PARENT_COURSES_HREF} className={SECONDARY_ACTION}>
        Abrir os cursos para pais
      </Link>
    </section>
  )
}

/**
 * O Resumo de "Minha família" no Família (proposta de 03/12/2026, 1.6): o que pede atenção
 * primeiro, a semana de cada filho e a habilidade da semana. Os cartões completos ficam em
 * Crianças; o acesso e o progresso, na página de cada filho. Quem ainda não tem criança na família
 * vê o convite para adicionar a primeira (a entrada adulta não depende de criança).
 */
export function ParentsClient({
  accountId,
  parentName,
  initialProfiles,
  guardedProfiles = [],
  avatarPhotoByProfile,
  profileAllowance,
  initialAccess = {},
  studentDestination,
  voiceAvailable = false,
  publicIdentity = null,
}: {
  accountId: string
  parentName?: string
  initialProfiles: ProfileView[]
  guardedProfiles?: readonly GuardedProfileSummary[]
  avatarPhotoByProfile: Record<string, string | null>
  profileAllowance: ProfileAllowance
  /** Autorizações de cada criança lidas no servidor; `null` = a consulta falhou. */
  initialAccess?: Record<string, StudyGrantView[] | null>
  /** A aula do link que trouxe o responsável: abre depois da troca para a criança. */
  studentDestination?: string
  /** A fala da criança está ligada no servidor: mostra a novidade e o passo. */
  voiceAvailable?: boolean
  /** O apelido e o "para quem é" das boas-vindas; `null` quando o Auth não respondeu. */
  publicIdentity?: AdultPublicIdentityView | null
}) {
  const profiles = initialProfiles
  const hasChildren = profiles.length > 0 || guardedProfiles.length > 0
  // A criança da guarda nova tem a semana e os números para quem acompanha o progresso dela.
  const follows = (profile: GuardedProfileSummary) =>
    profile.guardian.permissions.includes('read_progress')
  const stats = useChildrenStats(profiles.length > 0 || guardedProfiles.some(follows))
  const usesLegacyAllowance = guardedProfiles.length === 0
  const canCreateProfile = usesLegacyAllowance && canAddProfile(profileAllowance, profiles.length)
  // A criança da guarda nova entra nos avisos de aparelho só para quem organiza as atividades.
  const attention = attentionItems(
    [
      ...profiles,
      ...guardedProfiles
        .filter((profile) => profile.guardian.permissions.includes('organize_activities'))
        .map((profile) => ({ id: profile.profileId, name: profile.label })),
    ],
    initialAccess,
  )
  return (
    <ParentShell
      active="inicio"
      parentName={parentName}
      studentNext={studentDestination}
      semAreaDaCrianca={!hasChildren}
    >
      <ParentPageTitle
        title={parentName ? `Olá, ${parentName}` : 'Minha família'}
        text={
          hasChildren
            ? 'Veja o que precisa de você e como foi a semana dos seus filhos.'
            : 'Aqui você acompanha os seus filhos quando eles entrarem na família.'
        }
      />
      {studentDestination && hasChildren ? (
        <section role="status" className="sz-card flex gap-4 p-5">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-extrabold">Esse link abre no Sistema Zero Kids</h2>
            <p className="mt-1 text-muted-foreground text-sm">
              A aula do link é da criança, não do responsável. Confira se o acesso dela está
              preparado neste aparelho e clique em Ir para a área da criança: a criança escolhe o
              perfil e a aula abre em seguida.
            </p>
          </div>
        </section>
      ) : null}
      {voiceAvailable && profiles.length > 0 ? (
        <VoiceNewsCard accountId={accountId} profiles={profiles} />
      ) : null}
      <AttentionList
        items={attention}
        photoByProfile={avatarPhotoByProfile}
        studentDestination={studentDestination}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <ParentSection
            title="Seus filhos esta semana"
            id="children-title"
            action={
              hasChildren ? (
                <Link
                  href="/minha-familia/criancas"
                  className="inline-flex min-h-11 items-center gap-1 font-bold text-primary text-sm"
                >
                  Ver as crianças <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              ) : undefined
            }
          >
            {hasChildren ? (
              <ul className="sz-card flex flex-col px-5 py-1 sm:px-6">
                {profiles.map((profile) => (
                  <ChildSummaryRow
                    key={profile.id}
                    profile={profile}
                    photoUrl={avatarPhotoByProfile[profile.id] ?? null}
                    stats={stats}
                    studentDestination={studentDestination}
                  />
                ))}
                {guardedProfiles.map((profile) =>
                  follows(profile) ? (
                    <ChildSummaryRow
                      key={profile.profileId}
                      profile={{ id: profile.profileId, name: profile.label }}
                      photoUrl={avatarPhotoByProfile[profile.profileId] ?? profile.avatarUrl}
                      stats={stats}
                      studentDestination={studentDestination}
                    />
                  ) : (
                    <GuardedChildCard
                      key={profile.profileId}
                      profile={profile}
                      studentDestination={studentDestination}
                      compact
                    />
                  ),
                )}
              </ul>
            ) : (
              <div className="sz-card flex flex-col items-start gap-3 p-5 sm:p-6">
                <p className="text-muted-foreground text-sm">
                  Ainda não há nenhuma criança na sua família.
                </p>
                {canCreateProfile ? (
                  <Link href={NEW_CHILD_HREF} className={PRIMARY_ACTION}>
                    Adicionar filho(a)
                  </Link>
                ) : null}
                <ProfileAllowanceNote allowance={profileAllowance} profilesCount={0} />
              </div>
            )}
          </ParentSection>
          <SkillOfTheWeekCard profiles={profiles} stats={stats} ownedParentCourseSlugs={[]} />
        </div>
        <aside className="flex flex-col gap-6">
          {publicIdentity ? <PublicIdentityCard identity={publicIdentity} /> : null}
          <ParentCoursesCard />
        </aside>
      </div>
    </ParentShell>
  )
}
