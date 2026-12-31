import { TRACK_REWARD_CELEBRATION_DAYS } from '@sistemazero/core/age-bands'
import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { LearningEntryProvider } from '@sistemazero/member-shell/components/learning-entry'
import { VozDaAplicacao } from '@sistemazero/member-shell/components/voz-da-aplicacao'
import { AcessoSchema } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { redirect } from 'next/navigation'
import { cache, Suspense } from 'react'
import { CelebrationWatcher } from '@/components/kids/celebration-watcher'
import { FaixaNaRaiz } from '@/components/kids/faixa/faixa-na-raiz'
import { FocusModeProvider, SidebarFallback } from '@/components/kids/focus-mode'
import { FocusModeToggle } from '@/components/kids/focus-mode-toggle'
import { KidsLessonCopy } from '@/components/kids/kids-lesson-copy'
import { LessonCompletionRefreshProvider } from '@/components/kids/lesson-completion-refresh'
import { MainContainer } from '@/components/kids/main-container'
import { EstadosDaFaixaKids } from '@/components/kids/moldura/estados-da-faixa-kids'
import type { ContaDoMenu } from '@/components/kids/moldura/menu-da-conta'
import {
  BarraDoCelular,
  TopoChegando,
  TopoDoCelular,
} from '@/components/kids/moldura/menu-do-celular'
import { MenuLateral } from '@/components/kids/moldura/menu-lateral'
import { navWallsOf } from '@/components/kids/nav'
import { PlatformFrame } from '@/components/kids/platform-frame'
import { PlatformRenovationNotice } from '@/components/kids/platform-renovation-notice'
import { KidsTeacherUnreadProvider } from '@/components/kids/teacher-unread-provider'
import { UsageChrome } from '@/components/kids/usage-chrome'
import { actorLabel } from '@/lib/act'
import { bandName } from '@/lib/band-tracks'
import { bandVisual } from '@/lib/band-visual'
import { getEnv } from '@/lib/env'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import { rankingShownFor } from '@/lib/gamification-label'
import type { GamificationMeView } from '@/lib/types'
import { getMeReadonly } from '@/server/auth'
import { getCreativeTools } from '@/server/creative-tools'
import { familiaHref } from '@/server/familia-url'
import { getMyWallsReadonly } from '@/server/hub'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  checkCreativeToolsAccessReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { SessionBoundary } from './error'

export const dynamic = 'force-dynamic'

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>

/**
 * Carrega avatar (fora das claims) + gamificação — best-effort e SOMENTE-LEITURA
 * (Server Component: refresh/escrita de cookie aqui LANÇA; 401 → cai no fallback).
 * Ambas são deduplicadas por request (React cache no member-shell), então chamar
 * daqui no menu E no alto do celular custa UMA ida ao gateway cada. O menu consulta a
 * posição no ranking só ao abrir, sem atrasar o acesso às ferramentas. Em
 * sessão de PERFIL a CRIANÇA se vê em toda a navegação (nome/foto do perfil).
 */
async function contaDoMenu(session: Session): Promise<ContaDoMenu> {
  const profileName = session.activeProfile?.name
  const isProfile = Boolean(profileName)
  // A FOTO do avatar 3D só vale em sessão de PERFIL (a criança); na sessão da CONTA
  // (pais) cai na foto/iniciais. Best-effort (401/erro → null → personagem padrão).
  const [me, gam, avatar, catalog, platform] = await Promise.all([
    getMeReadonly(),
    getGamificationReadonly({ purpose: 'required' }),
    isProfile ? getAvatarReadonly() : Promise.resolve(null),
    // Os nomes das faixas (editáveis no admin), para o cartão do menu.
    isProfile ? ageBandsReadonly().catch(() => null) : Promise.resolve(null),
    getKidsPlatformContext(),
  ])
  const avatarUrl = me.status === 200 ? (me.body?.user?.avatarUrl ?? null) : null
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  const foto = avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null
  const user = {
    ...session,
    firstName: profileName ?? session.firstName,
    lastName: profileName ? '' : session.lastName,
    avatarUrl: profileName ? null : avatarUrl,
  }
  const faixa = platform.presentationBand
  return {
    user,
    gamification,
    foto,
    familiaHref: familiaHref('/minha-familia') ?? '/login/responsavel',
    faixaNome: isProfile && faixa ? bandName(faixa, catalog) : null,
    faixa,
  }
}

/**
 * As ferramentas que o MENU pode oferecer. Mesma régua da página de destino
 * (`getCreativeTools`), para o menu nunca levar a criança a uma tela trancada.
 * ⚠️ `unavailable` (a consulta falhou) ENTRA na lista: um soluço de rede não pode
 * encolher o menu na cara dela, e a página tem a tela de "tente de novo".
 */
async function menuTools(): Promise<FerramentaDoCriar[]> {
  const { tools, learner } = await getCreativeTools()
  return [
    ...tools
      .filter((tool) => tool.state !== 'not-included' && tool.state !== 'band-locked')
      .map((tool) => tool.id),
    // As duas abrem para todo perfil com faixa.
    ...(!learner || learner.band ? (['sonora', 'meu-computador'] as const) : []),
  ]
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
  const [conta, tools, arquipelagoLiberado, walls] = await Promise.all([
    contaDoMenu(session),
    menuTools(),
    jogoLiberado(),
    getMyWallsReadonly(),
  ])
  return (
    <>
      <FaixaNaRaiz visual={bandVisual(conta.faixa)} />
      <MenuLateral
        conta={conta}
        tools={tools}
        arquipelagoLiberado={arquipelagoLiberado}
        walls={navWallsOf(walls)}
      />
    </>
  )
}

