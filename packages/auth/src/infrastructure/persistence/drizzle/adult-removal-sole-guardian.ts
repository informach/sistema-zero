import { sql } from 'drizzle-orm'
import type { AdultRemovalSoleGuardianCheck } from '../../../domain/ports/adult-removal-case.port'
import { AdultRemovalSoleGuardianError } from '../../../domain/user/adult-removal-case.errors'
import type { Database } from './db'

/**
 * Recusa a remoção do adulto que é o único responsável ativo de alguma criança ativa (07/12/2026,
 * decisão da direção). Outro responsável ativo, com a conta ativa, mantém a criança acompanhada;
 * sem ele, a criança ficaria sem ninguém e sem estudo. Leitura antes da análise e da confirmação
 * (os serviços chamam): a janela entre a leitura e a transação do repositório é curta e, se o outro
 * responsável sair nela, a criança fica preservada como antes desta regra (família fechada).
 */
export class DrizzleAdultRemovalSoleGuardianCheck implements AdultRemovalSoleGuardianCheck {
  constructor(private readonly db: Database) {}

  async assertNotSoleGuardian(accountId: string) {
    const [row] = await this.db.execute<{ children: number }>(sql`
      select count(distinct g.profile_id)::int as children
        from auth.profile_guardians g
        join auth.profiles p on p.id = g.profile_id
       where g.user_id = ${accountId}::uuid
         and g.state = 'active'
         and p.status = 'active'
         and not exists (
           select 1
             from auth.profile_guardians o
             join auth.users u on u.id = o.user_id
            where o.profile_id = g.profile_id
              and o.user_id <> ${accountId}::uuid
              and o.state = 'active'
              and u.status = 'active'
         )`)
    const children = row?.children ?? 0
    if (children > 0) throw new AdultRemovalSoleGuardianError(children)
  }
}
