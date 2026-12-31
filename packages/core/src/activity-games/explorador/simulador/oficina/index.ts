import type { AgeBand } from '../../../../age-bands/vocabulary'
import { cestaDoDia, compraDoDia, diaDaOficina } from './cenarios'
import { type Plano, pedidos, simular } from './negocio'

export * from './praticas'
export * from './tarefas'
export { diaDaOficina }

import { desafio } from './projetos'

export * from './negocio'
export * from './projetos'
export * from './rodada'
export const frutas = ['maçã', 'banana', 'uva']
export const moedas = (t: string) => frutas.indexOf(t) + 1
export const totalCesta = (c: string[]) => c.reduce((n, t) => n + moedas(t), 0)
export const compras = [
  {
    texto: 'Duas frutas diferentes por até 3 moedas.',
    limite: 3,
    quantidade: 2,
    ate: true,
    regra: 'variadas',
    item: undefined,
  },
  {
    texto: 'Duas frutas iguais por 4 moedas.',
    limite: 4,
    quantidade: 2,
    ate: false,
    regra: 'iguais',
    item: undefined,
  },
  {
    texto: 'Três frutas por 5 moedas, com uva.',
    limite: 5,
    quantidade: 3,
    ate: false,
    regra: 'com',
    item: 'uva',
  },
] as const satisfies readonly Omit<ReturnType<typeof compraDoDia>, 'conferir'>[]
export const cestaPedida = (dia: number) => (dia < 3 ? pedidos[dia]! : cestaDoDia(dia))
export const compraPedida = (dia: number) => (dia < 3 ? compras[dia]! : compraDoDia(dia))
export function conferirPedido(quitanda: boolean, dia: number, cesta: string[]) {
  if (quitanda) {
    const compra = compraPedida(dia)
    const { quantidade, limite } = compra
    if (cesta.length !== quantidade) return 'Confira quantas frutas faltam.'
    if (dia >= 3) return compraDoDia(dia).conferir(cesta, totalCesta(cesta))
    if (totalCesta(cesta) > limite)
      return 'Passou do valor! Troque uma fruta por outra mais barata.'
    if (dia === 0 && cesta[0] === cesta[1]) return 'O cliente quer dois tipos de fruta.'
    if (dia === 1 && cesta[0] !== cesta[1]) return 'As duas frutas precisam ser iguais.'
    if (dia === 2 && !cesta.includes('uva')) return 'O cliente pediu um cacho de uvas.'
    if (dia > 0 && totalCesta(cesta) < limite) return 'Ainda faltam moedas para completar o valor.'
    return ''
  }
  const pedido = cestaPedida(dia)
  const falta = pedido.find(
    (t) => cesta.filter((x) => x === t).length < pedido.filter((x) => x === t).length,
  )
  return falta
    ? `${falta === 'uva' ? 'Falta um cacho de uvas.' : `Falta uma ${falta}.`} Troque uma fruta!`
    : ''
}
export function valido(p: Plano, v: boolean) {
  return (
    p &&
    Number.isInteger(p.quantidade) &&
    p.quantidade >= 1 &&
    p.quantidade <= (v ? 180 : 20) &&
    (!v || p.quantidade % 10 === 0) &&
    Number.isInteger(p.preco) &&
    p.preco >= (v ? 3 : 1) &&
    p.preco <= (v ? 8 : 6) &&
    typeof p.divulgar === 'boolean'
  )
}

// Uma rodada guiada é independente da partida livre e das economias de rodadas anteriores.
export function capitalInicial(faixa: AgeBand, dia: number) {
  return faixa === 'visionario' ? 400 : dia >= 2 ? 40 : 20
}
export function respostaOficina(
  faixa: AgeBand,
  dados: { cesta: string[]; plano: Plano; escolhas: [number, number] },
) {
  if (faixa === 'faisca' || faixa === 'explorador') return dados.cesta.join(',')
  if (faixa === 'construtor' || faixa === 'visionario') {
    const { quantidade, preco, divulgar } = dados.plano
    return [quantidade, preco, Number(divulgar)].join(',')
  }
  return dados.escolhas.map((x) => (x < 0 ? '' : x)).join(',')
}
/** O registro contém decisões. A máquina refaz o teste, o custo e a meta. */
export function resolveuOficina(faixa: AgeBand, rodada: number, valor: string, scenario?: number) {
  if (
    (![0, 1, 2].includes(rodada) &&
      !(faixa === 'arquiteto' && scenario === undefined && [3, 4].includes(rodada))) ||
    (scenario !== undefined && (!Number.isInteger(scenario) || scenario < 1 || scenario > 18))
  )
    return false
  const dia = diaDaOficina({ round: rodada + 1, scenario })
  const itens = valor === '' ? [] : valor.split(',')
  if (faixa === 'faisca' || faixa === 'explorador') {
    if (
      !itens.every((t) => frutas.includes(t)) ||
      (faixa === 'faisca' && itens.length !== cestaPedida(dia).length)
    )
      return false
    return !conferirPedido(faixa === 'explorador', dia, itens)
  }
  if (faixa === 'construtor' || faixa === 'visionario') {
    if (!/^[1-9][0-9]{0,2},[1-8],[01]$/.test(valor)) return false
    const v = faixa === 'visionario'
    const plano = {
      quantidade: Number(itens[0]),
      preco: Number(itens[1]),
      divulgar: itens[2] === '1',
    }
    if (!valido(plano, v) || (!v && plano.divulgar)) return false
    const caixa = capitalInicial(faixa, dia)
    const r = simular(v, dia, plano, caixa)
    return r.meta && r.custo <= caixa
  }
  if (!/^[0-2],[0-2]$/.test(valor)) return false
  return desafio(faixa, dia).testar(Number(itens[0]), Number(itens[1])).recado === ''
}
