import { centroDoRio, margemDoLago, noLaguinho, praia, trecho } from '../aguas'
import type * as C from '../contratos'

import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import { atracoes } from '../passeios'
import type { AtividadeAtual, ComandosDaTela, IndicadoresLocais } from './estado-do-jogador'
import { PI } from './matematica'

interface Dependencias {
  atividade: AtividadeAtual
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  destinos: string[]
  entradas: ReturnType<typeof teclado>
  island: (z?: number) => 0 | 1
  mov: ReturnType<typeof criarMovimento>
  user: C.Jogador
  irDireto: (x: number, z: number) => void
  levar: (x: number, z: number) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  remember: () => void
  renderHUD: () => void
  visit: (i: number, j: number) => true | void
}
export function acaoAgua({
  atividade,
  comandos,
  indicadores,
  destinos,
  entradas,
  island,
  mov,
  user,
  irDireto,
  levar,
  place,
  proximity,
  remember,
  renderHUD,
  visit,
}: Dependencias): Receptores['agua'] {
  return function agua(id, v) {
    if (atividade.ride?.type === 'sail' && (id === 'remar' || id === 'guiar')) {
      atividade.ride.guiado = id === 'guiar'
      atividade.ride.vel = 0
      entradas.limpar()
      comandos.joy = [0, 0]
      renderHUD()
      return
    }
    if (
      id === 'nadar' &&
      !atividade.ride &&
      !atividade.mission &&
      destinos.includes(indicadores.atSite)
    ) {
      const tipo = destinos.indexOf(indicadores.atSite)
      remember()
      const origem = [praia, margemDoLago, { x: -34, z: 149 }][tipo]!
      place(origem.x, origem.z, [PI, 0, PI / 2][tipo])
      mov.entradaGuiada = tipo
      user.angle = mov.yaw + PI
      if (tipo === 1) irDireto(-89, -750)
      else if (tipo === 2) irDireto(centroDoRio(149), 149)
      else irDireto(23, 234)
      proximity(true)
      return
    }
    if (id === 'margem' && mov.molhado) {
      if (noLaguinho(user.x, user.z)) {
        const cais = atracoes.find((a) => a.id === 'barco')
        if (cais) levar(cais.x, cais.z)
        return
      }
      if (mov.margemSegura && island(mov.margemSegura.z) === island()) {
        place(mov.margemSegura.x, mov.margemSegura.z, mov.margemSegura.yaw)
        proximity(true)
        remember()
        return
      }
      const tipo = mov.entradaGuiada ?? trecho(user.x, user.z)
      return visit(island(), tipo === 1 ? 2 : tipo === 2 ? 15 : island() ? 6 : 5)
    }
    return continuar
  }
}
