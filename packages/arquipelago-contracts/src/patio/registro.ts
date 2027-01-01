import { z } from 'zod'
import { EstadoPatioSchema, ProgressoPatioSchema } from '../patio'
import { patio } from './planta'
import { grafo, novo, registrar, resgatar, retomar } from './progresso'
import { inicio, venceu } from './regras'

export const RegistroSchema = z.strictObject({
  revisao: z.int().nonnegative(),
  progresso: ProgressoPatioSchema,
  historico: z.array(EstadoPatioSchema).max(64),
  ultimo: z.uuid().optional(),
})
export type Registro = z.infer<typeof RegistroSchema>
export const OperacaoSchema = z.discriminatedUnion('acao', [
  z.strictObject({ acao: z.literal('descobrir') }),
  z.strictObject({
    acao: z.literal('empurrar'),
    apoio: z.int().min(0).max(48),
    sentido: z.enum(['U', 'R', 'D', 'L']),
  }),
  z.strictObject({ acao: z.literal('desfazer') }),
  z.strictObject({ acao: z.literal('reiniciar') }),
  z.strictObject({ acao: z.literal('resgatar') }),
  z.strictObject({ acao: z.literal('capa'), usar: z.boolean() }),
])
export type Operacao = z.infer<typeof OperacaoSchema>
export const PedidoPatioSchema = z.strictObject({
  revisao: z.int().nonnegative(),
  id: z.uuid(),
  operacao: OperacaoSchema,
})
export type PedidoPatio = z.infer<typeof PedidoPatioSchema>
export const primeiro = (): Registro => ({ revisao: 0, progresso: novo(), historico: [] })
export function lerRegistro(raw: unknown): Registro {
  const r = RegistroSchema.parse(raw)
  const p = retomar(r.progresso)
  if (r.historico.length) {
    const sala = patio.salas[p.concluidos]
    if (!sala || !p.tentativa || r.historico.some((e) => !grafo(sala).custo(e) || venceu(sala, e)))
      throw Error('Histórico incompatível')
  }
  return r
}
// A revisão é a pré-condição de cada comando. O cliente nunca envia casas de destino ou prêmios.
export function aplicar(r: Registro, pedido: PedidoPatio): Registro | null {
  const { operacao: o, id, revisao } = pedido
  if (id === r.ultimo) return r
  if (revisao !== r.revisao) return null
  const p = r.progresso,
    prox = { ...r, revisao: revisao + 1, ultimo: id }
  if (o.acao === 'descobrir')
    return p.descoberto ? null : { ...prox, progresso: { ...p, descoberto: true } }
  if (!p.descoberto) return null
  if (o.acao === 'resgatar') {
    const premio = resgatar(p)
    return premio === p ? null : { ...prox, progresso: premio }
  }
  if (o.acao === 'capa')
    return p.insigniaRecolhida ? { ...prox, progresso: { ...p, usarNaCapa: o.usar } } : null
  const sala = patio.salas[p.concluidos]
  if (!sala) return null
  if (o.acao === 'reiniciar')
    return { ...prox, progresso: { ...p, tentativa: undefined }, historico: [] }
  if (o.acao === 'desfazer') {
    const e = r.historico.at(-1)
    return e
      ? { ...prox, progresso: registrar(p, sala, e), historico: r.historico.slice(0, -1) }
      : null
  }
  const apoio = { ...(p.tentativa?.estado ?? inicio(sala)), p: o.apoio }
  const passo = grafo(sala).jogar(apoio, o.sentido)
  if (!passo?.peca) return null
  const progresso = registrar(p, sala, passo.estado)
  return {
    ...prox,
    progresso,
    historico: progresso.tentativa ? [...r.historico.slice(-63), apoio] : [],
  }
}
