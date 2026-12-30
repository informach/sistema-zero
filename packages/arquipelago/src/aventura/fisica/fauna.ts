// As oficinas escolhem as trajetórias e os gestos. Esta camada só resolve
// o espaço livre, usando o mesmo índice de volumes que a navegação a pé.
interface Volume {
  x: number
  z: number
  w: number
  d: number
  ang: number
  c?: number
  s?: number
  circular: boolean
  base: number
  height: number
  hit: { isValid(): boolean; isEnabled(): boolean }
}
interface Ponto {
  x: number
  y: number
  z: number
}
type Morador = { name: string; position: Ponto; visible: boolean }
const especies = {
  duck: [0.24, 0.55],
  squirrel: [0.21, 0.45],
  bunny: [0.26, 0.6],
  deer: [0.44, 1.4],
  panda: [0.42, 1.15],
  sheep: [0.36, 0.87],
} as const
export function intercepta(o: Volume, x: number, z: number, raio: number) {
  const dx = x - o.x,
    dz = z - o.z
  if (o.circular) return dx * dx + dz * dz < (o.w * 0.5 + raio) ** 2
  const c = o.c ?? Math.cos(o.ang),
    s = o.s ?? Math.sin(o.ang)
  return (
    Math.abs(dx * c - dz * s) < o.w * 0.5 + raio && Math.abs(dx * s + dz * c) < o.d * 0.5 + raio
  )
}
type Consultar = (x: number, z: number, r: number) => () => readonly Volume[]
export function protegerHabitat(
  origem: Ponto,
  objetos: Morador[],
  consultar: Consultar,
  agua: () => Volume['hit'] | undefined,
) {
  const vizinhos = consultar(origem.x, origem.z, 16)
  const animais = objetos
    .filter((o) => Object.hasOwn(especies, o.name))
    .map((o) => {
      const [raio, altura] = especies[o.name as keyof typeof especies]
      return { o, raio, altura, x: 0, z: 0, anterior: false }
    })
  if (!animais.length) return
  return () => {
    const formas = vizinhos()
    const piso = agua()
    for (const a of animais) {
      if (!a.o.visible) {
        a.anterior = false
        continue
      }
      const p = a.o.position
      const base = origem.y + p.y
      const livre = (x: number, z: number) => {
        for (const v of formas) {
          if (v.hit === piso || v.base >= base + a.altura || v.base + v.height <= base + 0.04)
            continue
          if (
            intercepta(v, x + origem.x, z + origem.z, a.raio) &&
            v.hit.isValid() &&
            v.hit.isEnabled()
          )
            return false
        }
        return true
      }
      const dx = p.x - a.x,
        dz = p.z - a.z
      // Uma nova fase do roteiro pode reposicionar o grupo. Movimentos
      // contínuos varrem o segmento para não atravessar uma cerca estreita.
      const continua = a.anterior && dx * dx + dz * dz < 4 && livre(a.x, a.z)
      const acessivel = (x: number, z: number) => {
        if (!livre(x, z)) return false
        if (continua) {
          const n = Math.ceil(Math.hypot(x - a.x, z - a.z) / 0.14)
          for (let i = 1; i < n; i++)
            if (!livre(a.x + ((x - a.x) * i) / n, a.z + ((z - a.z) * i) / n)) return false
        }
        return true
      }
      if (!acessivel(p.x, p.z)) {
        let encontrou = false
        if (continua) {
          // Desliza junto à face livre sem saltar para o lado oposto.
          if (acessivel(a.x, p.z)) p.x = a.x
          else if (acessivel(p.x, a.z)) p.z = a.z
          else {
            p.x = a.x
            p.z = a.z
          }
          encontrou = true
        } else {
          for (let j = 1; j <= 16 && !encontrou; j++)
            for (let k = 0; k < 16; k++) {
              const x = p.x + 0.16 * j * Math.cos((k * Math.PI) / 8),
                z = p.z + 0.16 * j * Math.sin((k * Math.PI) / 8)
              if (livre(x, z)) {
                p.x = x
                p.z = z
                encontrou = true
                break
              }
            }
        }
        if (!encontrou) {
          a.anterior = false
          continue
        }
      }
      a.x = p.x
      a.z = p.z
      a.anterior = true
    }
  }
}
