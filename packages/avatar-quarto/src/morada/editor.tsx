'use client'
/**
 * As peças 3D do editor da casa (01/12/2026, proposta "Montar o quarto"), iguais no Meu quarto
 * Kids e no Arquipélago: os alvos do ponteiro (chão, superfícies dos móveis, faces das paredes), o
 * contorno da peça escolhida, a guia de altura com a alça e o anel das peças pequenas. Nada aqui
 * decide regra: quem chama manda o alvo ao `moradaPlaceTarget` do core.
 *
 * Tudo trabalha na coordenada do CÔMODO: monte dentro de um `<group position={origem}>` e passe a
 * mesma origem em `origin` (o ponto do ponteiro chega no mundo e sai no cômodo).
 */
import { Edges, Html } from '@react-three/drei'
import { type ThreeEvent, useThree } from '@react-three/fiber'
import {
  MORADA_CATALOG,
  type MoradaCatalog,
  type MoradaHouse,
  type MoradaTarget,
  type MoradaVector,
  moradaFootprint,
  moradaGoesOnTop,
  moradaInstanceWorld,
  moradaSurfaces,
  moradaWalls,
} from '@sistemazero/core/morada'
import { type CSSProperties, useMemo, useRef } from 'react'
import { type Camera, DoubleSide, Vector3 } from 'three'

/** Onde a tela foi tocada (para a frase perto do ponteiro). */
export interface MoradaClientPoint {
  x: number
  y: number
}

const TAP_PX = 6
const INVISIBLE = { transparent: true, opacity: 0, depthWrite: false } as const

/**
 * Os alvos do ponteiro enquanto há uma peça na mão. O mais perto da câmera ganha: a superfície de
 * um móvel (só para peça de apoio), a face de uma parede (só para peça de parede) e, atrás de
 * tudo, o chão. `onTarget` a cada movimento; `onTap` no apertar e soltar sem arrastar.
 */
