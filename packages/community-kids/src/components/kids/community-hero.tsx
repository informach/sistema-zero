import { Gamepad2 } from 'lucide-react'
import Link from 'next/link'
import { KidsHero } from './kids-hero'
import { KidsScene } from './kids-scene'

/**
 * O herói da Comunidade: o do Mural dos Criadores. A página não o monta para quem não lê o Mural
 * pelo degrau da conta (`creatorsNotInPlan`).
 */
export function CommunityHeroBlock() {
  return (
    <div className="mt-6">
      <KidsHero
        variant="alto"
        eyebrow="Mural dos Criadores"
        title="Jogue as criações da turma"
        description="Conte o que você descobriu e ajude quem criou com um comentário."
        actions={
          <Link
            href="/mural-dos-criadores"
            prefetch={false}
            className="sz-btn-gradient sz-btn-inverso h-[3.125rem] gap-2.5 px-7 text-base"
          >
            <Gamepad2 className="size-[1.125rem]" aria-hidden />
            Abrir o Mural
          </Link>
        }
        // 230px de largura dão ~217 de altura: o herói fecha nos 272px do modelo.
        art={<KidsScene name="vitoria" className="w-44 md:w-[14.375rem]" />}
      />
    </div>
  )
}
