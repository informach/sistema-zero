import { lerRegistro, type Registro } from '@sistemazero/arquipelago-contracts/patio/registro'
import { and, eq } from 'drizzle-orm'
import type { ArmazemPatio } from '../../../application/patio'
import type { Database } from './db'
import { patios } from './schema'

export class DrizzlePatio implements ArmazemPatio {
  constructor(private readonly db: Database) {}
  async ler(perfilId: string) {
    const [linha] = await this.db.select().from(patios).where(eq(patios.perfilId, perfilId))
    if (!linha) return null
    const r = lerRegistro(linha.dados)
    if (linha.revisao !== r.revisao) throw Error('Revisão do Pátio incompatível')
    return r
  }
  async substituir(perfilId: string, base: number, dados: Registro) {
    const valores = { revisao: dados.revisao, dados, atualizadoEm: new Date() }
    const condicao = and(eq(patios.perfilId, perfilId), eq(patios.revisao, base))
    const retorno = { revisao: patios.revisao }
    const linhas =
      base === 0
        ? await this.db
            .insert(patios)
            .values({ ...valores, perfilId })
            .onConflictDoNothing()
            .returning(retorno)
        : await this.db.update(patios).set(valores).where(condicao).returning(retorno)
    return linhas.length === 1
  }
}
