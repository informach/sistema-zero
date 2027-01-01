import R from '@dimforge/rapier3d-compat'
import { nivel } from '../aguas'
import type { Terreno } from '../contratos'
import { camada, grupo, solidos } from '../fisica/camadas'
import { CORPO } from '../fisica/corpo'

type XYZ = [number, number, number]
type Segmento = (a: XYZ, b: XYZ, r: number, g: number, az: number) => void

// Sonda de conferência independente. Nunca altera o apoio decidido pelo controlador.
export function desenharMedidas(
  world: R.World,
  body: R.Collider,
  terreno: Terreno,
  { p: [x, y, z], v: [vx, vy, vz], apoio }: { p: XYZ; v: XYZ; apoio: boolean },
  linha: Segmento,
) {
  const h = y + CORPO.doCentroAoPe
  const raio = new R.Ray({ x, y: h, z }, { x: 0, y: -1, z: 0 })
  const alcance = CORPO.doCentroAoPe + 1
  const consulta = world.castRayAndGetNormal(
    raio,
    alcance,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    grupo(camada.corpo, solidos),
    body,
  )
  const piso = h - (consulta?.timeOfImpact ?? alcance)
  linha([x, h, z], [x, piso, z], 1, 0.5, 0)
  if (consulta) {
    const n = consulta.normal
    linha([x, piso, z], [x + n.x, piso + n.y, z + n.z], 1, 0, 0.2)
  }
  if (apoio) linha([x - CORPO.raio, y, z], [x + CORPO.raio, y, z], 0, 1, 0)
  linha([x, h, z], [x + vx / 4, h + vy / 4, z + vz / 4], 1, 1, 1)
  // Amostras da superfície de nado só onde o leito está submerso.
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const a = x + i,
        b = z + j,
        agua = nivel(a, b)
      if (terreno(a, b) < agua) linha([a - 0.4, agua, b], [a + 0.4, agua, b], 0, 0.45, 1)
    }
  return consulta?.timeOfImpact
}
export function ehSensor(c: R.Collider) {
  return c.isSensor() || Boolean((c.collisionGroups() >>> 16) & camada.sensor)
}
export function marcarSensor(c: R.Collider, linha: Segmento) {
  const { x, y, z } = c.translation()
  linha([x - 0.4, y, z], [x + 0.4, y, z], 1, 0, 1)
  linha([x, y - 0.4, z], [x, y + 0.4, z], 1, 0, 1)
}
