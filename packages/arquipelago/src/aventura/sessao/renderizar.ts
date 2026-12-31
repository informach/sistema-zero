import type * as T from 'three'
import type { instancias } from '../apresentacao/instancias'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'

import type { criarMovimento } from '../fisica/locomocao'
import type { modoAventura } from '../interacoes'
import type { relogio } from '../simulacao'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual } from './estado-do-jogador'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  lugaresDaIlha: AtracoesDaSessao
  visao: VistaDasIlhas
  editor: ReturnType<typeof criarEditor>
  modoAtual: () => ReturnType<typeof modoAventura>
  mov: ReturnType<typeof criarMovimento>
  scene: T.Scene<T.Object3DEventMap>
  sim: ReturnType<typeof relogio>
  user: C.Jogador
  visibilidade: ReturnType<typeof instancias>
}
export function prepararRenderizacao({
  atividade,
  ciclo,
  lugaresDaIlha,
  visao,
  editor,
  modoAtual,
  mov,
  scene,
  sim,
  user,
  visibilidade,
}: Dependencias) {
  function renderizar(
    t: number,
    moving: boolean,
    visibleCam: T.Camera,
    u: Readonly<import('../simulacao').Pose>,
  ) {
    if (
      visao.camDirty ||
      visibilidade.distancia(user) > 1.6 ||
      ((moving || atividade.ride?.tipoParque) && t - visao.lastShadow > ciclo.ajustar.custo.sombra)
    ) {
      const texel = 52 / visao.sun.shadow.mapSize.x
      const sx = Math.round(u.x / texel) * texel,
        sz = Math.round(u.z / texel) * texel
      const sy = Math.round(u.y * 4) / 4
      visao.sun.position.set(sx + 23, sy + 37, sz + 18)
      visao.sun.target.position.set(sx, sy, sz)
      visao.renderer.shadowMap.needsUpdate = true
      visao.lastShadow = t
    }
    visibilidade.atualizar(visibleCam, {
      user,
      yaw: mov.yaw,
      editing: editor.editing,
      editI: editor.editI,
      mission: atividade.mission,
      projetos: lugaresDaIlha.projetos,
      qualidade: ciclo.qualidade,
      camDirty: visao.camDirty,
    })
    visao.camDirty = false
    ciclo.painel?.antes(visao.hero, visibleCam, atividade.ride?.type ?? modoAtual())
    visao.renderer.render(scene, visibleCam)
    ciclo.painel?.fim(sim.intervalo)
    if (ciclo.snapshot) {
      ciclo.snapshot()
      ciclo.snapshot = null
    }
  }

  return { renderizar }
}
