import { construirAtracoes, type construirParque } from '../brinquedos'
import { abrirVisita } from '../parque/visita'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type {
  AtividadeAtual,
  ComandosDaTela,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'

type Visita = Parameters<typeof abrirVisita>[0]
interface Parque {
  cena: Parameters<typeof construirParque>[0]
  mundo: Omit<Visita['mundo'], 'parque'>
  tela: Omit<Visita['tela'], 'enquadrar'>
  perfil: Visita['perfil']
  g: Visita['g']
  opts: Visita['opts']
  save: Visita['save']
  sincronizar: () => void
}
interface Estado {
  atividade: AtividadeAtual
  ciclo: Pick<CicloDeQuadros, 'time'>
  comandos: Pick<ComandosDaTela, 'joy'>
  indicadores: Pick<IndicadoresLocais, 'localAtual' | 'acaoParque' | 'challenge'>
  rotina: Pick<RotinaDoJogador, 'cuidados'>
  visao: Pick<VistaDasIlhas, 'zoom' | 'pitch'>
}
export function* montarParque(
  { cena, mundo, tela, perfil, g, opts, save, sincronizar }: Parque,
  { atividade, ciclo, comandos, indicadores, rotina, visao }: Estado,
) {
  const parque = yield* construirAtracoes(cena)
  parque.abrir(!!g.castelo, g.castelo === 2)
  const visitaParque = abrirVisita({
    mundo: { ...mundo, parque },
    tela: {
      ...tela,
      enquadrar: (z, p) => {
        visao.zoom = z
        visao.pitch = p
      },
    },
    perfil,
    g,
    faixa: perfil.faixa,
    opts,
    ler: () => ({
      cuidados: rotina.cuidados,
      time: ciclo.time,
      ride: atividade.ride,
      mission: atividade.mission,
      running: atividade.running,
      localAtual: indicadores.localAtual,
      naTorre: atividade.naTorre,
      acaoParque: indicadores.acaoParque,
    }),
    trocarPasseio: (r) => {
      atividade.ride = r
      comandos.joy = [0, 0]
      sincronizar()
    },
    encerrarDesafio: () => {
      indicadores.challenge = 0
    },
    save,
  })
  return { parque, visitaParque }
}
