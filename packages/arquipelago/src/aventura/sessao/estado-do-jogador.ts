import type * as C from '../contratos'
import type { PerfilAventura } from '../sessao'

type UsoEmCurso = C.Uso & { acao?: string; texto?: string; molhados?: number[]; fim?: number }
export class RotinaDoJogador {
  cuidados: PerfilAventura['necessidades']
  constructor(perfil: PerfilAventura) {
    this.cuidados = { ...perfil.necessidades }
  }
  uso: UsoEmCurso | null = null
  ritmo = { esforco: 0, pausa: 0 }
  tempoCuidado = 0
  ultimaAcao = 0
}

export class Descobertas {
  localSinal = -1
  lembrancaPerto = -1
  pagina = 0
  paginaPerto = -1
  recado = ''
  dica = false
  emPista = -1
  plataforma = -1
}

export class AtividadeAtual {
  mission = false
  ride: C.Viagem | null = null
  running: C.Corrida | null = null
  naTorre = false
}

export class IndicadoresLocais {
  feedback = ''
  atSite = ''
  challenge = 0
  frutaPerto = false
  quiet = false
  localAtual = ''
  acaoParque = ''
  seguindo = false
  hunting = false
  nearToken = -1
  nearPet = -1
  nearLabel = ''
}

export class ComandosDaTela {
  activeMap = 0
  cancelarPonteiro: (() => void) | undefined
  timer = 0
  updated = 0
  joy: [number, number] = [0, 0]
}
