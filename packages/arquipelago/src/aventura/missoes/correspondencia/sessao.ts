import {
  condicoes,
  type FichaCorrespondencia,
  iniciarRascunho,
  type OficinaDoNico,
  oficinasDoNico,
  outroPier,
  quantidade,
  type Rascunho,
  rumoDoVento,
  sinalDeNico,
  testar,
} from '@sistemazero/arquipelago-contracts/correspondencia'
import type { Botao, Estado, Faixa, Ponto } from '../../contratos'
import { continuar, type Receptores } from '../../interface/despacho'
import type { Menu, Modal } from '../../interface/tipos'
import type { montarCorrespondencia } from './cena'
import { oficinaPerto, oficinas } from './locais'
import { painelOficina, rotulo } from './painel'

interface Contexto {
  estado: Estado
  faixa: Faixa
  pessoa: Ponto
  podeJogar(): boolean
  leitura: boolean
  dlg: HTMLDialogElement
  signal: AbortSignal
  modal: Modal
  salvar(): boolean
  toast(texto: string): void
  redesenhar(): void
  tempo(): number
  reduzir(): boolean
}

export function correspondencia(c: Contexto) {
  let cena: ReturnType<typeof montarCorrespondencia> | undefined
  let aberta: OficinaDoNico | undefined
  let selecionada = -1
  let dica = 0
  let aviso = ''
  let voz: SpeechSynthesisUtterance | undefined
  const historico: Record<OficinaDoNico, Rascunho[]> = { vento: [], cais: [] }
  const ficha = (id: OficinaDoNico) => c.estado.correspondencia?.[id]
  const ensaio = (id: OficinaDoNico) => {
    const r = ficha(id)?.rascunho
    return r?.faixa === c.faixa ? r : iniciarRascunho(id, c.faixa)
  }
  const n = quantidade(c.faixa)
  const ronda = (id: OficinaDoNico, r: Rascunho) =>
    Math.min(condicoes(id, c.faixa) - 1, r.aprovados)
  function atualizar() {
    for (const id of oficinasDoNico) {
      const f = ficha(id),
        r = ensaio(id),
        instaladas = f?.entrega && !f.rascunho ? f.entrega : undefined
      if (id === 'vento')
        cena?.vento(
          rumoDoVento(
            instaladas?.faixa ?? c.faixa,
            instaladas ? condicoes(id, instaladas.faixa) - 1 : ronda(id, r),
          ),
          quantidade(instaladas?.faixa ?? c.faixa),
        )
      cena?.placas(
        id,
        instaladas?.placas[condicoes(id, instaladas.faixa) - 1] ?? r.placas[ronda(id, r)]!,
        quantidade(instaladas?.faixa ?? c.faixa),
      )
    }
    cena?.entregue(!!ficha('vento')?.entrega)
  }
  const perto = (id: OficinaDoNico) => oficinaPerto(c.pessoa) === id
  function local(b: Botao) {
    if (!c.podeJogar()) return ''
    const id = oficinaPerto(c.pessoa)
    return id
      ? b('oficinaNico:' + id, oficinas[id].titulo, oficinas[id].icone, 'oficinaNicoLocal')
      : ''
  }
  function gravar(id: OficinaDoNico, f: FichaCorrespondencia) {
    const antes = c.estado.correspondencia
    c.estado.correspondencia = { ...antes, versao: 1, [id]: f }
    if (!c.leitura && !c.salvar()) {
      if (antes) c.estado.correspondencia = antes
      else delete c.estado.correspondencia
      return false
    }
    atualizar()
    c.redesenhar()
    return true
  }
  function calar() {
    if (voz) speechSynthesis.cancel()
    voz = undefined
  }
  c.dlg.addEventListener(
    'close',
    () => {
      if (!c.dlg.open) calar()
    },
    { signal: c.signal },
  )
  c.signal.addEventListener('abort', calar, { once: true })
  function abrir(id: OficinaDoNico, indice = -1) {
    if (!c.podeJogar() || !perto(id)) return false
    atualizar()
    if (aberta !== id) {
      dica = 0
      aviso = ''
    }
    aberta = id
    selecionada = indice
    c.modal('correspondencia', indice < 0 ? null : 'oficinaNico:placa-' + indice)
    return true
  }
  function pista(id: OficinaDoNico, r: Rascunho) {
    const rodada = ronda(id, r),
      v = r.placas[rodada]!
    if (dica < 1) return oficinas[id].convite
    if (dica === 1)
      return id === 'vento'
        ? 'Compare cada seta com a biruta, da primeira guia até a última.'
        : 'Leia do poste mais baixo ao mais alto. As formas têm nomes e contornos diferentes.'
    const resultado = testar(id, c.faixa, v, rodada)
    if (resultado.falha === null) return 'As placas estão prontas. Teste a mensagem.'
    const j = resultado.falha
    if (id === 'vento')
      return (
        'Na guia ' + (j + 1) + ', escolha ' + rotulo(id, rumoDoVento(c.faixa, rodada)[j]!) + '.'
      )
    if (
      c.faixa === 'faisca' ||
      c.faixa === 'explorador' ||
      c.faixa === 'construtor' ||
      c.faixa === 'inventor'
    )
      return 'No poste ' + (j + 1) + ', escolha ' + rotulo(id, sinalDeNico[j]!) + '.'
    return 'No poste ' + (j + 1) + ', use uma forma diferente de ' + rotulo(id, outroPier[j]!) + '.'
  }
  function menu(b: Botao): Menu | undefined {
    const id = aberta
    if (!id) return
    const r = ensaio(id)
    return [
      oficinas[id].titulo,
      painelOficina({
        id,
        r,
        aviso,
        selecionada,
        b,
        dica,
        pista: pista(id, r),
        leitura: c.leitura,
        desfecho: !!ficha(id)?.entrega,
        chegou: !!ficha('vento')?.entrega,
        concluido: !!ficha('cais')?.entrega,
        podeDesfazer: historico[id].length > 0,
      }),
    ]
  }
  function guardarNoDiario(id: OficinaDoNico, r: Rascunho, f: FichaCorrespondencia) {
    if (r.aprovados !== condicoes(id, c.faixa)) return
    const { faixa, placas } = r
    const primeira = f.primeira ?? { faixa, placas }
    if (gravar(id, { primeira, entrega: f.entrega ?? { faixa, placas } })) {
      historico[id].length = 0
      aviso = c.leitura ? 'Experiência concluída nesta visita.' : 'Conquista anotada no Diário.'
      c.modal('correspondencia', 'oficinaNico:reiniciar')
    }
  }
  const comando: Receptores['apoios'] = (id, valor) => {
    if (id !== 'oficinaNico') return continuar
    if (valor === 'vento' || valor === 'cais') return abrir(valor)
    if (
      !aberta ||
      c.dlg.dataset.painel !== 'correspondencia' ||
      !c.dlg.open ||
      !c.podeJogar() ||
      !perto(aberta)
    )
      return
    const chave = aberta,
      anterior = ensaio(chave),
      r = structuredClone(anterior)
    const f = ficha(chave) ?? {}
    const rodada = ronda(chave, r),
      v = r.placas[rodada]!
    const focar = () => c.modal('correspondencia', 'oficinaNico:' + valor)
    calar()
    if (valor === 'ouvir') {
      if (typeof SpeechSynthesisUtterance === 'undefined' || typeof speechSynthesis === 'undefined')
        return
      voz = new SpeechSynthesisUtterance(pista(chave, r))
      voz.lang = 'pt-BR'
      voz.rate = c.faixa === 'faisca' ? 0.85 : 1
      speechSynthesis.speak(voz)
      return
    }
    if (valor === 'pista') {
      dica = Math.min(2, dica + 1)
      return focar()
    }
    if (valor === 'guardar') return guardarNoDiario(chave, r, f)
    if (valor === 'testar') {
      if (r.aprovados === condicoes(chave, c.faixa)) return
      const resultado = testar(chave, c.faixa, v, rodada)
      const primeira = f.primeira ?? { faixa: r.faixa, placas: structuredClone(r.placas) }
      if (resultado.falha === null) r.aprovados++
      if (!gravar(chave, { ...f, rascunho: r, primeira })) return
      const indice = resultado.falha
      selecionada = indice ?? -1
      if (indice !== null) {
        aviso =
          chave === 'vento'
            ? 'O envelope parou na rede da guia ' + (indice + 1) + '. Confira essa direção.'
            : 'Nico esperou na água. Confira a forma no poste ' +
              (indice + 1) +
              (resultado.oculto === null
                ? '.'
                : '. O poste ' + (resultado.oculto + 1) + ' ficou oculto.')
      } else if (r.aprovados < condicoes(chave, c.faixa)) {
        aviso = 'O envelope chegou com o vento inicial. Agora prepare o desvio para a rajada.'
      } else {
        aviso =
          chave === 'vento'
            ? 'O envelope chegou. Guarde a entrega no Diário.'
            : 'O barco confirmou o píer. Guarde os sinais no Diário.'
      }
      cena?.iniciar(chave, indice, n, c.tempo(), c.reduzir())
      if (chave === 'vento' && indice === null && r.aprovados < condicoes(chave, c.faixa))
        cena?.placas(chave, v, n)
      c.dlg.close()
      c.toast(aviso)
      return
    }
    if (valor === 'desfazer') {
      const ultimo = historico[chave].at(-1)
      if (ultimo && gravar(chave, { ...f, rascunho: ultimo })) {
        historico[chave].pop()
        aviso = 'A placa anterior voltou ao lugar.'
        focar()
      }
      return
    }
    if (valor === 'reiniciar') {
      if (gravar(chave, { ...f, rascunho: iniciarRascunho(chave, c.faixa) })) {
        historico[chave].length = 0
        aviso = 'As placas voltaram à posição inicial.'
        selecionada = -1
        dica = 0
        focar()
      }
      return
    }
    if (!valor || !/^placa-[012]$/.test(valor)) return
    const indice = Number(valor.at(-1))
    if (indice >= n || r.aprovados >= condicoes(chave, c.faixa)) return
    v[indice] = (v[indice]! + 1) % 3
    if (gravar(chave, { ...f, rascunho: r })) {
      historico[chave].push(anterior)
      if (historico[chave].length > 24) historico[chave].shift()
      selecionada = indice
      aviso = ''
      focar()
    }
  }
  return {
    comando,
    menu,
    local,
    montar(m: NonNullable<typeof cena>) {
      cena = m
      atualizar()
    },
    desenhar(tempo: number) {
      cena?.atualizar(c.pessoa, tempo, c.reduzir())
    },
    animando: () => cena?.animando() ?? false,
    toque(ray: Parameters<NonNullable<typeof cena>['toque']>[0]) {
      if (!c.podeJogar()) return false
      const alvo = cena?.toque(ray, c.pessoa)
      return !!alvo && abrir(alvo.oficina, alvo.indice)
    },
  }
}
