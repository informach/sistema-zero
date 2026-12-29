import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { EditorFrameFooter, type EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import type { JSX } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { modesForKind } from '#core'
import { useProjectStore } from '../../../state/projectStore'
import { useProRun, useProRunApi } from '../../../state/proRun'
import { useStudioConfig } from '../../../studio/config'
import { useStudioLayout } from '../../../studio/layoutContext'
import { STUDIO_BAR_COMPACT_MAX_PX } from '../layoutBreakpoints'
import { ModeSegment } from '../topbar/ModeSegment'

/**
 * Por que a ação principal está desligada (`null` = ligada). Nunca some calada: o motivo fica
 * escrito ao lado das vistas.
 */
export function frameActionReason({
  preview,
  canRun,
  phase,
}: {
  preview: boolean
  canRun: boolean
  phase: string | null
}): string | null {
  if (!preview) return 'O teste do jogo está desligado neste editor.'
  if (canRun) return null
  if (phase === 'unsupported') return 'Este navegador não consegue rodar o jogo.'
  // Sem fase, nenhuma prévia publicou ainda (o palco montando); com fase, ela não deixa rodar.
  return phase === null ? 'O jogo ainda está carregando.' : 'Agora não dá para testar o jogo.'
}

/**
 * O rodapé da moldura do Família (17/12/2026). À esquerda as vistas de hoje: o segmentado
 * Blocos/Ponte/Código, que na moldura sai da barra e mora aqui. À direita a ação principal da
 * ferramenta ("Testar jogo", nome e ícone vêm do `frame`), ligada ao MESMO Rodar da barra
 * (`proRun`: `actions.run()` e `revealStage()`, como o `ProRunControls`). Ela é sempre "Testar
 * jogo": com o jogo rodando, testa de novo do começo (como o "Rodar de novo"); o "Parar" segue na
 * barra branca. A prévia clássica roda sozinha, então trocar o nome para "Parar o teste" deixaria
 * a ação da ferramenta quase sempre com o nome errado.
 * Não leva os `data-live-target` (só um `studio-run` por página).
 */
export function StudioFrameFooter({ frame }: { frame: EditorFrameInfo }): JSX.Element {
  const presentation = useCreatorPresentation()
  const config = useStudioConfig()
  const { width } = useStudioLayout()
  const { projectMode, projectKind } = useProjectStore(
    useShallow((s) => ({
      projectMode: s.project?.mode ?? 'blocks',
      projectKind: s.project?.kind,
    })),
  )
  const setMode = useProjectStore((s) => s.setMode)
  const api = useProRunApi()
  const { phase, canRun } = useProRun(
    useShallow((s) => ({
      phase: s.state?.phase ?? null,
      canRun: Boolean(s.actions && s.state?.canRun),
    })),
  )
  const reason = frameActionReason({ preview: config.preview, canRun, phase })
  const availableModes = modesForKind(projectKind).filter(
    (m) => projectKind === 'pro' || config.allowedModes.includes(m),
  )
  const iconOnly = presentation?.supports.words === false || width < STUDIO_BAR_COMPACT_MAX_PX

  return (
    <EditorFrameFooter
      frame={frame}
      actionDisabled={reason !== null}
      actionHint={reason}
      onAction={() => {
        const { actions, revealStage } = api.getState()
        actions?.run()
        revealStage?.()
      }}
    >
      {projectKind !== 'pro' && availableModes.length > 0 ? (
        <ModeSegment
          modes={availableModes}
          active={projectMode}
          onSelect={setMode}
          iconOnly={iconOnly}
        />
      ) : null}
    </EditorFrameFooter>
  )
}
