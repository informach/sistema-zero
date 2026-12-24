import {
  brows,
  type CharacterFace,
  type Expression,
  expressions,
  eyes,
  faceUrl,
  home,
  inkPath,
  mouths,
  newFace,
  pointLimit,
  preset,
  type Stroke,
  strokeLimit,
  styles,
} from '@sistemazero/core/character-face'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import {
  Check,
  Maximize2,
  Move,
  PenLine,
  RotateCcw,
  RotateCw,
  Shapes,
  SlidersHorizontal,
  Smile,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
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

const labels = {
  normal: 'Normal',
  feliz: 'Feliz',
  triste: 'Triste',
  bravo: 'Bravo',
  surpreso: 'Surpreso',
}
const names = {
  redonda: 'Redondinha',
  cartum: 'Cartum',
  bichinho: 'Bichinho',
  robô: 'Robô',
  ciclope: 'Ciclope',
  perfil: 'De lado',
}
const palette = ['#30213f', '#164c82', '#93402a', '#107965', '#bd255e', '#fed454', '#ffffff']
const tabs = [
  ['Estilos', Shapes],
  ['Detalhes', SlidersHorizontal],
  ['Desenhar', PenLine],
] as const
type Tab = (typeof tabs)[number][0]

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

function Badge({ face, emotion = 'normal' }: { face: CharacterFace; emotion?: Expression }) {
  return (
    <img
      alt=""
      draggable={false}
      src={faceUrl({ ...face, x: 0.5, y: 0.53, size: 1, angle: 0 }, emotion)}
    />
  )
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
  const [pen, color] = useState(face.ink)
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
  const custom = face.drawings[emotion]
  function update(strokes: Stroke[]) {
    const drawings = { ...face.drawings }
    if (strokes.length) drawings[emotion] = strokes
    else delete drawings[emotion]
    set({ ...face, drawings })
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
          <fieldset className="pf-choices" aria-label="Testar expressões">
            {expressions.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={emotion === item}
                aria-label={labels[item]}
                onClick={() => test(item)}
              >
                <Badge face={face} emotion={item} />
                {band !== 'faisca' && labels[item]}
              </button>
            ))}
          </fieldset>
        </section>
        <section className="pf-options" aria-label="Editar rosto">
          <div className="pf-tabs">
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                type="button"
                aria-pressed={tab === name}
                onClick={() => select(name)}
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
          </div>
          <p>
            <Move size={17} />
            {hint}
          </p>
          {custom && tab !== 'Desenhar' && (
            <button className="pf-custom" type="button" onClick={() => select('Desenhar')}>
              <PenLine size={18} /> {labels[emotion]} tem um desenho seu. Editar
            </button>
          )}
          {tab === 'Estilos' && (
            <div className="pf-styles">
              {styles.map((style) => (
                <button
                  type="button"
                  key={style}
                  aria-pressed={face.style === style}
                  onClick={() => {
                    set({ ...face, ...preset(style) })
                    if (custom) test(expressions.find((x) => !face.drawings[x]) ?? emotion)
                  }}
                >
                  <Badge
                    face={{ ...face, ...preset(style), drawings: {} }}
                    emotion={custom ? 'normal' : emotion}
                  />
                  {names[style]}
                </button>
              ))}
            </div>
          )}
          {tab === 'Detalhes' && (
            <>
              {(
                [
                  ['Olhos', 'eye', eyes],
                  ['Sobrancelhas', 'brow', brows],
                  ['Boca', 'mouth', mouths],
                ] as const
              ).map(([label, key, values]) => (
                <div key={key} className="pf-mix">
                  <strong>{label}</strong>
                  {values.map((value) => (
                    <button
                      type="button"
                      key={value}
                      title={value}
                      aria-label={`${label} · ${value}`}
                      aria-pressed={face[key] === value}
                      onClick={() => {
                        set({ ...face, [key]: value })
                        test('normal')
                      }}
                    >
                      <Badge face={{ ...face, [key]: value, drawings: {} }} />
                    </button>
                  ))}
                </div>
              ))}
              <Colors value={face.ink} change={(ink) => set({ ...face, ink })} />
            </>
          )}
          {tab === 'Desenhar' && (
            <>
              <Paint
                key={emotion}
                strokes={custom ?? []}
                update={update}
                pen={pen}
                label={labels[emotion]}
              />
              <Colors value={pen} change={color} />
            </>
          )}
        </section>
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

function Colors({ value, change }: { value: string; change: (ink: string) => void }) {
  return (
    <div className="pf-colors">
      {palette.map((ink, i) => (
        <button
          type="button"
          key={ink}
          aria-label={['Uva', 'Azul', 'Marrom', 'Verde', 'Rosa', 'Amarelo', 'Branco'][i]}
          aria-pressed={ink === value}
          onClick={() => change(ink)}
        >
          <span style={{ backgroundColor: ink }} />
        </button>
      ))}
    </div>
  )
}

function Paint({
  strokes,
  pen,
  update,
  label,
}: {
  strokes: Stroke[]
  pen: string
  update: (lines: Stroke[]) => void
  label: string
}) {
  const active = useRef<Stroke | null>(null)
  function draw(e: PointerEvent<SVGSVGElement>) {
    const line = active.current
    if (!line || line.points.length >= pointLimit) return
    const rect = e.currentTarget.getBoundingClientRect()
    const coord = (v: number) => Math.max(0, Math.min(100, Math.round((v * 100) / rect.width)))
    const pt: [number, number] = [coord(e.clientX - rect.left), coord(e.clientY - rect.top)]
    const last = line.points.at(-1)
    if (last && last[0] === pt[0] && last[1] === pt[1]) return
    const next = { color: line.color, points: [...line.points, pt] }
    active.current = next
    update([...(last ? strokes.slice(0, -1) : strokes), next])
  }
  return (
    <div className="pf-paint">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={`Desenhe · ${label}`}
        onPointerDown={(e) => {
          if (!e.isPrimary || strokes.length >= strokeLimit) return
          e.currentTarget.setPointerCapture(e.pointerId)
          active.current = { color: pen, points: [] }
          draw(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) draw(e)
        }}
        onLostPointerCapture={() => {
          active.current = null
        }}
      >
        <circle cx="50" cy="50" r="47" stroke="#aab5c8" fill="none" strokeDasharray="2 3" />
        {strokes.map((s, index) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: os traços só entram e saem no fim da pilha e podem ser idênticos.
            key={index}
            d={inkPath(s.points)}
            stroke={s.color}
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div>
        <strong>{label}</strong>
        <button
          type="button"
          disabled={!strokes.length}
          onClick={() => update(strokes.slice(0, -1))}
        >
          <Undo2 size={16} />
          Desfazer
        </button>
        <button type="button" disabled={!strokes.length} onClick={() => update([])}>
          Usar estilo
        </button>
        {strokes.length >= strokeLimit && <small>Limite de traços</small>}
      </div>
    </div>
  )
}
