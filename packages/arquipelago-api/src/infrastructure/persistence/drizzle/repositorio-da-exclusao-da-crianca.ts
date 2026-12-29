import {
  type LearnerRemovalPeerReceipt,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import {
  ExclusaoEmConflitoError,
  type JanelaDoProposito,
  PropositoIndisponivelError,
  type RepositorioDaExclusao,
} from '../../../application/exclusao-da-crianca'
import type { Database } from './db'
import { recibosDaExclusaoDaCrianca } from './schema'

/** A versão da regra do que este par apaga. Mudou a regra, muda a versão. */
export const POLITICA_DO_JOGO = 'arquipelago-learner-v1'

/** Colunas que guardam o perfil da criança fora de `jogador_id` (as duas caem com o salvamento). */
const OUTRAS_COLUNAS = ['perfil_id', 'perfil_anfitriao'] as const

/**
 * Apaga o jogo da criança: o salvamento e tudo o que tem `jogador_id` dela, achado no catálogo do
 * Postgres (tabela nova entra sem mexer aqui). As tabelas sem cascata saem antes do salvamento.
 *
 * Perfil-padrão legado com o UUID da conta de quem pediu: o salvamento do adulto tem a mesma
 * chave e não se distingue. Nada sai; tudo vai a `retained` e a equipe confere.
 */
export class DrizzleRepositorioDaExclusaoDaCrianca implements RepositorioDaExclusao {
  constructor(
    private readonly db: Database,
    private readonly relogio: () => Date = () => new Date(),
  ) {}

  async apagar(
    entrada: LearnerRemovalPeerRequest,
    janela: JanelaDoProposito,
  ): Promise<LearnerRemovalPeerReceipt> {
    const pedido = LearnerRemovalPeerRequestSchema.parse(entrada)
    if (pedido.namespace !== 'arquipelago') throw new ExclusaoEmConflitoError()
    const P = pedido.target.profileId,
      hashDoPedido = sha256Hex(
        JSON.stringify({ purpose: 'learner_removal_peer_request_v1', command: pedido }),
      )
    return this.db.transaction(async (tx) => {
      const prazo = async () => {
        const resta = janela.validoAte - janela.conferir()
        if (resta <= 0) throw new PropositoIndisponivelError()
        await tx.execute(
          sql`select set_config('statement_timeout',${`${resta}ms`},true),set_config('lock_timeout',${`${resta}ms`},true)`,
        )
      }
      await prazo()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`learner-removal-peer:${pedido.operationId}`},0))`,
      )
      await prazo()
      const [repetido] = await tx
        .select()
        .from(recibosDaExclusaoDaCrianca)
        .where(eq(recibosDaExclusaoDaCrianca.operacaoId, pedido.operationId))
      if (repetido) {
        if (repetido.hashDoPedido !== hashDoPedido || repetido.perfilId !== P)
          throw new ExclusaoEmConflitoError()
        return repetido.recibo
      }
      // A mesma trava dos escritores: a linha do salvamento primeiro.
      await prazo()
      await tx.execute(
        sql`select 1 from arquipelago.salvamentos where jogador_id=${P}::uuid for update`,
      )
      await prazo()
      const tabelas = (
        await tx.execute<{ tabela: string; coluna: string }>(
          sql`select table_name as tabela, column_name as coluna from information_schema.columns
            where table_schema='arquipelago' and table_name not in ('salvamentos', 'recibos_da_exclusao_da_crianca')
              and column_name in ('jogador_id', ${OUTRAS_COLUNAS[0]}, ${OUTRAS_COLUNAS[1]})
            order by table_name, column_name`,
        )
      ).map((linha) => ({ tabela: linha.tabela, coluna: linha.coluna }))
      const deleted: Record<string, number> = {},
        retained: Record<string, number> = {}
      if (P === janela.pedidoPor) {
        for (const { tabela, coluna } of [
          ...tabelas,
          { tabela: 'salvamentos', coluna: 'jogador_id' },
        ]) {
          await prazo()
          const [linha] = await tx.execute<{ n: number }>(
            sql`select count(*)::int as n from ${sql.identifier('arquipelago')}.${sql.identifier(tabela)} where ${sql.identifier(coluna)}=${P}::uuid`,
          )
          if (linha?.n)
            retained[`ambiguous_${tabela}`] = (retained[`ambiguous_${tabela}`] ?? 0) + linha.n
        }
      } else {
        for (const { tabela, coluna } of [
          ...tabelas,
          { tabela: 'salvamentos', coluna: 'jogador_id' },
        ]) {
          await prazo()
          const apagadas = await tx.execute(
            sql`delete from ${sql.identifier('arquipelago')}.${sql.identifier(tabela)} where ${sql.identifier(coluna)}=${P}::uuid returning 1`,
          )
          if (apagadas.length) deleted[tabela] = (deleted[tabela] ?? 0) + apagadas.length
        }
      }
      const agora = this.relogio()
      const base = {
        namespace: 'arquipelago' as const,
        operationId: pedido.operationId,
        target: pedido.target,
        state: 'peer_purged' as const,
        purposeHash: pedido.expectedPurposeHash,
        policy: POLITICA_DO_JOGO,
        completedAt: agora.toISOString(),
        deleted,
        queued: {},
        retained,
        held: {},
      }
      const recibo: LearnerRemovalPeerReceipt = {
        ...base,
        receiptHash: learnerRemovalPeerReceiptHash(base),
      }
      await prazo()
      await tx.insert(recibosDaExclusaoDaCrianca).values({
        operacaoId: pedido.operationId,
        perfilId: P,
        hashDoPedido,
        recibo,
        concluidoEm: agora,
      })
      janela.conferir()
      return recibo
    })
  }
}
