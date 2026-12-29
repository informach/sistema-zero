import { type CharacterFace, type Expression, newFace } from '@sistemazero/core/character-face'
import {
  FaceActions,
  FaceChoices,
  FaceOptions,
  FaceSaveError,
  type Tab,
} from '@sistemazero/ui/character-face'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Botao, usePecasDoKids } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Box, Expand, Maximize2, Move, Rotate3D, RotateCw, Smile } from 'lucide-react'
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  bakeFace,
  type FaceAttachment,
  facePatch,
  type SavedFace,
} from '../../../model/expressions'
import type { ModelSceneNode, MoldaSceneDocument, SceneGeometry } from '../../../scene/document'
import { evaluateSceneNodeFlags } from '../../../scene/evaluate'
import { indexSceneNodes } from '../../../scene/graph'
import type { FaceStudio } from '../../../viewport/faceStudio'
import { useOptionalMoldaApp } from '../../appContext'
import { Dialog } from '../../ui/Dialog'
import { FaiscaPieceDrawing } from '../scene/faisca/FaiscaIcons'
import { EXPLORADOR_PIECES, faiscaPieceOf, faiscaSwatchOf } from '../scene/faisca/faiscaScene'
import { useMoldaFaixaNaAulaValue } from '../scene/faisca/faixaNaAula'

type Piece = Extract<ModelSceneNode, { kind: 'mesh' }>

/** "Carinhas" no modelo aberto: quem abre é o botão da barra de cada oficina. */
export function useCarinhas3D({
  model,
  selected,
  run,
  disabled = false,
}: {
  model: MoldaSceneDocument
  selected: readonly string[]
  run: (command: (s: MoldaSceneDocument) => MoldaSceneDocument) => unknown
  disabled?: boolean
}): { abrir: () => void; pode: boolean; janela: ReactNode } {
  const kids = usePecasDoKids()
  const [choice, open] = useState<string | null>(null)
  const flags = evaluateSceneNodeFlags(indexSceneNodes(model.nodes))
  const pieces = model.nodes.filter(
    (n): n is Piece => n.kind === 'mesh' && !flags.get(n.id)?.locked && !flags.get(n.id)?.hidden,
  )
  const node = pieces.find((n) => n.id === choice)
  const part = node && model.geometries.find((g) => g.id === node.geometryId)
  const close = () => open(null)
  return {
    pode: !disabled && pieces.length > 0,
    abrir: () =>
      open(
        pieces.find((n) => n.id === selected[0])?.id ?? (pieces.length === 1 ? pieces[0]!.id : ''),
      ),
    janela:
      choice === null ? null : node && part ? (
        <Carinhas3D
          node={node}
          model={model}
          part={part}
          close={close}
          commit={(face) =>
            run((source) => ({
              ...source,
              nodes: source.nodes.map((n) => {
                if (n.kind !== 'mesh' || n.id !== node.id) return n
                const next = { ...n }
                if (face) next.expressionFace = face
                else delete next.expressionFace
                return next
              }),
            }))
          }
        />
      ) : (
        <Dialog open wide={kids} title="Onde vai a carinha?" onClose={close}>
          {kids && (
            <p className="mld-face-hint">
              Toque na peça que vai ganhar o rosto.
              <Dizer frases={['Onde vai a carinha?', 'Toque na peça que vai ganhar o rosto.']} />
            </p>
          )}
          <div className="mld-face-pieces" data-kids={kids || undefined}>
            {pieces.map((n) => (
              <button type="button" key={n.id} onClick={() => open(n.id)}>
                {kids && <PieceIcon model={model} id={n.id} />}
                {n.name}
              </button>
            ))}
          </div>
          {kids && (
            <div className="mld-face-cancel">
              <Botao papel="outro" onClick={close}>
                Agora não
              </Botao>
            </div>
          )}
        </Dialog>
      ),
  }
}

