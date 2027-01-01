import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'
import { atualizarTrecho } from '../interface/conteudo'
import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import type { montarTela } from '../interface/tela'
import { type abrirLivro, animais as animal, locaisDosBichos, ponteAberta } from '../jornada'
import type { PerfilAventura } from '../sessao'
import type { AtividadeAtual, ComandosDaTela, IndicadoresLocais } from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  $: ReturnType<typeof montarTela>['$']
  b: C.Botao
  click: (chave: string, valor?: string) => void
  dlg: HTMLDialogElement
  editor: ReturnType<typeof criarEditor>
  fotos: string[]
  g: ReturnType<typeof restaurarProgresso>
  go: (id: string, t: string, ic?: string) => string
  livro: ReturnType<typeof abrirLivro>
  perfil: PerfilAventura
  save: () => boolean
  toast: (t: string) => void
  activity: () => void
  goQuest: () => void
  loadProfile: () => void
  modal: (id: string, foco?: string | null, indice?: number) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  puzzleSigns: () => void
  renderHUD: () => void
  visit: (i: number, j: number) => true | void
}
export function acaoExploracao({
  atividade,
  comandos,
  indicadores,
  $,
  b,
  click,
  dlg,
  editor,
  fotos,
  g,
  go,
  livro,
  perfil,
  save,
  toast,
  activity,
  goQuest,
  loadProfile,
  modal,
  place,
  proximity,
  puzzleSigns,
  renderHUD,
  visit,
}: Dependencias): Receptores['exploracao'] {
  return function exploracao(id, v) {
    if (id === 'again') {
      if (ponteAberta(g)) livro.ponte = true
      Object.assign(g, {
        etapa: 0,
        phase: 0,
        free: false,
        mode: '',
        dirs: [0, 0],
        weather: false,
        signal: false,
        pos: null,
      })
      loadProfile()
      save()
      return
    }
    if (id === 'animal' && atividade.mission) {
      toast('Termine a missão para visitar os animais.')
      return
    }
    if (id === 'animal' && fotos[Number(v)]) {
      dlg.className = ''
      dlg.setAttribute('aria-label', animal[Number(v)]!)
      atualizarTrecho(
        dlg,
        '<div class="row"><h2>' +
          animal[Number(v)] +
          '</h2>' +
          b('close', '', 'x', 'square', 'aria-label="Fechar"') +
          '</div><img style="width:100%;border-radius:14px" src="' +
          fotos[Number(v)] +
          '">' +
          go('book', 'Meu diário', 'book-open'),
      )
      dlg.showModal()
      return
    }
    if (id === 'animal') {
      if (!ponteAberta(g)) {
        toast('Acenda o Farol para visitar o Bosque.')
        return
      }
      visit(1, locaisDosBichos[Number(v)]!)
      return
    }
    if (id === 'explore' || id === 'mission') {
      if (atividade.ride) {
        click('exitride')
        if (atividade.ride) click('exitride')
      }
      indicadores.quiet = g.free = id === 'explore'
      if (atividade.mission && indicadores.quiet) {
        atividade.running = null
        atividade.mission = false
        place(-4.8, 46.4, -0.62)
        proximity(true)
        puzzleSigns()
        $('#view').classList.remove('grayscale')
      }
      if (!indicadores.quiet && !atividade.mission && g.phase === 6) modal('caminho')
      if (!indicadores.quiet && !atividade.mission && g.phase < 6) {
        indicadores.challenge = 0
        if (g.phase === 3) goQuest()
        else if (g.phase < 4) visit(0, 1)
        else if (g.phase === 4) visit(0, 8)
        else visit(0, 10)
      }
      save()
      renderHUD()
      return
    }
    if (id === 'place') {
      if (comandos.activeMap && !ponteAberta(g)) return
      // Ao escolher outro destino, encerra o deslocamento antes de visitar.
      if (atividade.ride?.type === 'cross' || atividade.ride?.type === 'sail') click('exitride')
      if (atividade.running || atividade.ride) return toast('Termine o passeio primeiro.')
      const anterior = indicadores.challenge
      const emMissao = atividade.mission
      indicadores.challenge = 0
      if (!visit(comandos.activeMap, Number(v))) {
        indicadores.challenge = anterior
        return
      }
      if (emMissao) $('#view').classList.remove('grayscale')
      puzzleSigns()
      return
    }
    if (id === 'build') {
      if (perfil.somenteLeitura) return toast('Construção indisponível em modo de leitura.')
      if (atividade.mission || atividade.ride)
        return toast('Termine o passeio ou volte à sua ilha pelo mapa.')
      indicadores.challenge = 0
      editor.startBuild()
      return
    }
    if (id === 'quest') {
      if (indicadores.quiet) {
        click('mission')
      } else goQuest()
      return
    }
    if (id === 'activity') {
      activity()
      return
    }
    return continuar
  }
}
