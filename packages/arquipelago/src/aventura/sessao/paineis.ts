import type { efeitosLocais } from '../apresentacao/audio'
import { perfisGraficos as perfis } from '../apresentacao/resolucao'
import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'
import type { propostas } from '../faixas'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { historia } from '../historia'
import { mostrarDialogo } from '../interface/dialogos'
import { desenharAtlas } from '../interface/mapa'
import { atualizarPainel } from '../interface/painel'
import type { montarTela } from '../interface/tela'
import type { abrirLivro } from '../jornada'
import type * as A from '../motor'
import type { PerfilAventura } from '../sessao'
import type { abrirSinais } from '../sinais'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type {
  AtividadeAtual,
  ComandosDaTela,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  b: C.Botao
  band: 0 | 2 | 1
  buildings: Construcao[]
  click: (chave: string, valor?: string) => void
  container: HTMLElement
  correr: () => boolean
  destinos: string[]
  dlg: HTMLDialogElement
  editor: ReturnType<typeof criarEditor>
  efeitos: ReturnType<typeof efeitosLocais>
  entradas: ReturnType<typeof teclado>
  faixa: C.Faixa
  g: ReturnType<typeof restaurarProgresso>
  geo: (typeof A.ARQUIPELAGO)[number][]
  go: (id: string, t: string, ic?: string) => string
  ico: (id: string) => string
  island: (z?: number) => 0 | 1
  livre: () => boolean
  livro: ReturnType<typeof abrirLivro>
  mapImages: HTMLCanvasElement[]
  mov: ReturnType<typeof criarMovimento>
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
  perfil: PerfilAventura
  pertoDaCasa: () => boolean
  proposta: (typeof propostas)[C.Faixa]
  raw: { happy: string; celebrating: string }
  roteiro: ReturnType<typeof historia>
  sinais: ReturnType<typeof abrirSinais>
  user: C.Jogador
  missionUI: () => [string, string, string]
}
export function prepararPaineis({
  atividade,
  ciclo,
  comandos,
  descobertas,
  indicadores,
  lugaresDaIlha,
  rotina,
  visao,
  $,
  b,
  band,
  buildings,
  click,
  container,
  correr,
  destinos,
  dlg,
  editor,
  efeitos,
  entradas,
  faixa,
  g,
  geo,
  go,
  ico,
  island,
  livre,
  livro,
  mapImages,
  mov,
  offset,
  opts,
  perfil,
  pertoDaCasa,
  proposta,
  raw,
  roteiro,
  sinais,
  user,
  missionUI,
}: Dependencias) {
  function renderHUD() {
    if (editor.editing || editor.visitandoObra || lugaresDaIlha.projetos?.ocupado) return
    visao.camDirty = true
    return atualizarPainel({
      container,
      band,
      island,
      atSite: indicadores.atSite,
      $,
      ico,
      proposta,
      mission: atividade.mission,
      nearLabel: indicadores.nearLabel,
      b,
      g,
      livre,
      cuidados: rotina.cuidados,
      ritmo: rotina.ritmo,
      opts,
      correr,
      naTorre: atividade.naTorre,
      ride: atividade.ride,
      molhado: mov.molhado,
      go,
      missionUI,
      nadando: mov.nadando,
      user,
      emPista: descobertas.emPista,
      livro,
      plataforma: descobertas.plataforma,
      salto: mov.salto,
      paginaPerto: descobertas.paginaPerto,
      lembrancaPerto: descobertas.lembrancaPerto,
      sinais,
      nearPet: indicadores.nearPet,
      localSinal: descobertas.localSinal,
      roteiro,
      challenge: indicadores.challenge,
      frutaPerto: indicadores.frutaPerto,
      faixa,
      nearToken: indicadores.nearToken,
      localAtual: indicadores.localAtual,
      painelLocal: lugaresDaIlha.visitaParque.painelLocal,
      destinos,
      quiet: indicadores.quiet,
      uso: rotina.uso,
      buildings,
      raw,
    })
  }
  function modal(id: string, foco?: string | null, indice?: number) {
    mostrarDialogo({
      b,
      ico,
      projetos: lugaresDaIlha.projetos,
      id,
      indice,
      roteiro,
      lembrancaPerto: descobertas.lembrancaPerto,
      localSinal: descobertas.localSinal,
      g,
      livro,
      faixa,
      go,
      recado: descobertas.recado,
      pagina: descobertas.pagina,
      dica: descobertas.dica,
      cuidados: rotina.cuidados,
      island,
      pertoDaCasa,
      menuLocal: lugaresDaIlha.visitaParque.menuLocal,
      activeMap: comandos.activeMap,
      mission: atividade.mission,
      ride: atividade.ride,
      atSite: indicadores.atSite,
      sinais,
      hunting: indicadores.hunting,
      opts,
      efeitos,
      perfis,
      qualidade: ciclo.qualidade,
      proposta,
      temp: editor.temp,
      plantasGuardadas: editor.plantasGuardadas,
      perfil,
      dlg,
      foco,
    })
    entradas.limpar()
    mov.goal = null
    mov.tapJump = false
    comandos.joy = [0, 0]
    if (id === 'map') drawMap()
  }
  function drawMap() {
    return desenharAtlas({
      $,
      activeMap: comandos.activeMap,
      geo,
      mapImages,
      atSite: indicadores.atSite,
      mission: atividade.mission,
      island,
      user,
      offset,
      g,
      click,
    })
  }

  return { renderHUD, modal }
}
