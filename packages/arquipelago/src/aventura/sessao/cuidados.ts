import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import { alertas, aviso, cuidar, folego, lanche, moveis, nivelCuidado } from '../cuidados'
import { distribuir } from '../estufaCasa'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import type { objetosDaIlha } from '../ilhas/objetos'
import type { montarTela } from '../interface/tela'
import type { abrirLivro } from '../jornada'
import type { PerfilAventura } from '../sessao'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type {
  AtividadeAtual,
  ComandosDaTela,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { cos, hypot, PI, sin } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  medir: ReturnType<typeof import('../interface/medidores').criarMedidores>
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  buildings: Construcao[]
  click: (chave: string, valor?: string) => void
  correr: () => boolean
  editor: ReturnType<typeof criarEditor>
  entradas: ReturnType<typeof teclado>
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  livre: () => boolean
  livro: ReturnType<typeof abrirLivro>
  lotX: number
  lotZ: (i: number) => number
  mov: ReturnType<typeof criarMovimento>
  perfil: PerfilAventura
  pertoDaCasa: () => boolean
  raiz: ShadowRoot
  save: () => boolean
  shape: ReturnType<typeof objetosDaIlha>['shape']
  toast: (t: string) => void
  renderHUD: () => void
}
export function prepararCuidados({
  medir,
  atividade,
  ciclo,
  comandos,
  indicadores,
  lugaresDaIlha,
  rotina,
  visao,
  $,
  buildings,
  click,
  correr,
  editor,
  entradas,
  g,
  island,
  livre,
  livro,
  lotX,
  lotZ,
  mov,
  perfil,
  pertoDaCasa,
  raiz,
  save,
  shape,
  toast,
  renderHUD,
}: Dependencias) {
  function cultivarEmCasa(id: string, v = '') {
    if (rotina.uso?.vaso === undefined) return
    const i = island(),
      casa = buildings[i]!.vasos,
      n = casa.locais.length
    if (id === 'vaso-sair') return click('levantar')
    const sel = id === 'vaso-anterior' ? -1 : id === 'vaso-proximo' ? 1 : 0
    if (sel) {
      casa.animar(ciclo.time, null, true)
      usarMovel(casa.locais[(rotina.uso.vaso + n + sel) % n]!.idx)
    } else {
      const antes = g.mapa,
        antiga = livro.colheitas,
        lotes: [number[], number[]] = structuredClone(antes?.vasos ?? [[], []])
      const r = distribuir(
        lotes[i],
        rotina.uso.vaso,
        id.slice(5),
        +v,
        n,
        antiga,
        rotina.cuidados.diversao > 20,
      )
      if (!r) return
      lotes[i] = r.vasos
      g.mapa = { paginas: [], ...antes, vasos: lotes }
      livro.colheitas = r.cesta
      if (!save()) {
        g.mapa = antes
        livro.colheitas = antiga
        return
      }
      casa.atualizar(r.vasos)
      rotina.uso.texto = r.texto
      rotina.uso.molhados = r.molhados
      rotina.uso.fim = ciclo.time + 2
      if (id === 'vaso-colher') void perfil.confirmar()
      renderHUD()
    }
    const painel = $('#dial')
    ;(
      painel.querySelector<HTMLElement>('[data-id="' + id + '"]') ??
      painel.querySelector<HTMLElement>(
        '[data-id="vaso-regar"],[data-id="vaso-colher"],[data-id^="vaso-semear"]',
      )
    )?.focus({ preventScroll: true })
  }
  function usarMovel(indice: number) {
    const i = island(),
      decor = g.houses[i].decor[indice]
    if (!livre() || !pertoDaCasa() || !decor) return
    const interacao = moveis[decor[0]]
    if (!interacao) return
    const [id, x, z, dir] = decor,
      [acao, jeito, h, frente] = interacao,
      a = (dir * PI) / 2
    mov.goal = null
    entradas.limpar()
    comandos.joy = [0, 0]
    mov.tapJump = false
    mov.velocity = { x: 0, z: 0 }
    rotina.uso = {
      id,
      acao,
      jeito,
      a,
      x: lotX + x + sin(a) * frente,
      y: buildings[i]!.group.position.y + 0.08 + h,
      z: lotZ(i) + z + cos(a) * frente,
    }
    if (id === 'pot')
      Object.assign(rotina.uso, {
        vaso: buildings[i]!.vasos.locais.findIndex((o) => o.idx === indice),
      })
    if (jeito === 'comer') {
      rotina.cuidados = lanche(rotina.cuidados, true)
      if (id === 'desk') {
        visao.frutaNaMesa ??= shape('berry', 0, 0, 0, 0.38)
        visao.frutaNaMesa.position.set(lotX + x, rotina.uso.y + 1.39, lotZ(i) + z)
        visao.frutaNaMesa.visible = true
      }
    }
    save()
    renderHUD()
  }
  function atualizarCuidados(dt: number) {
    if (
      !rotina.uso &&
      !atividade.ride &&
      !mov.salto &&
      !mov.goal &&
      !comandos.joy[0] &&
      !comandos.joy[1] &&
      !entradas.mantida &&
      ciclo.time - rotina.ultimaAcao > 45
    )
      return
    const antes = alertas(rotina.cuidados),
      estavaEmPausa = rotina.ritmo.pausa > 0
    const correndo =
      livre() && !rotina.uso && correr() && hypot(mov.velocity.x, mov.velocity.z) > 1.5
    rotina.ritmo = folego(rotina.cuidados, rotina.ritmo, dt, correndo)
    rotina.cuidados = cuidar(
      rotina.cuidados,
      dt,
      rotina.uso?.jeito,
      correndo,
      !!(
        atividade.ride?.atracao ||
        mov.salto ||
        editor.editing ||
        lugaresDaIlha.projetos?.ocupado ||
        indicadores.challenge
      ),
    )
    rotina.tempoCuidado += dt
    if (
      rotina.tempoCuidado >= 25 &&
      !editor.editing &&
      !lugaresDaIlha.projetos?.ocupado &&
      !atividade.mission &&
      !atividade.ride
    ) {
      rotina.tempoCuidado = 0
      save()
    }
    medir(rotina.cuidados)
    const depois = alertas(rotina.cuidados)
    if ((antes !== depois || estavaEmPausa !== rotina.ritmo.pausa > 0) && livre() && !rotina.uso) {
      renderHUD()
      const novos = depois & ~antes
      if (novos) toast(aviso(novos))
    }
    if (rotina.uso) {
      const k =
        rotina.uso.jeito === 'brincar'
          ? 'diversao'
          : rotina.uso.jeito === 'comer'
            ? 'fome'
            : 'energia'
      const medidor = raiz.querySelector('#medidorUso'),
        texto = nivelCuidado(rotina.cuidados[k]) + '%'
      if (medidor && medidor.textContent !== texto) medidor.textContent = texto
    }
  }

  return { cultivarEmCasa, usarMovel, atualizarCuidados }
}
