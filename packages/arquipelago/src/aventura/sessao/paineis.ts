import type { efeitosLocais } from '../apresentacao/audio'
import { giroCapi } from '../apresentacao/giro-capi'
import { perfisGraficos as perfis } from '../apresentacao/resolucao'
import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'
import type { propostas } from '../faixas'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { historia } from '../historia'
import { atlasBase, destino } from '../ilhas/geografia'
import { mostrarDialogo } from '../interface/dialogos'
import { desenharAtlas } from '../interface/mapa'
import { atualizarPainel } from '../interface/painel'
import type { montarTela } from '../interface/tela'
import type { abrirLivro } from '../jornada'
import { criarGuia } from '../missoes/guia'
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
import { modeloDoPainel } from './modelo-painel'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  nico: ReturnType<typeof import('../missoes/correspondencia/sessao').correspondencia>
  recanto: ReturnType<typeof import('../recanto/sessao').prepararRecanto>
  orientar(p?: C.Ponto): void
  medir: ReturnType<typeof import('../interface/medidores').criarMedidores>
  controles: ReturnType<typeof import('../interface/aparelho').criarControles>
  atividade: AtividadeAtual
  ciclo: Pick<CicloDeQuadros, 'qualidade'>
  comandos: ComandosDaTela
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos' | 'visitaParque'>
  rotina: RotinaDoJogador
  visao: Pick<VistaDasIlhas, 'camDirty' | 'renderer' | 'capi'>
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
  imagemDoMapa(i: number): CanvasImageSource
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
  nico,
  recanto,
  orientar,
  controles,
  medir,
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
  imagemDoMapa,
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
  giroCapi(dlg, perfil.signal, visao)
  const guia = criarGuia({
    ler: () => ({
      g,
      livro,
      sinais,
      faixa,
      patio: perfil.patio?.progresso,
      oficinas: lugaresDaIlha.projetos?.oficinas,
    }),
    destino: (i, j) =>
      (perfil.patio?.atlas?.destino ?? destino)(i, j, offset(i), 1, !!sinais.bandeira),
    disponivel: () => livre() && !rotina.uso && !indicadores.challenge,
    orientar,
    b,
    ico,
    indicadores,
    comandos,
    dlg,
    cartao: $('#cartaoGuia'),
    modal,
    click,
    signal: perfil.signal,
  })
  function renderHUD() {
    if (editor.editing || editor.visitandoObra || lugaresDaIlha.projetos?.ocupado) return
    visao.camDirty = true
    medir(rotina.cuidados)
    guia.atualizar()
    return atualizarPainel({
      ...modeloDoPainel({ atividade, indicadores, mov, descobertas, rotina }),
      container,
      band,
      island,
      $,
      ico,
      proposta,
      b,
      g,
      livre,
      opts,
      correr,
      go,
      missionUI,
      user,
      livro,
      sinais,
      roteiro,
      faixa,
      oficinaNico: nico.local(b),
      recantoLocal: recanto.local(b),
      painelLocal: lugaresDaIlha.visitaParque.painelLocal,
      destinos,
      buildings,
      raw,
    })
  }
  function modal(id: string, foco?: string | null, indice?: number) {
    mostrarDialogo({
      atividadeLocal:
        id === 'recanto'
          ? recanto.painel(b)
          : id === 'diarioRecanto'
            ? recanto.diario()
            : id === 'correspondencia'
              ? nico.menu(b)
              : undefined,
      guia: guia.modelo(),
      preferencia: controles.preferencia,
      livre: livre() && !rotina.uso,
      local: indicadores.nearLabel || (island() ? 'Bosque dos Bichos' : 'Ilha Faísca'),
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
    if (id === 'perfil')
      dlg.querySelector('canvas')?.getContext('2d')?.drawImage($('#retrato'), 0, 0)
    dlg
      .querySelector<HTMLCanvasElement>('canvas.capiGuia')
      ?.getContext('2d')
      ?.drawImage(guia.retrato, 0, 0)
    comandos.cancelarPonteiro?.()
    entradas.limpar()
    mov.goal = null
    mov.tapJump = false
    comandos.joy = [0, 0]
    if (id === 'map') drawMap()
  }
  function drawMap() {
    return desenharAtlas({
      guia: guia.modelo(),
      atlas: perfil.patio?.atlas ?? atlasBase,
      $,
      activeMap: comandos.activeMap,
      geo,
      imagemDoMapa,
      atSite: indicadores.atSite,
      mission: atividade.mission,
      island,
      user,
      offset,
      g,
      click,
    })
  }

  return { renderHUD, modal, guia }
}
