import { Ativa, type Publicar } from '@sistemazero/molda-cenarios-core/composicao'
import { sql } from 'drizzle-orm'
import {
  CenarioDesatualizadoError,
  CenarioInvalidoError,
} from '../../../domain/cenarios/cenarios.errors'
import type { Database } from './db'

// Uma linha imutável por revisão do par de ilhas. Não há atualização dos saves.
export class RevisoesDaAventura {
  constructor(private db: Database) {}
  async recentes(limite: number) {
    const linhas = await this.db.execute(
      sql`select manifesto from members.cenario_aventura order by revisao desc limit ${limite}`,
    )
    return Array.from(linhas, (r) => Ativa.parse(r.manifesto))
  }
  async gravar(autor: string, pedido: Publicar, ativa: Ativa) {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(736341059)`)
      const [previa] = await tx.execute(
        sql`select manifesto,autor=${autor}::uuid and pedido=${JSON.stringify(pedido)}::jsonb as igual from members.cenario_aventura where operacao=${pedido.operacao}`,
      )
      if (previa) {
        if (!previa.igual) throw new CenarioInvalidoError(['Operação já usada'])
        return Ativa.parse(previa.manifesto)
      }
      const [topo] = await tx.execute(
        sql`select coalesce(max(revisao),0) as revisao from members.cenario_aventura`,
      )
      const atual = Number(topo!.revisao)
      if (atual !== pedido.esperada || ativa.revisao !== atual + 1)
        throw new CenarioDesatualizadoError(atual)
      if ('cenario' in pedido) {
        const [fonte] = await tx.execute(
          sql`select revisao from members.cenario_cenarios where id=${pedido.cenario} for share`,
        )
        if (!fonte || fonte.revisao !== pedido.revisao)
          throw new CenarioDesatualizadoError(Number(fonte?.revisao ?? 0))
      }
      await tx.execute(
        sql`insert into members.cenario_aventura(revisao,operacao,autor,pedido,manifesto) values(${ativa.revisao},${pedido.operacao},${autor},${JSON.stringify(pedido)}::jsonb,${JSON.stringify(ativa)}::jsonb)`,
      )
      return ativa
    })
  }
}
