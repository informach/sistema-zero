import type { criarMovimento } from '../fisica/locomocao'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'

interface EstadoDoPainel {
  indicadores: Pick<
    IndicadoresLocais,
    | 'atSite'
    | 'nearLabel'
    | 'nearPet'
    | 'challenge'
    | 'frutaPerto'
    | 'nearToken'
    | 'localAtual'
    | 'quiet'
  >
  atividade: Pick<AtividadeAtual, 'mission' | 'naTorre' | 'ride'>
  mov: Pick<ReturnType<typeof criarMovimento>, 'molhado' | 'nadando' | 'salto'>
  descobertas: Pick<
    Descobertas,
    'emPista' | 'plataforma' | 'paginaPerto' | 'lembrancaPerto' | 'localSinal'
  >
  rotina: Pick<RotinaDoJogador, 'cuidados' | 'ritmo' | 'uso'>
}
export function modeloDoPainel({
  atividade,
  indicadores,
  mov,
  descobertas,
  rotina,
}: EstadoDoPainel) {
  return {
    atSite: indicadores.atSite,
    nearLabel: indicadores.nearLabel,
    nearPet: indicadores.nearPet,
    challenge: indicadores.challenge,
    frutaPerto: indicadores.frutaPerto,
    nearToken: indicadores.nearToken,
    localAtual: indicadores.localAtual,
    quiet: indicadores.quiet,
    mission: atividade.mission,
    naTorre: atividade.naTorre,
    ride: atividade.ride,
    molhado: mov.molhado,
    nadando: mov.nadando,
    salto: mov.salto,
    emPista: descobertas.emPista,
    plataforma: descobertas.plataforma,
    paginaPerto: descobertas.paginaPerto,
    lembrancaPerto: descobertas.lembrancaPerto,
    localSinal: descobertas.localSinal,
    cuidados: rotina.cuidados,
    ritmo: rotina.ritmo,
    uso: rotina.uso,
  }
}
