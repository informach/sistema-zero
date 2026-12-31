import type R from '@dimforge/rapier3d-compat'
import type { Pose } from '../simulacao'

type Ponto = Pick<Pose, 'x' | 'z'>
// O apoio registrado vale só enquanto houver contato pela face de cima.
// Transporta o ponto dos pés, sem somar duas vezes a velocidade da plataforma.
export function apoioMovel() {
  let contato: R.Collider | null = null,
    anterior: R.Vector,
    angulo: number
  return {
    reset() {
      contato = null
    },
    registrar(motor: {
      numComputedCollisions(): number
      computedCollision(i: number): { normal1: { y: number }; collider: R.Collider | null } | null
    }) {
      contato = null
      for (let j = 0; j < motor.numComputedCollisions(); j++) {
        const c = motor.computedCollision(j)
        if (
          !c?.collider ||
          c.normal1.y < 0.62 ||
          (c.collider as R.Collider & { funcao?: string }).funcao !== 'apoio'
        )
          continue
        contato = c.collider
        anterior = contato.translation()
        const q = contato.rotation()
        angulo = 2 * Math.atan2(q.y, q.w)
        break
      }
    },
    deslocar(u: Ponto) {
      if (!contato || (contato.isValid && !contato.isValid()) || !contato.isEnabled()) {
        contato = null
        return
      }
      const p = contato.translation(),
        q = contato.rotation()
      const a = 2 * Math.atan2(q.y, q.w) - angulo
      const x = u.x - anterior.x,
        z = u.z - anterior.z
      contato = null
      if (Math.hypot(p.x - anterior.x, p.y - anterior.y, p.z - anterior.z) > 0.75) return
      return {
        x: p.x - anterior.x + x * (Math.cos(a) - 1) + z * Math.sin(a),
        y: p.y - anterior.y,
        z: p.z - anterior.z + z * (Math.cos(a) - 1) - x * Math.sin(a),
        angulo: a,
      }
    },
  }
}
