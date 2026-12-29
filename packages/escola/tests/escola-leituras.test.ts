import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Revisão da A2: as leituras de Server Component (`server/school-reads.ts`). Um 200 com o corpo
 * sem a parte que a tela usa (a escola sem `school`, a lista sem o array) é erro daquela parte, e a
 * página mostra o cartão de erro dela em vez de quebrar. A borda é dublê.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
let reply: { status: number; body: unknown }
const shellMock = {
  shell: { gateway: { gatewayFetchReadonly: async () => reply } },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
const reads = await import('../src/server/school-reads')
const { loadUnitData } = await import('../src/server/unit-data')

const unidade = {
  institution: { id: ESCOLA, name: 'Escola Ipê Amarelo', unitName: null, status: 'em_uso' },
  role: 'gestao',
  activeYear: null,
  seats: null,
  teachers: null,
}

beforeEach(() => {
  reply = { status: 200, body: { school: unidade } }
})

describe('revisão da A2: o corpo que não tem o que a tela usa é erro', () => {
  test('a escola sem `school` (ou sem a instituição) não é ok', async () => {
    expect((await reads.readUnit(ESCOLA)).ok).toBe(true)
    for (const body of [{}, { ok: true }, { school: null }, { school: { role: 'gestao' } }]) {
      reply = { status: 200, body }
      const read = await reads.readUnit(ESCOLA)
      expect(read).toEqual({ ok: false, status: 502 })
    }
  })

  test('a Visão da unidade cai no cartão de erro, sem ler `school` de um corpo torto', async () => {
    reply = { status: 200, body: { ok: true } }
    const link = { institutionId: ESCOLA, role: 'gestao' as const, kind: 'escola' as const }
    expect(await loadUnitData(link as never, 'Renata')).toBeNull()
  })

  test('as listas sem o array também não são ok', async () => {
    reply = { status: 200, body: { nada: [] } }
    expect((await reads.readYears(ESCOLA)).ok).toBe(false)
    expect((await reads.readClasses(ESCOLA)).ok).toBe(false)
    expect((await reads.readPeople(ESCOLA)).ok).toBe(false)
    expect((await reads.readDevices(ESCOLA)).ok).toBe(false)
    expect((await reads.readCharges(ESCOLA)).ok).toBe(false)
    expect((await reads.readActivities(ESCOLA)).ok).toBe(false)
    expect((await reads.readStudents(ESCOLA)).ok).toBe(false)
    expect((await reads.readImplantation(ESCOLA)).ok).toBe(false)
    expect((await reads.readContract(ESCOLA)).ok).toBe(false)
    expect((await reads.readImport(ESCOLA, 'lote')).ok).toBe(false)
    // O contrato pode vir nulo (sem contrato em vigor): isso é ok.
    reply = { status: 200, body: { contract: null } }
    expect((await reads.readContract(ESCOLA)).ok).toBe(true)
    reply = { status: 200, body: { years: [] } }
    expect((await reads.readYears(ESCOLA)).ok).toBe(true)
  })
})