export function MoradaDropTargets({
  house,
  catalog = MORADA_CATALOG,
  roomId = house.roomId,
  origin = [0, 0, 0],
  pieceId,
  excludeId,
  hovered,
  wallVisible,
  onTarget,
  onTap,
}: {
  house: MoradaHouse
  catalog?: MoradaCatalog
  roomId?: string
  origin?: MoradaVector
  pieceId: string
  /** A peça que está sendo movida (ela e o que está em cima dela não servem de apoio). */
  excludeId?: string
  /** A superfície acesa. */
  hovered?: { parentId: string; slotId: string } | null
  /** Parede escondida (cortada ou baixa) não recebe quadro. */
  wallVisible?: (wallInstanceId: string) => boolean
  onTarget: (target: MoradaTarget | null, client: MoradaClientPoint) => void
  onTap?: (target: MoradaTarget, client: MoradaClientPoint) => void
}) {
  const piece = catalog.pieces[pieceId]
  const press = useRef<MoradaClientPoint | null>(null)
  const surfaces = useMemo(() => {
    if (!piece || !moradaGoesOnTop(piece)) return []
    const [w, h, d] = moradaFootprint(piece.size, 0)
    const small = Math.min(w, d),
      large = Math.max(w, d)
    return moradaSurfaces(house, catalog, roomId, excludeId).filter(
      (s) =>
        h <= s.size[1] + 0.001 &&
        large <= Math.max(s.size[0], s.size[2]) + 0.001 &&
        small <= Math.min(s.size[0], s.size[2]) + 0.001,
    )
  }, [house, catalog, roomId, excludeId, piece])
  const walls = useMemo(
    () =>
      piece?.mount === 'wall'
        ? moradaWalls(house, catalog, roomId).filter(
            (w) => !wallVisible || wallVisible(w.instance.id),
          )
        : [],
    [house, catalog, roomId, piece, wallVisible],
  )
  if (!piece) return null
  const client = (event: ThreeEvent<PointerEvent>): MoradaClientPoint => ({
    x: event.nativeEvent.clientX,
    y: event.nativeEvent.clientY,
  })
  const local = (event: ThreeEvent<PointerEvent>): [number, number] => [
    event.point.x - origin[0],
    event.point.z - origin[2],
  ]
  const handlers = (make: (event: ThreeEvent<PointerEvent>) => MoradaTarget) => ({
    onPointerMove: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      onTarget(make(event), client(event))
    },
    onPointerDown: (event: ThreeEvent<PointerEvent>) => {
      if (event.button === 0) press.current = client(event)
    },
    onPointerUp: (event: ThreeEvent<PointerEvent>) => {
      const start = press.current
      press.current = null
      const end = client(event)
      if (!start || Math.hypot(end.x - start.x, end.y - start.y) > TAP_PX) return
      event.stopPropagation()
      onTap?.(make(event), end)
    },
  })
  return (
    <group>
      {surfaces.map((s) => {
        const on = hovered?.parentId === s.parentId && hovered.slotId === s.slotId
        return (
          <group
            key={`${s.parentId}:${s.slotId}`}
            position={s.center}
            rotation={[0, s.rotation, 0]}
          >
            <mesh
              position={[0, s.size[1] / 2, 0]}
              {...handlers((event) => ({
                kind: 'surface',
                parentId: s.parentId,
                slotId: s.slotId,
                point: local(event),
              }))}
            >
              <boxGeometry args={s.size} />
              <meshBasicMaterial {...INVISIBLE} />
            </mesh>
            <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={9}>
              <planeGeometry args={[s.size[0], s.size[2]]} />
              <meshBasicMaterial
                color="#22c55e"
                transparent
                opacity={on ? 0.45 : 0.14}
                depthWrite={false}
              />
            </mesh>
          </group>
        )
      })}
      {walls.map((w) => {
        const height = w.piece.size[1]
        const center: MoradaVector = [
          w.start[0] +
            (w.dir[0] * w.length) / 2 +
            (w.inward[0] * w.thickness) / 2 +
            w.inward[0] * 0.01,
          height / 2,
          w.start[1] +
            (w.dir[1] * w.length) / 2 +
            (w.inward[1] * w.thickness) / 2 +
            w.inward[1] * 0.01,
        ]
        return (
          <mesh
            key={w.instance.id}
            position={center}
            rotation={[0, w.instance.rotation, 0]}
            {...handlers((event) => ({
              kind: 'wall',
              point: local(event),
              height: event.point.y - origin[1],
            }))}
          >
            <planeGeometry args={[w.length, height]} />
            <meshBasicMaterial {...INVISIBLE} side={DoubleSide} />
          </mesh>
        )
      })}
      <mesh
        position={[0, 0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        {...handlers((event) => ({ kind: 'floor', point: local(event) }))}
      >
        <planeGeometry args={[40, 40]} />
        <meshBasicMaterial {...INVISIBLE} />
      </mesh>
    </group>
  )
}

/** A caixa de uma peça no cômodo (centro e tamanho), também a que está em cima de um móvel. */
export function moradaWorldBox(
  house: MoradaHouse,
  id: string,
  catalog: MoradaCatalog = MORADA_CATALOG,
): { center: MoradaVector; size: MoradaVector; rotation: number; bottom: number } | null {
  const instance = house.instances.find((i) => i.id === id)
  const piece = instance ? catalog.pieces[instance.pieceId] : undefined
  const world = instance ? moradaInstanceWorld(house, id, catalog) : null
  if (!instance || !piece || !world) return null
  const cx = (piece.min[0] + piece.max[0]) / 2
  const cy = (piece.min[1] + piece.max[1]) / 2
  const cz = (piece.min[2] + piece.max[2]) / 2
  const c = Math.cos(world.rotation),
    s = Math.sin(world.rotation)
  return {
    center: [
      world.position[0] + cx * c + cz * s,
      world.position[1] + cy,
      world.position[2] - cx * s + cz * c,
    ],
    size: [...piece.size],
    rotation: world.rotation,
    bottom: world.position[1] + piece.min[1],
  }
}

/** O contorno da peça escolhida (01/12/2026): também a que está em cima de um móvel. */
export function MoradaSelectionBox({
  house,
  catalog = MORADA_CATALOG,
  id,
  color = '#287a78',
}: {
  house: MoradaHouse
  catalog?: MoradaCatalog
  id: string
  color?: string
}) {
  const box = moradaWorldBox(house, id, catalog)
  if (!box) return null
  return (
    <group position={box.center} rotation={[0, box.rotation, 0]}>
      <mesh renderOrder={11}>
        <boxGeometry args={[box.size[0] + 0.03, box.size[1] + 0.03, box.size[2] + 0.03]} />
        <meshBasicMaterial color={color} transparent opacity={0.08} depthWrite={false} />
        <Edges color={color} lineWidth={2} renderOrder={12} />
      </mesh>
    </group>
  )
}

const ringStyle = (color: string): CSSProperties => ({
  width: 56,
  height: 56,
  borderRadius: '50%',
  border: `4px solid ${color}`,
  boxShadow: '0 0 0 2px rgba(255,255,255,0.85)',
  pointerEvents: 'none',
})
const labelStyle: CSSProperties = {
  position: 'absolute',
  left: '50%',
  bottom: 66,
  transform: 'translateX(-50%)',
  whiteSpace: 'nowrap',
  padding: '3px 10px',
  borderRadius: 999,
  background: 'rgba(22,33,61,0.9)',
  color: '#fff',
  font: '700 12px/1.3 system-ui, sans-serif',
  pointerEvents: 'none',
}

/**
 * O anel de tamanho fixo na tela e o nome, em volta de uma peça pequena (01/12/2026): o enfeite de
 * 3 cm deixa de ser invisível quando está na mão ou escolhido.
 */
export function MoradaSmallMarker({
  position,
  label,
  color = '#1b5cf3',
}: {
  position: MoradaVector
  label?: string
  color?: string
}) {
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'relative' }}>
        <div style={ringStyle(color)} />
        {label ? <div style={labelStyle}>{label}</div> : null}
      </div>
    </Html>
  )
}

