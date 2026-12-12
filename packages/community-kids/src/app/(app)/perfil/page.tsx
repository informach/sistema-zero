import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { drawersForBlocks } from '@sistemazero/member-shell/server/studio-unlocks'
import { Award, BedDouble, Shirt, Sparkles, Trophy, UserRound } from 'lucide-react'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { BadgeShowcase } from '@/components/kids/badge-showcase'
import { BandChip } from '@/components/kids/band-tracks/track-parts'
import { ConstrutorTopo, NumeroGrande } from '@/components/kids/explorador/explorador-parts'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import { FaiscaEspacoTopo } from '@/components/kids/faisca/faisca-espaco'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { FaixaCartao } from '@/components/kids/faixa/aprender-faixa'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { ComoPrefiroAjuda, MeuDiario } from '@/components/kids/inventor/inventor-espaco'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { MyBands } from '@/components/kids/my-bands'
import { MyTools } from '@/components/kids/my-tools'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { PlatformPreferences } from '@/components/kids/platform-preferences'
import { StreakProtection } from '@/components/kids/streak-protection'
import { completedTracks } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { rankingShownFor } from '@/lib/gamification-label'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  checkStudioAccessReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getRankingReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { EditarPerfilBotao, ProfileClient, type RankingOff, RankingPill } from './profile-client'

export const dynamic = 'force-dynamic'

/**
 * "Meu perfil" do kids (pranchas Kids-Perfil e GK-Perfil das propostas de 06/12/2026): a CRIANÇA
 * edita o PRÓPRIO perfil (nome/telefone; a imagem vem só do avatar 3D — clicar no rosto abre o
 * configurador) — nunca a conta do responsável (isso é da Área dos pais). A página é sempre uma
 * sessão de perfil (o proxy manda a sessão da CONTA para `/perfis`); o perfil ativo é aquele cujo
 * `id` == `sub` da sessão. O resto é best-effort: cada leitura que falha só tira a parte dela.
 *
 * Ordem: o cartão (faixa, liga e posição no ranking do mês), os números (XP desde o começo,
 * moedas, dias seguidos e trilhas completas), Minhas faixas, Minhas conquistas (selos de trilha e
 * medalhas), Proteja sua sequência e Meu cantinho.
 */
