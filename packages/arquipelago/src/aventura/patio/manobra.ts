import R from '@dimforge/rapier3d-compat'
import type { Peca, Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import { grafo, type partida } from '@sistemazero/arquipelago-contracts/patio/progresso'
import {
  adjacente,
  ativa,
  eixos,
  type Sentido,
  sentidos,
  venceu,
} from '@sistemazero/arquipelago-contracts/patio/regras'
import { camada, grupo } from '../fisica/camadas'
import { CORPO } from '../fisica/corpo'
import type { Ambiente, Movimento } from '../fisica/estado'
import type { MundoDasIlhas } from '../fisica/mundo'
import { passo } from '../simulacao'
import { alto, fundo, largura, piso } from './terreno'

const identidade = { x: 0, y: 0, z: 0, w: 1 }
const oposto = { U: 'D', D: 'U', R: 'L', L: 'R' } as const

export function manobra(
  r: Sala,
  jogo: ReturnType<typeof partida>,
  mundo: MundoDasIlhas,
  avatar: Pick<Ambiente, 'body'>,
  mov: Movimento,
  user: Ambiente['user'],
  blocos: Map<Peca, R.Collider>,
  centro: (r: Sala, c: number) => { x: number; z: number },
  avisar: (s: string) => void,
  sincronizar: (p: number, d: Sentido) => void,
  deslocar?: (col: R.Collider, x: number, z: number) => void,
) {
  const volume = new R.Cuboid(largura / 2, alto / 2 - 0.04, fundo / 2)
  function face() {
    if (!mov.onGround || Math.abs(user.y - piso) > 0.08 || venceu(r, jogo.estado) || transito)
      return null
    for (const [k, col] of blocos) {
      const b = col.translation(),
        x = b.x - user.x,
        z = b.z - user.z
      for (const d of sentidos) {
        const [dx, dz] = eixos[d]
        const distancia = x * dx + z * dz
        if (
          distancia <= 0 ||
          distancia > (dx ? largura : fundo) / 2 + 0.67 ||
          Math.abs(x * dz - z * dx) > 0.48 ||
          Math.sin(user.angle) * dx + Math.cos(user.angle) * dz < 0.76
        )
          continue
        const p = adjacente(r, jogo.estado[k], oposto[d])
        if (p < 0 || !grafo(r).custo({ ...jogo.estado, p })) continue
        const hit = mundo.castRay(
          new R.Ray({ x: user.x, y: piso + 0.35, z: user.z }, { x: dx, y: 0, z: dz }),
          distancia,
          true,
          undefined,
          grupo(camada.corpo),
          avatar.body,
        )
        if (hit?.collider.handle === col.handle) return { p, d, k }
      }
    }
    return null
  }
  function livre(c: R.Collider, x: number, z: number) {
    return !mundo.castShape(
      c.translation(),
      identidade,
      { x, y: 0, z },
      volume,
      0.025,
      1,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      grupo(camada.corpo),
      c,
    )
  }
  function planejar(f: { p: number; d: Sentido }) {
    const a = jogo.planejar(f.p, f.d)
    if (!a) return null
    const col = blocos.get(a.peca)!,
      de = col.translation(),
      ate = centro(r, a.destino)
    if (!livre(col, ate.x - de.x, ate.z - de.z)) return null
    return { f, a, col, ate, repouso: 0, parado: false }
  }
  let transito: ReturnType<typeof planejar> = null
  function mover() {
    if (!transito) return
    const { col, ate, a } = transito
    const pos = col.translation(),
      x = ate.x - pos.x,
      z = ate.z - pos.z
    const distancia = Math.hypot(x, z)
    if (distancia > 0.00001) {
      const t = Math.min(1, (passo * 1.6) / distancia)
      const nx = pos.x + x * t,
        nz = pos.z + z * t
      // Os grupos de colisão da consulta do cenário não incluem o próprio avatar.
      const lateral = Math.max(0, Math.abs(user.x - nx) - largura / 2),
        frontal = Math.max(0, Math.abs(user.z - nz) - fundo / 2)
      if (
        (user.y < piso + alto + 0.06 && Math.hypot(lateral, frontal) < CORPO.raio + 0.01) ||
        !livre(col, x * t, z * t)
      ) {
        if (!transito.parado) avisar('Dê um passo para trás.')
        transito.parado = true
        return
      }
      transito.parado = false
      col.setTranslation({ x: nx, y: pos.y, z: nz })
      deslocar?.(col, nx, nz)
      mundo.sincronizar()
      return
    }
    if (++transito.repouso < 6) return
    const antes = jogo.estado
    if (blocos.get(a.peca) !== col || !a.confirmar()) throw Error('Manobra incompatível')
    const { p, d } = transito.f
    transito = null
    sincronizar(p, d)
    if (venceu(r, jogo.estado)) avisar('Você conseguiu! Atravesse a saída.')
    else if (r.travas.some((t) => !ativa(t, antes) && ativa(t, jogo.estado)))
      avisar('O portão abriu!')
  }

  return {
    face,
    mover,
    iniciar() {
      if (transito) return
      const f = face()
      if (f) {
        transito = planejar(f)
        if (!transito) avisar('O bloco ficaria preso. Tente outro lado.')
      } else avisar('Chegue perto e olhe para a face do bloco.')
    },
    cancelar() {
      transito = null
    },
    get movendo() {
      return transito?.col
    },
  }
}
