import R from '@dimforge/rapier3d-compat'
import type { Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import { grafo, partida } from '@sistemazero/arquipelago-contracts/patio/progresso'
import {
  adjacente,
  ativa,
  eixos,
  inicio,
  type Sentido,
  sentidos,
  venceu,
} from '@sistemazero/arquipelago-contracts/patio/regras'
import { apoioMovel } from '../../src/aventura/fisica/apoio'
import { camada, grupo } from '../../src/aventura/fisica/camadas'
import { CORPO } from '../../src/aventura/fisica/corpo'
import type { Ambiente } from '../../src/aventura/fisica/estado'
import { criarMovimento, locomover } from '../../src/aventura/fisica/locomocao'
import { passo } from '../../src/aventura/simulacao'
import { alto, centro, fundo, largura, piso, recinto, unidade } from './recinto'

const identidade = { x: 0, y: 0, z: 0, w: 1 }
const oposto = { U: 'D', D: 'U', R: 'L', L: 'R' } as const
export function controlador(r: Sala, avisar: (t: string) => void, estado = inicio(r)) {
  const jogo = partida(r, estado)
  const sala = recinto(r, estado),
    { mundo, avatar, blocos } = sala
  const mov = criarMovimento()
  const user = { ...centro(r, estado.p), y: piso, vy: 0, angle: Math.PI }
  mov.yaw = 0
  const ambiente: Ambiente = {
    ...avatar,
    user,
    io: {},
    joy: [0, 0],
    controle: { x: 0, z: 0, giro: 0 },
    toast: avisar,
    correr: () => false,
    naTorre: false,
    parque: { piso },
    apoio: apoioMovel(),
    aberta: false,
    bz: 0,
    ez: 0,
    permitido: () => true,
    time: 0,
    visitandoObra: false,
    lotX: 0,
    lotZ: () => 0,
    editI: 0,
    terrain: () => piso,
    opts: { reduce: false },
    onDeck: () => false,
  }
  const volume = new R.Cuboid(largura / 2, alto / 2 - 0.04, fundo / 2)
  function sincronizar() {
    for (const [k, col] of blocos)
      col.setTranslation({ ...centro(r, jogo.estado[k]), y: piso + alto / 2 })
    sala.grades.forEach((g, i) => {
      g.col.setEnabled(!ativa(r.travas[i]!, jogo.estado))
    })
    sala.saida.col.setEnabled(!venceu(r, jogo.estado))
    avatar.body.setTranslation({ ...user, y: user.y + CORPO.doCentroAoPe })
    mundo.sincronizar()
  }
  sincronizar()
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
    return { a, col, ate, repouso: 0, parado: false }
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
      mundo.sincronizar()
      return
    }
    if (++transito.repouso < 6) return
    const antes = jogo.estado
    if (blocos.get(a.peca) !== col || !a.confirmar()) throw Error('Manobra incompatível')
    transito = null
    sincronizar()
    if (venceu(r, jogo.estado)) avisar('Você conseguiu! Atravesse a saída.')
    else if (r.travas.some((t) => !ativa(t, antes) && ativa(t, jogo.estado)))
      avisar('O portão abriu!')
  }
  function simular(empurrar = false) {
    ambiente.time += passo
    locomover(mov, passo, ambiente)
    if (empurrar && !transito) {
      const f = face()
      if (f) {
        transito = planejar(f)
        if (!transito) avisar('O bloco ficaria preso. Tente outro lado.')
      } else avisar('Chegue perto e olhe para a face do bloco.')
    }
    mover()
  }
  function projetar() {
    const x = Math.round(user.x / unidade),
      z = Math.round(user.z / unidade)
    return x >= 0 && x < r.w && z >= 0 && z < r.h ? z * r.w + x : -1
  }
  function desfazer() {
    if (!transito && !jogo.desfazer()) return false
    transito = null
    // Manter a pose física, exceto se uma peça ocupar os pés ou o setor for fechado.
    const apoio = projetar()
    const seguro =
      grafo(r).custo({ ...jogo.estado, p: apoio }) &&
      [...blocos.keys()].every((k) => {
        const { x, z } = centro(r, jogo.estado[k])
        return (
          Math.abs(x - user.x) > largura / 2 + CORPO.raio ||
          Math.abs(z - user.z) > fundo / 2 + CORPO.raio
        )
      })
    if (!seguro) {
      Object.assign(user, centro(r, jogo.estado.p), { y: piso, vy: 0 })
      Object.assign(mov, criarMovimento(), { yaw: mov.yaw })
      ambiente.apoio.reset()
      avisar('Voltamos ao último apoio livre.')
    }
    sincronizar()
    return true
  }
  return {
    r,
    sala,
    mov,
    user,
    ambiente,
    simular,
    desfazer,
    face,
    projetar,
    get movendo() {
      return transito?.col
    },
    get estado() {
      return jogo.estado
    },
    get ocupado() {
      return !!transito
    },
  }
}
export type Controlador = ReturnType<typeof controlador>
