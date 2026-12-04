'use client'
import type { CreatorJourneyView } from '@sistemazero/core/journey'
import {
  type CreatorChecklistItem,
  creatorChecklistItems,
  creatorCurrentStage,
  creatorJourneyHint,
  creatorStageChecklist,
} from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { Check, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * Os requisitos da etapa em pílulas, na pele do Família: feito no verde com o ✓, o primeiro que
 * falta no amarelo (é onde a criança está) e o resto no cinza. O estado vai também no texto, para
 * quem não vê a cor. A régua dos itens é a mesma do Kids (`creatorChecklistItems`).
 */
function ChecklistPills({ items }: { items: readonly CreatorChecklistItem[] }) {
  const firstMissing = items.findIndex((item) => !item.done)
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li
          key={item.id}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold text-sm',
            item.done
              ? 'bg-(--sucesso-tint) text-(--success-foreground)'
              : index === firstMissing
                ? 'bg-(--aviso-tint) text-(--aviso-texto)'
                : 'bg-muted text-foreground',
          )}
        >
          {item.done ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : null}
          {item.label}
          {item.done ? (
            <span className="sr-only">: feito</span>
          ) : item.detail ? (
            <span className="font-semibold opacity-80">{item.detail}</span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function ConversationCard() {
  return (
    <section
      aria-labelledby="parents-conversation"
      className="flex flex-col gap-2 rounded-2xl bg-(--muted) p-5 text-sm"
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
      <ChecklistPills items={creatorChecklistItems(list, null)} />
      <p className="text-muted-foreground text-sm">
        {view.paused
          ? creatorJourneyHint(view)
          : 'Cada passo é um curso concluído. Extras e publicar no Mural são opcionais.'}
      </p>
    </div>
  )
}
