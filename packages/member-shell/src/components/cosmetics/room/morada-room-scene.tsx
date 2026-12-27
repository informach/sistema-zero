'use client'
import { Edges, Grid, OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import {
  type MoradaClientPoint,
  MoradaDropTargets,
  MoradaHeightGuide,
  MoradaHint,
  MoradaSelectionBox,
  MoradaSmallMarker,
  moradaProjector,
  moradaWorldBox,
} from '@sistemazero/avatar-quarto/morada/editor'
import { MoradaHouseView } from '@sistemazero/avatar-quarto/morada/house'
import type { MoradaPointerInfo } from '@sistemazero/avatar-quarto/morada/piece'
import {
  applyMoradaPlacement,
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
  type MoradaTarget,
  type MoradaVector,
  moradaInsertKind,
  moradaInstanceCenter,
  moradaWalls,
} from '@sistemazero/core/morada'
import { type MutableRefObject, Suspense, useEffect, useMemo, useRef } from 'react'
import { type OrthographicCamera, PCFShadowMap, Vector3 } from 'three'
import { lightingPreset } from '../../../lib/room-catalog'
import { recoverWebGLContext } from '../../../lib/webgl-recovery'
import {
  isSmallMoradaPiece,
  moradaHeightAdjustable,
  nearestSmallMoradaPiece,
} from './morada-editor-model'
import { nextRoomTurn, ROOM_ZOOM_MAX, ROOM_ZOOM_STEP, type RoomZoomRequest } from './room-zoom'
import { useReducedMotion } from './use-reduced-motion'

/**
 * A câmera ortográfica encaixa o quarto no espaço que ele tem e guarda o zoom da criança POR CIMA do encaixe: redimensionar a janela
 * ou abrir o menu reencaixa sem perder o zoom. A rodinha e o gesto de pinça são do
 * OrbitControls (limitados entre o encaixe e `ROOM_ZOOM_MAX`); os botões chegam por `request`.
 * Desde 01/12/2026 o pedido pode trazer um `target` (o centro da vista vai até ele: a peça
 * escolhida nos botões, a peça pequena na lupa `focus`).
 */
function RoomCameraRig({
  kids,
  size,
  origin,
  request,
  onZoomChange,
}: {
  kids: boolean
  size: [number, number]
  origin: MoradaVector
  request?: RoomZoomRequest | null
  onZoomChange?: (factor: number) => void
}) {
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const controls = useThree((s) => s.controls) as unknown as {
    minZoom: number
    maxZoom: number
    target: Vector3
    update(): void
    reset(): void
    getAzimuthalAngle(): number
    addEventListener(type: 'change', fn: () => void): void
    removeEventListener(type: 'change', fn: () => void): void
  } | null
  const invalidate = useThree((s) => s.invalidate)
  const fit = useRef(1)
  const factor = useRef(1)
  const notify = useRef(onZoomChange)
  notify.current = onZoomChange
  const worldW = (size[0] + size[1]) * 0.9
  const worldH = (size[0] + size[1]) * 0.7
  const canvas = useThree((s) => s.gl.domElement)
  useEffect(() => {
    const stage = kids ? canvas.closest('.kz-montar__palco') : null
    const top = stage?.querySelector('.kz-montar__em-cima')
    const bottom = stage?.querySelector('.kz-montar__em-baixo')
    // A grade pode mudar de linha. Encaixe a vista entre as barras sem reduzir o
    // canvas nem deslocar a região de toque, inclusive quando só há a barra inferior.
    const resize = () => {
      let available = height
      if (stage && height && width) {
        const rect = canvas.getBoundingClientRect()
        const start = top?.clientHeight ? top.getBoundingClientRect().bottom - rect.top : 0
        const end = bottom?.clientHeight ? bottom.getBoundingClientRect().top - rect.top : height
        available = Math.max(height * 0.32, end - start)
        camera.setViewOffset(width, height, 0, (height - start - end) / 2, width, height)
      }
      const span = stage ? worldH * 0.85 : worldH
      fit.current = Math.max(8, Math.min(width / worldW, available / span) * 0.94)
      camera.zoom = fit.current * factor.current
      camera.updateProjectionMatrix()
      if (controls) {
        controls.minZoom = fit.current
        controls.maxZoom = fit.current * ROOM_ZOOM_MAX
      }
      invalidate()
    }
    resize()
    if (!stage) return
    const observer = new ResizeObserver(resize)
    for (const element of [stage, top, bottom]) if (element) observer.observe(element)
    return () => {
      observer.disconnect()
      camera.clearViewOffset()
    }
  }, [camera, controls, width, height, worldW, worldH, invalidate, canvas, kids])
  useEffect(() => {
    if (!controls) return
    const changed = () => {
      const next = camera.zoom / fit.current
      if (Math.abs(next - factor.current) < 0.005) return
      factor.current = next
      notify.current?.(next)
    }
    controls.addEventListener('change', changed)
    return () => controls.removeEventListener('change', changed)
  }, [camera, controls])
  const lastRequest = useRef(request?.id)
  useEffect(() => {
    if (!request || request.id === lastRequest.current) return
    lastRequest.current = request.id
    if (request.kind === 'reset') {
      // Volta o ângulo e o centro do começo (o zoom para o cursor também anda com a câmera).
      controls?.reset()
      factor.current = 1
    } else if (request.kind === 'turn') {
      if (!controls) return
      const now = controls.getAzimuthalAngle()
      camera.position
        .sub(controls.target)
        .applyAxisAngle(new Vector3(0, 1, 0), nextRoomTurn(now) - now)
        .add(controls.target)
    } else {
      // A vista anda até o alvo (câmera e centro juntos, o ângulo fica) antes do zoom.
      if (request.target && controls) {
        const goal = new Vector3(
          origin[0] + request.target[0],
          origin[1] + request.target[1],
          origin[2] + request.target[2],
        )
        const delta = goal.sub(controls.target)
        camera.position.add(delta)
        controls.target.add(delta)
      }
      factor.current =
        request.kind === 'focus'
          ? Math.min(ROOM_ZOOM_MAX, Math.max(factor.current, request.factor ?? 1))
          : Math.min(
              ROOM_ZOOM_MAX,
              Math.max(
                1,
                factor.current * (request.kind === 'in' ? ROOM_ZOOM_STEP : 1 / ROOM_ZOOM_STEP),
              ),
            )
    }
    camera.zoom = fit.current * factor.current
    camera.updateProjectionMatrix()
    controls?.update()
    notify.current?.(factor.current)
    invalidate()
  }, [request, camera, controls, invalidate, origin])
  return null
}

/** As paredes no modo construção, como no The Sims: levantadas, cortadas na frente ou baixas. */
export type RoomWallsMode = 'up' | 'cut' | 'down'

/**
 * A peça "fantasma" que segue o ponteiro (verde onde cabe, vermelha onde não cabe). Desde
 * 01/12/2026 também em cima de um móvel (a caixa vem da casa com a peça posta).
 */
function PlacementGhost({ house, placement }: { house: MoradaHouse; placement: MoradaPlacement }) {
  const box = moradaWorldBox(house, placement.instance.id)
  if (!box) return null
  const color = placement.valid ? '#22c55e' : '#ef4444'
  return (
    <group position={box.center} rotation={[0, box.rotation, 0]}>
      <mesh renderOrder={10}>
        <boxGeometry args={[box.size[0] + 0.04, box.size[1] + 0.04, box.size[2] + 0.04]} />
        <meshBasicMaterial color={color} opacity={0.22} transparent depthWrite={false} />
        <Edges color={color} lineWidth={2} />
      </mesh>
    </group>
  )
}

/** A conta do "tocar perto" e dos testes do navegador: projeta pontos do cômodo na tela. */
type Projector = (point: MoradaVector) => { x: number; y: number }
function ProjectorProbe({
  origin,
  target,
}: {
  origin: MoradaVector
  target: MutableRefObject<Projector | null>
}) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const getState = useThree((s) => s.get)
  useEffect(() => {
    const project: Projector = (point) => {
      const rect = gl.domElement.getBoundingClientRect()
      return moradaProjector(camera, rect, origin)(point)
    }
    target.current = project
    // Só na prévia local de conferência (`qa/room-client.tsx` liga a marca).
    const qa = globalThis as { __moradaQAEnabled?: boolean; __moradaQA?: unknown }
    if (qa.__moradaQAEnabled)
      qa.__moradaQA = {
        project,
        zoom: () => (getState().camera as OrthographicCamera).zoom,
      }
  }, [camera, gl, origin, target, getState])
  return null
}

