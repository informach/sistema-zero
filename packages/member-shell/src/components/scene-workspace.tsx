'use client'

import { usePecasDoKids } from '@sistemazero/ui/kids'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Maximize2, Minimize2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useReportActivityExpanded } from '../lib/lesson-activity-expansion'
import { BotaoDaBarra } from './atividade/botao'
import { useLearningPresentation } from './learning-execution-context'
import { useLessonCopy } from './lesson-copy-context'
import { EXPANDED_EXIT_ATTR, LessonVideoToggle } from './lesson-video-float'

/** Amplia a mesma árvore: nem o controlador nem os controles da cena são remontados. */
export function SceneWorkspace({
  labelledBy,
  header,
  children,
}: {
  labelledBy: string
  header: ReactNode
  children: ReactNode
}) {
  const { voltarDaAmpliacao } = useLessonCopy()
  const kids = usePecasDoKids()
  const presentation = useLearningPresentation()
  // Reserva o lugar na aula enquanto a experiência ocupa a janela.
  const [inlineHeight, setInlineHeight] = useState<number | null>(null)
  const expanded = inlineHeight !== null
  const workspaceRef = useModalA11y<HTMLElement>({
    open: expanded,
    onClose: () => setInlineHeight(null),
    // O vídeo flutuante da aula entra no Tab da tela ampliada.
    companions: true,
  })
  // O vídeo da parte sai de baixo da experiência ampliada (o flutuante da aula).
  useReportActivityExpanded(expanded)

  return (
    <div className="sz-scene-workspace-slot" style={{ minHeight: inlineHeight ?? undefined }}>
      <section
        data-cena-kids={kids || undefined}
        ref={workspaceRef}
        {...(expanded ? { role: 'dialog', 'aria-modal': true, tabIndex: -1 } : {})}
        aria-labelledby={labelledBy}
        className={`sz-lesson-scene sz-scene-workspace${expanded ? ' sz-scene-workspace--expanded sz-activity-workspace--expanded' : ''}`}
      >
        <div className="sz-activity-workspace-card sz-scene-workspace-card">
          <header className="sz-scene-workspace-header">
            <div className="sz-scene-workspace-heading space-y-3">{header}</div>
            <div className="sz-scene-workspace-actions flex flex-wrap items-center gap-2">
              <LessonVideoToggle expanded={expanded} className="min-h-11 gap-2" />
              <BotaoDaBarra
                icone={expanded ? Minimize2 : Maximize2}
                hidden={presentation.keepLessonVisible}
                aria-expanded={expanded}
                // O vídeo flutuante da aula começa abaixo da saída, nunca por cima dela.
                {...(expanded ? { [EXPANDED_EXIT_ATTR]: '' } : {})}
                onClick={(event) => {
                  // WebKit não foca botões ao clicar. O modal deve guardar ESTE gatilho
                  // para o retorno, não o último elemento focado em outro lugar da aula.
                  if (!expanded) event.currentTarget.focus({ preventScroll: true })
                  setInlineHeight(expanded ? null : (workspaceRef.current?.offsetHeight ?? 0))
                }}
              >
                {expanded ? voltarDaAmpliacao : 'Ampliar experiência'}
              </BotaoDaBarra>
            </div>
          </header>
          {children}
        </div>
      </section>
    </div>
  )
}
