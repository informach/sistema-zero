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
  it('E1: a 0014 tira cortesia, plano e a chave do código; a 0015 tira a tabela dos códigos', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0013_identity_intents_rls_backfill')).toBeGreaterThan(-1)
    expect(at('0014_e1_sem_codigo_cortesia_e_plano')).toBe(
      at('0013_identity_intents_rls_backfill') + 1,
    )
    // A chave estrangeira de `enrollments.code_id` sai na 0014, antes de a 0015 apagar a tabela
    // (o `DROP TABLE ... CASCADE` levaria a chave junto e o `DROP CONSTRAINT` gerado falharia).
    expect(at('0015_e1_sem_tabela_de_codigos')).toBe(at('0014_e1_sem_codigo_cortesia_e_plano') + 1)
    // A 0016 cancela as inscrições que esperavam o pagamento ou a criança (não há mais confirmação).
    expect(at('0016_e1_cancelar_inscricoes_pendentes')).toBe(
      at('0015_e1_sem_tabela_de_codigos') + 1,
    )
  })
  it('E2: a 0017 (gerada) cria as tabelas da escola e a 0018 (as políticas) vem logo depois', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0017_e2_escola_unidade_turma_contrato')).toBe(
      at('0016_e1_cancelar_inscricoes_pendentes') + 1,
    )
    // Tabela nova sem as políticas reprova a bateria: as duas sobem juntas, nesta ordem.
    expect(at('0018_e2_escola_rls')).toBe(at('0017_e2_escola_unidade_turma_contrato') + 1)
  })
  it('E3: a 0019 (gerada) cria a matrícula na turma e a importação; a 0020 (as políticas) vem logo depois', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0019_e3_matricula_importacao')).toBe(at('0018_e2_escola_rls') + 1)
    expect(at('0020_e3_matricula_rls')).toBe(at('0019_e3_matricula_importacao') + 1)
  })
  it('E4: a 0021 (gerada) muda a tarefa e a matrícula, a 0022 (gerada) cria as tabelas e a 0023 (as políticas) vem logo depois', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0021_e4_atividade_da_turma')).toBe(at('0020_e3_matricula_rls') + 1)
    // O único (id, institution_id) da matrícula sai na 0021, antes das FKs compostas da 0022.
    expect(at('0022_e4_atividades_recados_aula')).toBe(at('0021_e4_atividade_da_turma') + 1)
    expect(at('0023_e4_atividades_rls')).toBe(at('0022_e4_atividades_recados_aula') + 1)
  })
  it('M: a 0038 (gerada) cria o livro da junção e a 0039 (as políticas) vem logo depois', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    expect(at('0038_m_juncao_recibos')).toBeGreaterThan(at('0037_zappy_rule_by_band'))
    // Tabela nova sem as políticas reprova a bateria: as duas sobem juntas, nesta ordem.
    expect(at('0039_m_juncao_recibos_rls')).toBe(at('0038_m_juncao_recibos') + 1)
  })
  it('K: a 0024 (gerada) dá o tipo do recado depois das políticas da E4 (a coluna nova não muda)', () => {
    const tags = entries.map((e) => e.tag)
    const at = (tag: string) => tags.indexOf(tag)
    // A 0023 só deixa o espaço mudar as duas colunas de leitura: o `kind` novo nasce fora delas.
    expect(at('0024_k_recado_ajuda')).toBe(at('0023_e4_atividades_rls') + 1)
  })
})
