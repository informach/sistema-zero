import {
  type CharacterFace,
  type Expression,
  faceUrl,
  home,
  newFace,
} from '@sistemazero/core/character-face'
import { FaceChoices, FaceOptions, labels, type Tab } from '@sistemazero/ui/character-face'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Check, Maximize2, RotateCcw, RotateCw, Smile, Trash2, X } from 'lucide-react'
import { type PointerEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import { activeShapesOf, flattenActiveOf } from '../../core/assetEdit'
import {
  type AnimatedSpriteAsset,
  isAnimatedSpriteKind,
  resolveAssetPalette,
} from '../../core/project'
import { bitmapToPngDataUrl } from '../../export/png'
import { VectorFrameSvg } from '../../vector/VectorFrameSvg'
import { useEditor, useEditorStores, useSession } from './editorContext'
import { FaiscaOuvir } from './faisca/FaiscaZappy'
export function CarinhasButton({ standalone = false }: { standalone?: boolean }) {
  const [open, setOpen] = useState(false)
  const sprite = useEditor((s) => isAnimatedSpriteKind(s.asset))
  if (!sprite) return null
  return (
    <>
      <button
        type="button"
        className={standalone ? 'pin-face-launch' : 'pin-faisca-ib'}
        title="Carinhas"
        aria-label="Carinhas"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Smile size={24} />
        {standalone && 'Carinhas'}
      </button>
      {open && <Editor close={() => setOpen(false)} />}
    </>
  )
}

function Editor({ close }: { close: () => void }) {
  const asset = useEditor((s) => s.asset)
  return isAnimatedSpriteKind(asset) ? <FaceDialog asset={asset} close={close} /> : null
}

function FaceDialog({ asset, close }: { asset: AnimatedSpriteAsset; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const { editor } = useEditorStores()
  const animationId = useSession((s) => s.animationId)
  const frameIndex = useSession((s) => s.frameIndex)
  const band = useCreatorPresentation()?.band
  const young = band === 'faisca' || band === 'explorador'
  const [tab, select] = useState<Tab>('Estilos')
  const [emotion, test] = useState<Expression>('normal')
  const [face, set] = useState(() => asset.carinha ?? newFace())

  const { frameWidth: w, frameHeight: h } = asset
  const body = useMemo(() => {
    const ref = { animationId, frameIndex }
    const doc = activeShapesOf(asset, ref)
    if (doc) return <VectorFrameSvg {...doc} />
    const flat = flattenActiveOf(asset, ref)
    const url = flat && bitmapToPngDataUrl(flat, resolveAssetPalette(asset))
    return url ? <img src={url} alt="" style={{ imageRendering: 'pixelated' }} /> : null
  }, [asset, animationId, frameIndex])
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  function save(next?: CharacterFace) {
    const current = editor.getState()
    if (!isAnimatedSpriteKind(current.asset) || current.asset.id !== asset.id) return
    const updated = { ...current.asset }
    if (next) updated.carinha = next
    else delete updated.carinha
    if (current.commit(updated)) close()
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    set({
      ...face,
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height),
    })
  }
  const hint =
    tab === 'Desenhar'
      ? 'Desenhe a carinha no quadrado. Só vai mudar a expressão que você escolheu.'
      : tab === 'Detalhes'
        ? 'Escolha os olhos, a boca e a cor. Toque nas carinhas para testar.'
        : 'Escolha um rosto e arraste até a cabeça. Toque nas carinhas para testar.'
  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      data-band={band}
      className="pin-faces"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <Smile />
        <h2 id={title}>Carinhas</h2>
        {young && <FaiscaOuvir texto={hint} compacto />}
        <button type="button" aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </header>
      <div className="pf-body">
        <section className="pf-preview" aria-label="Prévia">
          <div className="pf-board">
            <button
              type="button"
              aria-label="Mover rosto com as setas ou arrastar"
              onKeyDown={(event) => {
                const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
                const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
                if (!dx && !dy) return
                event.preventDefault()
                set({
                  ...face,
                  x: Math.max(0, Math.min(1, face.x + dx / 100)),
                  y: Math.max(0, Math.min(1, face.y + dy / 100)),
                })
              }}
              className="pf-paper"
              style={{ aspectRatio: w / h, width: `min(100%, ${(100 * w) / h}cqh)` }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                move(e)
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
              }}
            >
              {body}
              <img alt={`Prévia · ${labels[emotion]}`} src={faceUrl(face, emotion, w, h)} />
            </button>
          </div>
          <div className="pf-tools">
            <label title="Tamanho">
              <Maximize2 size={18} />
              <input
                aria-label="Tamanho"
                type="range"
                min={8}
                max={150}
                value={Math.round(face.size * 100)}
                onChange={(e) => set({ ...face, size: +e.target.value / 100 })}
              />
            </label>
            <label title="Girar">
              <RotateCw size={18} />
              <input
                aria-label="Girar"
                type="range"
                min={-180}
                max={180}
                value={face.angle}
                onChange={(e) => set({ ...face, angle: +e.target.value })}
              />
            </label>
            <button
              type="button"
              title="Centralizar e voltar ao tamanho inicial"
              aria-label="Repor posição"
              onClick={() => set({ ...face, ...home })}
            >
              <RotateCcw size={19} />
            </button>
          </div>
          <FaceChoices face={face} emotion={emotion} test={test} band={band} />
        </section>
        <FaceOptions
          face={face}
          set={set}
          emotion={emotion}
          test={test}
          tab={tab}
          select={select}
          hint={hint}
        />
      </div>
      <footer>
        {asset.carinha && (
          <button type="button" aria-label="Tirar carinha" onClick={() => save()}>
            <Trash2 size={18} />
            Tirar
          </button>
        )}
        <button type="button" onClick={close}>
          Cancelar
        </button>
        <button type="button" className="pf-save" onClick={() => save(face)}>
          <Check size={20} />
          Pronto
        </button>
      </footer>
    </dialog>
  )
}