export default async function ProfilePage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')

  const band = platform.presentationBand
  const copy = kidsPageCopy(band)
  const young = band === 'faisca' || band === 'explorador'
  // O Explorador e o Construtor veem o percurso aberto, em números grandes (propostas visuais de
  // 11/12/2026, pranchas P11).
  const visual = bandVisual(band)
  const explorador = visual === 'explorador' || jeitoDeProjeto(visual)
  // A cor vem do MESMO espelho que o layout raiz leu: é o que pinta a tela no primeiro quadro.
  // O seletor confere com o servidor depois de montar (espelho de seis horas é POR APARELHO).
  const paletteEscolhida = paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value)
  // Sessão de suporte somente-leitura: o BFF já recusa o PUT, então o seletor abre desabilitado
  // com o motivo, em vez de deixar a pessoa clicar num 403.
  const readOnly = isReadonlyImpersonation(session)
  // As preferências da plataforma (o "Como prefiro receber ajuda" do Inventor).
  const preferencias =
    visual === 'inventor' ? await getPlatformPreferences().catch(() => undefined) : undefined

  const [profileRes, gam, avatarRes, unlocksRes, studioRes, tracks, catalog, leagueRes] =
    await Promise.all([
      // O PRÓPRIO perfil pelo `/auth/me` da sessão de perfil: a lista da família
      // (`/auth/profiles`) é da área dos pais e o Gateway a recusa para o aluno.
      shell.auth.getMyProfileReadonly(),
      getGamificationReadonly({ withRanking: true }),
      getAvatarReadonly(),
      // Ferramentas conquistadas nos cursos (currículo) + posse do Estúdio p/ o atalho.
      getStudioUnlocksReadonly().catch(() => null),
      checkStudioAccessReadonly().catch(() => null),
      bandTracksReadonly().catch(() => null),
      ageBandsReadonly().catch(() => null),
      // A divisão da liga (a cor do avatar e a pílula "Liga X").
      getLeagueReadonly().catch(() => null),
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
  const leagueRead = readScoreboard<LeagueMeView>(leagueRes)
  const division = leagueRead.state === 'ok' ? leagueRead.data.tier : null
  // A posição do mês só é lida com o ranking ligado para a criança (a régua do menu).
  const rankingOn = rankingShownFor(gamification)
  const rankingRead = rankingOn
    ? readScoreboard<RankingLeaderboardView>(
        await getRankingReadonly({ limit: 1 }).catch(() => null),
      )
    : null
  const position = rankingRead?.state === 'ok' ? (rankingRead.data.me?.position ?? null) : null
  const rankingOff: RankingOff | null = !rankingOn
    ? gamification?.rankingNotInPlan
      ? 'not-in-plan'
      : 'hidden-by-parent'
    : rankingRead?.state === 'not-in-plan'
      ? 'not-in-plan'
      : rankingRead?.state === 'hidden-by-parent'
        ? 'hidden-by-parent'
        : rankingRead?.state === 'unavailable'
          ? 'unavailable'
          : null
  const completed = tracks ? completedTracks(tracks) : []
  // Gavetas conquistadas: a cara visível do currículo (cada curso concluído + publicado
  // entrega os blocos que ensinou). Sem nenhuma, a parte some.
  const drawers = drawersForBlocks(
    unlocksRes?.status === 200 ? (unlocksRes.body?.blocks ?? []) : [],
  )
  // ⚠️ Duas coisas diferentes: TER o produto decide se a parte existe (produtos vendidos
  // à parte — não se mostra superfície de produto a quem não o comprou) e `freeStudio`
  // decide se o ATALHO aparece.
  const ownsStudio =
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true
  const studioFree = canOpenFreeStudio(ownsStudio, learnerTools(gamification), unlocksRes)
  const showTools = ownsStudio && drawers.length > 0

  return (
    <>
      {/* Re-sincroniza ranking/XP/foguinho ao voltar pra tela (sem deslogar). */}
      <FocusRefresh />
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
        {band === 'faisca' ? (
          <>
            <FaiscaCabecalho
              titulo="Meu espaço"
              fala={['Meu espaço', copy.space]}
              extra={<FaiscaApoios />}
            />
            {/* Marco C (C6): o nome, o avatar, a faixa, o ranking e o "Editar perfil" num lugar só. */}
            <FaiscaEspacoTopo
              nome={profile.name}
              fotoDoAvatar={avatarPhotoUrl}
              trilhas={tracks}
              selos={
                <>
                  <BandChip band="faisca" catalog={catalog} large />
                  {position || rankingOff ? (
                    <RankingPill ranking={position ? { position } : null} rankingOff={rankingOff} />
                  ) : null}
                </>
              }
              editar={
                <EditarPerfilBotao profileId={profile.id} className="fx-botao fx-botao--branco" />
              }
            />
          </>
        ) : jeitoDeProjeto(visual) ? (
          <ConstrutorTopo titulo="Meu espaço" frase={copy.space} />
        ) : explorador ? (
          <FaiscaCabecalho titulo="Meu espaço" fala={['Meu espaço', copy.space]} />
        ) : (
          <KidsPageHeader
            eyebrow="Meu espaço"
            eyebrowIcon={UserRound}
            title="Meu espaço"
            subtitle={copy.space}
          />
        )}
        <Suspense fallback={null}>
          <OwnContinuationNotice />
        </Suspense>
        {band === 'faisca' ? null : (
          <ProfileClient
            profile={{ id: profile.id, name: profile.name, whatsapp: profile.whatsapp }}
            ranking={position ? { position } : null}
            rankingOff={position ? null : rankingOff}
            avatarPhotoUrl={avatarPhotoUrl}
            division={division}
            band={band}
            catalog={catalog}
            visual={visual}
          />
        )}
        {explorador && gamification ? (
          <section aria-labelledby="meu-percurso" className="flex flex-col gap-4">
            <h2 id="meu-percurso" className="sz-display text-3xl">
              Meu percurso
            </h2>
            <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
              {showStreak ? (
                <NumeroGrande
                  tipo="dias"
                  valor={String(gamification.streak.current)}
                  rotulo={`dias seguidos · recorde ${gamification.streak.best}`}
                />
              ) : null}
              <NumeroGrande tipo="xp" valor={gamification.xp.toLocaleString('pt-BR')} rotulo="XP" />
              {gamification.coins ? (
                <NumeroGrande
                  tipo="moedas"
                  valor={
                    gamification.coins.unlimited
                      ? '∞'
                      : gamification.coins.balance.toLocaleString('pt-BR')
                  }
                  rotulo="moedas Zappy"
                />
              ) : null}
              {tracks ? (
                <NumeroGrande
                  tipo="trilhas"
                  valor={String(completed.length)}
                  rotulo={completed.length === 1 ? 'trilha completa' : 'trilhas completas'}
                />
              ) : null}
            </ul>
          </section>
        ) : null}
        {visual === 'inventor' ? (
          // O Inventor (prancha P13): o diário de testes deste aparelho e como prefere ajuda.
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <MeuDiario viewerId={session.id} />
            <ComoPrefiroAjuda
              viewerId={session.id}
              somenteLeitura={readOnly}
              inicial={{
                helpExampleFirst: preferencias?.helpExampleFirst,
                helpSpoken: preferencias?.helpSpoken,
                helpPrivate: preferencias?.helpPrivate,
              }}
            />
          </div>
        ) : null}
        {visual ? (
          // As conquistas abertas, no jeito da faixa (redesenho por faixa, 11/12/2026).
          <section
            aria-labelledby="minhas-conquistas"
            className="fx-carta flex flex-col gap-4 p-5 md:p-6"
          >
            <h2
              id="minhas-conquistas"
              className={visual === 'faisca' ? 'sz-display text-3xl' : 'sz-display text-2xl'}
            >
              Minhas conquistas
            </h2>
            {tracks ? <MyBands view={tracks} catalog={catalog} /> : null}
            {gamification ? (
              <BadgeShowcase gamification={gamification} completedTracks={completed} />
            ) : null}
          </section>
        ) : (
          <details open={!young || explorador} className="kids-carta p-5">
            <summary className="min-h-11 cursor-pointer font-bold">
              {explorador ? 'Minhas medalhas e faixas' : 'Meu percurso e conquistas'}
            </summary>
            {gamification && band !== 'faisca' && !explorador ? (
              <ul
                aria-label="Meus números"
                className="m-0 grid list-none gap-4 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))]"
              >
                <Stat value={gamification.xp.toLocaleString('pt-BR')} label="XP desde o começo" />
                {gamification.coins ? (
                  <Stat
                    value={
                      gamification.coins.unlimited
                        ? '∞'
                        : gamification.coins.balance.toLocaleString('pt-BR')
                    }
                    label="moedas Zappy"
                  />
                ) : null}
                {showStreak ? (
                  <Stat
                    value={String(gamification.streak.current)}
                    label={`dias seguidos · recorde ${gamification.streak.best}`}
                  />
                ) : null}
                {tracks ? (
                  <Stat
                    value={String(completed.length)}
                    label={completed.length === 1 ? 'trilha completa' : 'trilhas completas'}
                  />
                ) : null}
              </ul>
            ) : null}
            {tracks ? <MyBands view={tracks} catalog={catalog} /> : null}
            {gamification ? (
              <BadgeShowcase gamification={gamification} completedTracks={completed} />
            ) : null}
          </details>
        )}
        {visual ? (
          <nav
            aria-label="Partes do meu espaço"
            className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {[
              {
                href: '/criar#acervo',
                titulo: jeitoDeProjeto(visual) ? 'Meu acervo' : 'Minhas criações',
                parte: 'criar' as const,
                Icone: Sparkles,
              },
              {
                href: '/certificados',
                titulo: 'Certificados',
                parte: 'aprender' as const,
                Icone: Award,
              },
              {
                href: '/ranking',
                titulo: 'Ranking e liga',
                parte: 'ajuda' as const,
                Icone: Trophy,
              },
              // Na Faísca o quarto e o avatar já estão no topo.
              ...(visual === 'faisca'
                ? []
                : [
                    {
                      href: '/quarto',
                      titulo: 'Meu quarto',
                      parte: 'espaco' as const,
                      Icone: BedDouble,
                    },
                    {
                      href: '/meu-avatar',
                      titulo: 'Meu avatar',
                      parte: 'rosa' as const,
                      Icone: Shirt,
                    },
                  ]),
            ].map(({ href, titulo, parte, Icone }) => (
              <FaixaCartao
                key={href}
                visual={visual}
                href={href}
                titulo={titulo}
                parte={parte}
                baixo
                icone={
                  <Icone
                    className={visual === 'faisca' ? 'size-10' : 'size-6'}
                    strokeWidth={2.25}
                    aria-hidden
                  />
                }
              />
            ))}
          </nav>
        ) : (
          <nav aria-label="Partes do meu espaço" className="grid gap-3 sm:grid-cols-2">
            <CantinhoLink
              href="/criar#acervo"
              title={young ? 'Minhas criações' : 'Meu acervo'}
              description="Encontre os trabalhos guardados na conta"
            />
            <CantinhoLink
              href="/certificados"
              title="Certificados"
              description="Veja os certificados disponíveis no seu percurso"
            />
            <CantinhoLink
              href="/ranking"
              title="Ranking e liga"
              description="Veja o ranking do mês e a liga da semana da sua faixa"
            />
          </nav>
        )}
        <PlatformPreferences />
        <div className="grid items-start gap-6 md:grid-cols-2">
          {gamification && showStreak ? (
            <StreakProtection
              freezesAvailable={gamification.streak.freezesAvailable ?? 0}
              onVacation={gamification.streak.onVacation ?? false}
              vacationUntil={gamification.streak.vacationUntil ?? null}
            />
          ) : null}
          <section
            aria-labelledby="meu-cantinho"
            className={`${visual ? 'fx-carta-plana' : band ? 'kids-carta' : 'rounded-[1.75rem] bg-card'} p-5 md:p-7 ${gamification && showStreak ? '' : 'md:col-span-2'}`}
          >
            <h2
              id="meu-cantinho"
              className={visual ? 'sz-display text-2xl' : 'sz-display text-xl md:text-[1.375rem]'}
            >
              {visual || bandTheme(band)
                ? 'As cores da plataforma'
                : young
                  ? 'Meu cantinho'
                  : 'Personalização'}
            </h2>
            <ul className={visual || bandTheme(band) ? 'hidden' : 'mt-4 grid gap-3'}>
              <li>
                <CantinhoLink href="/quarto" title="Meu quarto" description="Arrume do seu jeito" />
              </li>
              <li>
                <CantinhoLink
                  href="/meu-avatar"
                  title="Meu avatar"
                  description="Troque roupa e cabelo"
                />
              </li>
            </ul>
            {/* As caixinhas de cor: é aqui que a criança escolhe, e é o único lugar que grava. */}
            {/* Nas 7 faixas, amostras grandes em cartões com o nome (proposta de 12/12/2026). */}
            <PalettePicker
              className="mt-4"
              viewerId={session.id}
              initial={paletteEscolhida}
              readOnly={readOnly}
              aparencia={band ? 'cartoes' : 'bolinhas'}
              faixa={band}
            />
          </section>
        </div>
        {showTools ? <MyTools drawers={drawers} studioOwned={studioFree} /> : null}
      </KidsBand>
    </>
  )
}

/** Um dos números do perfil (prancha GK-Perfil): o número grande e a legenda. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <li className="rounded-[1.5rem] bg-card px-6 py-5">
      <p className="sz-display text-[1.75rem] leading-none tabular-nums">{value}</p>
      <p className="mt-3 font-medium text-muted-foreground text-sm">{label}</p>
    </li>
  )
}

/** Um quadro do "Meu cantinho" (prancha Kids-Perfil): o título e a frase; o quadro inteiro é o link. */
function CantinhoLink({
  href,
  title,
  description,
}: {
  href: string
  title: string
  description: string
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="block rounded-[1.25rem] bg-background px-5 py-4 transition-colors hover:bg-(--band-ceu)"
    >
      <span className="block font-extrabold text-base">{title}</span>
      <span className="mt-1 block font-medium text-muted-foreground text-sm">{description}</span>
    </Link>
  )
}