/** A frase curta junto da peça na mão ("Solte em cima da mesa", o motivo do vermelho). */
export function MoradaHint({
  position,
  text,
  tone = 'ok',
}: {
  position: MoradaVector
  text: string
  tone?: 'ok' | 'erro'
}) {
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div
        role="status"
        style={{
          ...labelStyle,
          position: 'static',
          transform: 'translateY(-48px)',
          background: tone === 'erro' ? 'rgba(216,67,63,0.95)' : 'rgba(22,33,61,0.9)',
        }}
      >
        {text}
      </div>
    </Html>
  )
}

/** Metros com vírgula ("1,60 m"). */
const meters = (v: number) => `${v.toFixed(2).replace('.', ',')} m`

/**
 * A altura de uma peça de parede ou de teto (01/12/2026): a linha até o chão, a sombra no chão, a
 * medida e a alça (arrastar em pé muda a altura; `onDrag` recebe quantos metros desde o apertar e
 * se acabou). Sem `onDrag`, só a linha e a sombra (o fantasma).
 */
export function MoradaHeightGuide({
  house,
  catalog = MORADA_CATALOG,
  id,
  onDrag,
  color = '#1b5cf3',
}: {
  house: MoradaHouse
  catalog?: MoradaCatalog
  id: string
  onDrag?: (deltaMeters: number, done: boolean) => void
  color?: string
}) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const box = moradaWorldBox(house, id, catalog)
  const drag = useRef<{ pointerId: number; y: number; pxPerMeter: number } | null>(null)
  if (!box || box.bottom < 0.02) return null
  const [x, , z] = box.center
  const height = box.bottom
  // Quantos pixels um metro em pé ocupa agora (vale para a câmera ortográfica e a de perspectiva).
  const pxPerMeter = () => {
    const a = new Vector3(x, height, z).project(camera)
    const b = new Vector3(x, height + 1, z).project(camera)
    return Math.max(1, (Math.abs(b.y - a.y) * size.height) / 2)
  }
  const handle: CSSProperties = {
    width: 32,
    height: 64,
    borderRadius: 16,
    background: color,
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    font: '800 16px/1 system-ui, sans-serif',
    cursor: 'ns-resize',
    touchAction: 'none',
    userSelect: 'none',
    boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
  }
  return (
    <group>
      <mesh position={[x, height / 2, z]} renderOrder={10}>
        <cylinderGeometry args={[0.008, 0.008, height, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10}>
        <circleGeometry args={[Math.max(0.12, Math.min(box.size[0], box.size[2]) / 2), 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <Html position={[x, height / 2, z]} center zIndexRange={[20, 0]}>
        <div style={{ ...labelStyle, position: 'static', transform: 'translateX(40px)' }}>
          {meters(height)}
        </div>
      </Html>
      {onDrag ? (
        <Html position={[x, height + box.size[1] / 2, z]} center zIndexRange={[30, 0]}>
          <div
            role="slider"
            aria-label="Altura da peça"
            aria-valuenow={Math.round(height * 100) / 100}
            aria-valuemin={0}
            aria-valuemax={3}
            tabIndex={-1}
            style={{ ...handle, transform: 'translateX(-56px)' }}
            onPointerDown={(event) => {
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = {
                pointerId: event.pointerId,
                y: event.clientY,
                pxPerMeter: pxPerMeter(),
              }
            }}
            onPointerMove={(event) => {
              const d = drag.current
              if (!d || d.pointerId !== event.pointerId) return
              onDrag((d.y - event.clientY) / d.pxPerMeter, false)
            }}
            onPointerUp={(event) => {
              const d = drag.current
              if (!d || d.pointerId !== event.pointerId) return
              drag.current = null
              onDrag((d.y - event.clientY) / d.pxPerMeter, true)
            }}
          >
            ⬍
          </div>
        </Html>
      ) : null}
    </group>
  )
}

/** Projeta um ponto do cômodo na tela (pixels do canvas), para o "tocar perto" e os testes. */
export function moradaProjector(
  camera: Camera,
  size: { width: number; height: number; left?: number; top?: number },
  origin: MoradaVector = [0, 0, 0],
) {
  return (point: MoradaVector) => {
    const v = new Vector3(point[0] + origin[0], point[1] + origin[1], point[2] + origin[2]).project(
      camera,
    )
    return {
      x: (size.left ?? 0) + ((v.x + 1) / 2) * size.width,
      y: (size.top ?? 0) + ((1 - v.y) / 2) * size.height,
    }
  }
}
