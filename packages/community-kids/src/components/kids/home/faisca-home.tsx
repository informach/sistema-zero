import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import { Check } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Thumb, TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { challengeGroups, mainTrack } from '@/lib/band-tracks'
import { missionLabel } from '@/lib/mission-label'
import type { GamificationMeView, MissionsMeView } from '@/lib/types'

/** As cores dos círculos das conquistas ganhas (as das pranchas), na ordem. */
const BADGE_COLORS = ['#d97a00', '#6b3fd1', '#0b7a3e', '#1b5cf3'] as const
const SHOWN_BADGES = 4

/**
 * Trilhas por faixa (U1, Início na faixa Faísca, pranchas Kids-Faísca e GK-Faísca): pouco texto,
 * cartões grandes com capa e o "Ouvir" que lê a tela. Sem ranking por padrão (a chave dos pais
 * liga): as moedas, a missão do dia e as conquistas ficam em destaque. A missão leva ao painel de
 * missões logo abaixo, onde fica o resgate.
 */
export function FaiscaHome({
  greetName,
  continueSlot,
  view,
  gamification,
  missions,
  pintaAvailable,
}: {
  greetName: string | null
  /** O "Continuar" da criação em andamento (o mesmo do Início das outras faixas). */
  continueSlot: ReactNode
  view: LearnerTracksView | null
  gamification: GamificationMeView | null
  missions: MissionsMeView | null
  /** O Pinta abre para ela (a ferramenta da faixa e o produto): sem ele, o cartão não aparece. */
  pintaAvailable: boolean
}) {
  const track = view ? mainTrack(view) : null
  const hasChallenge = view ? challengeGroups(view).length > 0 : false
  const coins = gamification?.coins?.balance ?? null
  const mission = missions?.daily.find((item) => !item.claimed) ?? missions?.daily[0] ?? null
  const missionText = mission
    ? mission.goalType === 'track_item' && mission.target === 1
      ? 'Faça um pedaço da sua trilha'
      : missionLabel(mission)
    : null
  const badges = (gamification?.badges ?? []).flatMap((badge) => {
    const info = badgeInfo(badge.slug)
    return info ? [{ slug: badge.slug, title: info.title, unlockedAt: badge.unlockedAt }] : []
  })
  const unlocked = badges
    .filter((badge) => badge.unlockedAt)
    .sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))
    .slice(0, SHOWN_BADGES)
  // As ganhas (as mais novas) e, se sobrar lugar, as próximas, apagadas, como na prancha.
  const conquistas = [
    ...unlocked.map((badge) => ({ ...badge, locked: false })),
    ...badges
      .filter((badge) => !badge.unlockedAt)
      .slice(0, SHOWN_BADGES - unlocked.length)
      .map((badge) => ({ ...badge, locked: true })),
  ]
  const saudacao = `Oi${greetName ? `, ${greetName}` : ''}!`
  const cartoes = [
    ...(pintaAvailable
      ? [{ href: '/pinta', title: 'Pinta', label: 'Desenhar', color: '#6b3fd1', track: null }]
      : []),
    ...(track
      ? [
          {
            href: `/trilhas/${track.id}`,
            // "Jogos" na trilha de Criação de Jogos (a das pranchas); outra área, o nome dela.
            title: track.areaSlug === 'criacao-de-jogos' ? 'Jogos' : track.name,
            label: 'Minha trilha',
            color: '#1b5cf3',
            track,
          },
        ]
      : []),
    ...(hasChallenge
      ? [
          {
            href: '/trilhas/desafio',
            title: 'Desafio',
            label: 'Ir além',
            color: 'var(--sz-kids-amarelo)',
            track: null,
          },
        ]
      : []),
  ]
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)] leading-none">{saudacao}</h1>
        <ZappyOuvirButton
          textos={[
            saudacao,
            ...cartoes.map((cartao) => `${cartao.title}: ${cartao.label}.`),
            ...(missionText ? [`Missão de hoje: ${missionText}.`] : []),
          ]}
        />
      </div>
      {continueSlot}
      <nav
        aria-label="Para fazer agora"
        className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]"
      >
        {cartoes.map((cartao) => {
          const desafio = cartao.title === 'Desafio'
          return (
            <Link
              key={cartao.href}
              href={cartao.href}
              className={`kids-carta flex flex-col gap-3 p-5 ${desafio ? 'border-[#c98c00]! bg-[#fff8e6]!' : ''}`}
            >
              <Thumb color={cartao.color} label={cartao.title} className="h-36 w-full" />
              <span className="sz-display text-center font-extrabold text-2xl">{cartao.label}</span>
              {cartao.track ? (
                <TrackProgressBar done={cartao.track.done} total={cartao.track.total} />
              ) : null}
            </Link>
          )
        })}
      </nav>
      {coins !== null || (mission && missionText) ? (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))]">
          {coins !== null ? (
            <Link href="/quarto" className="kids-carta flex items-center gap-4 p-5">
              <span className="sz-display grid size-16 shrink-0 place-items-center rounded-full bg-(--sz-kids-amarelo) font-extrabold text-2xl">
                {coins}
              </span>
              <span className="flex flex-col">
                <span className="font-extrabold text-xl">Suas moedas</span>
                <span className="text-muted-foreground">Compre coisas para o seu quarto</span>
              </span>
            </Link>
          ) : null}
          {mission && missionText ? (
            <a href="#missoes" className="kids-carta flex items-center gap-4 p-5">
              <span
                className={`grid size-14 shrink-0 place-items-center rounded-full ${mission.completed ? 'bg-[#0b7a3e] text-white' : 'border-4 border-[#0b7a3e]'}`}
              >
                {mission.completed ? (
                  <>
                    <Check className="size-7" aria-hidden="true" />
                    <span className="sr-only">Feita</span>
                  </>
                ) : null}
              </span>
              <span className="flex flex-col">
                <span className="font-extrabold text-xl">Missão de hoje</span>
                <span className="text-muted-foreground">{missionText}</span>
              </span>
            </a>
          ) : null}
        </div>
      ) : null}
      {conquistas.length > 0 ? (
        <section aria-labelledby="minhas-conquistas" className="kids-carta flex flex-col gap-4 p-6">
          <h2 id="minhas-conquistas" className="font-extrabold text-xl">
            Minhas conquistas
          </h2>
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
            {conquistas.map((badge, index) => (
              <li
                key={badge.slug}
                className={`flex flex-col items-center gap-2 rounded-[18px] bg-[#f3f6fb] p-4 text-center ${badge.locked ? 'opacity-50' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full font-extrabold text-white"
                  style={{
                    backgroundColor: badge.locked
                      ? '#9db7ff'
                      : BADGE_COLORS[index % BADGE_COLORS.length],
                  }}
                >
                  {badge.title.slice(0, 1).toUpperCase()}
                </span>
                <span className="font-extrabold text-sm">{badge.title}</span>
                {badge.locked ? <span className="sr-only">(ainda não ganhou)</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
