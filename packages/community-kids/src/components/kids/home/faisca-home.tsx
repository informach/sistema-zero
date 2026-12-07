import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import { Coins, Gamepad2, Mountain, Palette } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { challengeGroups, mainTrack } from '@/lib/band-tracks'
import type { GamificationMeView } from '@/lib/types'

/**
 * Trilhas por faixa (U1, Início na faixa Faísca, pranchas Kids-Faísca e K4): pouco texto, botões
 * grandes e o "Ouvir" que lê a tela. Sem ranking por padrão (a chave dos pais liga): as moedas e as
 * conquistas ficam em destaque; as missões (com o resgate) seguem no painel de sempre.
 */
export function FaiscaHome({
  greetName,
  continueSlot,
  view,
  gamification,
}: {
  greetName: string | null
  /** O "Continuar" da criação em andamento (o mesmo do Início das outras faixas). */
  continueSlot: ReactNode
  view: LearnerTracksView | null
  gamification: GamificationMeView | null
}) {
  const track = view ? mainTrack(view) : null
  const hasChallenge = view ? challengeGroups(view).length > 0 : false
  const coins = gamification?.coins?.balance ?? null
  const conquistas = (gamification?.badges ?? [])
    .filter((badge) => badge.unlockedAt)
    .sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))
    .flatMap((badge) => {
      const info = badgeInfo(badge.slug)
      return info ? [{ slug: badge.slug, ...info }] : []
    })
    .slice(0, 4)
  const saudacao = `Oi${greetName ? `, ${greetName}` : ''}!`
  const botoes = [
    { href: '/pinta', label: 'Desenhar', title: 'Pinta', icon: Palette, tone: 'bg-(--band-rosa)' },
    ...(track
      ? [
          {
            href: `/trilhas/${track.id}`,
            label: 'Minha trilha',
            title: 'Jogos',
            icon: Gamepad2,
            tone: 'bg-(--band-ceu)',
          },
        ]
      : []),
    ...(hasChallenge
      ? [
          {
            href: '/trilhas/desafio',
            label: 'Ir além',
            title: 'Desafio',
            icon: Mountain,
            tone: 'bg-(--band-amarelo)',
          },
        ]
      : []),
  ]
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="sz-display text-[clamp(2rem,4vw,3rem)]">{saudacao}</h1>
        <ZappyOuvirButton
          textos={[saudacao, ...botoes.map((botao) => `${botao.title}: ${botao.label}.`)]}
        />
      </div>
      {continueSlot}
      <nav aria-label="Para fazer agora" className="grid gap-4 sm:grid-cols-3">
        {botoes.map(({ href, label, title, icon: Icon, tone }) => (
          <Link
            key={href}
            href={href}
            className={`flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl ${tone} p-5 text-center shadow-sm hover:brightness-105`}
          >
            <Icon className="size-12" aria-hidden="true" />
            <span className="font-extrabold text-sm uppercase">{title}</span>
            <span className="sz-display text-2xl">{label}</span>
          </Link>
        ))}
      </nav>
      <div className="grid gap-4 md:grid-cols-3">
        {coins !== null ? (
          <Link
            href="/quarto"
            className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm hover:bg-white/80"
          >
            <Coins className="size-10 text-yellow-500" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="sz-display text-3xl">{coins}</span>
              <span className="font-bold">Suas moedas</span>
              <span className="text-muted-foreground text-sm">Compre coisas para o seu quarto</span>
            </span>
          </Link>
        ) : null}
        {conquistas.length > 0 ? (
          <div className="flex flex-col gap-2 rounded-3xl bg-white p-5 shadow-sm">
            <span className="font-extrabold text-muted-foreground text-xs uppercase">
              Minhas conquistas
            </span>
            <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
              {conquistas.map(({ slug, title, icon: Icon }) => (
                <li key={slug} className="flex items-center gap-2 font-bold text-sm">
                  <Icon className="size-5" aria-hidden="true" />
                  {title}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  )
}
