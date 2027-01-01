import R from '@dimforge/rapier3d-compat'
import type * as T from 'three'
import type { Construcao } from '../construcao/casa'
import { acessoMovel } from '../contato'
import type * as C from '../contratos'
import { moveis } from '../cuidados'
import type { montarTela } from '../interface/tela'
import type { ColisaoDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, RotinaDoJogador } from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

export function resolverToque({
  tocarEstacao,
  atividade,
  colisao,
  rotina,
  $,
  band,
  buildings,
  caster,
  g,
  island,
  livre,
  pertoDaCasa,
  ray,
  sidePuzzle,
  toast,
  user,
  missionAction,
  pointWalk,
  usarMovel,
}: {
  tocarEstacao: () => boolean
  atividade: AtividadeAtual
  colisao: ColisaoDasIlhas
  rotina: RotinaDoJogador
  $: ReturnType<typeof montarTela>['$']
  band: 0 | 2 | 1
  buildings: Construcao[]
  caster: T.Raycaster
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  livre: () => boolean
  pertoDaCasa: () => boolean
  ray: (e: PointerEvent, c?: T.Camera) => void
  sidePuzzle: () => boolean
  toast: (t: string) => void
  user: C.Jogador
  missionAction: (id: string, v?: string) => void
  pointWalk: () => void
  usarMovel: (indice: number) => void
}) {
  return function tocar(e: PointerEvent) {
    if (atividade.mission) {
      if (!band && !atividade.running)
        missionAction(
          'go',
          e.clientX < (sidePuzzle() ? $('#dial').offsetLeft : innerWidth) / 2 ? 'l' : 'r',
        )
      return
    }
    if (rotina.uso) return
    ray(e)
    if (tocarEstacao()) return
    if (livre() && pertoDaCasa()) {
      const casa = buildings[island()]!
      casa.group.updateMatrixWorld(true)
      const toque = caster
        .intersectObject(casa.group, true)
        .find((h) => h.object.visible && (casa.upper.visible || h.object.parent !== casa.upper))
      const j: unknown = toque?.object.userData.decorIndex
      const movel = typeof j === 'number' ? g.houses[island()].decor[j] : undefined
      if (toque && typeof j === 'number' && movel && moveis[movel[0]]) {
        if (!acessoMovel(R, colisao.world, colisao.body, user, toque.point))
          return toast('Chegue mais perto do móvel pelo lado livre.')
        return usarMovel(j)
      }
    }
    pointWalk()
  }
}