async function TabbarChrome() {
  const [tools, arquipelagoLiberado, walls, platform] = await Promise.all([
    menuTools(),
    jogoLiberado(),
    getMyWallsReadonly(),
    getKidsPlatformContext(),
  ])
  return (
    <BarraDoCelular
      faixa={platform.presentationBand}
      tools={tools}
      arquipelagoLiberado={arquipelagoLiberado}
      walls={navWallsOf(walls)}
    />
  )
}

async function TopbarChrome({ session }: { session: Session }) {
  return <TopoDoCelular conta={await contaDoMenu(session)} />
}

/**
 * Vigia as conquistas que chegam pelo servidor: a **faixa nova**, a **trilha completa** e o
 * **desafio** feito (trilhas por faixa, U1), e as **ferramentas** novas do Estúdio (as gavetas que
 * os cursos liberam). Só em sessão de PERFIL (kids).
 * A gamificação vem deduplicada (mesma leitura obrigatória do menu → 1 ida ao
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
function faixaRecente(gamification: GamificationMeView | null, now: number): boolean {
  const band = gamification?.bandCelebration
  return band != null && now - Date.parse(band.at) <= TRACK_REWARD_CELEBRATION_DAYS * 86_400_000
}

async function CelebrationChrome({ session }: { session: Session }) {
  if (!session.activeProfile) return null
  // Mesma consulta de acesso do menu. Só ler a chave do Estúdio nesta resposta.
  const [gam, studioRes] = await Promise.all([
    getGamificationReadonly({ purpose: 'required' }),
    checkCreativeToolsAccessReadonly().catch(() => null),
  ])
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  // As trilhas e as faixas (os nomes nas festas) só quando há o que festejar nos últimos dias: a
  // festa é rara, e o layout roda a cada página.
  const novaFaixa = faixaRecente(gamification, Date.now())
  const conferirLiga = novaFaixa && rankingShownFor(gamification)
  const [view, catalog, placar] =
    novaFaixa || gamification?.trackRewards?.length
      ? await Promise.all([
          bandTracksReadonly().catch(() => null),
          ageBandsReadonly().catch(() => null),
          // Apenas a festa de mudança de faixa mostra a liga. Preserve a
          // verificação do plano sem fazer a página esperar pelo placar.
          conferirLiga ? getGamificationReadonly({ withRanking: true }).catch(() => null) : null,
        ])
      : [null, null, null]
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
      rankingShown={
        conferirLiga &&
        placar?.status === 200 &&
        !!placar.body &&
        !placar.body.rankingUnavailable &&
        rankingShownFor(placar.body)
      }
    />
  )
}

/**
 * Shell autenticado do aluno: sessão obrigatória (qualquer conta ativa).
 * O menu do lado no computador; o alto e a barra de baixo no celular e no tablet em pé (o
 * `--kids-barra` do main respira acima da barra).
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
            <SessionBoundary />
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
          {/* Por fora do menu: as janelas da conta também têm Ouvir. */}
          <VozDaAplicacao
            fallbackNavegador={process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'}
            ativa={vozDoZappy}
          >
            <FocusModeProvider viewerId={session.id}>
              <div className="kids-shell-row flex flex-1">
                <Suspense fallback={<SidebarFallback />}>
                  <SidebarChrome session={session} />
                </Suspense>
                <FocusModeToggle target="nav" />
                <FocusModeToggle target="outline" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <Suspense fallback={<TopoChegando />}>
                    <TopbarChrome session={session} />
                  </Suspense>
                  <MainContainer>
                    {/* O vocabulário da criança (fase, parte, equipe) nas telas de aula do member-shell. */}
                    <LessonCompletionRefreshProvider key={session.id}>
                      {/* A sessão já foi validada. Envie o documento e inicie o CSS e as fontes
                          enquanto chegam a faixa e as preferências. Nenhuma página é exibida
                          com os apoios errados ou antes da resolução do perfil. */}
                      <Suspense
                        fallback={
                          <span className="sr-only" role="status">
                            Carregando
                          </span>
                        }
                      >
                        <PlatformFrame>
                          <KidsLessonCopy>
                            <PintaAccountSession audience="kids" session={session}>
                              {/* Os estados de espera e de falha no jeito da faixa (16/12/2026). */}
                              <LearningEntryProvider viewerId={session.act ? null : session.id}>
                                <EstadosDaFaixaKids>{children}</EstadosDaFaixaKids>
                              </LearningEntryProvider>
                            </PintaAccountSession>
                          </KidsLessonCopy>
                        </PlatformFrame>
                      </Suspense>
                    </LessonCompletionRefreshProvider>
                  </MainContainer>
                  {/* ⚠️ Com `<Suspense>`: a barra de abas virou Server Component (espera a posse
                das ferramentas para não oferecer porta trancada), e sem o boundary o
                celular esperaria a ida ao gateway para ver QUALQUER menu — o oposto do
                que o comentário acima promete. O fallback é a MESMA barra sem o dado:
                as cinco abas aparecem na hora e só a gaveta chega depois. */}
                  <Suspense fallback={<BarraDoCelular />}>
                    <TabbarChrome />
                  </Suspense>
                </div>
              </div>
            </FocusModeProvider>
          </VozDaAplicacao>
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
