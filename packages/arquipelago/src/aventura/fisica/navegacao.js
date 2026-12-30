import { sobrePassarela } from '../aguas'
import * as A from '../motor'
import { indiceDeFormas } from './indice'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2
export function navegacao({ agua, land, dry, mix }) {
  const indice = indiceDeFormas()
  const lotes = [[], []]
  function atualizarLote(i, formas) {
    for (const anterior of lotes[i]) indice.remover(anterior)
    lotes[i] = formas
    for (const atual of formas) indice.inserir(atual)
  }
  function mover(a, x, z) {
    if (a.x === x && a.z === z) return
    a.x = x
    a.z = z
    indice.inserir(a)
  }
  function obstacles(x, z, r, caminhada = false) {
    return indice
      .buscar(x, z, r)
      .filter(
        (a) =>
          (!caminhada || a.hit !== agua().piso) &&
          a.hit.isValid() &&
          a.hit.isEnabled() &&
          (!caminhada ||
            (a.base < land(a.x, a.z) + 1.64 && a.base + a.height > land(a.x, a.z) + 0.22)),
      )
      .map((a) => ({ ...a, s: sin(a.ang), c: cos(a.ang) }))
  }
  function openAt(x, z, list, pad = A.CORPO.raio + 0.1) {
    return (
      (dry(x, z) || sobrePassarela(x, z, -pad)) &&
      !list.some((b) => {
        const dx = x - b.x,
          dz = z - b.z
        if (b.circular) return dx * dx + dz * dz < (b.w * 0.5 + pad) ** 2
        return (
          abs(dx * b.c - dz * b.s) < b.w * 0.5 + pad && abs(dx * b.s + dz * b.c) < b.d * 0.5 + pad
        )
      })
    )
  }
  function nearestDry(x, z, list, r = 7, permitido = Number.isFinite) {
    if (permitido(z) && openAt(x, z, list)) return { x, z }
    for (let j = 0.4; j <= r; j += 0.4)
      for (let k = 0; k < TAU; k += 0.32 / j) {
        const a = x + j * sin(k),
          b = z + j * cos(k)
        if (permitido(b) && openAt(a, b, list)) return { x: a, z: b }
      }
  }

  function rota(user, x, z, toast) {
    const dist = hypot(user.x - x, user.z - z)
    if (dist > 100) return toast('Escolha um ponto mais perto ou use o mapa.')
    const list = obstacles(user.x, user.z, dist + 18, true),
      end = nearestDry(x, z, list, 3)
    if (!end) return toast('Toque num lugar livre ao lado.')
    function straight(p, q) {
      const n = Math.ceil(hypot(p.x - q.x, p.z - q.z) / 0.25)
      for (let j = 1; j <= n; j++)
        if (!openAt(mix(p.x, q.x, j / n), mix(p.z, q.z, j / n), list)) return false
      return true
    }
    const path = [end]
    if (!straight(user, end)) {
      const queue = [],
        seen = new Map(),
        step = 0.55
      function add(i, j, prev, d) {
        const k = i + 1024 * j
        if (seen.has(k) && seen.get(k) <= d) return
        const x = user.x + i * step,
          z = user.z + j * step
        if (prev && !openAt(x, z, list)) return
        const f = d + hypot(end.x - x, end.z - z) * 1.13,
          node = { x, z, i, j, d, f, prev }
        seen.set(k, d)
        let a = 0,
          b = queue.length
        while (a < b) {
          const n = (a + b) >> 1
          if (queue[n].f > f) a = n + 1
          else b = n
        }
        queue.splice(a, 0, node)
      }
      add(0, 0, null, 0)
      let ok = false
      for (let l = 0; l < 4300 && queue.length; l++) {
        let p = queue.pop()
        if (hypot(p.x - end.x, p.z - end.z) < 2 && straight(p, end)) {
          while (p.prev) {
            if (!straight(p.prev, path[0])) path.unshift(p)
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
        ])
          add(p.i + a, p.j + b, p, p.d + step)
      }
      if (!ok) return toast('Não encontrei passagem. Tente um ponto mais perto.')
    }
    return { ...end, path, best: Infinity, stall: 0 }
  }
  let ultima
  // Uma escolha do mapa deve chegar ao distrito pedido ou manter a
  // posição anterior. Apenas a recuperação automática usa outro distrito.
  function destinoLivre(x, z, liberada, alcance = 20) {
    if (![x, z, alcance].every(Number.isFinite) || alcance < 0 || !liberada(z)) return null
    const p = nearestDry(x, z, obstacles(x, z, alcance + 2), alcance, liberada)
    if (!p) return null
    ultima = p
    return p
  }
  function chegada(x, z, liberada) {
    const alternativas = [{ x, z }, ultima, { x: 11, z: 30 }, { x: -4.8, z: 46.4 }]
    for (const alvo of alternativas) {
      if (!alvo || !liberada(alvo.z)) continue
      const p = destinoLivre(alvo.x, alvo.z, liberada)
      if (p) return p
    }
    return null
  }
  return {
    obstacles,
    nearestDry,
    openAt,
    rota,
    chegada,
    destinoLivre,
    inserir: indice.inserir,
    mover,
    atualizarLote,
  }
}
