import {
  type CompraDeInsumos,
  CompraDeInsumosSchema,
  diaDeSaoPaulo,
  type EntregarPedido,
  EntregarPedidoSchema,
  type Insumo,
  type ItensDaVenda,
  type MoradorDoPedido,
  prepararEntregaDeInsumos,
  prepararEntregaDoPedido,
  prepararVendaNaFeira,
  type ResultadoDaCompraDeInsumos,
  ResultadoDaCompraDeInsumosSchema,
  type ResultadoDaVenda,
  ResultadoDaVendaSchema,
  type ResultadoDoPedido,
  ResultadoDoPedidoSchema,
  type Salvamento,
  type VenderNaFeira,
  VenderNaFeiraSchema,
} from '@sistemazero/arquipelago-contracts'
import { mesmosDados } from '../conciliar-salvamento'
import { RespostaDeSalvamentoError, VendaRecusadaNoServicoError } from './erros'
import type { Transicao } from './revisao'
import type { transporteDaFila } from './transporte'
export type ResultadoDaOperacao = ResultadoDaCompraDeInsumos | ResultadoDoPedido | ResultadoDaVenda
export type NovaOperacao =
  | { item: Insumo; quantidade: number }
  | { morador: MoradorDoPedido }
  | { venda: ItensDaVenda }
export type Comando =
  | { tipo: 'compra'; pedido: CompraDeInsumos }
  | { tipo: 'entrega'; pedido: EntregarPedido }
  | { tipo: 'venda'; pedido: VenderNaFeira }

export function prepararComando(
  nova: NovaOperacao,
  local: Salvamento,
  revisaoBase: number,
  agora: Date,
): Comando {
  if ('venda' in nova) {
    if (!prepararVendaNaFeira(local, nova.venda).ok)
      throw new Error('Confira os pratos da mochila antes de vender.')
    const pedido = VenderNaFeiraSchema.parse({
      versao: 1,
      chave: crypto.randomUUID(),
      revisaoBase,
      dia: diaDeSaoPaulo(agora),
      itens: nova.venda,
    })
    return { tipo: 'venda', pedido }
  }
  if ('morador' in nova) {
    const dia = diaDeSaoPaulo(agora)
    const p = local.moradores[nova.morador].pedido
    if (!p || p.dia !== dia || !prepararEntregaDoPedido(local, nova.morador, dia).ok)
      throw new Error('Confira os itens e o pedido de hoje antes de entregar.')
    const pedido = EntregarPedidoSchema.parse({
      versao: 1,
      chave: crypto.randomUUID(),
      revisaoBase,
      morador: nova.morador,
      dia,
      pedido: p.id,
    })
    return { tipo: 'entrega', pedido }
  }
  const pedido = CompraDeInsumosSchema.parse({
    versao: 1,
    chave: crypto.randomUUID(),
    revisaoBase,
    ...nova,
  })
  if (!prepararEntregaDeInsumos(local, pedido).ok)
    throw new Error('Não há espaço para guardar a compra inteira.')
  return { tipo: 'compra', pedido }
}
interface Confirmacao {
  resultado: ResultadoDaOperacao
  preparar?: Transicao
}
export async function solicitar(
  comando: Comando,
  revisao: number,
  buscar: ReturnType<typeof transporteDaFila>['buscar'],
  descartar: () => Promise<void>,
): Promise<Confirmacao> {
  if (comando.tipo === 'compra') {
    const pedido = comando.pedido
    const r = await buscar('/insumos/comprar', 'POST', pedido)
    if (r.status !== 200) {
      const erro = r.corpo as { error?: { code?: unknown } } | null
      if (
        (r.status === 409 && erro?.error?.code === 'COMPRA_BASE_DESATUALIZADA') ||
        (r.status === 422 && erro?.error?.code === 'COMPRA_BASE_SEM_ESPACO') ||
        (r.status === 423 && erro?.error?.code === 'COMPRA_PENDENTE')
      ) {
        // Estes códigos provam que esta chave não foi reservada nem enviada à carteira.
        await descartar()
      }
      throw new RespostaDeSalvamentoError(r.status)
    }
    const resultado = ResultadoDaCompraDeInsumosSchema.parse(r.corpo)
    if (
      !mesmosDados(resultado.pedido, pedido) ||
      resultado.situacao === 'pendente' ||
      resultado.guardado.revisao < revisao
    )
      throw new Error('A confirmação da compra não corresponde ao pedido.')
    return {
      resultado,
      preparar:
        resultado.situacao === 'entregue'
          ? (s) => {
              const r = prepararEntregaDeInsumos(s, pedido)
              return r.ok ? r.salvamento : null
            }
          : undefined,
    }
  }
  if (comando.tipo === 'entrega') {
    const pedido = comando.pedido
    const r = await buscar('/pedidos/entregar', 'POST', pedido)
    if (r.status !== 200) {
      const erro = r.corpo as { error?: { code?: unknown } } | null
      if (
        (r.status === 409 && erro?.error?.code === 'PEDIDO_BASE_RECUSADO') ||
        (r.status === 423 && erro?.error?.code === 'COMPRA_PENDENTE')
      ) {
        await descartar()
      }
      throw new RespostaDeSalvamentoError(r.status)
    }
    const resultado = ResultadoDoPedidoSchema.parse(r.corpo)
    if (!mesmosDados(resultado.pedido, pedido) || resultado.guardado.revisao < revisao)
      throw new Error('A confirmação não corresponde à entrega do pedido.')
    return {
      resultado,
      preparar: (s) => {
        if (s.moradores[pedido.morador].pedido?.id !== pedido.pedido) return null
        const r = prepararEntregaDoPedido(s, pedido.morador, pedido.dia)
        return r.ok ? r.salvamento : null
      },
    }
  }
  {
    const c = comando.pedido
    const r = await buscar('/feira/vender', 'POST', c)
    if (r.status !== 200) {
      const erro = r.corpo as { error?: { code?: unknown } } | null
      const codigo = typeof erro?.error?.code === 'string' ? erro.error.code : null
      if (
        (r.status === 409 && (codigo === 'VENDA_BASE_RECUSADA' || codigo === 'VENDA_REPETIDA')) ||
        (r.status === 423 && codigo === 'COMPRA_PENDENTE')
      ) {
        // Estes códigos provam que esta chave não consumiu os pratos nem foi à carteira.
        await descartar()
      }
      throw new VendaRecusadaNoServicoError(r.status, codigo)
    }
    const resultado = ResultadoDaVendaSchema.parse(r.corpo)
    if (!mesmosDados(resultado.venda, c) || resultado.guardado.revisao < revisao)
      throw new Error('A confirmação não corresponde à venda na feira.')
    return {
      resultado,
      preparar: (s) => {
        const r = prepararVendaNaFeira(s, c.itens)
        return r.ok ? r.salvamento : null
      },
    }
  }
}
