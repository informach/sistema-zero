import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { MeuEspaco } from '@/components/kids/explorador/espaco/meu-espaco'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { fraseDoAcervo } from '@/lib/acervo-explorador'
import { bandName } from '@/lib/band-tracks'
import { conquistasDoExplorador } from '@/lib/conquistas-explorador'
import { rankingShownFor } from '@/lib/gamification-label'
import { knownTier, tierInfo } from '@/lib/league-info'
import type { LeagueMeView } from '@/lib/types'
import { getAcervoDoExplorador } from '@/server/acervo-explorador'
import {
  ageBandsReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
} from '@/server/members'
import type { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

/** Só o que a contagem precisa da lista de certificados. */
const ListaDeCertificados = z.object({
  certificates: z.array(z.object({ revokedAt: z.string().nullable() })),
  nextCursor: z.unknown().nullish(),
})

type Sessao = NonNullable<Awaited<ReturnType<typeof getSession>>>

/** O Meu espaço do Explorador: as leituras da tela. Cada uma que falha só tira a parte dela. */
export async function EspacoDoExplorador({ session }: { session: Sessao }) {
  const [profileRes, gam, avatarRes, catalog, leagueRes] = await Promise.all([
    shell.auth.getMyProfileReadonly(),
    getGamificationReadonly({ withRanking: true }),
    getAvatarReadonly(),
    ageBandsReadonly().catch(() => null),
    getLeagueReadonly().catch(() => null),
  ])
  const mine = profileRes.status === 200 ? profileRes.body.profile : null
  const profile = mine?.id === session.id ? mine : null
  if (!profile) redirect('/perfis')
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  const comDias = gamification !== null && parentShowsStreak(gamification)
  const conquistas = gamification ? conquistasDoExplorador(gamification.badges, { comDias }) : null
  const liga = readScoreboard<LeagueMeView>(leagueRes)
  const ligada = rankingShownFor(gamification) && liga.state !== 'hidden-by-parent'
  const foraDoAcesso = gamification?.rankingNotInPlan === true || liga.state === 'not-in-plan'
  const moedas = gamification?.coins
  return (
    <>
      <FocusRefresh />
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <MeuEspaco
          numerosDoAlto={<NumerosDaPagina />}
          profileId={profile.id}
          nome={profile.name}
          fotoDoAvatar={avatarRes.status === 200 ? (avatarRes.body?.photoUrl ?? null) : null}
          faixa={bandName('explorador', catalog)}
          liga={
            ligada && liga.state === 'ok' && knownTier(liga.data.tier)
              ? `Liga ${tierInfo(liga.data.tier).labelPt}`
              : null
          }
          numeros={
            gamification
              ? {
                  dias: comDias ? gamification.streak.current : null,
                  moedas: moedas
                    ? moedas.unlimited
                      ? '∞'
                      : moedas.balance.toLocaleString('pt-BR')
                    : null,
                  xp: gamification.xp,
                }
              : null
          }
          recorde={comDias && gamification ? gamification.streak.best : null}
          conquistas={
            conquistas ? { ganhas: conquistas.ganhas.length, total: conquistas.total } : null
          }
          recentes={conquistas?.ganhas.slice(0, 3) ?? []}
          posicaoNaLiga={
            foraDoAcesso
              ? null
              : !ligada
                ? 'Desligada agora'
                : liga.state === 'ok' && liga.data.myPosition > 0
                  ? `${liga.data.myPosition}º lugar`
                  : 'Veja a sua semana'
          }
          criacoes={
            <Suspense fallback="Tudo o que você fez">
              <FraseDasCriacoes />
            </Suspense>
          }
          certificados={
            <Suspense fallback="Dos cursos que você terminou">
              <FraseDosCertificados />
            </Suspense>
          }
          voz={
            profile.voiceInputEnabled === true &&
            session.kids?.kind === 'student' &&
            !session.act &&
            isVoiceInputConfigured()
          }
          avisos={
            <Suspense fallback={null}>
              <OwnContinuationNotice />
            </Suspense>
          }
        />
      </KidsBand>
    </>
  )
}

async function FraseDasCriacoes() {
  const acervo = await getAcervoDoExplorador().catch(() => null)
  return acervo ? fraseDoAcervo(acervo) : 'Tudo o que você fez'
}

async function FraseDosCertificados() {
  const lida = await shell.gateway
    .gatewayFetchReadonly<unknown>('/members/certificates', { timeoutMs: 1500 })
    .catch(() => null)
  const lista = ListaDeCertificados.safeParse(lida?.status === 200 ? lida.body : null)
  if (!lista.success) return 'Dos cursos que você terminou'
  const total = lista.data.certificates.filter((item) => !item.revokedAt).length
  if (!total) return 'O primeiro está perto'
  if (lista.data.nextCursor) return `Mais de ${total} cursos`
  return total === 1 ? '1 curso' : `${total} cursos`
}
