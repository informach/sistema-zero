import { sql } from 'drizzle-orm'
import { check, index, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { multiplayer } from './schema'

const instant = (name: string) => timestamp(name, { withTimezone: true })

/**
 * MP-55: a lápide de quem foi excluído. Uma linha por pessoa (o id da conta adulta, que também é o
 * perfil adulto, ou o perfil da criança), gravada ANTES de qualquer fechamento ou apagamento e
 * NUNCA apagada (guarda da 0029). Enquanto ela existir, os gatilhos recusam sala, lugar, convite,
 * pedido, vínculo e bilhete novos para a pessoa (`subject_purged`), inclusive por evento atrasado.
 *
 * - `scope`: `account` também cobre as sessões da conta (lugares de crianças que entraram pelo
 *   aparelho dela); `profile` só o perfil.
 * - `first_swept_at`: o primeiro apagamento terminou (sem ele, a varredura tenta de novo: a linha é
 *   a fila durável do apagamento).
 * - `second_sweep_due` / `second_swept_at`: a segunda varredura, depois dos prazos dos bilhetes,
 *   reservas, retomadas e do diário das salas que ainda estavam abertas.
 * - `mirrored_at`: a cópia da lápide no armazenamento privado (fora do banco), que volta ao banco
 *   antes de o nó ficar pronto depois de uma restauração de backup.
 *
 * Só ids (pseudônimos), a origem e os instantes: nenhum nome, apelido ou contato.
 */
export const subjectPurges = multiplayer.table(
  'subject_purges',
  {
    subjectId: uuid('subject_id').primaryKey(),
    scope: text('scope', { enum: ['account', 'profile'] }).notNull(),
    source: text('source', {
      enum: ['account_purge', 'adult_removal', 'learner_removal', 'guest_removal', 'restore'],
    }).notNull(),
    fencedAt: instant('fenced_at').notNull(),
    firstSweptAt: instant('first_swept_at'),
    secondSweepDue: instant('second_sweep_due').notNull(),
    secondSweptAt: instant('second_swept_at'),
    mirroredAt: instant('mirrored_at'),
  },
  (t) => [
    check('subject_purge_scope_allowed', sql`(${t.scope} in ('account','profile')) is true`),
    check(
      'subject_purge_source_allowed',
      sql`(${t.source} in ('account_purge','adult_removal','learner_removal','guest_removal','restore')) is true`,
    ),
    check(
      'subject_purge_order',
      sql`(${t.secondSweepDue} > ${t.fencedAt} and (${t.firstSweptAt} is null or ${t.firstSweptAt} >= ${t.fencedAt}) and (${t.secondSweptAt} is null or (${t.firstSweptAt} is not null and ${t.secondSweptAt} >= ${t.firstSweptAt}))) is true`,
    ),
    // As linhas com trabalho pendente, sem varrer a tabela inteira.
    index('subject_purge_pending_idx').on(t.secondSweepDue).where(sql`${t.secondSweptAt} is null`),
  ],
)
