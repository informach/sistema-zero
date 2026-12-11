import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { Database } from './db'
import { helpRoutes } from './schema'

/**
 * Conversa de ajuda cuja dona é uma escola (F2 da P1-14, 10/12/2026): a ajuda pedida na oficina de
 * uma turma da escola. Só a escola a atende (a educadora, no app Escola) e a família a lê nos
 * Recados; a equipe do Sistema Zero não a vê na Caixa da equipe nem a abre pelo id (decisão da
 * dona). Casos protegidos (cobrança, privacidade, denúncia) vão pelos canais formais e nunca viram
 * rota de escola.
 *
 * `conversationId` é a coluna da conversa com o apelido da consulta (`sql\`c.id\``). Não passe a
 * coluna do Drizzle numa seleção de tabela única: ali ela perde o nome da tabela e a subconsulta
 * passaria a comparar a coluna da própria `help_routes`.
 */
export const schoolOwnedHelpConversation = (conversationId: SQL) =>
  sql<boolean>`exists(select 1 from ${helpRoutes} owned where owned.conversation_id=${conversationId} and owned.owner_kind='institution')`

type Reader = Pick<Database, 'select'>

/** A mesma régua para uma conversa só, pelo id (abrir, responder, marcar como lida). */
export async function isSchoolOwnedHelpConversation(tx: Reader, conversationId: string) {
  const [owned] = await tx
    .select({ conversationId: helpRoutes.conversationId })
    .from(helpRoutes)
    .where(
      and(eq(helpRoutes.conversationId, conversationId), eq(helpRoutes.ownerKind, 'institution')),
    )
    .limit(1)
  return owned !== undefined
}
