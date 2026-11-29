import { Gamepad2 } from 'lucide-react'
import Link from 'next/link'
import type { CommunityHero } from '@/lib/kids-walls-screens'
import { KidsHero } from './kids-hero'
import { KidsScene } from './kids-scene'

/**
 * O herói da Comunidade (Famílias e Escolas, lote 17, seção 8): o do Mural dos Criadores, como
 * hoje; para quem não lê o Mural dos Criadores pelo degrau da conta, o do mural da instituição
 * (o rótulo do menu, "Jogue as criações da turma", o texto de sempre e "Abrir o mural"); sem mural
 * nenhum, nada (`null`).
 */
export function CommunityHeroBlock({ hero }: { hero: CommunityHero }) {
  if (hero.kind === 'none') return null
  const institution = hero.kind === 'institution' ? hero : null
  return (
    <div className="mt-6">
      <KidsHero
        variant="alto"
        eyebrow={institution ? institution.label : 'Mural dos Criadores'}
        title="Jogue as criações da turma"
        description="Conte o que você descobriu e ajude quem criou com um comentário."
        actions={
          <Link
            href={institution ? institution.href : '/mural-dos-criadores'}
            prefetch={false}
            className="sz-btn-gradient sz-btn-inverso h-[3.125rem] gap-2.5 px-7 text-base"
          >
            <Gamepad2 className="size-[1.125rem]" aria-hidden />
            {institution ? 'Abrir o mural' : 'Abrir o Mural'}
          </Link>
        }
        // 230px de largura dão ~217 de altura: o herói fecha nos 272px do modelo.
        art={<KidsScene name="vitoria" className="w-44 md:w-[14.375rem]" />}
      />
    </div>
  )
}
