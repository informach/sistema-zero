import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { criarCanoa } from '../canoa'
import { montarSinais } from '../cenariosSinais'
import { consolidate } from '../construcao/casa'
import { camada, grupo as grupos } from '../contato'
import type * as C from '../contratos'
import { gems } from '../ilhas/geografia'
import type { objetosDaIlha } from '../ilhas/objetos'
import { type abrirLivro, ponteAberta } from '../jornada'
import * as A from '../motor'
import { montarRecantos } from '../recantos'
import { pincel2D } from '../recursos/canvas'
import { pomar } from '../regras/entorno'
import type { abrirSinais } from '../sinais'
import { montarAgua, prepararFundos } from '../superficie'
import type {
  AtracoesDaSessao,
  ColisaoDasIlhas,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import { cos, sin } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  registrarRecurso: import('../recursos/escopo').Escopo['registrar']

  atividade: AtividadeAtual
  colisao: ColisaoDasIlhas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  band: 0 | 2 | 1
  boxGeo: ReturnType<typeof objetosDaIlha>['boxGeo']
  bridge: ReturnType<typeof A.conexaoDaIlha>
  brilho: (a: number, b: number) => number
  bz: number
  common: ReturnType<typeof objetosDaIlha>['common']
  cube: ReturnType<typeof objetosDaIlha>['cube']
  ez: number
  faixa: C.Faixa
  g: ReturnType<typeof restaurarProgresso>
  ico: (id: string) => string
  land: C.Terreno
  livro: ReturnType<typeof abrirLivro>
  mesh: ReturnType<typeof objetosDaIlha>['mesh']
  paint: ReturnType<typeof objetosDaIlha>['paint']
  scene: T.Scene<T.Object3DEventMap>
  shape: ReturnType<typeof objetosDaIlha>['shape']
  sinais: ReturnType<typeof abrirSinais>
  solid: C.Solido
}
export function prepararTrilha({
  registrarRecurso,
  atividade,
  colisao,
  indicadores,
  lugaresDaIlha,
  trilha,
  visao,
  band,
  boxGeo,
  bridge,
  brilho,
  bz,
  common,
  cube,
  ez,
  faixa,
  g,
  ico,
  land,
  livro,
  mesh,
  paint,
  scene,
  shape,
  sinais,
  solid,
}: Dependencias) {
  const macas: T.Mesh[] = []
  function atualizarPomar() {
    macas.forEach((o, j) => {
      o.visible = !!indicadores.challenge && j === g.fruit
    })
    visao.camDirty = true
  }
  function* initExtra() {
    lugaresDaIlha.cenario = montarSinais({ scene, land, solid, shape, mesh, cube, paint, sinais })
    yield 'sinais'
    lugaresDaIlha.recantos = montarRecantos({ scene, land, solid, shape, cube, mesh, paint, livro })
    for (const { x, z } of pomar) {
      macas.push(shape('berry', x, land(x, z) + 0.9, z, 1.12))
    }
    atualizarPomar()
    scene.add(trilha.trail)
    yield 'recantos'
    const geometrias = yield* prepararFundos(land)
    visao.aguas = montarAgua({
      geometrias,
      scene,
      land,
      mesh,
      shape,
      cube,
      solid,
      atualizar: () => {
        visao.camDirty = true
      },
    })
    registrarRecurso(() => visao.aguas.soltar())
    visao.aguas.conectarParque(lugaresDaIlha.parque)
    lugaresDaIlha.canoa = criarCanoa({ scene, shape, land, enquadrar: visao.aguas.enquadrar })
    const pts = []
    for (let j = 0; j < 900; j++)
      pts.push(-102 + brilho(-96, 96), land(-102, -636) + brilho(6, 86), -636 - brilho(16, 92))
    const starGeo = new T.BufferGeometry()
    starGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    visao.stars = new T.Points(
      starGeo,
      new T.PointsMaterial({ color: 0xfff2a6, size: 0.29, fog: false }),
    )
    scene.add(visao.stars)

    yield 'agua'
    for (const p of A.modulosDaPonte(bridge)) {
      const o = new T.Group()
      o.position.set(p.x, p.y, p.z)
      o.rotation.x = -p.inclinacao
      scene.add(o)
      trilha.spans.push(o)
      for (let j = 0; j < 9; j++)
        cube(
          o,
          0,
          -0.12,
          ((j - 4) * p.comprimento) / 9,
          5,
          0.4,
          p.comprimento / 9 - 0.012,
          j % 2 ? '#d98947' : '#eba764',
        )
      for (const k of [-2.4, 2.4]) {
        cube(o, k, 0.64, 0, 0.24, 1.68, 0.24, '#743a1c')
        cube(o, k, 1.37, 0, 0.35, 0.15, 0.35, '#ffe8a2')
        for (const y of [0.5, 1.1]) cube(o, k, y, 0, 0.1, 0.13, p.comprimento + 0.03, '#ffe3a1')
      }
      consolidate(o, boxGeo, mesh, common)
      yield 'ponte'
    }
    trilha.beam = mesh(
      new T.SphereGeometry(1.56, 16, 12),
      new T.MeshBasicMaterial({ color: 0xfff487 }),
      10,
      land(10, -23) + 19.7,
      -23,
    )
    for (const [x, z] of gems) {
      const y = land(x, z)
      const o = shape('box', x, y, z, 1.13, 0.35),
        j = mesh(
          new T.OctahedronGeometry(0.43),
          new T.MeshBasicMaterial({ color: 0xffcf00 }),
          x,
          y + 2,
          z,
        )
      trilha.tokens.push({ x, z, o, j })
    }
    syncExtra()
    yield 'consultas'
  }
  function syncExtra() {
    const opened = ponteAberta(g)
    trilha.tokens.forEach(({ o, j }, i) => {
      o.visible = j.visible = !g.found.includes(i)
    })
    trilha.beam.visible = opened
    for (const o of trilha.spans) o.visible = opened
    for (const a of colisao.bridgeSolids) colisao.world.removeCollider(a, true)
    colisao.bridgeSolids = []
    if (opened) {
      const desnivel = bridge.destino.y - bridge.origem.y
      const a = R.ColliderDesc.cuboid(
          bridge.largura / 2,
          0.26,
          Math.hypot(bridge.comprimento, desnivel) / 2 + 0.23,
        ).setTranslation(0, (bridge.origem.y + bridge.destino.y) / 2 + 0.08 - 0.26, (bz + ez) / 2),
        ang = Math.atan2(desnivel, bridge.comprimento)
      a.setRotation({ x: sin(ang / 2), y: 0, z: 0, w: cos(ang / 2) })
      colisao.bridgeSolids.push(
        colisao.world.createCollider(a.setCollisionGroups(grupos(camada.mundo))),
      )
    }
    colisao.world.sincronizar()
    visao.camDirty = true
  }
  function setRock() {
    for (const o of [trilha.trunk, trilha.alternate]) {
      if (!o?.collider) throw Error('Faltou o colisor da trilha da Capi')
      const desvio = !atividade.mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather
      const active = o === trilha.trunk ? !desvio : desvio
      if (o.collider.isEnabled() !== active) {
        o.collider.setEnabled(active)
        colisao.world.sincronizar()
      }
      o.visible = active
    }
  }
  function puzzleSigns() {
    for (const o of [...trilha.trail.children]) {
      trilha.trail.remove(o)
      if (!(o instanceof T.Sprite)) continue
      o.material.map?.dispose()
      o.material.dispose()
    }
    setRock()
    if (!atividade.mission && g.phase < 4 && !ponteAberta(g)) return
    const direcoes = !atividade.mission && livro.rotaFinal ? livro.rotaFinal : g.dirs
    const k = (!atividade.mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather)
      ? 1
      : -1
    function label(x: number, z: number, text: string, color = '#fff5bf', symbol = '') {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 160
      const q = pincel2D(c)
      q.fillStyle = '#79401c'
      q.beginPath()
      q.roundRect(0, 0, 256, 160, 24)
      q.fill()
      q.fillStyle = color
      q.beginPath()
      q.roundRect(10, 10, 236, 136, 19)
      q.fill()
      q.fillStyle = '#092357'
      q.textAlign = 'center'
      q.font = '900 113px sans-serif'
      q.fillText(text, symbol ? 169 : 128, 113)
      if (text === '←' || text === '→') {
        q.strokeStyle = '#092357'
        q.lineWidth = 5
        q.strokeText(text, symbol ? 169 : 128, 113)
      }
      const t = new T.CanvasTexture(c)
      t.colorSpace = T.SRGBColorSpace
      if (symbol) {
        const im = new Image()
        im.onload = () => {
          q.drawImage(im, 24, 44, 70, 70)
          t.needsUpdate = true
        }
        im.src =
          'data:image/svg+xml,' +
          encodeURIComponent(
            ico(symbol).replace(
              '<svg',
              '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" fill="none" stroke="#175bfa" stroke-width="2.5"',
            ),
          )
      }
      const o = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false }))
      o.position.set(x, land(x, z - 700) + 2, z - 700)
      if (atividade.mission) {
        o.scale.set(5, 3.125, 1)
        o.renderOrder = 100
      } else {
        o.scale.set(1.54, 0.96, 1)
        o.material.depthTest = true
        o.position.y -= 0.35
      }
      trilha.trail.add(o)
    }
    if (!g.weather || g.signal) label(10 - k * 7, 11, '×', '#ffdf91')
    if (!band && atividade.mission) {
      if (faixa === 'explorador' && g.dirs[0]) {
        label(10, 20, '←')
        label(-1, 5, '←')
        label(6, 5, '→')
      } else {
        label(4, 20, '←')
        label(16, 20, '→')
      }
    } else if (g.mode || g.phase >= 4 || ponteAberta(g)) {
      for (let j = 0; j < 2; j++)
        label(
          j ? 10 + (direcoes[0] || k) * 7 : 10,
          j ? 5 : 20,
          direcoes[j] === 1 ? '→' : direcoes[j] ? '←' : String(j + 1),
          '#fffcdd',
          band === 1 ? ['leaf', 'star', 'paw-print'][g.mark] : '',
        )
    }
    visao.camDirty = true
  }

  return { atualizarPomar, initExtra, syncExtra, setRock, puzzleSigns }
}
