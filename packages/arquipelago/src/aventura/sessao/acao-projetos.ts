import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import { ponteAberta } from '../jornada'
import type { PerfilAventura } from '../sessao'
import { type abrirSinais, lugares } from '../sinais'
import type { AtracoesDaSessao, CicloDeQuadros } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela, IndicadoresLocais } from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  fotos: string[]
  g: ReturnType<typeof restaurarProgresso>
  offset: (i: number) => number
  perfil: PerfilAventura
  sinais: ReturnType<typeof abrirSinais>
  desembarcar: () => void
  irAoMiranteAereo: () => void
  remember: () => void
  routeTo: (x: number, z: number) => void
}
export function acaoProjetos({
  atividade,
  ciclo,
  comandos,
  indicadores,
  lugaresDaIlha,
  fotos,
  g,
  offset,
  perfil,
  sinais,
  desembarcar,
  irAoMiranteAereo,
  remember,
  routeTo,
}: Dependencias): Receptores['projetos'] {
  return function projetos(id, v) {
    if (!atividade.ride && !atividade.mission && lugaresDaIlha.projetos?.acao(id, v)) return
    if (
      atividade.ride?.tipoParque &&
      ((id === 'place' && (!comandos.activeMap || ponteAberta(g))) ||
        (id === 'animal' && ponteAberta(g) && !fotos[Number(v)]) ||
        (id === 'build' && !perfil.somenteLeitura))
    )
      desembarcar()
    if (
      id === 'voar' &&
      !atividade.ride &&
      !atividade.mission &&
      sinais.bandeira &&
      ponteAberta(g) &&
      indicadores.atSite === '0:8'
    ) {
      remember()
      atividade.ride = { type: 'voo', t: ciclo.time, parada: 0 }
      irAoMiranteAereo()
      return
    }
    if (atividade.ride?.type === 'voo' && id === 'proximaVista') {
      atividade.ride.parada = (atividade.ride.parada + 1) % lugares.length
      irAoMiranteAereo()
      return
    }
    if (
      id === 'seguirBicho' &&
      !atividade.ride &&
      !atividade.mission &&
      lugares[Number(v)] &&
      sinais.acesos.includes(Number(v))
    ) {
      const [x, z] = lugares[Number(v)]!.segredo
      routeTo(x, z + offset(Number(v) >> 1))
      return
    }
    return continuar
  }
}
