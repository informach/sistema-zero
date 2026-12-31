import { useThree } from '@react-three/fiber'
import { MORADA_CATALOG, type MoradaHouse } from '@sistemazero/avatar-quarto/morada/catalog'
import { MoradaSelectionBox } from '@sistemazero/avatar-quarto/morada/editor'
import { useEffect, useRef } from 'react'

import type { FantasmaDaMorada } from './morada'
/** O gerenciador 3D não encaminha pointercancel à malha: cancelar invalida o toque no canvas. */
/** A caixa da peça em andamento, na cor do resultado (como no quarto da plataforma). */
export function PlacementGhost({ ghost }: { ghost: FantasmaDaMorada }) {
  const piece = MORADA_CATALOG.pieces[ghost.instance.pieceId]
  if (!piece) return null
  const [ox, oy, oz] = ghost.origin
  const [px, py, pz] = ghost.world?.position ?? ghost.instance.position
  const turn = ghost.world?.rotation ?? ghost.instance.rotation
  return (
    <group position={[ox + px, oy + py, oz + pz]} rotation={[0, turn, 0]}>
      <mesh
        position={[
          (piece.min[0] + piece.max[0]) / 2,
          (piece.min[1] + piece.max[1]) / 2,
          (piece.min[2] + piece.max[2]) / 2,
        ]}
        raycast={() => null}
      >
        <boxGeometry args={[piece.size[0], piece.size[1], Math.max(piece.size[2], 0.05)]} />
        <meshBasicMaterial
          color={ghost.valid ? '#3ec27a' : '#e2504c'}
          transparent
          opacity={0.38}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

/** O contorno da peça escolhida, no cômodo dela (também a que está em cima de um móvel). */
export function SelectedOutline({ house, id }: { house: MoradaHouse; id: string }) {
  const instance = house.instances.find((i) => i.id === id)
  const room = house.rooms.find((r) => r.id === (instance?.roomId ?? house.roomId))
  if (!instance || !room) return null
  return (
    <group position={room.origin}>
      <MoradaSelectionBox house={house} id={id} />
    </group>
  )
}

export function PlacementPlane({
  size,
  y,
  onPlace,
  onHover,
}: {
  size: MoradaHouse['lot']['size']
  /** O chão do cômodo escolhido (o andar de cima fica em 3,2 m). */
  y: number
  onPlace(x: number, z: number): void
  onHover?(x: number, z: number): void
}) {
  const canvas = useThree((state) => state.gl.domElement)
  const pressed = useRef(false)
  useEffect(() => {
    const cancel = () => {
      pressed.current = false
    }
    canvas.addEventListener('pointerdown', cancel, true)
    canvas.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    return () => {
      canvas.removeEventListener('pointerdown', cancel, true)
      canvas.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
    }
  }, [canvas])
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: alvo 3D; há colocação e coordenadas por controles DOM.
    <mesh
      rotation-x={-Math.PI / 2}
      position={[0, y + 0.05, 0]}
      onPointerDown={(event) => {
        pressed.current = event.button === 0
      }}
      onPointerMove={(event) => onHover?.(event.point.x, event.point.z)}
      onClick={(event) => {
        event.stopPropagation()
        if (!pressed.current) return
        pressed.current = false
        onPlace(event.point.x, event.point.z)
      }}
    >
      <planeGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
