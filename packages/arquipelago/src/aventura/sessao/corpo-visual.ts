import type * as T from 'three'
import { LAGUINHO, rio, sobrePassarela } from '../aguas'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'

import { escadaFrontal } from '../escorregador'
import type { poseVisual } from '../simulacao'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, Descobertas, RotinaDoJogador } from './estado-do-jogador'
import { abs, min, smooth } from './matematica'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  descobertas: Descobertas
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  cam: T.PerspectiveCamera
  editor: ReturnType<typeof criarEditor>
  mov: ReturnType<typeof import('../fisica/locomocao').criarMovimento>
  pose: ReturnType<typeof poseVisual>
  stepAnim: (o: T.Object3D, moving: boolean) => void
  terrain: C.Terreno
  user: C.Jogador
}
export function prepararCorpoVisual({
  atividade,
  ciclo,
  descobertas,
  lugaresDaIlha,
  rotina,
  visao,
  cam,
  editor,
  mov,
  pose,
  stepAnim,
  terrain,
  user,
}: Dependencias) {
  // A saída guiada redefine o movimento antes do fim da mistura de poses.
  let fimDaSaida = -1
  function apresentarCorpo(avatar: NonNullable<VistaDasIlhas['personalizado']>) {
    if (mov.molhado || mov.nadando) fimDaSaida = ciclo.time + 0.6
    const u =
      atividade.ride ||
      editor.editing ||
      atividade.mission ||
      rotina.uso ||
      lugaresDaIlha.projetos.ocupado
        ? user
        : pose.ler(user, ciclo.alpha)
    visao.hero.visible = !editor.editing
    visao.hero.position.set(u.x, u.y, u.z)
    visao.hero.rotation.set(0, u.angle, 0, 'YXZ')
    if (!atividade.ride && !atividade.naTorre && u.x > 97 && u.x < 127 && u.z < -89 && u.z > -115) {
      visao.hero.position.y +=
        smooth(min(u.x - 97, 127 - u.x, -89 - u.z, u.z + 115) * 3) *
        (0.09 + 0.07 * smooth((2.55 - abs(u.x - 112)) * 3))
    }
    if (
      atividade.ride?.type !== 'cross' &&
      atividade.ride?.type !== 'pulo' &&
      atividade.ride?.type !== 'toboga'
    )
      stepAnim(
        visao.hero,
        !atividade.ride && !rotina.uso && !editor.editing && !atividade.mission && ciclo.deslocando,
      )
    // Corrige a altura dos ombros sem deslocar a cápsula que colide com o leito.
    if (!atividade.ride && !editor.editing && !atividade.mission) {
      if (mov.naEscada)
        avatar.subirDegraus(
          ((u.y - LAGUINHO.piso) * escadaFrontal.degraus) / escadaFrontal.altura,
          1,
          0.27,
        )
      else {
        if (mov.molhado) visao.hero.position.y += avatar.flutuacao()
        // A saída ainda mistura o clipe submerso com a passada em terra.
        // Apoiar as solas no leito também durante a mistura, sem mover a física.
        if (!mov.nadando && (ciclo.time < fimDaSaida || ciclo.time - mov.trocaAgua < 0.6)) {
          const piso = Math.max(terrain(u.x, u.z), u.y - 0.04)
          visao.hero.position.y = Math.max(visao.hero.position.y, piso - avatar.alturaDaSola())
        }
      }
    }
    visao.shadow.position.set(
      u.x,
      descobertas.plataforma >= 0 && descobertas.emPista >= 0
        ? lugaresDaIlha.recantos.pistas[descobertas.emPista]!.plataformas[descobertas.plataforma]!
            .y + 0.03
        : u.y > 3.5 && sobrePassarela(u.x, u.z)
          ? rio.altura + 0.035
          : terrain(u.x, u.z) + 0.093,
      u.z,
    )
    return u
  }

  return { apresentarCorpo }
}
