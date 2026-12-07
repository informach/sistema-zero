import { parentRankingShown, parentShowsStreak } from '@sistemazero/core/parent-controls'
import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import {
  isKidsStaffPreview,
  kidsJourneyAccess,
} from '@sistemazero/member-shell/lib/kids-journey-access'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { drawersForBlocks } from '@sistemazero/member-shell/server/studio-unlocks'
import { ChevronRight, type LucideIcon, Smile, Sofa, UserRound } from 'lucide-react'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BadgeShowcase } from '@/components/kids/badge-showcase'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { JourneyTimeline } from '@/components/kids/journey-timeline'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { MyTools } from '@/components/kids/my-tools'
import { StreakProtection } from '@/components/kids/streak-protection'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { canonicalJourneyProgress } from '@/lib/journey-presentation'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import {
  checkStudioAccessReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'
import { ProfileClient } from './profile-client'

export const dynamic = 'force-dynamic'

/**
 * "Meu perfil" do kids: a CRIANÇA edita o PRÓPRIO perfil (nome/telefone; a imagem
 * vem só do avatar 3D — clicar no rosto abre o configurador) —
 * nunca a conta do responsável (isso é da Área dos pais, em `/perfis`). A página é
 * sempre uma sessão de perfil (o proxy manda a sessão da CONTA para `/perfis`); o
 * perfil ativo é aquele cujo `id` == `sub` da sessão. Gamificação (ranking/badges)
 * é best-effort: 401/erro → some.
 */
export default async function ProfilePage() {
  const session = await getSession()
  if (!session) redirect('/login')

  // A cor vem do MESMO espelho que o layout raiz leu: é o que pinta a tela no primeiro quadro.
  // O seletor confere com o servidor depois de montar (espelho de seis horas é POR APARELHO).
  const paletteEscolhida = paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value)
  // Sessão de suporte somente-leitura: o BFF já recusa o PUT, então o seletor abre desabilitado
  // com o motivo, em vez de deixar a pessoa clicar num 403.
  const readOnly = isReadonlyImpersonation(session)

  const [profileRes, gam, avatarRes, showcaseRes, unlocksRes, studioRes] = await Promise.all([
    // O PRÓPRIO perfil pelo `/auth/me` da sessão de perfil: a lista da família
    // (`/auth/profiles`) é da área dos pais e o Gateway a recusa para o aluno.
    shell.auth.getMyProfileReadonly(),
    getGamificationReadonly({ withRanking: true }),
    getAvatarReadonly(),
    // Jogos publicados + jogadas (linha da jornada) — best-effort, some no erro.
    shell.hub.myShowcaseStatsReadonly().catch(() => null),
    // Ferramentas conquistadas nos cursos (currículo) + posse do Estúdio p/ o atalho.
    getStudioUnlocksReadonly().catch(() => null),
    checkStudioAccessReadonly().catch(() => null),
  ])
  const mine = profileRes.status === 200 ? profileRes.body.profile : null
  const profile = mine?.id === session.id ? mine : null
  // Sessão da conta (sem perfil) ou perfil sumido → volta à grade de seleção.
  if (!profile) redirect('/perfis')
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  // Os pais podem esconder a sequência (Famílias e Escolas, lote 3).
  const showStreak = gamification !== null && parentShowsStreak(gamification)
  const avatarPhotoUrl =
    avatarRes.status === 200 && avatarRes.body ? (avatarRes.body.photoUrl ?? null) : null
  const showcaseStats = showcaseRes?.status === 200 ? (showcaseRes.body ?? null) : null
  const journey = kidsJourneyAccess(gamification)
  const levelHint =
    journey && !isKidsStaffPreview(journey) ? canonicalJourneyProgress(journey).hint : null
  // Gavetas conquistadas: a cara visível do currículo (cada curso concluído + publicado
  // entrega os blocos que ensinou). Sem nenhuma, a parte some.
  const drawers = drawersForBlocks(
    unlocksRes?.status === 200 ? (unlocksRes.body?.blocks ?? []) : [],
  )
  // ⚠️ Duas coisas diferentes: TER o produto decide se a parte existe (produtos vendidos
  // à parte — não se mostra superfície de produto a quem não o comprou) e `freeStudio`
  // decide se o ATALHO aparece (Faísca com o produto ainda não abre o Estúdio livre).
  const ownsStudio =
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true
  const studioFree = canOpenFreeStudio(ownsStudio, learnerTools(gamification), unlocksRes)

  // "Minhas ferramentas" some sem gaveta nenhuma (ver `MyTools`), então a faixa menta só
  // existe quando há jornada OU ferramenta de verdade para mostrar.
  const showTools = ownsStudio && drawers.length > 0

  return (
    <>
      {/* Re-sincroniza ranking/nível/foguinho ao voltar pra tela (sem deslogar). */}
      <FocusRefresh />
      <KidsBand tone="creme">
        <KidsPageHeader
          eyebrow="Meu espaço"
          eyebrowIcon={UserRound}
          title="Meu perfil"
          subtitle="Seu avatar, seu nome e seu telefone."
        />
        <div className="mt-7">
          <ProfileClient
            profile={{ id: profile.id, name: profile.name, whatsapp: profile.whatsapp }}
            ranking={gamification?.ranking ?? null}
            rankingOff={
              gamification?.rankingNotInPlan
                ? 'not-in-plan'
                : // Trilhas por faixa (G1): sem a escolha dos pais, o padrão vem da faixa; a faixa
                  // que não respondeu (sem retrato guardado) é placar em pausa, não "desligado".
                  gamification?.parentControls?.ranking == null &&
                    gamification?.ageBand?.stale &&
                    gamification.ageBand.band === null
                  ? 'unavailable'
                  : // A escolha dos pais ou o padrão da faixa (Faísca fora).
                    gamification?.parentControls &&
                      !parentRankingShown(
                        gamification.parentControls,
                        gamification.ageBand?.band ?? null,
                      )
                    ? 'hidden-by-parent'
                    : gamification?.rankingUnavailable
                      ? 'unavailable'
                      : null
            }
            level={gamification?.level ?? null}
            levelHint={levelHint}
            avatarPhotoUrl={avatarPhotoUrl}
          />
        </div>
      </KidsBand>

      {/* A ordem das telas-modelo (11/09/2026): jornada no menta, o cantinho no azul-claro
          e as conquistas fechando no lilás. */}
      {gamification || showTools ? (
        <KidsBand tone="menta">
          {gamification ? (
            <JourneyTimeline gamification={gamification} showcaseStats={showcaseStats} />
          ) : null}
          {showTools ? (
            <MyTools
              drawers={drawers}
              studioOwned={studioFree}
              className={gamification ? 'mt-8' : undefined}
            />
          ) : null}
        </KidsBand>
      ) : null}

      {/* Sem gamificação a vitrine de conquistas some, e o cantinho passa a ser a última
          faixa da página: a última é sempre a lilás. */}
      <KidsBand tone={gamification ? 'ceu' : 'lilas'}>
        <section aria-labelledby="meu-cantinho">
          <KidsSectionHeader
            id="meu-cantinho"
            title="Meu cantinho"
            // A sequência só é citada quando ela está na tela: sem gamificação, ou com a
            // sequência escondida pelos pais, o cartão de proteger a sequência não aparece.
            subtitle={
              showStreak
                ? 'Deixe o seu espaço com a sua cara e cuide da sua sequência de dias.'
                : 'Deixe o seu espaço com a sua cara.'
            }
          />
          <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
            <li>
              <CantinhoLink
                href="/quarto"
                icon={Sofa}
                tone={{ fundo: 'var(--tool-molda)', tinta: 'var(--tool-molda-fg)' }}
                title="Meu quarto"
                description="Decore seu cantinho com as conquistas da jornada."
                action="Arrumar o quarto"
              />
            </li>
            <li>
              <CantinhoLink
                href="/meu-avatar"
                icon={Smile}
                tone={{ fundo: 'var(--tool-pensa)', tinta: 'var(--tool-pensa-fg)' }}
                title="Meu avatar"
                description="Escolha como você aparece para a turma."
                action="Trocar avatar"
              />
            </li>
          </ul>
          {/* As caixinhas de cor: é aqui que a criança escolhe, e é o único lugar que grava. */}
          <PalettePicker
            className="mt-4 md:mt-6"
            viewerId={session.id}
            initial={paletteEscolhida}
            readOnly={readOnly}
          />
          {gamification && showStreak ? (
            <StreakProtection
              className="mt-4 md:mt-6"
              freezesAvailable={gamification.streak.freezesAvailable ?? 0}
              onVacation={gamification.streak.onVacation ?? false}
              vacationUntil={gamification.streak.vacationUntil ?? null}
            />
          ) : null}
        </section>
      </KidsBand>

      {gamification ? (
        <KidsBand tone="lilas">
          <BadgeShowcase gamification={gamification} />
        </KidsBand>
      ) : null}
    </>
  )
}

