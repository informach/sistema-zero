import { TRACK_REWARD_CELEBRATION_DAYS } from '@sistemazero/core/age-bands'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { VozDaAplicacao } from '@sistemazero/member-shell/components/voz-da-aplicacao'
import { AcessoSchema } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { redirect } from 'next/navigation'
import { cache, Suspense } from 'react'
import { AppSidebar } from '@/components/kids/app-sidebar'
import { CelebrationWatcher } from '@/components/kids/celebration-watcher'
import { EstadosDaFaixaKids } from '@/components/kids/faixa/estados-da-faixa-kids'
import { FaixaNaRaiz } from '@/components/kids/faixa/faixa-na-raiz'
import { FocusModeProvider, SidebarFallback } from '@/components/kids/focus-mode'
import { FocusModeToggle } from '@/components/kids/focus-mode-toggle'
import { KidsLessonCopy } from '@/components/kids/kids-lesson-copy'
import { LessonCompletionRefreshProvider } from '@/components/kids/lesson-completion-refresh'
import { MainContainer } from '@/components/kids/main-container'
import { MobileTabbar, MobileTopbar } from '@/components/kids/mobile-nav'
import { navWallsOf } from '@/components/kids/nav'
import { PlatformFrame } from '@/components/kids/platform-frame'
import { PlatformRenovationNotice } from '@/components/kids/platform-renovation-notice'
import { SessionBoundary } from '@/components/kids/session-boundary'
import { KidsTeacherUnreadProvider } from '@/components/kids/teacher-unread-provider'
import { UsageChrome } from '@/components/kids/usage-chrome'
import { actorLabel } from '@/lib/act'
import { bandName } from '@/lib/band-tracks'
import { bandVisual } from '@/lib/band-visual'
import { getEnv } from '@/lib/env'
import { rankingShownFor } from '@/lib/gamification-label'
import type { GamificationMeView } from '@/lib/types'
import { getMeReadonly } from '@/server/auth'
import { getCreativeTools } from '@/server/creative-tools'
import { familiaHref } from '@/server/familia-url'
import { getMyWallsReadonly } from '@/server/hub'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  checkStudioAccessReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>

/**
 * Carrega avatar (fora das claims) + gamificação — best-effort e SOMENTE-LEITURA
 * (Server Component: refresh/escrita de cookie aqui LANÇA; 401 → cai no fallback).
 * Ambas são deduplicadas por request (React cache no member-shell), então chamar
 * daqui na sidebar E na topbar custa UMA ida ao gateway cada. `withRanking` traz a
 * colocação p/ o menu/rodapé do avatar (substitui o e-mail do responsável). Em
 * sessão de PERFIL a CRIANÇA se vê em toda a navegação (nome/foto do perfil).
 */
async function loadChrome(session: Session) {
  const profileName = session.activeProfile?.name
  const isProfile = Boolean(profileName)
  // A FOTO do avatar 3D só vale em sessão de PERFIL (a criança); na sessão da CONTA
  // (pais) cai na foto/iniciais. Best-effort (401/erro → null → personagem padrão).
  const [me, gam, avatar, catalog, platform] = await Promise.all([
    getMeReadonly(),
    getGamificationReadonly({ withRanking: true }),
    isProfile ? getAvatarReadonly() : Promise.resolve(null),
    // Os nomes das faixas (editáveis no admin), para o cartão do menu.
    isProfile ? ageBandsReadonly().catch(() => null) : Promise.resolve(null),
    getKidsPlatformContext(),
  ])
  const avatarUrl = me.status === 200 ? (me.body?.user?.avatarUrl ?? null) : null
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  const avatarPhotoUrl =
    avatar && avatar.status === 200 && avatar.body ? (avatar.body.photoUrl ?? null) : null
  const user = {
    ...session,
    firstName: profileName ?? session.firstName,
    lastName: profileName ? '' : session.lastName,
    avatarUrl: profileName ? null : avatarUrl,
  }
  const band = platform.presentationBand
  const bandLabel = isProfile && band ? bandName(band, catalog) : null
  return { user, gamification, avatarPhotoUrl, bandLabel, presentationBand: band }
}

