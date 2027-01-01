import {
  concluiuRecanto,
  lados,
  luzesCorretas,
  type RascunhoRecanto,
  suportes,
  tarefaDoRecanto,
} from '@sistemazero/arquipelago-contracts/recanto'
import type { Botao, Estado, Faixa, Ponto } from '../contratos'
import { continuar, type Receptores } from '../interface/despacho'
import type { Menu, Modal } from '../interface/tipos'
import type { montarLuzes } from './cena'
import {
  alcanceDaConversa,
  encontro,
  ganchos,
  nomeDoRecanto,
  reservaDoRecanto,
  vistasDoRecanto,
} from './planta'

const perto = (a: Ponto, b: Ponto, distancia: number) =>
  Math.hypot(a.x - b.x, a.z - b.z) <= distancia
const titulo = 'Luzes do Mirante'

interface Contexto {
  estado: Estado
  faixa: Faixa
  pessoa: Ponto
  dlg: HTMLDialogElement
  leitura: boolean
  podeJogar(): boolean
  modal: Modal
  salvar(): boolean
  toast(texto: string): void
  redesenhar(): void
  reduzir(): boolean
}

export function prepararRecanto(c: Contexto) {
  const tarefa = tarefaDoRecanto[c.faixa]
  let cena: ReturnType<typeof montarLuzes> | undefined
  const rascunho = () => {
    const r = c.estado.recanto?.rascunho
    return r?.faixa === c.faixa ? r : undefined
  }
  const entrega = () => c.estado.recanto?.entrega
  function atualizar() {
    cena?.acender(rascunho()?.luzes ?? entrega()?.luzes ?? [])
    c.redesenhar()
  }
  function gravar(r: RascunhoRecanto, concluir = false) {
    const antes = c.estado.recanto
    c.estado.recanto = concluir
      ? { versao: 1, primeira: antes?.primeira ?? antes?.entrega ?? r, entrega: r }
      : { ...antes, versao: 1, rascunho: r }
    if (!c.leitura && !c.salvar()) {
      if (antes) c.estado.recanto = antes
      else delete c.estado.recanto
      return false
    }
    atualizar()
    return true
  }
  function acaoPerto() {
    if (!c.podeJogar() || !reservaDoRecanto(c.pessoa.x, c.pessoa.z, 3)) return
    const r = rascunho()
    if (r) {
      const vista = lados.find((id) => perto(c.pessoa, vistasDoRecanto[id], 2.5))
      if (vista) return 'ver-' + vista
      let distancia = 2.25
      let alvo: string | undefined
      for (const id of suportes) {
        const a = ganchos[id]
        const d = Math.hypot(c.pessoa.x - a.x, c.pessoa.z - a.z)
        if (d < distancia) {
          alvo = 'luz-' + id
          distancia = d
        }
      }
      if (alvo) return alvo
    }
    if (perto(c.pessoa, encontro, alcanceDaConversa)) return 'conversar'
  }
  function local(b: Botao) {
    if (!c.podeJogar() || !reservaDoRecanto(c.pessoa.x, c.pessoa.z, 2)) return
    const acao = acaoPerto()
    const r = rascunho()
    const texto = r
      ? luzesCorretas(r)
        ? 'Confira as luzes de um ponto de chegada.'
        : tarefa.pedido
      : entrega()
        ? 'As luzes guiam quem chega à trilha.'
        : 'A Lia está perto da mesa coberta.'
    let botao = ''
    if (acao === 'conversar') botao = b('recanto:conversar', 'Falar com a Lia', 'hand', 'primary')
    for (const id of suportes)
      if (acao === 'luz-' + id)
        botao = b(
          'recanto:' + acao,
          r?.luzes.includes(id) ? 'Retirar luz' : 'Pendurar luz',
          'lightbulb',
          'primary',
        )
    for (const id of lados)
      if (acao === 'ver-' + id) botao = b('recanto:' + acao, 'Conferir daqui', 'eye', 'primary')
    const nome = suportes.find((id) => acao === 'luz-' + id)
    const lado = lados.find((id) => acao === 'ver-' + id)
    return {
      titulo: nome ? ganchos[nome].rotulo : lado ? vistasDoRecanto[lado].rotulo : nomeDoRecanto,
      texto,
      botao,
    }
  }
  function painel(b: Botao): Menu {
    const r = rascunho()
    const acao =
      r && concluiuRecanto(r)
        ? b('recanto:guardar', 'Anotar no Diário', 'book-open', 'primary')
        : r
          ? b('close', 'Voltar para a trilha', 'footprints', 'primary')
          : b(
              'recanto:comecar',
              entrega() ? 'Fazer outro teste' : 'Ajudar a Lia',
              'lightbulb',
              'primary',
            )
    return [
      titulo,
      '<p>A Íris deixou um pedido para a Lia. “Vamos deixar a trilha fácil de achar pelos dois lados?”</p>' +
        '<div class="referenciaNico"><strong>' +
        tarefa.pedido +
        '</strong>' +
        '<p>' +
        tarefa.pista +
        '</p></div>' +
        (r && concluiuRecanto(r)
          ? '<p aria-live="polite">A sinalização funcionou. Guarde o resultado no Diário.</p>'
          : '') +
        '<div class="linhaGuia">' +
        acao +
        '</div>',
    ]
  }
  function diario(): Menu {
    const feita = entrega()
    return [
      titulo,
      feita
        ? '<p>A Lia conferiu os pontos de chegada. Quem passa já pode seguir as luzes do recanto.</p>' +
          '<ul>' +
          feita.luzes.map((id) => '<li>' + ganchos[id].rotulo + '</li>').join('') +
          '</ul>' +
          '<p>Vista registrada · ' +
          feita.vistas.map((id) => vistasDoRecanto[id].rotulo).join(' e ') +
          '.</p>'
        : '<p>A sinalização ainda está em preparação. Encontre a Lia no Recanto do Mirante.</p>',
    ]
  }
  const comando: Receptores['apoios'] = (id, valor) => {
    if (id === 'diarioRecanto') return c.modal(id)
    if (id !== 'recanto') return continuar
    if (!c.podeJogar()) return
    const r = rascunho()
    const pertoDaLia = perto(c.pessoa, encontro, alcanceDaConversa)
    if (valor === 'conversar' && pertoDaLia) return c.modal('recanto')
    const emConversa = c.dlg.open && c.dlg.dataset.painel === 'recanto' && pertoDaLia
    if (emConversa && valor === 'comecar' && !r) {
      if (gravar({ faixa: c.faixa, luzes: c.faixa === 'inventor' ? ['sombra'] : [], vistas: [] })) {
        c.dlg.close()
        c.toast(tarefa.pista)
      }
      return
    }
    if (emConversa && valor === 'guardar' && r && concluiuRecanto(r)) {
      if (gravar(r, true)) c.modal('diarioRecanto')
      return
    }
    if (!r || c.dlg.open || valor !== acaoPerto()) return
    for (const gancho of suportes) {
      if (valor !== 'luz-' + gancho) continue
      const luzes = r.luzes.includes(gancho)
        ? r.luzes.filter((v) => v !== gancho)
        : [...r.luzes, gancho]
      if (luzes.length > 3) return c.toast('Retire uma luz antes de pendurar outra.')
      if (gravar({ ...r, luzes, vistas: [] }))
        c.toast(
          luzesCorretas({ ...r, luzes })
            ? 'As luzes estão prontas para testar.'
            : ganchos[gancho].rotulo + '.',
        )
      return
    }
    for (const lado of lados) {
      if (valor !== 'ver-' + lado) continue
      if (!tarefa.vistas.some((l) => l === lado))
        return c.toast('Use o outro ponto de chegada para esta missão.')
      if (!luzesCorretas(r)) return c.toast(tarefa.pista)
      if (r.vistas.includes(lado)) return c.toast('Você já conferiu deste lado.')
      const proximo = { ...r, vistas: [...r.vistas, lado] }
      if (gravar(proximo)) {
        cena?.conferir()
        c.toast(
          concluiuRecanto(proximo)
            ? 'Funcionou! Volte à Lia para anotar no Diário.'
            : 'Funcionou deste lado. Confira a outra chegada.',
        )
      }
      return
    }
  }
  return {
    comando,
    painel,
    diario,
    local,
    acaoPerto,
    montar(m: ReturnType<typeof montarLuzes>) {
      cena = m
      cena.acender(rascunho()?.luzes ?? entrega()?.luzes ?? [])
    },
    desenhar(tempo: number) {
      cena?.quadro(c.pessoa, tempo, c.dlg.open || !c.podeJogar(), c.reduzir())
    },
    animando: () =>
      c.podeJogar() && !c.dlg.open && (cena?.animando(c.pessoa, c.reduzir()) ?? false),
  }
}
