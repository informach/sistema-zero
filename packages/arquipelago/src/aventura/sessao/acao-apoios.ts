import type { efeitosLocais } from '../apresentacao/audio'
import { controleVisual, perfisGraficos as perfis } from '../apresentacao/resolucao'
import type { criarMovimento } from '../fisica/locomocao'
import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import type { PerfilAventura } from '../sessao'
import type { CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela, IndicadoresLocais } from './estado-do-jogador'

interface Dependencias {
  controles: ReturnType<typeof import('../interface/aparelho').criarControles>
  soltar(): void
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  visao: VistaDasIlhas
  efeitos: ReturnType<typeof efeitosLocais>
  island: (z?: number) => 0 | 1
  limite: () => number
  meta: 30 | 60
  mov: ReturnType<typeof criarMovimento>
  opts: { reduce: boolean; fast: boolean }
  perfil: PerfilAventura
  resize: () => void
  save: () => boolean
  toast: (t: string) => void
  modal: (id: string, foco?: string | null, indice?: number) => void
  remember: () => void
  renderHUD: () => void
  visit: (i: number, j: number) => true | void
}
export function acaoApoios({
  controles,
  soltar,
  atividade,
  ciclo,
  comandos,
  indicadores,
  visao,
  efeitos,
  island,
  limite,
  meta,
  mov,
  opts,
  perfil,
  resize,
  save,
  toast,
  modal,
  remember,
  renderHUD,
  visit,
}: Dependencias): Receptores['apoios'] {
  return function apoios(id, v) {
    if (id === 'mapTab') {
      comandos.activeMap = Number(v)
      modal('map')
      return
    }
    if (id === 'map') comandos.activeMap = atividade.mission ? 0 : island()
    if (id === 'leave' || id === 'classico') {
      remember()
      save()
      void perfil.sair(id === 'classico')
      return
    }
    if (id === 'controles') {
      soltar()
      controles.mudar(v)
      modal('help', 'controles:' + controles.preferencia)
      return
    }
    if (id === 'ritmoLivre') {
      opts.fast = !opts.fast
      save()
      renderHUD()
      modal('help', 'ritmoLivre')
      return
    }
    if (
      [
        'perfil',
        'missoes',
        'help',
        'hint',
        'pause',
        'map',
        'book',
        'correspondenciaDiario',
        'reset',
      ].includes(id)
    ) {
      modal(id)
      return
    }
    if (id === 'efeitos') {
      if (!efeitos.alternar()) toast('Áudio indisponível neste navegador.')
      modal('help')
      return
    }
    if (id === 'qualidade') {
      ciclo.qualidade = (ciclo.qualidade + 1) % perfis.length
      visao.renderer.setPixelRatio(limite())
      ciclo.ajustar = controleVisual(ciclo.qualidade, meta)
      resize()
      modal('help')
      return
    }
    if (id === 'reduce') {
      opts.reduce = !opts.reduce
      if (atividade.ride?.atracao && opts.reduce) atividade.ride.lento = true
      if (opts.reduce && atividade.ride?.type === 'sail') {
        atividade.ride.camera = 0
        atividade.ride.altura = 5.4
      }
      if (atividade.ride?.atracao) renderHUD()
      save()
      modal('help')
      return
    }
    if (id === 'unstick') {
      indicadores.challenge = 0
      visit(island(), island() ? 7 : 1)
      return
    }
    if (id === 'hunt') {
      indicadores.hunting = !indicadores.hunting
      renderHUD()
      return
    }
    if (id === 'center') {
      visao.pitch = 0.28
      mov.yaw = 0
      visao.zoom = 10
      visao.camDirty = true
      return
    }
    return continuar
  }
}
