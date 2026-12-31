import * as T from 'three'

import type { criarMovimento } from '../fisica/locomocao'
import type { carregarAcervo } from '../recursos/acervo'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual } from './estado-do-jogador'
import { min } from './matematica'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  visao: VistaDasIlhas
  correr: () => boolean
  files: Parameters<typeof carregarAcervo>[0]
  mov: ReturnType<typeof criarMovimento>
  poseDoPasseio: () => string | undefined
}
export function prepararAnimacao({
  atividade,
  ciclo,
  visao,
  correr,
  files,
  mov,
  poseDoPasseio,
}: Dependencias) {
  function stepAnim(o: T.Object3D, moving: boolean) {
    if (o === visao.hero) {
      visao.personalizado?.animar(
        moving,
        correr(),
        !mov.onGround && !atividade.ride,
        min(0.1, ciclo.time - visao.ultimoQuadro),
        poseDoPasseio(),
      )
      visao.ultimoQuadro = ciclo.time
      return
    }
    if (o instanceof T.Mesh)
      o.geometry = files[o.name]!.frames[moving ? (Math.floor(ciclo.time * 11) % 8) + 1 : 0]!
  }

  return { stepAnim }
}
