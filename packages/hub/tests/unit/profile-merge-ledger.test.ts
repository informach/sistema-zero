import { describe, expect, test } from 'bun:test'
import {
  authorshipEntry,
  countRows,
  ledgerEntities,
  ownershipUnchanged,
  type ProfileMergeHubLedgerRow,
} from '../../src/infrastructure/persistence/drizzle/profile-merge-ledger'

// Lote M do Sistema Zero Escola: o livro da junção no Hub. A volta anda por entidade e compara só as
// colunas de dono (uma edição depois da junção não prende a entidade em F).

const S = '22222222-2222-4222-8222-222222222222'
const F = '33333333-3333-4333-8333-333333333333'
const THREAD = '44444444-4444-4444-8444-444444444444'

describe('o livro da junção no Hub', () => {
  test('o tópico e os vínculos de sujeito dele são uma entidade só', () => {
    expect(authorshipEntry('threads', { id: THREAD })).toEqual({
      entity: `thread:${THREAD}`,
      key: { id: THREAD },
    })
    expect(
      authorshipEntry('general_content_subjects', { target_kind: 'thread', target_id: THREAD }),
    ).toEqual({
      entity: `thread:${THREAD}`,
      key: { target_kind: 'thread', target_id: THREAD },
    })
    expect(
      authorshipEntry('learning_publication_subjects', {
        target_kind: 'thread',
        target_id: THREAD,
      }).entity,
    ).toBe(`thread:${THREAD}`)
    expect(authorshipEntry('comments', { id: THREAD }).entity).toBe(`comment:${THREAD}`)
  })

  test('só as colunas de dono contam: a edição depois da junção não muda o dono', () => {
    const after = { id: THREAD, author_id: F, title: 'Antes', comment_count: 0 }
    expect(
      ownershipUnchanged('threads', { ...after, title: 'Depois', comment_count: 3 }, after),
    ).toBe(true)
    expect(ownershipUnchanged('threads', { ...after, author_id: S }, after)).toBe(false)
    expect(ownershipUnchanged('threads', undefined, after)).toBe(false)
    // A proveniência (jsonb) com as chaves em outra ordem é a mesma.
    const subject = {
      subject_id: F,
      creator_account_snapshot_id: S,
      subject_provenance: { a: 1, b: { c: 2, d: 3 } },
      subject_created_at: '2025-01-01T00:00:00.000000Z',
      subject_hash: 'f'.repeat(64),
      accepted_at: '2026-01-01',
    }
    expect(
      ownershipUnchanged(
        'general_content_subjects',
        { ...subject, subject_provenance: { b: { d: 3, c: 2 }, a: 1 }, accepted_at: 'outra' },
        subject,
      ),
    ).toBe(true)
    expect(
      ownershipUnchanged(
        'general_content_subjects',
        { ...subject, subject_hash: 'e'.repeat(64) },
        subject,
      ),
    ).toBe(false)
    // O jogo do mural: a decisão da professora depois da junção não conta, o dono conta.
    const post = { id: THREAD, profile_id: F, status: 'esperando' }
    expect(ownershipUnchanged('school_wall_posts', { ...post, status: 'aprovado' }, post)).toBe(
      true,
    )
  })

  test('as entidades voltam na ordem inversa, com as linhas juntas', () => {
    const row = (entity: string, table: ProfileMergeHubLedgerRow['table']) =>
      ({ entity, table, key: {}, original: {}, after: {} }) as ProfileMergeHubLedgerRow
    const ledger = [
      row('wall_swap:a.b', 'school_wall_posts'),
      row('wall_swap:a.b', 'school_wall_posts'),
      row('wall:x', 'school_wall_posts'),
      row(`thread:${THREAD}`, 'general_content_subjects'),
      row(`thread:${THREAD}`, 'threads'),
    ]
    const entities = ledgerEntities(ledger)
    expect(entities.map((entity) => [entity.entity, entity.rows.length])).toEqual([
      [`thread:${THREAD}`, 2],
      ['wall:x', 1],
      ['wall_swap:a.b', 2],
    ])
    const bucket: Record<string, number> = {}
    countRows(bucket, entities[0]?.rows ?? [])
    countRows(bucket, entities[2]?.rows ?? [])
    expect(bucket).toEqual({ general_content_subjects: 1, threads: 1, school_wall_posts: 2 })
  })
})
