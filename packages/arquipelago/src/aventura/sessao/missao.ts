import type * as C from '../contratos'
import { avaliarRota, type propostas } from '../faixas'
import type { criarMovimento } from '../fisica/locomocao'
import { exibirMissao } from '../interface/missao'
import type { montarTela } from '../interface/tela'
import { type abrirLivro, ponteAberta } from '../jornada'
import { faseCapi } from '../regras/atividades'
import type { PerfilAventura } from '../sessao'
import type { CicloDeQuadros, TrilhaDaMissao } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  trilha: TrilhaDaMissao
  $: ReturnType<typeof montarTela>['$']
  b: C.Botao
  band: 0 | 2 | 1
  bz: number
  faixa: C.Faixa
  g: ReturnType<typeof restaurarProgresso>
  ico: (id: string) => string
  livro: ReturnType<typeof abrirLivro>
  mov: ReturnType<typeof criarMovimento>
  opts: { reduce: boolean; fast: boolean }
  perfil: PerfilAventura
  proposta: (typeof propostas)[C.Faixa]
  save: () => boolean
  toast: (t: string) => void
  user: C.Jogador
  modal: (id: string, foco?: string | null, indice?: number) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  puzzleSigns: () => void
  renderHUD: () => void
  safeLanding: () => void
  setRock: () => void
  syncExtra: () => void
  visit: (i: number, j: number) => true | void
}
export function prepararMissao({
  atividade,
  ciclo,
  indicadores,
  trilha,
  $,
  b,
  band,
  bz,
  faixa,
  g,
  ico,
  livro,
  mov,
  opts,
  perfil,
  proposta,
  save,
  toast,
  user,
  modal,
  place,
  proximity,
  puzzleSigns,
  renderHUD,
  safeLanding,
  setRock,
  syncExtra,
  visit,
}: Dependencias) {
  function goQuest() {
    switch (g.phase) {
      case 0:
        if (indicadores.atSite !== '0:1') visit(0, 1)
        g.phase = 1
        break
      case 1:
        g.phase = 2
        break
      case 2:
        indicadores.challenge = 0
        if (faixa === 'inventor') {
          g.dirs = [-1, -1]
          g.mode = 'sign'
        }
        place(10, -671)
        atividade.mission = true
        g.faixaDaTrilha = faixa
        g.phase = 3
        break
      case 3:
        atividade.mission = true
        place(10, -671)
        break
      case 4:
        if (indicadores.atSite !== '0:8') {
          place(10, -13)
          safeLanding()
          proximity(true)
          break
        } else {
          g.phase = 5
          trilha.started = ciclo.time
          syncExtra()
          place(0, bz + 4)
          atividade.ride = { type: 'bridge', t: ciclo.time }
        }
        break
      case 5:
        atividade.ride = { type: 'cross', t: ciclo.time }
        place(0, bz + 1)
        break
      default:
        modal('map')
        return
    }
    indicadores.quiet = g.free = false
    save()
    renderHUD()
  }
  function missionUI() {
    return exibirMissao({
      g,
      band,
      faixa,
      proposta,
      b,
      ico,
      running: atividade.running,
      $,
      puzzleSigns,
      feedback: indicadores.feedback,
    })
  }
  function missionAction(id: string, v = '') {
    if (atividade.running) return
    indicadores.feedback = ''
    if (id === 'symbol') {
      g.mode = 'sign'
      g.mark = +v
    }
    if (id === 'mode' && (v === 'sign' || v === 'gray' || v === 'mute' || v === '')) g.mode = v
    if (id === 'signal') g.signal = true
    if (id === 'bad')
      indicadores.feedback =
        g.mode === 'gray'
          ? 'As cores parecem iguais. Tente uma forma.'
          : 'Sem áudio, o aviso não chega. Use uma marca visível.'
    if (id === 'turn') g.dirs[Number(v[0])] = v[1] === 'l' ? -1 : 1
    if (id === 'incompleto')
      indicadores.feedback = 'Sem som e sem cores, procure uma forma com uma instrução.'
    if (id === 'validar' && faixa === 'realizador' && g.etapa === 1) {
      g.etapa = 2
      resgate()
      return
    }
    if (id === 'go') {
      const lado = v === 'l' ? -1 : 1
      if (faixa === 'explorador') {
        if (!g.dirs[0]) {
          if (lado === 1) indicadores.feedback = 'Uma pedra! Tente a outra seta.'
          else g.dirs = [-1, 0]
          save()
          renderHUD()
          return
        }
        g.dirs[1] = lado
      } else g.dirs = [lado, 1]
    }
    if (id === 'test' || id === 'go') {
      const [a] = g.dirs,
        error = avaliarRota(g.dirs, g.weather),
        blocked = error === 1,
        miss = error === 2
      const points = [
        [10, 25],
        [10, 21],
        [10 + a * 7, 15],
      ]
      if (!blocked) points.push([10 + a * 7, 6], miss ? [10 + a * 15, 1] : [10, -8])
      livro.primeiraRota ??= [...g.dirs]
      atividade.running = { t: ciclo.time, pts: points, error }
    }
    save()
    renderHUD()
  }
  function simularMissao() {
    const a = atividade.running
    if (atividade.mission && a && faseCapi(a, ciclo.time, opts.reduce) === 1) {
      atividade.running = null
      if (a.error)
        indicadores.feedback =
          a.error === 1
            ? 'Tem uma pedra! Troque a primeira direção.'
            : 'A trilha termina aqui. Troque a segunda direção.'
      else if ((band === 2 || faixa === 'arquiteto') && !g.weather) {
        g.weather = true
        g.signal = faixa === 'arquiteto'
        indicadores.feedback =
          faixa === 'arquiteto'
            ? 'Uma pedra fechou a passagem. Refaça a rota.'
            : 'A primeira rota funcionou. Uma pedra fechou a passagem. Como avisar?'
      } else if (faixa === 'realizador') {
        g.etapa = 1
      } else return resgate()
      save()
      renderHUD()
    }
  }
  function resgate() {
    atividade.mission = false
    livro.rotaFinal = [...g.dirs]
    const revisita = ponteAberta(g)
    g.phase = revisita ? 6 : 4
    if (revisita) place(10, -706)
    else place(11, 30, 0.18)
    safeLanding()
    g.pos = [user.x, user.z, mov.yaw]
    proximity(true)
    puzzleSigns()
    setRock()
    $('#view').classList.remove('grayscale')
    toast(revisita ? 'Novo caminho guardado no Livro Dourado!' : 'Você encontrou a primeira luz!')
    if (save()) void perfil.confirmar()
    renderHUD()
  }

  return { goQuest, missionUI, missionAction, simularMissao }
}
