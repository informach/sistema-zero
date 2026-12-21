/**
 * As peças do Molda dentro da moldura do Família (17/12/2026, `@sistemazero/ui/editor-frame`):
 * o estado de guardar com palavra e o selo da nuvem do host quando ele pede atenção. A moldura
 * só aparece com `hostChrome.frame` (a conta adulta do Família); quem a monta é a oficina
 * (`SceneWorkshopBar` + o rodapé do `SceneWorkshop`) e o `EditorTopBar` (céu e textura).
 */
import type { EditorFrameSave } from '@sistemazero/ui/editor-frame'
import type { JSX } from 'react'
import { FAMILIA_FRAME_COPY } from '../../core/familiaFrameCopy'
import type { MoldaHostChrome } from '../../core/hostChrome'
import { HostCloudStatus } from '../hostChrome'

/** O estado do selo do editor (`.mld-save-status[data-state]`). */
export type MoldaFrameSaveSource = 'saved' | 'saving' | 'dirty' | 'error' | 'pose'

/**
 * O estado de guardar em palavras. "Salvo" no editor é salvo NESTE APARELHO; só com a conta
 * ligada (`host.account`) e a nuvem sem problema ele vira "Guardado na conta". A nuvem subindo
 * diz "Guardando…"; sem internet ou com erro na nuvem, o que vale é o aparelho. Uma pose por
 * marcar não está no projeto: nunca "Guardado".
 */
export function moldaFrameSave(
  source: MoldaFrameSaveSource,
  host: MoldaHostChrome | null,
): EditorFrameSave {
  const words = FAMILIA_FRAME_COPY.save
  if (source === 'error') return { state: 'failed', text: words.failed }
  if (source === 'saving') return { state: 'saving', text: words.saving }
  if (source === 'dirty' || source === 'pose') return { state: 'pending', text: words.pending }
  const status = host?.status
  if (!host?.account || status?.tone === 'warn' || status?.tone === 'danger')
    return { state: 'local', text: words.device }
  if (status?.icon === 'upload') return { state: 'saving', text: words.saving }
  return { state: 'saved', text: words.account }
}

/** O selo da nuvem do host no cabeçalho marinho: só quando pede atenção (sem internet, erro). */
export function MoldaFrameCloudStatus({
  host,
}: {
  host: MoldaHostChrome | null
}): JSX.Element | null {
  const status = host?.status
  if (!status || (status.tone !== 'warn' && status.tone !== 'danger')) return null
  return (
    <span className="mld-frame-status">
      <HostCloudStatus status={status} variant="bar" />
    </span>
  )
}
