import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CircleHelp, Palette, Route } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { GamificationMeView, MissionsMeView } from '@/lib/types'

/** Entrada Faísca reconstruída: decisão concreta, apoio acionável e navegação direta. */
export function FaiscaHome({
  greetName,
  continueSlot,
  pintaAvailable,
}: {
  greetName: string | null
  continueSlot: ReactNode
  view: LearnerTracksView | null
  gamification: GamificationMeView | null
  missions: MissionsMeView | null
  pintaAvailable: boolean
}) {
  const greeting = greetName ? `Olá, ${greetName}!` : 'Olá!'
  const options = [
    {
      href: '/trilhas',
      title: 'Aprender',
      text: 'Conheça uma experiência e escolha o que fazer.',
      Icon: Route,
    },
    {
      href: pintaAvailable ? '/pinta' : '/criar',
      title: pintaAvailable ? 'Quero desenhar' : 'Quero criar',
      text: 'Veja as ferramentas que você pode usar.',
      Icon: Palette,
    },
    {
      href: '/como-fazer',
      title: 'Me ajuda',
      text: 'Veja uma explicação. Você pode pedir ajuda a um adulto.',
      Icon: CircleHelp,
    },
  ]
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="sz-display text-4xl">{greeting}</h1>
        <ZappyOuvirButton
          textos={[greeting, ...options.map((option) => `${option.title}. ${option.text}`)]}
        />
      </header>
      {continueSlot}
      <nav aria-label="Escolha o que fazer" className="grid gap-5 sm:grid-cols-3">
        {options.map(({ href, title, text, Icon }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className="kids-carta flex min-h-48 flex-col items-start gap-4 p-6"
          >
            <Icon className="size-12 text-primary" aria-hidden />
            <span className="sz-display text-2xl">{title}</span>
            <span className="text-lg text-muted-foreground">{text}</span>
          </Link>
        ))}
      </nav>
      <p className="text-lg text-muted-foreground">
        Você pode escolher, experimentar, parar e pedir ajuda.
      </p>
    </div>
  )
}