/** "Tirar foto": desenha a cena e lê a imagem no mesmo quadro (o quadro não fica guardado). */
export type RoomPhoto = () => Promise<Blob | null>
function PhotoProbe({ target }: { target: MutableRefObject<RoomPhoto | null> }) {
  const getState = useThree((s) => s.get)
  useEffect(() => {
    target.current = () =>
      new Promise((resolve) => {
        const { gl, scene, camera } = getState()
        gl.render(scene, camera)
        gl.domElement.toBlob(resolve, 'image/png')
      })
    return () => {
      target.current = null
    }
  }, [getState, target])
  return null
}

export function MoradaRoomScene({
  house,
  selectedId,
  onSelect,
  onMove,
  onGrab,
  staticView = false,
  cutaway = true,
  zoomable = false,
  zoom,
  onZoomChange,
  className,
  wallsMode,
  showGrid = true,
  fundoDiurno,
  placement,
  placingPieceId,
  placingExclude,
  target,
  onTarget,
  onTap,
  hint,
  bounce,
  onHeightDrag,
  photo,
}: {
  house: MoradaHouse
  selectedId?: string | null
  onSelect?: (instance: MoradaInstance) => void
  onMove?: (instance: MoradaInstance, position: MoradaVector) => void
  /** Apertar e arrastar uma peça (01/12/2026, o quarto Kids): o construtor assume o arraste. */
  onGrab?: (instance: MoradaInstance, pointer: MoradaPointerInfo & { pointerId: number }) => void
  staticView?: boolean
  cutaway?: boolean
  /** Rodinha, pinça e os botões de zoom (o quarto Kids, 26/11/2026). Desligado = como antes. */
  zoomable?: boolean
  /** Os botões de zoom da tela (aproximar, afastar, ver o quarto todo) e a lupa. */
  zoom?: RoomZoomRequest | null
  onZoomChange?: (factor: number) => void
  className?: string
  /** O modo construção (26/11/2026): paredes levantadas/cortadas/baixas; manda no `cutaway`. */
  wallsMode?: RoomWallsMode
  showGrid?: boolean
  fundoDiurno?: string
  /** A peça que está sendo posta ou movida (fantasma); com ela, o ponteiro tem alvos. */
  placement?: MoradaPlacement | null
  /** A peça na mão (os alvos do ponteiro existem antes do primeiro fantasma). */
  placingPieceId?: string
  /** A peça movida (ela e o que está em cima dela não servem de apoio). */
  placingExclude?: string
  /** O alvo atual (acende a superfície). */
  target?: MoradaTarget | null
  onTarget?: (target: MoradaTarget | null, client: MoradaClientPoint) => void
  onTap?: (target: MoradaTarget, client: MoradaClientPoint) => void
  /** A frase curta junto da peça na mão. */
  hint?: { text: string; tone: 'ok' | 'erro' } | null
  /** O pulinho do pouso. */
  bounce?: { id: string; n: number } | null
  /** A alça de altura da peça de parede ou de teto escolhida (metros desde o apertar). */
  onHeightDrag?: (deltaMeters: number, done: boolean) => void
  /** Recebe a função que tira a foto do quarto. */
  photo?: MutableRefObject<RoomPhoto | null>
}) {
  const reducedMotion = useReducedMotion()
  const room = house.rooms.find((r) => r.id === house.roomId)
  const origin = useMemo<MoradaVector>(() => room?.origin ?? [0, 0, 0], [room?.origin])
  const selected = house.instances.find((i) => i.id === selectedId)
  const piece = selected ? MORADA_CATALOG.pieces[selected.pieceId] : undefined
  const extent = Math.max(...(room?.size ?? [8, 6]))
  const luz = room?.lighting ?? 'dia'
  const lighting = lightingPreset(luz)
  const fundo = luz === 'dia' && fundoDiurno ? fundoDiurno : lighting.background
  const mode: RoomWallsMode = wallsMode ?? (cutaway ? 'cut' : 'up')
  // No Kids a câmera fica sempre à frente e à direita. Com as paredes de pé, abra a
  // frente para ver os móveis. Ao trabalhar na parede, todos os lados voltam a receber peças.
  const editing = placingPieceId ? MORADA_CATALOG.pieces[placingPieceId] : piece
  const needsWall = editing?.mount === 'wall' || editing?.kind === 'construction'
  const center = selected && piece && needsWall ? moradaInstanceCenter(selected, piece) : null
  // Selecionar um quadro no fundo não deve erguer a parede na frente dos móveis.
  const nearFront =
    room && center && (center[0] >= room.size[0] / 2 - 0.3 || center[1] >= room.size[1] / 2 - 0.3)
  const showAll =
    mode === 'up' && (!zoomable || Boolean(needsWall && (placingPieceId || nearFront)))
  // Recorte só da prévia: paredes e porta continuam no documento usado pelo jogo. Com a peça em
  // andamento, a prévia já mostra a parede trocada (a janela no vão novo).
  const shown = useMemo(
    () =>
      placement
        ? applyMoradaPlacement(
            house,
            placement.valid ? placement : { ...placement, replace: undefined },
          )
        : house,
    [house, placement],
  )
  const walls = useMemo(() => moradaWalls(shown), [shown])
  const { preview, hiddenWalls } = useMemo(() => {
    const keep = (instance: MoradaInstance) => {
      if (showAll || !room || instance.roomId !== room.id || instance.parentId) return true
      const model = MORADA_CATALOG.pieces[instance.pieceId]
      if (
        model?.kind !== 'construction' ||
        model.size[1] < 1.5 ||
        Math.min(model.size[0], model.size[2]) > 0.5
      )
        return true
      if (mode === 'down') return false
      const x = (model.min[0] + model.max[0]) / 2,
        z = (model.min[2] + model.max[2]) / 2
      const centerX =
        instance.position[0] + x * Math.cos(instance.rotation) + z * Math.sin(instance.rotation)
      const centerZ =
        instance.position[2] - x * Math.sin(instance.rotation) + z * Math.cos(instance.rotation)
      return centerX < room.size[0] / 2 - 0.3 && centerZ < room.size[1] / 2 - 0.3
    }
    const hidden = new Set(walls.filter((w) => !keep(w.instance)).map((w) => w.instance.id))
    return {
      hiddenWalls: hidden,
      preview: {
        ...shown,
        instances: shown.instances.filter((instance) => {
          if (placement && instance.id === placement.instance.id) return true
          const model = MORADA_CATALOG.pieces[instance.pieceId]
          // Janela e porta acompanham a parede delas: parede cortada ou baixa leva junto.
          if (
            model &&
            (moradaInsertKind(model) || (zoomable && model.mount === 'wall')) &&
            room &&
            instance.roomId === room.id &&
            !showAll
          ) {
            const [x, z] = moradaInstanceCenter(instance, model)
            const wall = walls.find((w) => {
              const along = (x - w.start[0]) * w.dir[0] + (z - w.start[1]) * w.dir[1]
              const off = Math.abs((x - w.start[0]) * w.dir[1] - (z - w.start[1]) * w.dir[0])
              return off < 0.2 && along > -0.05 && along < w.length + 0.05
            })
            if (wall && hidden.has(wall.instance.id)) return false
          }
          return keep(instance)
        }),
      },
    }
  }, [shown, walls, room, mode, placement, showAll, zoomable])
  /** Com as paredes baixas, fica o rodapé de cada trecho (como no The Sims). */
  const stubs = room
    ? walls.filter(
        (w) =>
          w.instance.roomId === room.id &&
          (mode === 'down' || (zoomable && mode === 'cut' && hiddenWalls.has(w.instance.id))),
      )
    : []
  const projector = useRef<Projector | null>(null)
  /**
   * O "tocar perto" (01/12/2026): o toque no piso, numa parede ou numa peça grande que passa a até
   * 16 px (24 no dedo) de uma peça pequena escolhe a pequena.
   */
  const pickNear = (client: MoradaClientPoint, pointerType: string): MoradaInstance | null => {
    const project = projector.current
    if (!project) return null
    const points = house.instances.flatMap((instance) => {
      if (instance.roomId !== house.roomId) return []
      if (!isSmallMoradaPiece(MORADA_CATALOG.pieces[instance.pieceId])) return []
      const box = moradaWorldBox(house, instance.id)
      return box ? [{ id: instance.id, ...project(box.center) }] : []
    })
    const id = nearestSmallMoradaPiece(points, client, pointerType === 'mouse' ? 16 : 24)
    return id ? (house.instances.find((i) => i.id === id) ?? null) : null
  }
  const select = onSelect
    ? (instance: MoradaInstance, pointer?: MoradaPointerInfo) => {
        const model = MORADA_CATALOG.pieces[instance.pieceId]
        if (pointer && (model?.kind === 'construction' || !isSmallMoradaPiece(model))) {
          const near = pickNear({ x: pointer.clientX, y: pointer.clientY }, pointer.pointerType)
          if (near && near.id !== instance.id) {
            onSelect(near)
            return
          }
        }
        onSelect(instance)
      }
    : undefined
  const ghost = placement ? moradaWorldBox(shown, placement.instance.id) : null
  const ghostPiece = placement ? MORADA_CATALOG.pieces[placement.instance.pieceId] : undefined
  const selectedBox = selected && !placement ? moradaWorldBox(house, selected.id) : null
  const top = (box: { center: MoradaVector; size: MoradaVector }): MoradaVector => [
    box.center[0],
    box.center[1] + box.size[1] / 2,
    box.center[2],
  ]
  return (
    <Canvas
      orthographic
      dpr={[1, 1.5]}
      shadows={{ type: PCFShadowMap }}
      camera={{
        position: [origin[0] + extent, origin[1] + extent, origin[2] + extent],
        zoom: 40,
        near: 0.1,
        far: 100,
      }}
      frameloop={staticView ? 'demand' : 'always'}
      gl={{ antialias: true, powerPreference: 'low-power' }}
      onCreated={(state) => {
        state.camera.lookAt(origin[0], origin[1] + 1.2, origin[2])
        recoverWebGLContext(state)
      }}
      onPointerMissed={(event) => {
        if (!onSelect || placement) return
        const near = pickNear({ x: event.clientX, y: event.clientY }, 'mouse')
        if (near) onSelect(near)
      }}
      className={className}
    >
      <RoomCameraRig
        kids={zoomable}
        size={room?.size ?? [8, 6]}
        origin={origin}
        request={zoomable ? zoom : null}
        onZoomChange={onZoomChange}
      />
      {zoomable ? <ProjectorProbe origin={origin} target={projector} /> : null}
      {photo ? <PhotoProbe target={photo} /> : null}
      <color attach="background" args={[fundo]} />
      <ambientLight intensity={lighting.ambient.intensity} color={lighting.ambient.color} />
      <directionalLight
        position={lighting.sun.position}
        intensity={lighting.sun.intensity}
        color={lighting.sun.color}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.03}
      />
      {lighting.neon || lighting.party ? (
        <pointLight
          position={[0, 3, 0]}
          color={lighting.neon ?? '#b060ff'}
          intensity={4}
          distance={15}
        />
      ) : null}
      <Suspense fallback={null}>
        <MoradaHouseView
          house={preview}
          roomId={house.roomId}
          paused={staticView || reducedMotion}
          interactive={!staticView && !placement}
          onSelect={placement || placingPieceId ? undefined : select}
          onMove={onMove}
          onGrab={placement || placingPieceId ? undefined : onGrab}
          bounce={bounce}
        />
      </Suspense>
      {stubs.map((wall) => (
        <mesh
          key={wall.instance.id}
          position={[
            origin[0] + wall.start[0] + (wall.dir[0] * wall.length) / 2,
            origin[1] + 0.09,
            origin[2] + wall.start[1] + (wall.dir[1] * wall.length) / 2,
          ]}
          rotation={[0, wall.instance.rotation, 0]}
        >
          <boxGeometry args={[wall.length, 0.18, wall.thickness]} />
          <meshStandardMaterial color="#e9d6c4" />
        </mesh>
      ))}
      <group position={origin}>
        {placement ? <PlacementGhost house={shown} placement={placement} /> : null}
        {placingPieceId && (onTarget || onTap) ? (
          <MoradaDropTargets
            house={house}
            origin={origin}
            pieceId={placingPieceId}
            excludeId={placingExclude}
            hovered={target?.kind === 'surface' ? target : null}
            wallVisible={(id) => !hiddenWalls.has(id)}
            onTarget={(next, client) => onTarget?.(next, client)}
            onTap={onTap}
          />
        ) : null}
        {placement && ghost && ghostPiece?.mount === 'wall' ? (
          <MoradaHeightGuide house={shown} id={placement.instance.id} />
        ) : null}
        {ghost && isSmallMoradaPiece(ghostPiece) ? (
          <MoradaSmallMarker position={ghost.center} label={ghostPiece?.label} />
        ) : null}
        {ghost && hint ? (
          <MoradaHint position={top(ghost)} text={hint.text} tone={hint.tone} />
        ) : null}
        {/* O contorno, o anel e a altura são do quarto Kids (`zoomable`); a tela adulta segue
            com a mancha no chão de antes. */}
        {selected && selectedBox && zoomable && !staticView ? (
          <>
            <MoradaSelectionBox house={house} id={selected.id} />
            {isSmallMoradaPiece(piece) ? (
              <MoradaSmallMarker position={selectedBox.center} label={piece?.label} />
            ) : null}
            {moradaHeightAdjustable(piece) ? (
              <MoradaHeightGuide house={house} id={selected.id} onDrag={onHeightDrag} />
            ) : null}
          </>
        ) : null}
        {selected && piece && !selected.parentId && !zoomable && !placement ? (
          <group position={selected.position} rotation={[0, selected.rotation, 0]}>
            <mesh
              position={[
                (piece.min[0] + piece.max[0]) / 2,
                0.02,
                (piece.min[2] + piece.max[2]) / 2,
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[piece.size[0], piece.size[2]]} />
              <meshBasicMaterial color="#287a78" opacity={0.35} transparent depthWrite={false} />
            </mesh>
          </group>
        ) : null}
      </group>
      {!staticView && showGrid ? (
        <Grid
          args={room?.size ?? [8, 6]}
          // No modo construção a grade fica por cima do piso (antes ela sumia embaixo dele).
          position={[origin[0], origin[1] + (zoomable ? 0.012 : -0.015), origin[2]]}
          cellSize={0.5}
          cellThickness={0.5}
          sectionSize={2}
          fadeDistance={25}
          infiniteGrid={false}
        />
      ) : null}
      <OrbitControls
        makeDefault
        target={[origin[0], origin[1] + 1.2, origin[2]]}
        // O modo construção arrasta a vista com o botão direito (ou dois dedos).
        enablePan={zoomable && !staticView}
        // Rodinha e pinça aproximam (para onde o cursor aponta); o OrbitControls cancela a
        // rolagem da página sobre o quarto. Na vista parada (perfil) nada se mexe.
        enableZoom={zoomable && !staticView}
        zoomToCursor
        zoomSpeed={0.8}
        enableDamping={false}
        rotateSpeed={0.5}
        minPolarAngle={0.85}
        maxPolarAngle={1.18}
        minAzimuthAngle={Math.PI / 4 - 0.55}
        maxAzimuthAngle={Math.PI / 4 + 0.55}
      />
    </Canvas>
  )
}
