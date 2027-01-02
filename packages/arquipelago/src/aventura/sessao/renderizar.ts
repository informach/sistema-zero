import type * as T from 'three'
import { solDaIlha } from '../apresentacao/alcance-solar'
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
    const custos = ciclo.painel?.custosCena
    const sombra = visao.renderer.shadowMap.needsUpdate
      ? 'contexto'
      : visao.camDirty
        ? 'cena'
        : visao.hero.visible && visao.ultimaSombra.distanceToSquared(visao.hero.position) > 0.000001
          ? 'avatar'
          : visibilidade.distancia(user) > 1.6
            ? 'deslocamento'
            : (moving || atividade.ride?.tipoParque) &&
                t - visao.lastShadow > ciclo.ajustar.custo.sombra
              ? 'intervalo'
              : ''
    if (sombra) {
      const texel = 52 / visao.sun.shadow.mapSize.x
      const alvo = atividade.ride?.atracao ? visao.hero.position : u
      const sx = Math.round(alvo.x / texel) * texel,
        sz = Math.round(alvo.z / texel) * texel
      const sy = Math.round(alvo.y * 4) / 4
      visao.sun.position.set(sx, sy, sz).add(solDaIlha)
      visao.sun.target.position.set(sx, sy, sz)
      visao.renderer.shadowMap.needsUpdate = true
      visao.ultimaSombra.copy(visao.hero.position)
      visao.lastShadow = t
    }
    const inicio = custos ? performance.now() : 0
    const renovarSombra = visibilidade.atualizar(
      visibleCam,
      {
        recortarSol: true,
        user,
        yaw: mov.yaw,
        mirante: atividade.ride?.type === 'mirante',
        editing: editor.editing,
        editI: editor.editI,
        mission: atividade.mission,
        projetos: lugaresDaIlha.projetos,
        qualidade: ciclo.qualidade,
        camDirty: visao.camDirty,
      },
      custos,
    )
    if (renovarSombra) visao.renderer.shadowMap.needsUpdate = true
    if (custos) custos.quadro.culling = performance.now() - inicio
    visao.camDirty = false
    ciclo.painel?.antes(visao.hero, visibleCam, atividade.ride?.type ?? modoAtual())
    visao.renderer.render(scene, visibleCam)
    ciclo.painel?.fim(sim.intervalo, sombra || (renovarSombra ? 'cena' : ''))
    if (ciclo.snapshot) {
      ciclo.snapshot()
      ciclo.snapshot = null
    }
  }

  return { renderizar }
}
