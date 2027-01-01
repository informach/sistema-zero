import type * as T from 'three'
import { sobrePassarela } from '../aguas'
import type * as C from '../contratos'
import * as A from './corpo'
import { intercepta, protegerHabitat } from './fauna'
import { indiceDeFormas } from './indice'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2
export function navegacao({
  agua,
  land,
  dry,
  mix,
}: {
  agua: () => ReturnType<typeof import('../superficie').montarAgua>
  land: C.Terreno
  dry: (x: number, z: number) => boolean
  mix: (a: number, b: number, t: number) => number
}) {
  const indice = indiceDeFormas<C.Volume>()
  const lotes: C.Volume[][] = [[], []]
  function atualizarLote(i: number, formas: C.Volume[]) {
    for (const anterior of lotes[i] ?? []) indice.remover(anterior)
    lotes[i] = formas
    for (const atual of formas) indice.inserir(atual)
  }
  function mover(a: C.Volume, x: number, z: number) {
    if (a.x === x && a.z === z) return
    a.x = x
    a.z = z
    indice.inserir(a)
  }
  function obstacles(x: number, z: number, r: number, caminhada = false) {
    return indice
      .buscar(x, z, r)
      .filter(
        (a) =>
          (!caminhada || a.hit !== agua().piso) &&
          a.hit.isValid() &&
          a.hit.isEnabled() &&
          (!caminhada ||
            (a.base - A.RECUO_OBSTACULO < land(a.x, a.z) + A.ALTURA_AVATAR + A.CORPO.folga &&
              a.base + a.height > land(a.x, a.z) + 0.22)),
      )
  }
  function openAt(x: number, z: number, list: C.Volume[], pad = A.CORPO.raio + 0.1) {
    return (dry(x, z) || sobrePassarela(x, z, -pad)) && !list.some((b) => intercepta(b, x, z, pad))
  }
  function nearestDry(
    x: number,
    z: number,
    list: C.Volume[],
    r = 7,
    permitido = (z: number) => Number.isFinite(z),
  ) {
    if (permitido(z) && openAt(x, z, list)) return { x, z }
    for (let j = 0.4; j <= r; j += 0.4)
      for (let k = 0; k < TAU; k += 0.32 / j) {
        const a = x + j * sin(k),
          b = z + j * cos(k)
        if (permitido(b) && openAt(a, b, list)) return { x: a, z: b }
      }
  }

  function rota(user: C.Ponto, x: number, z: number, toast: (s: string) => void) {
    const dist = hypot(user.x - x, user.z - z)
    if (dist > 100) return toast('Escolha um ponto mais perto ou use o mapa.')
    const list = obstacles(user.x, user.z, dist + 18, true),
      end = nearestDry(x, z, list, 3)
    if (!end) return toast('Toque num lugar livre ao lado.')
    function straight(p: C.Ponto, q: C.Ponto) {
      const n = Math.ceil(hypot(p.x - q.x, p.z - q.z) / 0.25)
      for (let j = 1; j <= n; j++)
        if (!openAt(mix(p.x, q.x, j / n), mix(p.z, q.z, j / n), list)) return false
      return true
    }
    const destino = end
    const path = [end]
    if (!straight(user, end)) {
      const queue: C.NoDeRota[] = [],
        seen = new Map<number, number>(),
        step = 0.55
      function add(i: number, j: number, prev: C.NoDeRota | null, d: number) {
        const k = i + 1024 * j
        if ((seen.get(k) ?? Infinity) <= d) return
        const x = user.x + i * step,
          z = user.z + j * step
        if (prev && !openAt(x, z, list)) return
        const f = d + hypot(destino.x - x, destino.z - z) * 1.13,
          node = { x, z, i, j, d, f, prev }
        seen.set(k, d)
        let a = 0,
          b = queue.length
        while (a < b) {
          const n = (a + b) >> 1
          if ((queue[n]?.f ?? -Infinity) > f) a = n + 1
          else b = n
        }
        queue.splice(a, 0, node)
      }
      add(0, 0, null, 0)
      let ok = false
      for (let l = 0; l < 4300 && queue.length; l++) {
        let p = queue.pop()
        if (!p) break
        if (hypot(p.x - end.x, p.z - end.z) < 2 && straight(p, end)) {
          while (p.prev) {
            if (!straight(p.prev, path[0] ?? end)) path.unshift(p)
            p = p.prev
          }
          ok = true
          break
        }
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          add(p.i + a, p.j + b, p, p.d + step)
      }
      if (!ok) return toast('Não encontrei passagem. Tente um ponto mais perto.')
    }
    return { ...end, path, best: Infinity, stall: 0 }
  }
  let ultima: C.Ponto | undefined
  // Uma escolha do mapa deve chegar ao distrito pedido ou manter a
  // posição anterior. Apenas a recuperação automática usa outro distrito.
  function destinoLivre(x: number, z: number, liberada: (z: number) => boolean, alcance = 20) {
    if (![x, z, alcance].every(Number.isFinite) || alcance < 0 || !liberada(z)) return null
    const p = nearestDry(x, z, obstacles(x, z, alcance + 2), alcance, liberada)
    if (!p) return null
    ultima = p
    return p
  }
  function chegada(x: number, z: number, liberada: (z: number) => boolean) {
    const alternativas = [{ x, z }, ultima, { x: 11, z: 30 }, { x: -4.8, z: 46.4 }]
    for (const alvo of alternativas) {
      if (!alvo || !liberada(alvo.z)) continue
      const p = destinoLivre(alvo.x, alvo.z, liberada)
      if (p) return p
    }
    return null
  }
  return {
    habitat: (grupo: T.Group) =>
      protegerHabitat(grupo.position, grupo.children, indice.observar, () => agua()?.piso),
    obstacles,
    nearestDry,
    openAt,
    rota,
    chegada,
    destinoLivre,
    inserir: indice.inserir,
    remover: indice.remover,
    mover,
    atualizarLote,
  }
}