/**
 * As ferramentas que o MENU pode oferecer. Mesma régua da página de destino
 * (`getCreativeTools`), para o menu nunca levar a criança a uma tela trancada.
 * ⚠️ `unavailable` (a consulta falhou) ENTRA na lista: um soluço de rede não pode
 * encolher o menu na cara dela, e a página tem a tela de "tente de novo".
 */
async function menuTools(): Promise<CreativeToolId[]> {
  const { tools } = await getCreativeTools()
  return tools
    .filter((tool) => tool.state !== 'not-included' && tool.state !== 'band-locked')
    .map((tool) => tool.id)
}

// A mesma consulta é compartilhada entre sidebar e barra móvel apenas nesta requisição.
const jogoLiberado = cache(async (): Promise<boolean> => {
  // Durante a validação, só o menu fica restrito. A página e o jogo mantêm suas regras.
  const session = await getSession()
  if (session?.role !== 'admin' && session?.role !== 'superadmin') return false
  try {
    const resposta = await shell.gateway.gatewayFetchReadonly<unknown>('/arquipelago/acesso', {
      signal: AbortSignal.timeout(1500),
    })
    const acesso = AcessoSchema.safeParse(resposta.status === 200 ? resposta.body : null)
    return acesso.success && acesso.data.liberado
  } catch {
    return false
  }
})

async function SidebarChrome({ session }: { session: Session }) {
  const [
    { user, gamification, avatarPhotoUrl, bandLabel, presentationBand },
    tools,
    arquipelagoLiberado,
    walls,
  ] = await Promise.all([loadChrome(session), menuTools(), jogoLiberado(), getMyWallsReadonly()])
  return (
    <>
      <FaixaNaRaiz visual={bandVisual(presentationBand)} />
      <AppSidebar
        user={user}
        presentationBand={presentationBand}
        gamification={gamification}
        avatarPhotoUrl={avatarPhotoUrl}
        tools={tools}
        arquipelagoLiberado={arquipelagoLiberado}
        walls={navWallsOf(walls)}
        parentAreaHref={parentAreaHref()}
        bandLabel={bandLabel}
      />
    </>
  )
}

/**
 * A "Área dos pais" do menu do avatar: a Minha família do Sistema Zero Família, em aba nova (sem
 * login, o Família pede antes e volta para lá).
 */
function parentAreaHref(): string {
  return familiaHref('/minha-familia') ?? '/login/responsavel'
}

async function TabbarChrome() {
  const [tools, arquipelagoLiberado, walls, gam, platform] = await Promise.all([
    menuTools(),
    jogoLiberado(),
    getMyWallsReadonly(),
    // A mesma leitura da chrome (deduplicada por request): decide a aba do Ranking.
    getGamificationReadonly({ withRanking: true }),
    getKidsPlatformContext(),
  ])
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  return (
    <MobileTabbar
      tools={tools}
      arquipelagoLiberado={arquipelagoLiberado}
      rankingShown={rankingShownFor(gamification)}
      presentationBand={platform.presentationBand}
      walls={navWallsOf(walls)}
    />
  )
}

async function TopbarChrome({ session }: { session: Session }) {
  const { user, gamification, avatarPhotoUrl, bandLabel, presentationBand } =
    await loadChrome(session)
  return (
    <MobileTopbar
      user={user}
      presentationBand={presentationBand}
      gamification={gamification}
      avatarPhotoUrl={avatarPhotoUrl}
      parentAreaHref={parentAreaHref()}
      bandLabel={bandLabel}
    />
  )
}

