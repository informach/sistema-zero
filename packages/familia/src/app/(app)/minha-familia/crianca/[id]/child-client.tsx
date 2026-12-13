'use client'

import type { SchoolFamilyChildView } from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { areaAdultaContinuarUrl } from '@sistemazero/member-shell/lib/kids-links'
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  FileCheck,
  Monitor,
  Pencil,
  School,
  ShieldCheck,
  Sparkles,
  TreePalm,
} from 'lucide-react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { StudyDeviceManager } from '@/components/familia/parents/study-device-manager'
import { ChildSchoolPanel } from '@/components/familia/school/child-school-panel'
import { ProfileMergeCard } from '@/components/familia/school/profile-merge-card'
import { SchoolBadge } from '@/components/familia/school/school-badge'
import { SchoolProgressFilter } from '@/components/familia/school/school-progress-filter'
import { SchoolTabletsRow } from '@/components/familia/school/school-tablets-row'
import { childBandLine } from '@/lib/child-band'
import { mainEnrollment } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { profileAgeOn } from '@/lib/profile-age'
import type { ProfileView } from '@/lib/types'
import { ArquipelagoDoFilho } from '../../_components/arquipelago-do-filho'
import { BandHowItWorks, ChildBandCard } from '../../_components/child-band-explainer'
import { ChildAuthorizations, ChildLimits } from '../../_components/child-limits'
import { ChildProgress } from '../../_components/child-progress'
import { ParentShell } from '../../_components/parent-shell'
import { ChildBandChip, PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-ui'
import { ProfileEditor } from '../../_components/profile-editor'
import {
  archiveProfile,
  RemoveProfileDialog,
  showProfileActionError,
} from '../../_components/remove-profile'
import { statsFor, useChildrenStats } from '../../_components/use-children-stats'
import { WeeklyReportToggle } from '../../_components/weekly-report-toggle'
import { type ChildTab, childEditHref, childHref, familyHref } from '../../parent-routes'

export type { ChildTab }

const ALL_TABS: { id: ChildTab; label: string; icon: typeof Monitor }[] = [
  { id: 'progresso', label: 'Progresso', icon: Sparkles },
  // Lote F: só para o filho com matrícula ativa numa escola.
  { id: 'escola', label: 'Escola', icon: School },
  { id: 'aparelhos', label: 'Aparelhos', icon: Monitor },
  { id: 'limites', label: 'Limites', icon: ShieldCheck },
  { id: 'autorizacoes', label: 'Autorizações', icon: FileCheck },
  { id: 'jogo', label: 'No jogo', icon: TreePalm },
  { id: 'perfil', label: 'Perfil', icon: Pencil },
]

/**
 * A página de um filho (11/10/2026; abas novas em 14/11/2026): o que ele aprendeu (era o
 * Acompanhamento), onde pode entrar, o que fez no Arquipélago e o perfil (era a página de
 * editar). Todos os painéis ficam montados: trocar de aba não apaga o código gerado.
 */
export function ChildClient({
  accountId,
  parentName,
  profile,
  photoUrl,
  initialTab,
  studentDestination,
  voiceAvailable = false,
  school = null,
  multiplayerControls = false,
}: {
  accountId: string
  parentName?: string
  profile: ProfileView
  photoUrl: string | null
  /** Lote F: as matrículas ativas do filho (`null` = sem escola ou sem leitura: sem a aba). */
  school?: SchoolFamilyChildView | null
  initialTab: ChildTab
  /** A aula do link que trouxe o responsável (`?aluno=`): abre depois da troca para a criança. */
  studentDestination?: string
  /** A fala está ligada no servidor: o formulário do perfil oferece "Falar em vez de escrever". */
  voiceAvailable?: boolean
  /** Multiplayer aberto para as famílias: a aba Limites mostra as chaves de jogar online. */
  multiplayerControls?: boolean
}) {
  const TABS = school ? ALL_TABS : ALL_TABS.filter((item) => item.id !== 'escola')
  const [tab, setTab] = useState<ChildTab>(
    initialTab === 'escola' && !school ? 'progresso' : initialTab,
  )
  const tabRefs = useRef<Record<ChildTab, HTMLButtonElement | null>>({
    progresso: null,
    escola: null,
    aparelhos: null,
    limites: null,
    autorizacoes: null,
    jogo: null,
    perfil: null,
  })
  const stats = useChildrenStats()
  const child = statsFor(stats, profile.id)
  // O dia de São Paulo, igual no servidor e no navegador: a idade não muda na hidratação.
  const age = profileAgeOn(profile.birthDate, saoPauloDayKey())
  const [removing, setRemoving] = useState(false)
  const [archiving, setArchiving] = useState(false)
  /** O mesmo arquivamento do editor (com a mesma confirmação): a vaga do plano volta. */
  async function archive() {
    setArchiving(true)
    try {
      await archiveProfile(profile.id)
      window.location.assign('/minha-familia/criancas')
    } catch (error) {
      showProfileActionError(error)
      setArchiving(false)
    }
  }
  // O recado que o editor do perfil deixou no endereço (`?aviso=`): lido uma vez e apagado.
  useEffect(() => {
    const url = new URL(window.location.href)
    const aviso = url.searchParams.get('aviso')
    if (!aviso) return
    url.searchParams.delete('aviso')
    window.history.replaceState(window.history.state, '', url)
    if (aviso === 'fala-entrar') {
      const next = encodeURIComponent(childEditHref(profile.id))
      toast.info(
        `O perfil de ${profile.name} foi criado, ainda sem a fala. Ligar a fala pede um login recente: entre de novo e ligue em Editar perfil.`,
        {
          duration: 20_000,
          action: {
            label: 'Entrar de novo',
            onClick: () => window.location.assign(`/minha-familia/confirmar?next=${next}`),
          },
        },
      )
    } else if (aviso === 'fala-nao-gravou')
      toast.error(
        'Não consegui guardar a escolha da fala agora. Confira na aba Perfil daqui a pouco.',
        { duration: 20_000 },
      )
  }, [profile.id, profile.name])
  function choose(next: ChildTab) {
    setTab(next)
    // O endereço acompanha a aba (voltar e recarregar abrem a mesma), sem nova navegação.
    const url = new URL(window.location.href)
    if (next === 'progresso') url.searchParams.delete('aba')
    else url.searchParams.set('aba', next)
    window.history.replaceState(window.history.state, '', url)
  }
  /** O padrão de abas do ARIA: setas e Home/End andam entre as abas e já as abrem. */
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = TABS.length - 1
    const target =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (target === null) return
    event.preventDefault()
    const next = TABS[target] as (typeof TABS)[number]
    choose(next.id)
    tabRefs.current[next.id]?.focus()
  }
  const details = [
    age !== null ? (age === 1 ? '1 ano' : `${age} anos`) : null,
    profile.publicProfileEnabled ? 'perfil público' : 'perfil privado',
    // Falar em vez de escrever para a equipe (14/10/2026): só aparece quando os pais ligaram.
    profile.voiceInputEnabled === true ? 'fala liberada' : null,
  ].filter(Boolean)
  return (
    <ParentShell
      active="familia"
      activeChildId={profile.id}
      parentName={parentName}
      studentNext={studentDestination}
      handoffChild={{ id: profile.id, name: profile.name }}
    >
      <Link
        href={familyHref(studentDestination)}
        className="-mb-4 inline-flex min-h-11 items-center gap-2 self-start font-bold text-muted-foreground text-sm hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Família
      </Link>
      <section className="sz-card flex flex-wrap items-center gap-5 p-6">
        <UserAvatar avatarUrl={photoUrl} firstName={profile.name} size="xl" />
        <div className="min-w-0 flex-1">
          <h1 className="sz-display break-words text-[2.25rem] leading-tight">{profile.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <ChildBandChip view={child?.band} />
            <span className="text-muted-foreground text-sm">{details.join(' · ')}</span>
          </div>
          {child ? (
            <p className="mt-2 text-muted-foreground text-sm">
              {childBandLine(child.band, profile.birthDate ?? null, saoPauloDayKey())}
            </p>
          ) : null}
          <SchoolBadge enrollment={mainEnrollment(school)} className="mt-2" />
        </div>
        <button type="button" onClick={() => choose('perfil')} className={SECONDARY_ACTION}>
          <Pencil className="size-4" aria-hidden="true" /> Editar perfil
        </button>
        <Link
          href={`/minha-familia/crianca/${encodeURIComponent(profile.id)}/acessos`}
          className={SECONDARY_ACTION}
        >
          Gerenciar vagas
        </Link>
      </section>
      {age !== null && age >= 18 ? (
        // O perfil Kids não é cortado aos 18 (regra aprovada): ele segue funcionando, e a área
        // adulta passa a existir como caminho, com conta própria.
        <section aria-label="Aviso dos 18 anos" className="sz-card flex flex-col gap-4 p-6">
          <p className="font-medium text-[0.9375rem]">
            {profile.name} fez 18 anos. O perfil Kids continua funcionando enquanto a sua assinatura
            estiver ativa, com os projetos que já estão aqui. Agora {profile.name} também pode ter
            uma conta própria na área adulta, que começa nova e usa o mesmo Estúdio.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={areaAdultaContinuarUrl('pais-perfil-18')}
              target="_blank"
              rel="noopener noreferrer"
              className={PRIMARY_ACTION}
            >
              Conhecer a área adulta <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <button type="button" className={SECONDARY_ACTION} onClick={() => setRemoving(true)}>
              Arquivar perfil
            </button>
          </div>
        </section>
      ) : null}
      {profile.birthDate ? null : (
        // A data é obrigatória desde 23/10/2026; os perfis criados antes podem não ter. O aviso
        // pede a data, sem bloquear a criança: o perfil continua funcionando até ela ser informada.
        <p className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-[#fff3c4] px-4 py-2 text-sm text-[#5c3200]">
          <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Falta a data de nascimento de {profile.name}. Com ela, a nossa equipe sabe a idade e
            avisamos você quando {profile.name} fizer 18 anos.
          </span>
          <button
            type="button"
            onClick={() => choose('perfil')}
            className="inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
          >
            Informar a data
          </button>
        </p>
      )}
      {/* No celular as abas dividem a largura em duas colunas; do `sm` em diante, a
          pílula de sempre. */}
      <div
        role="tablist"
        aria-label={`Sobre ${profile.name}`}
        className="-mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-card p-1 sm:flex sm:self-start sm:rounded-full"
      >
        {TABS.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[item.id] = node
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`painel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => choose(item.id)}
            onKeyDown={(event) => onTabKey(event, index)}
            className={cn(
              'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-center font-bold text-sm leading-tight sm:rounded-full sm:px-5',
              tab === item.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <item.icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      {/* Os painéis ficam montados: trocar de aba não pode apagar o código gerado nem a
          espera de "a criança já entrou" do painel de aparelhos. */}
      <div
        role="tabpanel"
        id="painel-progresso"
        aria-labelledby="tab-progresso"
        hidden={tab !== 'progresso'}
      >
        {/* O resumo da semana por e-mail fica aqui: é onde o próprio e-mail manda desligá-lo. */}
        {school ? (
          <SchoolProgressFilter name={profile.name} onOpenSchool={() => choose('escola')}>
            <ChildProgress
              name={profile.name}
              profileId={profile.id}
              stats={stats}
              aside={<WeeklyReportToggle />}
            />
          </SchoolProgressFilter>
        ) : (
          <ChildProgress
            name={profile.name}
            profileId={profile.id}
            stats={stats}
            aside={<WeeklyReportToggle />}
          />
        )}
      </div>
      {school ? (
        <div
          role="tabpanel"
          id="painel-escola"
          aria-labelledby="tab-escola"
          hidden={tab !== 'escola'}
        >
          {tab === 'escola' ? (
            <ChildSchoolPanel profileId={profile.id} name={profile.name} school={school} />
          ) : null}
        </div>
      ) : null}
      <div
        role="tabpanel"
        id="painel-aparelhos"
        aria-labelledby="tab-aparelhos"
        hidden={tab !== 'aparelhos'}
      >
        <StudyDeviceManager profileId={profile.id} name={profile.name} accountId={accountId} />
        {school ? <SchoolTabletsRow name={profile.name} /> : null}
      </div>
      <div
        role="tabpanel"
        id="painel-limites"
        aria-labelledby="tab-limites"
        hidden={tab !== 'limites'}
      >
        {tab === 'limites' ? (
          <ChildLimits
            profileId={profile.id}
            name={profile.name}
            multiplayerControls={multiplayerControls}
          />
        ) : null}
      </div>
      <div
        role="tabpanel"
        id="painel-autorizacoes"
        aria-labelledby="tab-autorizacoes"
        hidden={tab !== 'autorizacoes'}
      >
        {tab === 'autorizacoes' ? (
          <ChildAuthorizations profileId={profile.id} name={profile.name} />
        ) : null}
      </div>
      <div role="tabpanel" id="painel-jogo" aria-labelledby="tab-jogo" hidden={tab !== 'jogo'}>
        {tab === 'jogo' ? <ArquipelagoDoFilho perfilId={profile.id} nome={profile.name} /> : null}
      </div>
      <div
        role="tabpanel"
        id="painel-perfil"
        aria-labelledby="tab-perfil"
        hidden={tab !== 'perfil'}
      >
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-5">
            {tab === 'perfil' ? (
              <ProfileMergeCard
                profileId={profile.id}
                confirmNext={childHref(profile.id, 'perfil')}
              />
            ) : null}
            <ProfileEditor profile={profile} voiceAvailable={voiceAvailable} embedded />
            {child ? (
              <ChildBandCard
                name={profile.name}
                view={child.band}
                birthDate={profile.birthDate ?? null}
                today={saoPauloDayKey()}
              />
            ) : null}
          </div>
          <BandHowItWorks />
        </div>
      </div>
      <RemoveProfileDialog
        name={profile.name}
        open={removing}
        busy={archiving}
        onCancel={() => setRemoving(false)}
        onConfirm={() => void archive()}
      />
    </ParentShell>
  )
}
