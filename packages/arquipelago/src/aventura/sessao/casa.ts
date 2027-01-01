import type * as T from 'three'
import type { Construcao } from '../construcao/casa'
import { montarCasa } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'

import type { navegacao } from '../fisica/navegacao'
import type { objetosDaIlha } from '../ilhas/objetos'
import type { carregarAcervo } from '../recursos/acervo'
import type { ColisaoDasIlhas, VistaDasIlhas } from './estado-da-cena'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  colisao: ColisaoDasIlhas
  visao: VistaDasIlhas
  boxGeo: ReturnType<typeof objetosDaIlha>['boxGeo']
  buildings: Construcao[]
  common: ReturnType<typeof objetosDaIlha>['common']
  cube: ReturnType<typeof objetosDaIlha>['cube']
  editor: ReturnType<typeof criarEditor>
  files: Parameters<typeof carregarAcervo>[0]
  g: ReturnType<typeof restaurarProgresso>
  land: C.Terreno
  lotX: number
  lotZ: (i: number) => number
  lots: import('../construcao/casa').Lote[]
  mesh: ReturnType<typeof objetosDaIlha>['mesh']
  navegante: ReturnType<typeof navegacao>
  scene: T.Scene<T.Object3DEventMap>
  shape: ReturnType<typeof objetosDaIlha>['shape']
  solid: C.Solido
}
export function prepararCasa({
  colisao,
  visao,
  boxGeo,
  buildings,
  common,
  cube,
  editor,
  files,
  g,
  land,
  lotX,
  lotZ,
  lots,
  mesh,
  navegante,
  scene,
  shape,
  solid,
}: Dependencias) {
  function buildHouse(i: number, design = g.houses[i]!) {
    colisao.homeSolids = []
    montarCasa(i, design, {
      boxGeo,
      mesh,
      common,
      buildings,
      scene,
      world: colisao.world,
      lotX,
      lotZ,
      land,
      lots,
      editing: editor.editing,
      solid,
      cube,
      shape,
      files,
      ordenarCulturas: editor.ordenarCulturas,
      homeSolids: colisao.homeSolids,
    })
    navegante.atualizarLote(i, colisao.homeSolids)
    visao.camDirty = true
  }

  return { buildHouse }
}
