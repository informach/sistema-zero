import { COMMUNITY_AGREEMENT } from '@sistemazero/core/community-agreements'
import {
  Hash,
  House,
  Lock,
  Megaphone,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'
import { cn } from '@/lib/cn'

type Icon = ComponentType<SVGProps<SVGSVGElement>>

/**
 * A cara de cada canal da Comunidade (proposta Família, tela "Comunidade"): um ícone num quadrado
 * colorido. Os quatro canais do seed do Hub têm a sua; um canal criado depois pela equipe usa o
 * `#` (ou o cadeado, se só a equipe publica), sem inventar ícone.
 */
const LOOKS: Record<string, { icon: Icon; tile: string }> = {
  'recados-da-equipe': {
    icon: Megaphone,
    tile: 'bg-(--sz-community-yellow) text-(--pen-tinta)',
  },
  'dia-a-dia-em-casa': { icon: House, tile: 'bg-(--pen-sucesso) text-white' },
  'telas-e-aparelhos': { icon: Smartphone, tile: 'bg-(--pen-acao) text-white' },
  'criando-jogos': { icon: Puzzle, tile: 'bg-(--sz-community-purple) text-white' },
}

/**
 * O ícone simples do canal na lista da Comunidade (Mesa da família, lote 5, prancha Comunidade):
 * sem o quadrado colorido, na cor do texto da linha. Canal sem cara: o cadeado (só a equipe
 * publica) ou o `#`.
 */
const ICONES: Record<string, Icon> = {
  'recados-da-equipe': Megaphone,
  'dia-a-dia-em-casa': House,
  'telas-e-aparelhos': Smartphone,
  'criando-jogos': Sparkles,
}

export function ChannelIcon({
  channel,
  className,
}: {
  channel: { slug: string; postingPolicy: 'members' | 'staff_only' }
  className?: string
}) {
  const Glyph = ICONES[channel.slug] ?? (channel.postingPolicy === 'staff_only' ? Lock : Hash)
  return <Glyph aria-hidden="true" className={cn('size-5 flex-none', className)} />
}

export function hasChannelLook(slug: string): boolean {
  return slug in LOOKS
}

export function ChannelTile({ slug, className }: { slug: string; className?: string }) {
  const look = LOOKS[slug]
  if (!look) return null
  const Glyph = look.icon
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-10 flex-none items-center justify-center rounded-xl',
        look.tile,
        className,
      )}
    >
      <Glyph className="size-5" />
    </span>
  )
}

/** A linha de baixo de um canal: o tópico dele ou, nos Recados sem tópico, quem publica. */
export function channelSubtitle(channel: {
  topic: string | null
  postingPolicy: 'members' | 'staff_only'
}): string | null {
  if (channel.topic) return channel.topic
  return channel.postingPolicy === 'staff_only' ? 'Só a equipe publica' : null
}

/** Os combinados da Comunidade, como a proposta escreve na tela. */
export function CommunityAgreements({ className }: { className?: string }) {
  return (
    <aside
      role="note"
      className={cn(
        'm-0 flex gap-3 rounded-2xl bg-(--aviso-tint) p-4 text-(--aviso-texto) text-[0.9rem] leading-relaxed',
        className,
      )}
    >
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 flex-none" />
      <div className="min-w-0">
        <p className="m-0 font-bold">Combinados da Comunidade</p>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-4">
          {COMMUNITY_AGREEMENT.text.split('\n').map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
