import { describe, expect, test } from 'bun:test'
import {
  profileMergeOpenRegistrations,
  profileMergeSlimLedger,
} from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'

// Lote M do Sistema Zero Escola: o livro da junção no serviço das escolas. As matrículas abertas do
// livro dizem quais vagas do E6 a repetição acerta; depois da volta, o livro fica enxuto.

const A = '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a'
const B = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'

function enrollment(institutionId: string, registrationId: string, status: string) {
  return {
    table: 'class_enrollments',
    op: 'update' as const,
    key: { id: `${registrationId}-matricula` },
    original: {
      id: `${registrationId}-matricula`,
      institution_id: institutionId,
      registration_id: registrationId,
      status,
      profile_id: 'S',
      class_id: 'turma',
    },
    after: { profile_id: 'F' },
  }
}

describe('o livro da junção no serviço das escolas', () => {
  test('as matrículas abertas, por escola e sem repetir o cadastro', () => {
    const ledger = [
      enrollment(A, 'r1', 'ativa'),
      enrollment(A, 'r1', 'ativa'),
      enrollment(A, 'r2', 'encerrada'),
      enrollment(B, 'r3', 'ativa'),
      {
        table: 'assignment_messages',
        op: 'update' as const,
        key: { id: 'm' },
        original: { institution_id: A, registration_id: 'r9', status: 'ativa' },
        after: {},
      },
    ]
    expect(profileMergeOpenRegistrations(ledger)).toEqual([
      { institutionId: A, registrationIds: ['r1'] },
      { institutionId: B, registrationIds: ['r3'] },
    ])
  })

  test('o livro enxuto guarda só o que a repetição da volta precisa', () => {
    const slim = profileMergeSlimLedger([
      enrollment(A, 'r1', 'ativa'),
      enrollment(A, 'r2', 'encerrada'),
      {
        table: 'assignment_messages',
        op: 'update',
        key: { id: 'm' },
        original: { body: 'Oi, professora' },
        after: {},
      },
    ])
    expect(slim).toEqual([
      {
        table: 'class_enrollments',
        op: 'update',
        key: { id: 'r1-matricula' },
        original: { institution_id: A, registration_id: 'r1', status: 'ativa' },
        after: {},
      },
    ])
    expect(profileMergeOpenRegistrations(slim)).toEqual([
      { institutionId: A, registrationIds: ['r1'] },
    ])
  })
})
