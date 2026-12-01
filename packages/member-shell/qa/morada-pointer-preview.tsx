import { OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { moradaProjector } from '@sistemazero/avatar-quarto/morada/editor'
import { MoradaHouseView } from '@sistemazero/avatar-quarto/morada/house'
import { createMoradaHouse, type MoradaHouse, type MoradaVector } from '@sistemazero/core/morada'
import { useCallback, useEffect, useRef, useState } from 'react'
import { OrthographicCamera } from 'three'

declare global {
  interface Window {
    __moradaPointerQA?: {
      project(point: MoradaVector): { x: number; y: number }
      zoom(): number
      enabled(): boolean
      removePiece(): void
      grabs(): number
    }
  }
}

function Projection({ removePiece, grabs }: { removePiece(): void; grabs(): number }) {
  const { camera, gl, size, controls } = useThree()
  useEffect(() => {
    if (!(camera instanceof OrthographicCamera))
      throw new Error('A conferência requer câmera ortográfica.')
    const projection = {
      project: (point: MoradaVector) => {
        const rect = gl.domElement.getBoundingClientRect()
        return moradaProjector(camera, { ...size, left: rect.left, top: rect.top })(point)
      },
      zoom: () => camera.zoom,
      enabled: () => Boolean(controls && 'enabled' in controls && controls.enabled === true),
      removePiece,
      grabs,
    }
    window.__moradaPointerQA = projection
    return () => {
      if (window.__moradaPointerQA === projection) delete window.__moradaPointerQA
    }
  }, [camera, gl, size, controls, removePiece, grabs])
  return null
}

/** Exercita as duas APIs públicas do renderizador sem o editor ou uma casa persistida. */
export function MoradaPointerPreview() {
  const grabbing = new URLSearchParams(location.search).has('grab')
  const grabCount = useRef(0)
  const grabs = useCallback(() => grabCount.current, [])
  const [house, setHouse] = useState<MoradaHouse>(() => {
    const initial = createMoradaHouse()
    initial.instances = [
      {
        id: 'cadeira',
        pieceId: 'moveis/cadeiras/cadeira_escritorio_rosa_pacote',
        roomId: initial.roomId,
        position: [2, 0, 1],
        rotation: 0,
      },
    ]
    return initial
  })
  const removePiece = useCallback(() => setHouse((current) => ({ ...current, instances: [] })), [])
  return (
    <>
      <h1>Conferência dos ponteiros da Morada</h1>
      <output id="pointer-house">{JSON.stringify(house.instances)}</output>
      <div style={{ width: 960, height: 640 }}>
        <Canvas orthographic camera={{ position: [8, 7, 8], zoom: 70, near: 0.1, far: 40 }}>
          <ambientLight intensity={2} />
          <directionalLight position={[4, 10, 6]} intensity={2} />
          <MoradaHouseView
            house={house}
            onMove={
              grabbing
                ? undefined
                : (instance, position) =>
                    setHouse((current) => ({
                      ...current,
                      instances: current.instances.map((i) =>
                        i.id === instance.id ? { ...i, position } : i,
                      ),
                    }))
            }
            onGrab={
              grabbing
                ? () => {
                    grabCount.current++
                  }
                : undefined
            }
          />
          <OrbitControls makeDefault enableDamping={false} minZoom={10} maxZoom={200} />
          <Projection removePiece={removePiece} grabs={grabs} />
        </Canvas>
      </div>
    </>
  )
}