/**
 * Vigia as conquistas que chegam pelo servidor: a **faixa nova**, a **trilha completa** e o
 * **desafio** feito (trilhas por faixa, U1), e as **ferramentas** novas do Estúdio (as gavetas que
 * os cursos liberam). Só em sessão de PERFIL (kids).
 * A gamificação vem deduplicada (mesma chave `{withRanking:true}` da chrome → 1 ida ao
 * gateway) e o watcher CLIENTE compara com o último visto (localStorage) e comemora.
 *
 * O chrome recebe só uma REVISÃO curta das ferramentas. A lista de ids pode ter centenas
 * de itens e é buscada por uma rota BFF somente quando essa revisão muda.
 *
 * ⚠️ Sem o produto Estúdio — ou com qualquer das duas buscas fora do ar — as gavetas vão
 * `null`, que significa DESCONHECIDO e é diferente de lista vazia: o watcher então não
 * encosta na chave do localStorage. Mandar `[]` num soluço de rede zeraria o que estava
 * guardado e faria a visita seguinte comemorar gaveta que a criança já tinha.
 * Não comemorar ≠ não ganhar — a conquista fica guardada e aparece quando ela tiver o produto.
 */
/** O servidor diz que houve faixa nova ou prêmio de trilha dentro da janela de festejar. */
function mayCelebrate(gamification: GamificationMeView | null, now: number): boolean {
  const band = gamification?.bandCelebration
  const recentBand =
    band != null && now - Date.parse(band.at) <= TRACK_REWARD_CELEBRATION_DAYS * 86_400_000
  return recentBand || (gamification?.trackRewards?.length ?? 0) > 0
}

async function CelebrationChrome({ session }: { session: Session }) {
  if (!session.activeProfile) return null
  const [gam, studioRes, platform] = await Promise.all([
    getGamificationReadonly({ withRanking: true }),
    checkStudioAccessReadonly().catch(() => null),
    getKidsPlatformContext(),
  ])
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  // As trilhas e as faixas (os nomes nas festas) só quando há o que festejar nos últimos dias: a
  // festa é rara, e o layout roda a cada página.
  const [view, catalog] = mayCelebrate(gamification, Date.now())
    ? await Promise.all([
        bandTracksReadonly().catch(() => null),
        ageBandsReadonly().catch(() => null),
      ])
    : [null, null]
  const studioAccess = studioRes?.body?.access?.['estudio-completo']
  const ownsStudio =
    studioRes?.status === 200 && typeof studioAccess === 'boolean' ? studioAccess : null
  return (
    <CelebrationWatcher
      key={session.id}
      profileKey={session.id}
      name={session.activeProfile.name ?? null}
      toolsRevision={gamification?.studioUnlockRevision ?? null}
      ownsStudio={ownsStudio}
      bandCelebration={gamification?.bandCelebration ?? null}
      trackRewards={gamification?.trackRewards}
      badges={gamification?.badges}
      view={view}
      catalog={catalog}
      rankingShown={rankingShownFor(gamification)}
      explorador={bandVisual(platform.presentationBand) === 'explorador'}
    />
  )
}

