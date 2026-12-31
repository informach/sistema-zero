import type { historia } from '../historia'
import type { Receptores } from '../interface/despacho'
import { continuar, focoDeTeclado, restaurarFoco } from '../interface/despacho'
import type { montarTela } from '../interface/tela'
import type { AtracoesDaSessao } from './estado-da-cena'
import type { AtividadeAtual, Descobertas, IndicadoresLocais } from './estado-do-jogador'

interface Dependencias {
  atividade: AtividadeAtual
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  $: ReturnType<typeof montarTela>['$']
  dlg: HTMLDialogElement
  raiz: ShadowRoot
  roteiro: ReturnType<typeof historia>
  acaoDaJornada: (id: string, v?: string) => boolean
}
export function acaoJornada({
  atividade,
  descobertas,
  indicadores,
  lugaresDaIlha,
  $,
  dlg,
  raiz,
  roteiro,
  acaoDaJornada,
}: Dependencias): Receptores['jornada'] {
  return function jornada(id, v) {
    const localDoTeclado = focoDeTeclado(raiz)
    if (
      !atividade.mission &&
      !atividade.ride &&
      !atividade.running &&
      roteiro.acao(id, v, descobertas.localSinal, descobertas.lembrancaPerto, indicadores.atSite)
    ) {
      if (!dlg.open && localDoTeclado && ['rodar', 'dicaSinal'].includes(id)) {
        restaurarFoco($('#dial'), localDoTeclado)
      }
      return
    }
    if (acaoDaJornada(id, v)) return
    if (lugaresDaIlha.visitaParque.acaoLocal(id, v ?? '')) return
    return continuar
  }
}
