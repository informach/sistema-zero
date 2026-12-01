'use client'

import { useGLTF } from '@react-three/drei'
import { createPortal, type ThreeEvent, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  MORADA_CATALOG,
  type MoradaCatalog,
  type MoradaInstance,
  type MoradaVector,
  moradaFileUrl,
} from '@sistemazero/core/morada'
import {
  Component,
  type ReactNode,
  type RefObject,
  Suspense,
  useEffect,
  useMemo,
  useRef,
} from 'react'
import {
  AnimationMixer,
  type Group,
  LoopOnce,
  LoopRepeat,
  type Object3D,
  Plane,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three'
import { moradaMovingParts, prepareMoradaScene, stepMoradaAnimation } from './instance'

/** De onde veio o toque (o "tocar perto" do quarto Kids escolhe a peça pequena mais próxima). */
export interface MoradaPointerInfo {
  clientX: number
  clientY: number
  pointerType: string
}

export interface MoradaPieceViewProps {
  instance: MoradaInstance
  catalog?: MoradaCatalog
  paused?: boolean
  interactive?: boolean
  animation?: string
  onSelect?: (instance: MoradaInstance, pointer?: MoradaPointerInfo) => void
  onMove?: (instance: MoradaInstance, position: MoradaVector) => void
  /**
   * Apertar na peça e arrastar mais de `MORADA_GRAB_PX` (01/12/2026): o consumidor assume o
   * arraste (o quarto Kids e o jogo, pelo fantasma do core). A câmera fica parada desde o apertar
   * e volta ao soltar; o clique que termina um arraste não escolhe a peça.
   */
  onGrab?: (instance: MoradaInstance, pointer: MoradaPointerInfo & { pointerId: number }) => void
  /** Muda a cada pouso: um pulinho de 150 ms (nada com `paused`, que vale menos movimento). */
  bounce?: number
  onLoad?: (root: Object3D, activate: () => void) => void
  onError?: (error: Error, instance: MoradaInstance) => void
  children?: ReactNode
  /** As peças em cima, por encaixe (vários por encaixe desde 01/12/2026). */
  attachments?: { slotId: string; children: ReactNode }[]
}

/** Quantos pixels o ponteiro anda apertado numa peça antes de virar arraste. */
export const MORADA_GRAB_PX = 6
const BOUNCE_MS = 150

/** Um recurso com erro é omitido e relatado. Nunca substitui a arte por primitivas antigas. */
class PieceBoundary extends Component<
  { children: ReactNode; instance: MoradaInstance; onError?: MoradaPieceViewProps['onError'] },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error) {
    this.props.onError?.(error, this.props.instance)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function MoradaPieceView(props: MoradaPieceViewProps) {
  const instanceGroup = useRef<Group>(null)
  const catalog = props.catalog ?? MORADA_CATALOG
  if (!catalog.pieces[props.instance.pieceId]) return null
  return (
    <group
      ref={instanceGroup}
      position={props.instance.position}
      rotation={[0, props.instance.rotation, 0]}
    >
      <Bounce bounce={props.bounce} paused={props.paused}>
        <PieceBoundary
          key={props.instance.pieceId}
          instance={props.instance}
          onError={props.onError}
        >
          <Suspense fallback={null}>
            <LoadedPiece {...props} catalog={catalog} instanceGroup={instanceGroup} />
          </Suspense>
        </PieceBoundary>
      </Bounce>
    </group>
  )
}

/** O pulinho do pouso: sobe 12% e volta, em `BOUNCE_MS`. */
function Bounce({
  bounce,
  paused,
  children,
}: {
  bounce?: number
  paused?: boolean
  children: ReactNode
}) {
  const group = useRef<Group>(null)
  const started = useRef<number | null>(null)
  const last = useRef(bounce)
  useEffect(() => {
    if (bounce === undefined || bounce === last.current) return
    last.current = bounce
    if (!paused) started.current = performance.now()
  }, [bounce, paused])
  useFrame(() => {
    const node = group.current
    if (!node || started.current === null) return
    const t = (performance.now() - started.current) / BOUNCE_MS
    if (t >= 1) {
      started.current = null
      node.scale.set(1, 1, 1)
      return
    }
    const s = 1 + 0.12 * Math.sin(Math.PI * t)
    node.scale.set(1, s, 1)
  })
  return <group ref={group}>{children}</group>
}

function LoadedPiece({
  instance,
  catalog,
  paused = false,
  interactive = false,
  animation,
  onLoad,
  onSelect,
  onMove,
  onGrab,
  children,
  attachments,
  instanceGroup,
}: MoradaPieceViewProps & { catalog: MoradaCatalog; instanceGroup: RefObject<Group | null> }) {
  const piece = catalog.pieces[instance.pieceId]
  if (!piece) throw new Error(`Peça desconhecida: ${instance.pieceId}`)
  const gltf = useGLTF(moradaFileUrl(piece.file), false, false)
  const controls = useThree((state) => state.controls)
  const canvas = useThree((state) => state.gl.domElement)
  /** O apertar que pode virar arraste (`onGrab`): onde começou e se já virou. */
  const press = useRef<{
    pointerId: number
    x: number
    y: number
    grabbed: boolean
    orbitWasEnabled: boolean | undefined
  } | null>(null)
  /** O clique que fecha um arraste não escolhe a peça. */
  const justGrabbed = useRef(false)
  const grabCleanup = useRef<(() => void) | null>(null)
  const drag = useRef<{
    pointer: number
    plane: Plane
    start: Vector3
    origin: Vector3
    parent: Object3D
    orbitWasEnabled: boolean | undefined
  } | null>(null)
  const files = useMemo(
    () => [
      ...new Set(
        [
          ...piece.materials.flatMap((m) => [m.map, m.emissiveMap]),
          ...Object.values(instance.materials ?? {}).map((m) =>
            m.texture ? catalog.textures[m.texture]?.file : undefined,
          ),
        ].filter((file): file is string => Boolean(file)),
      ),
    ],
    [piece, instance.materials, catalog],
  )
  const loaded = useLoader(TextureLoader, files.map(moradaFileUrl))
  const textures = useMemo(
    () =>
      new Map(
        files.map((file, index) => {
          const texture = loaded[index]
          if (texture) {
            texture.flipY = false
            texture.colorSpace = SRGBColorSpace
            texture.wrapS = texture.wrapT = RepeatWrapping
          }
          return [file, texture] as [string, Texture]
        }),
      ),
    [files, loaded],
  )
  const { colors, materials } = instance
  const prepared = useMemo(
    () => prepareMoradaScene(gltf.scene, piece, { colors, materials }, catalog, textures),
    [gltf.scene, piece, colors, materials, catalog, textures],
  )
  const parts = useMemo(() => moradaMovingParts(prepared.scene, piece), [prepared.scene, piece])
  const mixer = useMemo(() => new AnimationMixer(prepared.scene), [prepared.scene])
  useEffect(() => {
    onLoad?.(prepared.scene, () => {
      const part = parts[0]
      if (part) part.target = part.target ? 0 : 1
    })
  }, [prepared.scene, onLoad, parts])
  useEffect(() => {
    return () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(prepared.scene)
      prepared.dispose()
    }
  }, [prepared, mixer])
  useEffect(() => {
    if (!animation) return
    const clip = gltf.animations.find((c) => c.name === animation)
    if (!clip) return
    const action = mixer.clipAction(clip)
    const meta = piece.animations.find((a) => a.id === animation)
    action.setLoop(meta?.loop === false ? LoopOnce : LoopRepeat, Infinity)
    action.clampWhenFinished = true
    action.reset().fadeIn(0.15).play()
    return () => {
      action.fadeOut(0.15)
    }
  }, [animation, gltf.animations, mixer, piece.animations])
  useFrame((_, dt) => {
    stepMoradaAnimation(mixer, parts, dt, paused)
  })
  const select = (event: ThreeEvent<MouseEvent>) => {
    if (!interactive && !onSelect) return
    event.stopPropagation()
    if (justGrabbed.current || (onGrab && event.delta > MORADA_GRAB_PX)) {
      justGrabbed.current = false
      return
    }
    onSelect?.(instance, {
      clientX: event.nativeEvent.clientX,
      clientY: event.nativeEvent.clientY,
      pointerType: (event.nativeEvent as PointerEvent).pointerType ?? 'mouse',
    })
    if (interactive) {
      let node: Object3D | null = event.object
      while (node) {
        const part = parts.find((p) => p.object === node)
        if (part) {
          part.target = part.target ? 0 : 1
          break
        }
        node = node.parent
      }
    }
  }
  const restoreOrbit = (was: boolean | undefined) => {
    if (typeof was === 'boolean' && controls && 'enabled' in controls) controls.enabled = was
  }
  const startGrab = (event: ThreeEvent<PointerEvent>) => {
    if (!onGrab || event.button !== 0 || press.current || drag.current) return
    if (controls && 'enabled' in controls && controls.enabled === false) return
    event.stopPropagation()
    const orbitWasEnabled =
      controls && 'enabled' in controls && typeof controls.enabled === 'boolean'
        ? controls.enabled
        : undefined
    if (controls && 'enabled' in controls) controls.enabled = false
    justGrabbed.current = false
    const pointerId = event.pointerId
    press.current = {
      pointerId,
      x: event.nativeEvent.clientX,
      y: event.nativeEvent.clientY,
      grabbed: false,
      orbitWasEnabled,
    }
    const move = (e: PointerEvent) => {
      const p = press.current
      if (!p || e.pointerId !== pointerId || p.grabbed) return
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= MORADA_GRAB_PX) return
      p.grabbed = true
      justGrabbed.current = true
      onGrab(instance, {
        pointerId,
        clientX: e.clientX,
        clientY: e.clientY,
        pointerType: e.pointerType,
      })
    }
    const cleanup = () => {
      if (grabCleanup.current !== cleanup) return
      grabCleanup.current = null
      const p = press.current
      press.current = null
      if (p) restoreOrbit(p.orbitWasEnabled)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end)
      // Sem arraste, o clique de sempre escolhe a peça; com arraste, o próximo clique é engolido.
      if (!p?.grabbed) justGrabbed.current = false
    }
    const end = (e: PointerEvent | Event) => {
      if ('pointerId' in e && e.pointerId !== pointerId) return
      cleanup()
    }
    grabCleanup.current = cleanup
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('blur', end)
    canvas.style.touchAction = 'none'
  }
  const startDrag = (event: ThreeEvent<PointerEvent>) => {
    if (onGrab) {
      startGrab(event)
      return
    }
    if (!onMove || instance.parentId || event.button !== 0 || press.current || drag.current) return
    if (controls && 'enabled' in controls && controls.enabled === false) return
    const container = instanceGroup.current
    const parent = container?.parent
    if (!container || !parent) return
    const origin = container.getWorldPosition(new Vector3())
    const normal =
      piece.mount === 'wall'
        ? new Vector3(0, 0, 1).transformDirection(container.matrixWorld)
        : new Vector3(0, 1, 0)
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, origin)
    const start = event.ray.intersectPlane(plane, new Vector3())
    if (!start) return
    event.stopPropagation()
    onSelect?.(instance)
    const orbitWasEnabled =
      controls && 'enabled' in controls && typeof controls.enabled === 'boolean'
        ? controls.enabled
        : undefined
    if (controls && 'enabled' in controls) controls.enabled = false
    drag.current = { pointer: event.pointerId, plane, start, origin, parent, orbitWasEnabled }
    if (
      event.target &&
      'setPointerCapture' in event.target &&
      typeof event.target.setPointerCapture === 'function'
    )
      event.target.setPointerCapture(event.pointerId)
  }
  const moveDrag = (event: ThreeEvent<PointerEvent>) => {
    const active = drag.current
    if (!active || active.pointer !== event.pointerId || !onMove) return
    const hit = event.ray.intersectPlane(active.plane, new Vector3())
    if (!hit) return
    event.stopPropagation()
    const position = active.parent.worldToLocal(hit.sub(active.start).add(active.origin))
    const snap = (value: number) => Math.round(value * 2) / 2
    onMove(instance, [
      snap(position.x),
      piece.mount === 'wall' ? snap(position.y) : instance.position[1],
      snap(position.z),
    ])
  }
  const endDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!drag.current || drag.current.pointer !== event.pointerId) return
    event.stopPropagation()
    if (
      event.target &&
      'releasePointerCapture' in event.target &&
      typeof event.target.releasePointerCapture === 'function'
    )
      event.target.releasePointerCapture(event.pointerId)
    restoreOrbit(drag.current.orbitWasEnabled)
    drag.current = null
  }
  useEffect(() => () => grabCleanup.current?.(), [])
  useEffect(
    () => () => {
      if (!controls || !('enabled' in controls)) return
      if (drag.current && typeof drag.current.orbitWasEnabled === 'boolean')
        controls.enabled = drag.current.orbitWasEnabled
      if (press.current && typeof press.current.orbitWasEnabled === 'boolean')
        controls.enabled = press.current.orbitWasEnabled
    },
    [controls],
  )
  return (
    <group
      dispose={null}
      onClick={select}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <primitive object={prepared.scene} />
      {children}
      {attachments?.map((attachment) => {
        const slot = piece.slots.find((s) => s.id === attachment.slotId)
        if (!slot) return null
        const target = prepared.scene.getObjectByName(slot.id)
        // O nó do encaixe fica na BASE (01/12/2026): até então a peça descia metade da altura do
        // encaixe e afundava no móvel (o abajur de 27 cm sumia 22,5 cm dentro da escrivaninha).
        if (target)
          return (
            <group key={slot.id}>
              {createPortal(<group>{attachment.children}</group>, target)}
            </group>
          )
        const parent = slot.part ? prepared.scene.getObjectByName(slot.part) : prepared.scene
        if (!parent) return null
        return (
          <group key={slot.id}>
            {createPortal(<group position={slot.center}>{attachment.children}</group>, parent)}
          </group>
        )
      })}
    </group>
  )
}