/**
 * Cartão-linha do "Meu cantinho" (telas-modelo de 11/09/2026): ladrilho colorido, título e
 * frase, e a pílula creme com a ação à direita. O cartão INTEIRO é o link (alvo grande
 * para mão pequena); a pílula é só o desenho do convite.
 *
 * A pílula só vai para a direita quando o PRÓPRIO cartão tem largura para isso (consulta
 * de contêiner, `@md` = 28rem): a largura dele depende da grade de duas colunas, e não da
 * janela. Numa régua de janela, o texto espremia até uma palavra por linha no celular.
 */
function CantinhoLink({
  href,
  icon: Icon,
  tone,
  title,
  description,
  action,
}: {
  href: string
  icon: LucideIcon
  tone: { fundo: string; tinta: string }
  title: string
  description: string
  action: string
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="kid-pop kids-carta @container block h-full p-5 md:p-7"
    >
      <span className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 @md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <span
          aria-hidden="true"
          className="grid size-14 shrink-0 place-items-center rounded-2xl"
          style={{ backgroundColor: tone.fundo, color: tone.tinta }}
        >
          <Icon className="size-7" />
        </span>
        <span className="min-w-0">
          <span className="sz-display block text-xl md:text-[1.375rem]">{title}</span>
          <span className="mt-1.5 block font-medium text-[0.8125rem] text-muted-foreground leading-relaxed">
            {description}
          </span>
        </span>
        <span className="sz-btn-gradient sz-btn-suave col-start-2 h-10 w-fit gap-1 px-4 text-[0.8125rem] @md:col-start-auto">
          {action}
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </span>
    </Link>
  )
}
