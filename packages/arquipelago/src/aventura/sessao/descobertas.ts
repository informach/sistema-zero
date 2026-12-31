import type * as T from 'three'
import type * as C from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import {
  type abrirLivro,
  animais as animal,
  convidar,
  convites,
  cultivar,
  filaDeConvidados,
  locaisDosBichos,
  paginas,
  percursos,
  plantas,
  ponteAberta,
  tarefa,
} from '../jornada'
import * as A from '../motor'
import type { PerfilAventura } from '../sessao'
import type { AtracoesDaSessao, VistaDasIlhas } from './estado-da-cena'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { abs, PI } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  click: (chave: string, valor?: string) => void
  dlg: HTMLDialogElement
  faixa: C.Faixa
  g: ReturnType<typeof restaurarProgresso>
  livro: ReturnType<typeof abrirLivro>
  macas: T.Mesh[]
  mov: ReturnType<typeof criarMovimento>
  perfil: PerfilAventura
  save: () => boolean
  toast: (t: string) => void
  user: C.Jogador
  atualizarPomar: () => void
  desembarcar: () => void
  modal: (id: string, foco?: string | null, indice?: number) => void
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  renderHUD: () => void
  routeTo: (x: number, z: number) => void
  visit: (i: number, j: number) => true | void
}
export function prepararDescobertas({
  atividade,
  descobertas,
  indicadores,
  lugaresDaIlha,
  rotina,
  visao,
  click,
  dlg,
  faixa,
  g,
  livro,
  macas,
  mov,
  perfil,
  save,
  toast,
  user,
  atualizarPomar,
  desembarcar,
  modal,
  place,
  proximity,
  renderHUD,
  routeTo,
  visit,
}: Dependencias) {
  function registrar() {
    lugaresDaIlha.cenario.atualizar()
    lugaresDaIlha.recantos.atualizar()
    if (save()) void perfil.confirmar()
    renderHUD()
  }
  function pegarPagina(j: number) {
    descobertas.pagina = j
    if (!livro.paginas.includes(j)) livro.paginas.push(j)
    descobertas.paginaPerto = -1
    registrar()
    modal('pagina')
  }
  function detectarSalto(i: number) {
    const { p, plataformas } = lugaresDaIlha.recantos.pistas[i]!
    const noCircuito =
      abs(user.x - p.x) < 6 && user.z <= p.z + 5.2 - 700 * i && user.z >= p.z - 28 - 700 * i
    const j =
      noCircuito && mov.onGround
        ? plataformas.findIndex(
            (t) =>
              abs(user.x - t.x) < t.largura / 2 + 0.08 &&
              abs(user.z - t.z) < t.largura / 2 + 0.08 &&
              abs(t.y - user.y) < 0.16,
          )
        : -1
    const pista = noCircuito ? i : -1
    if (pista === descobertas.emPista && descobertas.plataforma === j) return false
    descobertas.emPista = pista
    descobertas.plataforma = j
    if (j === livro.saltos[i]! + 1) {
      livro.saltos[i] = j
      if (j === 6) {
        if (!livro.paginas.includes(3 * i)) pegarPagina(3 * i)
        else {
          registrar()
          toast('Percurso completo!')
        }
      } else registrar()
    }
    return true
  }
  function acaoDaJornada(id: string, v = '') {
    if (atividade.mission || atividade.running) return false
    if (
      atividade.ride?.tipoParque &&
      ['irHorta', 'irMesa', 'irFoto', 'irSaltos', 'pistaPagina', 'missaoCapi'].includes(id)
    )
      desembarcar()
    if (id === 'caminho') modal('caminho')
    else if (id === 'verTrilha' && ponteAberta(g)) visit(1, 7)
    else if (id === 'horta' && indicadores.atSite === '0:3') modal('horta')
    else if (id === 'jornada' || id === 'paginas' || id === 'percursos') modal(id)
    else if (id === 'missaoCapi') click('mission')
    else if (id === 'irHorta') visit(0, 3)
    else if (id === 'irMesa') visit(1, 10)
    else if (id === 'irFoto') visit(1, locaisDosBichos[2]!)
    else if (id === 'irSaltos' && percursos[+v]) visit(+v, 12)
    else if (id === 'pistaPagina' && paginas[+v]) {
      const destinos: [number, number][] = [
        [0, 12],
        [0, 6],
        [0, 11],
        [1, 12],
        [1, 1],
        [1, 3],
      ]
      visit(...destinos[+v]!)
      if (+v < 3 || ponteAberta(g)) toast(paginas[+v]![1])
    } else if (id === 'ler' && livro.paginas.includes(+v)) {
      descobertas.pagina = +v
      modal('pagina')
    } else if (id === 'achar' && descobertas.paginaPerto >= 0) pegarPagina(descobertas.paginaPerto)
    else if (
      (plantas.some((planta) => planta === id) || id === 'regar' || id === 'colher') &&
      indicadores.atSite === '0:3'
    ) {
      const especie = livro.canteiros[+v]?.planta
      let resultado = cultivar(livro, +v, id)
      if (resultado && especie && id === 'colher' && rotina.cuidados.diversao > 20) {
        const indice = plantas.indexOf(especie)
        if (livro.colheitas[indice]! < 99) {
          livro.colheitas[indice]!++
          resultado += ' Bom humor! Mais uma na cesta.'
        }
      }
      if (resultado) {
        g.farm = 0
        registrar()
        toast(resultado)
      }
    } else if ((id === 'convites' || id === 'reconvidar') && ponteAberta(g)) {
      descobertas.recado = ''
      descobertas.dica = false
      if (id === 'reconvidar') {
        delete livro.convidados
        save()
      }
      modal('convites')
    } else if (id === 'ajudaFila') {
      descobertas.dica = true
      modal('convites', 'chamar:' + convites[faixa].ordem[filaDeConvidados(livro, faixa).length])
    } else if (id === 'chamar' && ponteAberta(g)) {
      descobertas.dica = false
      const ok = convidar(livro, faixa, +v)
      if (ok) {
        save()
        if (filaDeConvidados(livro, faixa).length === convites[faixa].ordem.length) {
          dlg.close()
          registrar()
          modal('jornada')
          return true
        }
      }
      descobertas.recado = ok
        ? 'Convite entregue! Quem vem depois?'
        : 'Tente outro bicho. Seus acertos continuam na fila.'
      modal(
        'convites',
        'chamar:' +
          (ok ? animal.findIndex((_, i) => !filaDeConvidados(livro, faixa).includes(i)) : +v),
      )
    } else if (
      id === 'festejar' &&
      indicadores.atSite === '1:10' &&
      tarefa(g, livro, faixa) === 'mesa'
    ) {
      livro.piquenique = true
      registrar()
      modal('festa')
    } else if (id === 'fimPomar') {
      indicadores.challenge = 0
      atualizarPomar()
      proximity(true)
    } else if (id === 'irMaca' && indicadores.challenge && macas[g.fruit]) {
      const alvo = macas[g.fruit]!.position
      routeTo(alvo.x, alvo.z)
    } else if (id === 'sairPista' && descobertas.emPista >= 0) {
      visit(descobertas.emPista, descobertas.emPista ? 9 : 4)
    } else if (
      (id === 'retomarPista' || id === 'repetirPista') &&
      descobertas.emPista >= 0 &&
      !mov.salto
    ) {
      const i = descobertas.emPista
      if (id === 'repetirPista') livro.saltos[i] = 0
      const t = lugaresDaIlha.recantos.pistas[i]!.plataformas[livro.saltos[i]!]
      if (!t) return true
      place(t.x, t.z)
      user.y = t.y + 0.04
      user.angle = PI
      visao.pitch = 0.54
      visao.zoom = 7.5
      proximity(true)
      registrar()
    } else if (
      id === 'saltar' &&
      descobertas.emPista >= 0 &&
      !mov.salto &&
      mov.onGround &&
      descobertas.plataforma === livro.saltos[descobertas.emPista]
    ) {
      const destino =
        lugaresDaIlha.recantos.pistas[descobertas.emPista]!.plataformas[descobertas.plataforma + 1]
      if (!destino) return true
      const v0 = A.MUNDO.pulo
      const duracao =
        (v0 + Math.sqrt(v0 * v0 - 2 * A.MUNDO.gravidade * (destino.y - user.y))) / A.MUNDO.gravidade
      mov.salto = {
        vx: (destino.x - user.x) / duracao,
        vz: (destino.z - user.z) / duracao,
        tempo: 0,
      }
      mov.tapJump = true
      mov.goal = null
    } else return false
    return true
  }

  return { registrar, detectarSalto, acaoDaJornada }
}
