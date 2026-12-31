import { Plane, Vector3 } from 'three'

type Centro = { x: number; z: number }
export function planoEntre(a: Centro, b: Centro) {
  const normal = new Vector3(a.x - b.x, 0, a.z - b.z).normalize()
  const meio = new Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2)
  return new Plane(normal, -normal.dot(meio))
}
