'use client'
import type { CreatorJourneyView } from '@sistemazero/core/journey'
import {
  creatorCurrentStage,
  creatorJourneyHint,
  creatorStageChecklist,
} from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { MessageCircle } from 'lucide-react'
import { ChecklistPills, checklistItems } from '@/components/kids/creator-journey/parts'
export function ConversationCard() {
  return (
    <section
      aria-labelledby="parents-conversation"
      className="flex flex-col gap-2 rounded-(--raio-carta) bg-(--band-lilas) p-5 text-sm"
    >
      <h2 id="parents-conversation" className="flex items-center gap-2 font-extrabold">
        <MessageCircle className="size-4" aria-hidden="true" /> Para conversar sobre uma criação
      </h2>
      <p>Que ideia você quis colocar neste jogo?</p>
      <p>O que precisou testar ou mudar para funcionar?</p>
      <p>O que gostaria de experimentar na próxima versão?</p>
    </section>
  )
}

export function CurriculumProgress({ view }: { view: CreatorJourneyView }) {
  const stage = creatorCurrentStage(view)
  if (!stage) return <p className="text-muted-foreground text-sm">{creatorJourneyHint(view)}</p>
  const list = creatorStageChecklist(stage)
  return (
    <div className="flex flex-col gap-2.5">
      <p className="font-bold text-sm">
        {list.complete
          ? 'Tudo o que conta para a próxima conquista já está feito.'
          : 'O que conta para a próxima conquista:'}
      </p>
      <ChecklistPills items={checklistItems(list, null)} />
      <p className="text-muted-foreground text-sm">
        {view.paused
          ? creatorJourneyHint(view)
          : 'Cada passo é um curso concluído. Extras e publicar no Mural são opcionais.'}
      </p>
    </div>
  )
}