/**
 * Shell autenticado do aluno: sessão obrigatória (qualquer conta ativa).
 * Navegação estilo Duolingo — sidebar fixa no desktop, top bar + tab bar
 * inferior no mobile (o pb-24 do main respira acima da tab bar).
 *
 * A sidebar/topbar dependem de avatar+gamificação (rede) e ficam atrás de
 * `<Suspense>`: o layout retorna o frame na hora (só com a sessão, que é local), o
 * `loading.tsx` da página transmite SEM esperar essas chamadas, e a chrome
 * preenche quando resolver. O esqueleto reserva o espaço (sem layout shift).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login/aluno')
  if (session.act && !session.activeProfile) redirect('/perfis')
  // A voz do Zappy no Ouvir da plataforma (11/12/2026, `docs/voz-do-zappy.md`): o perfil da criança
  // ou a equipe, com a chave do ElevenLabs no serviço. O suporte em leitura não gera voz.
  const vozDoZappy =
    Boolean(getEnv().ELEVENLABS_API_KEY) &&
    !session.act &&
    (session.kids ? session.kids.kind === 'student' : isPrivilegedRole(session.role))

  return (
    <PlatformRenovationNotice
      key={session.activeProfile ? session.id : 'account'}
      profileId={session.activeProfile ? session.id : null}
      enabled={getEnv().KIDS_REFORM_NOTICE_ENABLED}
    >
      <div className="flex min-h-screen flex-col bg-background">
        {session.kids ? (
          <>
            <meta name="sz-session" content={session.kids.sessionId} />
            <SessionBoundary kind="student" />
          </>
        ) : null}
        {/* O tema Kids desativa translate em links com menos movimento. O atalho fica
            fora da tela pela posição até receber foco pelo teclado. */}
        <a
          href="#main-content"
          className="fixed -top-full left-3 z-[100] rounded-full bg-primary px-4 py-3 font-bold text-primary-foreground shadow-lg focus-visible:top-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Pular para o conteúdo
        </a>
        {/* Sessão de impersonação (suporte): faixa persistente acima de tudo. */}
        {session.act ? (
          <ImpersonationBanner
            studentName={
              session.activeProfile?.name ??
              (`${session.firstName} ${session.lastName}`.trim() || session.email)
            }
            actorName={actorLabel(session.act)}
            mode={session.act.mode}
            // Na área da criança vista pelo suporte não existe modo de edição.
            allowWrite={!session.kids}
          />
        ) : null}
        <KidsTeacherUnreadProvider
          key={`${session.id}:${session.kids?.sessionId ?? 'account'}`}
          viewerId={session.id}
        >
          <FocusModeProvider viewerId={session.id}>
            <div className="kids-shell-row flex flex-1">
              <Suspense fallback={<SidebarFallback />}>
                <SidebarChrome session={session} />
              </Suspense>
              <FocusModeToggle target="nav" />
              <FocusModeToggle target="outline" />
              <div className="flex min-w-0 flex-1 flex-col">
                <Suspense
                  fallback={
                    <div className="sticky top-0 z-40 h-14 border-(--menu-2) border-b bg-(--menu) md:hidden" />
                  }
                >
                  <TopbarChrome session={session} />
                </Suspense>
                <MainContainer>
                  {/* O vocabulário da criança (fase, parte, equipe) nas telas de aula do member-shell. */}
                  <LessonCompletionRefreshProvider key={session.id}>
                    <PlatformFrame>
                      <KidsLessonCopy>
                        <PintaAccountSession audience="kids" session={session}>
                          <VozDaAplicacao
                            fallbackNavegador={process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'}
                            ativa={vozDoZappy}
                          >
                            {/* Os estados de espera e de falha no jeito da faixa (16/12/2026). */}
                            <EstadosDaFaixaKids>{children}</EstadosDaFaixaKids>
                          </VozDaAplicacao>
                        </PintaAccountSession>
                      </KidsLessonCopy>
                    </PlatformFrame>
                  </LessonCompletionRefreshProvider>
                </MainContainer>
                {/* ⚠️ Com `<Suspense>`: a barra de abas virou Server Component (espera a posse
                das ferramentas para não oferecer porta trancada), e sem o boundary o
                celular esperaria a ida ao gateway para ver QUALQUER menu — o oposto do
                que o comentário acima promete. O fallback é a MESMA barra sem o dado:
                as cinco abas aparecem na hora e só a gaveta chega depois. */}
                <Suspense fallback={<MobileTabbar />}>
                  <TabbarChrome />
                </Suspense>
              </div>
            </div>
          </FocusModeProvider>
        </KidsTeacherUnreadProvider>
        {/* As festas da faixa nova, das trilhas e das ferramentas — fora da chrome, sem fallback. */}
        <Suspense fallback={null}>
          <CelebrationChrome session={session} />
        </Suspense>
        {/* O tempo de uso e o limite dos pais (lote 4): cobre a área quando o tempo acaba. */}
        <Suspense fallback={null}>
          <UsageChrome session={session} />
        </Suspense>
      </div>
    </PlatformRenovationNotice>
  )
}
