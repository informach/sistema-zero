import { sobrePassarela } from '../aguas'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import type { montarTela } from '../interface/tela'
import { noParque } from '../parque/exploracao'
import type { AtracoesDaSessao, CicloDeQuadros, TrilhaDaMissao } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  patio?: import('../sessao').PerfilAventura['patio']
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  trilha: TrilhaDaMissao
  $: ReturnType<typeof montarTela>['$']
  dry: (x: number, z: number) => boolean
  editor: ReturnType<typeof criarEditor>
  g: ReturnType<typeof restaurarProgresso>
  land: C.Terreno
  mov: ReturnType<typeof criarMovimento>
  save: () => boolean
  user: C.Jogador
  atualizarPomar: () => void
  buildHouse: (i: number, design?: C.Estado['houses'][number]) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  puzzleSigns: () => void
  safeLanding: () => void
  syncExtra: () => void
}
export function prepararRetomada({
  patio,
  atividade,
  ciclo,
  indicadores,
  lugaresDaIlha,
  trilha,
  $,
  dry,
  editor,
  g,
  land,
  mov,
  save,
  user,
  atualizarPomar,
  buildHouse,
  place,
  proximity,
  puzzleSigns,
  safeLanding,
  syncExtra,
}: Dependencias) {
  function loadProfile() {
    atividade.naTorre = false
    lugaresDaIlha.parque.zerar()
    indicadores.hunting = false
    indicadores.quiet = !!g.free
    indicadores.challenge = 0
    atividade.ride = null
    atividade.running = null
    indicadores.feedback = ''
    atividade.mission = !indicadores.quiet && g.phase === 3
    $('#view').classList.remove('grayscale')
    puzzleSigns()
    trilha.started = -50
    buildHouse(0)
    buildHouse(1)
    syncExtra()
    atualizarPomar()
    if (atividade.mission) place(10, -671)
    else if (g.pos) place(...(patio?.retomar(g.pos) ?? g.pos))
    else place(-4.8, 46.4, -0.62)
    if (!atividade.mission) safeLanding()
    proximity(true)
  }
  function remember() {
    if (patio?.naEstrutura || editor.visitandoObra || lugaresDaIlha.projetos?.ocupado) return
    if (
      ciclo.loaded &&
      !editor.editing &&
      !atividade.mission &&
      !atividade.ride &&
      !atividade.naTorre &&
      !mov.molhado &&
      dry(user.x, user.z) &&
      (!noParque(user.x, user.z) || Math.abs(user.y - land(user.x, user.z)) < 0.18) &&
      !sobrePassarela(user.x, user.z)
    ) {
      const arredondar = (n: number) => Math.round(n * 100) / 100
      const p: [number, number, number] = [
        arredondar(user.x),
        arredondar(user.z),
        arredondar(mov.yaw),
      ]
      if (g.pos?.every((n, j) => n === p[j])) return
      g.pos = p
      save()
    }
  }

  return { loadProfile, remember }
}
