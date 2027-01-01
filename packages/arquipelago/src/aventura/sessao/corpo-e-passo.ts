import type { efeitosLocais } from '../apresentacao/audio'
import type { criarEditor } from '../construcao/editor'
import type { apoioMovel } from '../contato'
import type * as C from '../contratos'

import type { teclado } from '../fisica/comandos'
import { type criarMovimento, locomover } from '../fisica/locomocao'
import type { modoAventura } from '../interacoes'
import { ponteAberta } from '../jornada'
import type { controleAnalogico, poseVisual, relogio } from '../simulacao'
import type { AtracoesDaSessao, CicloDeQuadros, ColisaoDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela } from './estado-do-jogador'
import { hypot } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  colisao: ColisaoDasIlhas
  comandos: ComandosDaTela
  lugaresDaIlha: AtracoesDaSessao
  apoio: ReturnType<typeof apoioMovel>
  bz: number
  controle: ReturnType<typeof controleAnalogico>
  correr: () => boolean
  editor: ReturnType<typeof criarEditor>
  efeitos: ReturnType<typeof efeitosLocais>
  ez: number
  g: ReturnType<typeof restaurarProgresso>
  io: ReturnType<ReturnType<typeof teclado>['consumir']>
  lotX: number
  lotZ: (i: number) => number
  modoAtual: () => ReturnType<typeof modoAventura>
  mov: ReturnType<typeof criarMovimento>
  onDeck: (x: number, z: number) => boolean
  opts: { reduce: boolean; fast: boolean }
  pose: ReturnType<typeof poseVisual>
  sim: ReturnType<typeof relogio>
  terrain: C.Terreno
  toast: (t: string) => void
  user: C.Jogador
  permitido: (x: number, z: number) => boolean
}
export function prepararCorpo({
  atividade,
  ciclo,
  colisao,
  comandos,
  lugaresDaIlha,
  apoio,
  bz,
  controle,
  correr,
  editor,
  efeitos,
  ez,
  g,
  io,
  lotX,
  lotZ,
  modoAtual,
  mov,
  onDeck,
  opts,
  pose,
  sim,
  terrain,
  toast,
  user,
  permitido,
}: Dependencias) {
  function sincronizar() {
    sim.pausar()
    pose.reset()
    colisao.braco?.reset()
    apoio.reset()
    ciclo.deslocando = false
  }
  // O avatar pode mudar de apoio ou de modo entre dois passos. Leia as
  // referências vivas sem criar um objeto de dependências a cada integração.
  const ambiente: Parameters<typeof locomover>[2] = {
    io,
    get joy() {
      return comandos.joy
    },
    controle,
    corrigirQueda(u, piso) {
      ciclo.painel?.corrigirQueda(u, piso, modoAtual())
    },
    user,
    toast,
    correr,
    get naTorre() {
      return atividade.naTorre
    },
    get controller() {
      return colisao.controller
    },
    get body() {
      return colisao.body
    },
    get parque() {
      return lugaresDaIlha.parque
    },
    apoio,
    bz,
    ez,
    permitido,
    get time() {
      return ciclo.time
    },
    get visitandoObra() {
      return editor.visitandoObra
    },
    lotX,
    lotZ,
    get editI() {
      return editor.editI
    },
    terrain,
    opts,
    onDeck,
    get aberta() {
      return ponteAberta(g)
    },
  }
  function integrar(dt: number) {
    pose.antes(user)
    const x = user.x,
      z = user.z
    const inicio = ciclo.painel ? performance.now() : 0,
      pulo = mov.tapJump
    const antes = mov.molhado
    locomover(mov, dt, ambiente)
    ciclo.painel?.medirFisica(inicio)
    const distancia = hypot(user.x - x, user.z - z)
    efeitos.tocar(distancia, mov.onGround, mov.molhado, antes !== mov.molhado)
    ciclo.painel?.passo(
      user,
      mov.velocity,
      io,
      [comandos.joy[0] + controle.x, comandos.joy[1] + controle.z],
      pulo,
      mov.yaw,
      mov.onGround,
      modoAtual(),
    )
    pose.depois(user)
    ciclo.deslocando = distancia / dt > (ciclo.deslocando ? 0.055 : 0.14)
  }
  return { sincronizar, integrar }
}
