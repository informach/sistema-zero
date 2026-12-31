import * as T from 'three'
import { dentroDaBoia, LAGO, MAR, NIVEL_PARQUE, nivel, rio, sobrePassarela } from '../aguas'
import type * as C from '../contratos'

import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { navegacao } from '../fisica/navegacao'
import { destino } from '../ilhas/geografia'
import type { objetosDaIlha } from '../ilhas/objetos'
import { ponteAberta } from '../jornada'
import * as A from '../motor'
import { noParque } from '../parque/exploracao'
import type { abrirSinais } from '../sinais'
import type { AtracoesDaSessao, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import { abs, clamp, hypot, max, PI } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  visao: VistaDasIlhas
  bridge: ReturnType<typeof A.conexaoDaIlha>
  bz: number
  cam: T.PerspectiveCamera
  caster: T.Raycaster
  dry: (x: number, z: number) => boolean
  entradas: ReturnType<typeof teclado>
  ez: number
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  land: C.Terreno
  mesh: ReturnType<typeof objetosDaIlha>['mesh']
  mov: ReturnType<typeof criarMovimento>
  navegante: ReturnType<typeof navegacao>
  offset: (i: number) => number
  onDeck: (x: number, z: number) => boolean
  save: () => boolean
  sinais: ReturnType<typeof abrirSinais>
  terrain: C.Terreno
  toast: (t: string) => void
  user: C.Jogador
  atualizarPomar: () => void
  proximity: (force?: boolean) => void
  renderHUD: () => void
  sincronizar: () => void
}
export function prepararCaminhos({
  atividade,
  indicadores,
  lugaresDaIlha,
  visao,
  bridge,
  bz,
  cam,
  caster,
  dry,
  entradas,
  ez,
  g,
  island,
  land,
  mesh,
  mov,
  navegante,
  offset,
  onDeck,
  save,
  sinais,
  terrain,
  toast,
  user,
  atualizarPomar,
  proximity,
  renderHUD,
  sincronizar,
}: Dependencias) {
  function permitido(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61) return onDeck(x, z) && user.y > 1
    return dentroDaBoia(x, z, island()) || onDeck(x, z)
  }
  function irDireto(x: number, z: number) {
    mov.goal = { path: [{ x, z }], best: Infinity, stall: 0 }
    marcarDestino(x, z)
    visao.camDirty = true
  }

  function safeLanding() {
    const remota = !ponteAberta(g) && island()
    const p = navegante.chegada(
      remota ? 11 : user.x,
      remota ? 30 : user.z,
      (z) => ponteAberta(g) || !island(z),
    )
    if (!p) {
      toast('Procure um ponto livre no mapa.')
      return
    }
    if (p.x !== user.x || p.z !== user.z) place(p.x, p.z, remota ? 0.18 : mov.yaw)
  }
  function pointWalk() {
    if (atividade.naTorre) {
      const ponto = caster.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), -lugaresDaIlha.parque.piso - 9.06),
        new T.Vector3(),
      )
      if (ponto)
        mov.goal = {
          path: [{ x: clamp(ponto.x, 100.6, 123.4), z: clamp(ponto.z, -109.88, -106.12) }],
          best: Infinity,
          stall: 0,
        }
      return
    }
    let a = caster.intersectObjects(visao.ground, false).find((r) => r.point.y > 0.1)?.point
    if (noParque(user.x, user.z)) {
      const p = lugaresDaIlha.parque.apontar(caster)
      if (
        p &&
        noParque(p.x, p.z) &&
        hypot(p.x - user.x, p.z - user.z) < 14 &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position))
      )
        return irDireto(p.x, p.z)
      if (a && noParque(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 10 && dry(a.x, a.z))
        return irDireto(a.x, a.z)
    }
    if (ponteAberta(g)) {
      const slope = (bridge.origem.y - bridge.destino.y) / (bz - ez)
      const q = caster.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, -slope), slope * bz - bridge.origem.y - 0.09),
        new T.Vector3(),
      )
      if (q && onDeck(q.x, q.z) && (!a || q.distanceTo(cam.position) < a.distanceTo(cam.position)))
        a = q
    }
    if (user.y > 3.5) {
      const p = caster.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), -rio.altura),
        new T.Vector3(),
      )
      if (
        p &&
        sobrePassarela(p.x, p.z) &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position))
      )
        return routeTo(p.x, p.z)
    }
    for (const altura of [NIVEL_PARQUE, LAGO, MAR]) {
      const p = caster.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), -altura),
        new T.Vector3(),
      )
      if (
        p &&
        nivel(p.x, p.z) === altura &&
        land(p.x, p.z) < altura &&
        permitido(p.x, p.z) &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position)) &&
        hypot(p.x - user.x, p.z - user.z) < 65
      )
        return irDireto(p.x, p.z)
    }
    if (mov.molhado && a && permitido(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 65)
      return irDireto(a.x, a.z)
    if (!a || !dry(a.x, a.z)) {
      mov.goal = null
      visao.camDirty = true
      return toast('Toque perto de você para andar ou nadar.')
    }
    routeTo(a.x, a.z)
  }
  function routeTo(x: number, z: number) {
    mov.goal = null
    visao.camDirty = true
    mov.goal = navegante.rota(user, x, z, toast) ?? null
    if (mov.goal?.x !== undefined && mov.goal.z !== undefined) marcarDestino(mov.goal.x, mov.goal.z)
  }
  function marcarDestino(x: number, z: number) {
    if (!visao.beacon) {
      visao.beacon = mesh(
        new T.RingGeometry(0.38, 0.59, 40),
        new T.MeshBasicMaterial({ color: 0xffdc32, side: T.DoubleSide }),
        0,
        0,
        0,
      )
      visao.beacon.rotation.x = -PI / 2
      visao.beacon.castShadow = false
    }
    visao.beacon.position.set(
      x,
      (user.y > 3.5 && sobrePassarela(x, z) ? rio.altura : max(nivel(x, z), terrain(x, z))) + 0.18,
      z,
    )
  }
  function place(x: number, z: number, view = 0) {
    mov.naEscada = false
    mov.margemSegura = null
    mov.entradaGuiada = null
    mov.molhado = mov.nadando = false
    mov.trocaAgua = -1
    mov.mudouAgua = true
    mov.salto = null
    mov.onGround = true
    atividade.naTorre = false
    mov.jump = A.criarPulo()
    sincronizar()
    user.x = x
    user.z = z
    user.y = terrain(x, z) + 0.12
    user.vy = 0
    mov.goal = null
    mov.velocity = { x: 0, z: 0 }
    user.angle = view + 0.22
    mov.yaw = view
    visao.zoom = 10.2
    visao.pitch = 0.23
    visao.camDirty = true
    entradas.limpar()
    mov.onGround = true
    mov.tapJump = false
  }
  function chegar(x: number, z: number, alcance = 20) {
    const i = island(z)
    const p = navegante.destinoLivre(
      x,
      z,
      (b) => island(b) === i && (!i || ponteAberta(g)),
      alcance,
    )
    if (!p) toast('Procure um ponto livre no mapa.')
    return p
  }
  function visit(i: number, j: number) {
    if (i && !ponteAberta(g)) return toast('Ajude a Capi e acenda o Farol para abrir a ponte.')
    if (atividade.ride || atividade.running) return
    const vista = destino(i, j, offset(i), cam.aspect, !!sinais.bandeira)
    if (!vista) return
    const p = chegar(vista.x, vista.z)
    if (!p) return
    atividade.mission = false
    indicadores.quiet = g.free = g.phase === 3
    indicadores.feedback = ''
    place(p.x, p.z, vista.rumo)
    if (p.x === vista.x && p.z === vista.z) {
      visao.zoom = vista.zoom
      visao.pitch = vista.inclinacao
      user.angle = vista.olhar
    }
    if (i && g.phase === 5) g.phase = 6
    if (!indicadores.challenge) atualizarPomar()
    proximity(true)
    g.pos = [user.x, user.z, mov.yaw]
    save()
    renderHUD()
    return true
  }

  return { permitido, irDireto, safeLanding, pointWalk, routeTo, place, chegar, visit }
}