/** O "Carinhas" da oficina original, com a janela dele. */
export function SceneFaceTool(props: Parameters<typeof useCarinhas3D>[0]) {
  const { abrir, pode, janela } = useCarinhas3D(props)
  return (
    <>
      <button
        type="button"
        aria-label="Carinhas"
        title="Carinhas"
        className="sz-tool-icon-btn"
        disabled={!pode}
        onClick={abrir}
      >
        <Smile size={24} />
      </button>
      {janela}
    </>
  )
}
function Carinhas3D({
  node,
  model,
  part,
  commit,
  close,
}: {
  model: MoldaSceneDocument
  node: Piece
  part: SceneGeometry
  commit: (face?: SavedFace) => void
  close: () => void
}) {
  const app = useOptionalMoldaApp()
  const aula = useMoldaFaixaNaAulaValue()
  const kids = usePecasDoKids()
  const band = useCreatorPresentation()?.band
  const young = band === 'faisca' || band === 'explorador'
  const canvas = useRef<HTMLCanvasElement>(null)
  const studio = useRef<FaceStudio | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [anchor, place] = useState<FaceAttachment | null>(() =>
    facePatch(part, node.expressionFace) ? (node.expressionFace ?? null) : null,
  )
  const [face, set] = useState<CharacterFace>(
    () => node.expressionFace?.carinha ?? { ...newFace(), size: 0.68 },
  )
  const [emotion, test] = useState<Expression>('normal')
  const [tab, select] = useState<Tab>('Estilos')
  const [rotate, turn] = useState(false)
  const [ready, loaded] = useState(false)
  const [error, fail] = useState(false)
  const [guide, outline] = useState(false)
  useEffect(() => {
    let live = true
    import('../../../viewport/faceStudio')
      .then(({ createFaceStudio }) => {
        if (!live || !canvas.current) return
        const work = createFaceStudio(canvas.current, model, part, node.materialId)
        studio.current = work
        if (!node.expressionFace) place(work.pick(0.5, 0.5))
        loaded(true)
      })
      .catch(() => {
        if (live) fail(true)
      })
    return () => {
      live = false
      studio.current?.dispose()
      studio.current = null
    }
  }, [model, part, node])
  useEffect(() => {
    if (ready) studio.current?.preview(anchor ? { ...anchor, carinha: face } : null, emotion, guide)
  }, [ready, anchor, face, emotion, guide])
  const [busy, working] = useState(false)
  const [failed, saveError] = useState<'save' | 'remove' | null>(null)
  async function save(remove = false) {
    if (busy || (!remove && !anchor)) return
    saveError(null)
    working(true)
    try {
      commit(remove ? undefined : await bakeFace({ ...anchor!, carinha: face }))
      close()
    } catch {
      working(false)
      saveError(remove ? 'remove' : 'save')
    }
  }
  function position(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const hit = studio.current?.pick(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
    )
    if (hit) place(hit)
  }
  const hint = rotate
    ? 'Arraste a peça para ver de lado. Toque em Mover para colocar o rosto.'
    : tab === 'Desenhar'
      ? 'Desenhe no quadrado. Só muda a expressão escolhida.'
      : 'Toque onde quer o rosto. Arraste para mover. Teste as carinhas abaixo.'
  const fit = () => {
    if (!anchor) return
    const patch = facePatch(part, { ...anchor, carinha: face })
    if (patch) set({ ...face, size: patch.fit })
  }
  const title = failed
    ? 'Não consegui guardar a carinha. Tente de novo.'
    : error
      ? 'Não consegui abrir a prévia 3D. Tente de novo.'
      : !ready
        ? 'Abrindo a peça…'
        : !anchor
          ? node.expressionFace
            ? 'A peça mudou. Toque nela para recolocar o rosto.'
            : 'Toque na peça para colocar o rosto.'
          : hint
  return (
    <Dialog open wide onClose={close} title="Carinhas" spacious>
      <div className="pin-faces mld-faces" data-band={band} data-kids={kids || undefined}>
        <div className="pf-body">
          <section className="pf-preview" aria-label="Prévia da peça">
            <div className="mld-face-view">
              <canvas
                ref={canvas}
                aria-label={`Prévia de ${node.name}`}
                role="img"
                style={{ cursor: rotate ? 'grab' : 'crosshair' }}
                onPointerDown={(e) => {
                  if (!e.isPrimary) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  drag.current = { x: e.clientX, y: e.clientY }
                  outline(!rotate)
                  if (!rotate) position(e)
                }}
                onPointerMove={(e) => {
                  const start = drag.current
                  if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return
                  if (rotate)
                    studio.current?.rotate(
                      (start.x - e.clientX) * 0.014,
                      (e.clientY - start.y) * 0.014,
                    )
                  else position(e)
                  drag.current = { x: e.clientX, y: e.clientY }
                }}
                onLostPointerCapture={() => {
                  drag.current = null
                  outline(false)
                }}
              />
              <span>{node.name}</span>
            </div>
            <div className="pf-tabs">
              <button type="button" aria-pressed={!rotate} onClick={() => turn(false)}>
                <Move size={18} />
                Mover
              </button>
              <button type="button" aria-pressed={rotate} onClick={() => turn(true)}>
                <Rotate3D size={19} />
                Girar peça
              </button>
              <button type="button" onClick={fit} disabled={!anchor}>
                <Expand size={18} />
                Caber aqui
              </button>
            </div>
            <div className="pf-tools">
              <label>
                {kids ? <span>Tamanho</span> : <Maximize2 size={17} />}
                <input
                  name="tamanho"
                  type="range"
                  aria-label="Tamanho do rosto"
                  min="8"
                  max="150"
                  value={Math.round(face.size * 100)}
                  onChange={(e) => set({ ...face, size: +e.target.value / 100 })}
                />
                {!young && <output>{Math.round(face.size * 100)}%</output>}
              </label>
              <label>
                {kids ? <span>Inclinar</span> : <RotateCw size={17} />}
                <input
                  name="angulo"
                  type="range"
                  aria-label="Inclinar o rosto"
                  min="-180"
                  max="180"
                  value={face.angle}
                  onChange={(e) => set({ ...face, angle: +e.target.value })}
                />
                {!young && <output>{face.angle}°</output>}
              </label>
            </div>
            <FaceChoices face={face} emotion={emotion} test={test} band={band} />
          </section>
          <FaceOptions
            face={face}
            emotion={emotion}
            set={set}
            test={test}
            tab={tab}
            select={select}
            hint={title}
          />
        </div>
        <FaceActions
          band={band}
          remove={node.expressionFace ? () => save(true) : undefined}
          close={close}
          save={() => save()}
          disabled={busy || !anchor || !ready}
        >
          {young &&
            (app ? (
              <Dizer frases={[title]} rotulo="Ouvir" />
            ) : (
              aula.listen?.({ textos: [title], rotulo: 'Ouvir' })
            ))}
        </FaceActions>
        {kids && failed && (
          <FaceSaveError
            band={band}
            dismiss={() => saveError(null)}
            retry={() => save(failed === 'remove')}
          />
        )}
      </div>
    </Dialog>
  )
}

function PieceIcon({ model, id }: { model: MoldaSceneDocument; id: string }) {
  const shape = faiscaPieceOf(model, id, EXPLORADOR_PIECES)
  return (
    <span
      aria-hidden
      className="mld-face-shape"
      style={{ color: faiscaSwatchOf(model, id) ?? 'var(--kz-azul)' }}
    >
      {shape ? <FaiscaPieceDrawing piece={shape} size={76} /> : <Box size={56} />}
    </span>
  )
}
