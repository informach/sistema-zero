/**
 * A moldura do Família no editor do Pinta (17/12/2026). Quando o host manda `frame` no chrome (só a
 * conta adulta do Família), o editor comum veste as peças de `@sistemazero/ui/editor-frame`:
 * cabeçalho marinho (montado no `EditorTopbar`), barra branca com os comandos de sempre e o rodapé
 * daqui, com o zoom à esquerda e a ação principal ("Ver desenho") à direita. Numa aula a moldura
 * nunca aparece, mesmo que o host a mande. O Pinta da Faísca e do Explorador
 * (`FaiscaVectorEditor`) não a lê.
 *
 * ⚠️ As frases moram AQUI e não no `COPY`: o `export/phaser/regionPlayer.generated.ts` embute o
 * `COPY` inteiro, e uma frase da moldura (que nunca vai para o jogo) obrigaria a regenerá-lo.
 */
import {
  EditorFrameFooter,
  type EditorFrameInfo,
  type EditorFrameSave,
} from '@sistemazero/ui/editor-frame'
import type { JSX } from 'react'
import { useState } from 'react'
import { useStore } from 'zustand'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import type { PintaHostChrome } from '../../core/types'
import type { PintaEditorState, PintaEditorStore } from '../../state/editorStore'
import type { PintaSessionStore } from '../../state/sessionStore'
import { usePintaApp } from '../appContext'
import { AssetThumb } from '../gallery/AssetCard'
import { usePintaHostChrome } from '../hostChrome'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { SessionZoomControls } from './ZoomControls'

export const FRAME_COPY = {
  /** O nome da barra branca (o `role="group"`). */
  bar: 'Comandos do desenho',
  /** O campo do lápis do título. */
  renameLabel: 'Nome do desenho',
  save: {
    account: 'Guardado na conta',
    device: 'Guardado neste aparelho',
    saving: 'Guardando…',
    pending: 'Alteração ainda não guardada',
    failed: 'Não deu para guardar',
  },
  close: 'Fechar',
} as const

/** A moldura que vale AQUI: a do host, nunca numa aula. */
export function useEditorFrame(): EditorFrameInfo | null {
  const chrome = usePintaHostChrome()
  const { lesson } = usePintaApp()
  return lesson ? null : (chrome?.frame ?? null)
}

/**
 * O estado de guardar do editor em palavras. O editor guarda primeiro no aparelho; a nuvem do host
 * (`status`) diz o resto: subindo, a moldura diz "Guardando…"; com aviso (sem internet, erro), o
 * desenho está "Guardado neste aparelho" e o selo do host aparece ao lado; em repouso, com a conta
 * ligada, "Guardado na conta".
 */
export function frameSaveOf(
  state: Pick<PintaEditorState, 'saveState'>,
  chrome: Pick<PintaHostChrome, 'status' | 'account'> | null,
): EditorFrameSave {
  if (state.saveState === 'error') return { state: 'failed', text: FRAME_COPY.save.failed }
  if (state.saveState === 'saving') return { state: 'saving', text: FRAME_COPY.save.saving }
  if (state.saveState === 'pending') return { state: 'pending', text: FRAME_COPY.save.pending }
  const tone = chrome?.status?.tone
  if (tone === 'muted') return { state: 'saving', text: FRAME_COPY.save.saving }
  if (tone === 'warn' || tone === 'danger' || (!chrome?.account && tone !== 'ok'))
    return { state: 'local', text: FRAME_COPY.save.device }
  return { state: 'saved', text: FRAME_COPY.save.account }
}

/** A região viva do salvamento (o `SaveBadge` anunciava; a moldura mostra sem anunciar). */
export function FrameSaveAnnouncer({
  saveState,
  saveError,
}: Pick<PintaEditorState, 'saveState' | 'saveError'>): JSX.Element {
  const text =
    saveState === 'saved'
      ? COPY.editor.saved
      : saveState !== 'error'
        ? COPY.editor.saving
        : (saveError ?? COPY.editor.saveError)
  return (
    <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </span>
  )
}

type FrameEditorStore = Pick<
  PintaEditorStore<PintaWorkshopAsset>,
  'getState' | 'getInitialState' | 'subscribe'
>

/** "Ver desenho": o desenho aberto, grande, numa janela com o "Fechar". */
function DrawingViewDialog({
  open,
  onClose,
  editor,
}: {
  open: boolean
  onClose: () => void
  editor: FrameEditorStore
}): JSX.Element | null {
  const asset = useStore(editor, (state) => state.asset)
  const { gallery } = usePintaApp()
  return (
    <Dialog open={open} onClose={onClose} title={asset.name} wide>
      <div data-pin-drawing-view="" className="flex flex-col gap-4">
        <div className="mx-auto w-full max-w-[min(100%,60vh)]">
          <AssetThumb
            asset={asset}
            findAsset={(id) => gallery.getState().assets.find((item) => item.id === id) ?? null}
          />
        </div>
        <div className="flex justify-end">
          <Button variant="barOutline" onClick={onClose}>
            {FRAME_COPY.close}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

/**
 * O rodapé da moldura. `zoom` só quando o corpo é o editor de desenho (pixel e vetor): ali o zoom
 * sai da faixa azul e mora aqui. Os mapas guardam o zoom na faixa deles, junto da posição do
 * cursor e das medidas.
 */
export function FramedEditorFooter({
  frame,
  editor,
  session,
  zoom,
}: {
  frame: EditorFrameInfo
  editor: FrameEditorStore
  session: PintaSessionStore
  zoom: boolean
}): JSX.Element {
  const [viewOpen, setViewOpen] = useState(false)
  return (
    <>
      <EditorFrameFooter frame={frame} onAction={() => setViewOpen(true)}>
        {zoom ? <SessionZoomControls session={session} /> : null}
      </EditorFrameFooter>
      {/* Montada só aberta: fechada, nada assina o desenho a cada traço. */}
      {viewOpen ? (
        <DrawingViewDialog open onClose={() => setViewOpen(false)} editor={editor} />
      ) : null}
    </>
  )
}
