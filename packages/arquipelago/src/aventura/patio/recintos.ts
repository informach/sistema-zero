import type R from '@dimforge/rapier3d-compat'
import { type Peca, patio, pecas, type Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import type { Progresso } from '@sistemazero/arquipelago-contracts/patio/progresso'
import { ativa, type Estado, inicio } from '@sistemazero/arquipelago-contracts/patio/regras'
import { camada, grupo } from '../fisica/camadas'
import { RECUO_OBSTACULO } from '../fisica/corpo'
import * as altoDoPatio from './mirante'
import { alto, fundo, largura, piso, trilha } from './terreno'
import type { Colisao, Espaco } from './tipos'

const [X, Z] = patio.origemGlobalXZMetros
export const u = patio.unidadeMetros,
  altura = patio.alturaUtilMinimaMurosM
const global = (a: number, b: number) => ({ x: X + a * u, z: Z + b * u })
export const centro = (r: Sala, c: number) =>
  global(r.x + (c % r.w) + 0.5, r.y + Math.floor(c / r.w) + 0.5)
export function casa(r: Sala, { x, z }: { x: number; z: number }) {
  const a = Math.floor((x - X) / u) - r.x,
    b = Math.floor((z - Z) / u) - r.y
  return a >= 0 && a < r.w && b >= 0 && b < r.h ? a + b * r.w : -1
}
export function recintos(
  { solid, navegante }: Espaco,
  { world, solids }: Pick<Colisao, 'world' | 'solids'>,
) {
  const limites = new Set<string>()
  function fixo(
    { x, z }: { x: number; z: number },
    w: number,
    d: number,
    h: number = altura,
    y = piso,
  ) {
    const col = solid(x, z, w, d, 0, false, y + RECUO_OBSTACULO, h)
    // A câmera atravessa apenas os trechos com recorte visual do Pátio.
    col.setCollisionGroups(grupo(camada.mundo, camada.corpo | camada.veiculo | camada.animal))
    return { x, z, w, d, h, y, col }
  }
  for (const [x, z] of trilha.slice(1, -1))
    for (const lado of [-1, 1])
      solid(x + lado * 2.1, z, 0.72, 0.72, 0, false, undefined, 1.3 + RECUO_OBSTACULO)
  const entrada = global(patio.entrada[0], patio.entrada[1])
  for (const lado of [-1, 1]) fixo({ ...entrada, x: entrada.x + lado * 2.27 }, 1.34, 2.1, 3.6)
  fixo(entrada, 5.8, 1.9, 1.4, piso + 3.6)
  const mirante = altoDoPatio.construir(solid)
  const salas = patio.salas.map((r) => {
    const muros: ReturnType<typeof fixo>[] = []
    function barreira(p: { x: number; z: number }, vertical: boolean) {
      return fixo(p, vertical ? 0.32 : u, vertical ? u : 0.32)
    }
    function parede(a: number, b: number, vertical: boolean) {
      const x = r.x + a,
        z = r.y + b,
        k = x + ',' + z
      if (limites.has(k) || [r.portas.entrada, r.portas.saida].some(([i, j]) => i === x && j === z))
        return
      limites.add(k)
      muros.push(barreira(global(x, z), vertical))
    }
    for (let i = 0; i < r.w; i++) for (const j of [0, r.h]) parede(i + 0.5, j, false)
    for (let j = 0; j < r.h; j++) for (const i of [0, r.w]) parede(i, j + 0.5, true)
    for (const i of r.muros) muros.push(fixo(centro(r, i), u, u))
    const [a, b, v] = r.portas.saida,
      saida = barreira(global(a, b), !!v)
    const grades = r.travas.map((t) => barreira(centro(r, t.grade), t.vertical))
    const blocos = new Map<Peca, R.Collider>()
    const volumes = new Map<R.Collider, (typeof solids)[number]>()
    for (const k of pecas)
      if (r.caixas[k] >= 0) {
        const { col } = fixo(centro(r, r.caixas[k]), largura, fundo, alto)
        blocos.set(k, col)
        volumes.set(col, solids.at(-1)!)
      }
    function mover(col: R.Collider, x: number, z: number) {
      navegante.mover(volumes.get(col)!, x, z)
    }
    function restaurar(p: Progresso) {
      const concluida = p.concluidos >= r.nivel
      const e: Estado = p.tentativa?.nivel === r.nivel ? p.tentativa.estado : inicio(r)
      saida.col.setEnabled(!concluida)
      grades.forEach((g, i) => {
        g.col.setEnabled(!concluida && !ativa(r.travas[i]!, e))
      })
      for (const [k, col] of blocos) {
        col.setEnabled(!concluida)
        const { x, z } = centro(r, e[k])
        col.setTranslation({ x, z, y: piso + alto / 2 })
        mover(col, x, z)
      }
    }
    return { r, muros, saida, grades, blocos, mover, restaurar }
  })
  return {
    salas,
    entrada,
    mirante,
    versao: 0,
    movendo: false,
    fechar() {
      this.versao++
      salas.at(-1)!.saida.col.setEnabled(true)
      mirante.trancar(true)
      fixo(entrada, u, 0.32)
      world.sincronizar()
    },
    restaurar(p: Progresso, treino?: Progresso) {
      this.versao++
      mirante.raios = p.concluidos
      mirante.trancar(p.concluidos !== 9)
      for (const s of salas) {
        if (treino && s.r.nivel === treino.concluidos + 1) {
          s.restaurar(treino)
          s.saida.col.setEnabled(false)
        } else s.restaurar(p)
      }
      world.sincronizar()
    },
  }
}
export type Recintos = ReturnType<typeof recintos>
