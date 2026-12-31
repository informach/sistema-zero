import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { MoradaVector } from '@sistemazero/avatar-quarto/morada/catalog'
import { type ComponentRef, useEffect, useRef } from 'react'
import { Vector3 } from 'three'

/**
 * A câmera do editor: vai até o cômodo escolhido e até a peça escolhida (01/12/2026), levando a
 * câmera junto com o alvo (a vista não gira). Com menos movimento, chega de uma vez.
 */
export function EditorCamera({
  focus,
  reducedMotion,
}: {
  focus: MoradaVector | null
  reducedMotion: boolean
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const goal = useRef<Vector3 | null>(null)
  const fx = focus?.[0],
    fy = focus?.[1],
    fz = focus?.[2]
  useEffect(() => {
    goal.current = fx === undefined ? null : new Vector3(fx, fy, fz)
  }, [fx, fy, fz])
  useFrame((_, dt) => {
    const c = controls.current
    const target = goal.current
    if (!c || !target) return
    const k = reducedMotion ? 1 : Math.min(1, dt * 6)
    const step = target.clone().sub(c.target).multiplyScalar(k)
    if (step.lengthSq() < 1e-8) {
      goal.current = null
      return
    }
    c.target.add(step)
    c.object.position.add(step)
    c.update()
  })
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      minDistance={1.5}
      maxDistance={55}
      maxPolarAngle={Math.PI / 2.1}
      target={[0, 0, 0]}
    />
  )
}
