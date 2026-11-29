import { describe, expect, it } from 'bun:test'
import journal from '../../src/infrastructure/persistence/drizzle/migrations/meta/_journal.json'

/**
 * GUARDA do incidente 03/08/2026 do monorepo (migration pulada em silêncio).
 *
 * O drizzle aplica só as migrations com `when` ACIMA da marca d'água (o
 * `created_at` da última registrada em `drizzle.institutions_migrations`). Uma
 * migration com carimbo MENOR que a anterior é **pulada em silêncio**: o
 * `db:migrate` do preDeploy sai com código 0, o deploy segue, e o serviço vai
 * ao ar consultando uma coluna que não existe.
 *
 * Este teste transforma essa falha silenciosa de RUNTIME num vermelho de CI.
 * (Cópia do guard do members/referrals — regra: carimbo é RELÓGIO, não numeração.)
 */
describe('journal de migrations', () => {
  const entries = journal.entries as Array<{ idx: number; when: number; tag: string }>

  it('tem carimbos ESTRITAMENTE crescentes (senão o drizzle pula em silêncio)', () => {
    const foraDeOrdem = entries
      .map((entry, i) => ({ entry, anterior: entries[i - 1] }))
      .filter(({ entry, anterior }) => anterior !== undefined && entry.when <= anterior.when)
      .map(
        ({ entry, anterior }) =>
          `${entry.tag} (when=${entry.when}) não é maior que ${anterior?.tag} (when=${anterior?.when})`,
      )
    expect(foraDeOrdem).toEqual([])
  })

  it('numera na mesma ordem dos carimbos', () => {
    expect(entries.map((e) => e.idx)).toEqual(
      [...entries].sort((a, b) => a.when - b.when).map((e) => e.idx),
    )
  })
  it('lote 18: a 0009 (gerada) e a 0010 (as políticas) vêm logo depois da 0008', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0009_assignments')).toBe(at('0008_mural_rls') + 1)
    expect(at('0010_assignments_rls')).toBe(at('0009_assignments') + 1)
    // Revisão do lote 18: a espera entre as tentativas de gravar o resultado (só a coluna).
    expect(at('0011_assignment_retry')).toBe(at('0010_assignments_rls') + 1)
  })
})
