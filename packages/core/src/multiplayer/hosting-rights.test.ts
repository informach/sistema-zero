import { describe, expect, test } from 'bun:test'
import {
  HostingRightsRequestSchema,
  HostingRightsResponseSchema,
  HostingRightsSchema,
  StaffHostingRightsSchema,
  staffHostingRightsOf,
} from './hosting-rights'

const ANA = '11111111-1111-4111-8111-111111111111'

describe('MP-47/48: o direito resolvido de quem abre salas', () => {
  test('coberto pede ao menos uma fonte; o prazo pode faltar (sem fim)', () => {
    expect(
      HostingRightsSchema.safeParse({
        state: 'covered',
        accessEnd: '2027-03-31T02:59:59.999Z',
        sources: ['family-plan'],
      }).success,
    ).toBe(true)
    expect(
      HostingRightsSchema.safeParse({ state: 'covered', accessEnd: null, sources: ['school'] })
        .success,
    ).toBe(true)
    expect(
      HostingRightsSchema.safeParse({ state: 'covered', accessEnd: null, sources: [] }).success,
    ).toBe(false)
  })

  test('acabado traz T e as duas carências; fonte repetida ou desconhecida é recusada', () => {
    const ended = {
      state: 'ended',
      endedAt: '2027-01-10T03:00:00.000Z',
      saveUntil: '2027-02-09T03:00:00.000Z',
      openUntil: '2027-04-10T03:00:00.000Z',
      sources: ['family-plan'],
    }
    expect(HostingRightsSchema.safeParse(ended).success).toBe(true)
    expect(
      HostingRightsSchema.safeParse({ ...ended, sources: ['family-plan', 'family-plan'] }).success,
    ).toBe(false)
    expect(
      HostingRightsSchema.safeParse({ ...ended, sources: ['compra-de-terceiro'] }).success,
    ).toBe(false)
    // Nenhum campo a mais (valor, compra, quem pagou) passa.
    expect(HostingRightsSchema.safeParse({ ...ended, purchaseId: ANA }).success).toBe(false)
  })

  test('sem fonte nenhuma não existe prazo', () => {
    expect(HostingRightsSchema.safeParse({ state: 'none' }).success).toBe(true)
    expect(
      HostingRightsSchema.safeParse({ state: 'none', endedAt: '2027-01-10T03:00:00.000Z' }).success,
    ).toBe(false)
  })

  test('MP-47 (29/12): o primeiro nome de quem convidou vai só com a fonte do convite', () => {
    const coberto = { state: 'covered', accessEnd: null, sources: ['invite'] }
    const acabado = {
      state: 'ended',
      endedAt: '2027-01-10T03:00:00.000Z',
      saveUntil: '2027-02-09T03:00:00.000Z',
      openUntil: '2027-04-10T03:00:00.000Z',
      sources: ['family-plan', 'invite'],
    }
    expect(HostingRightsSchema.safeParse({ ...coberto, inviterFirstName: 'Pedro' }).success).toBe(
      true,
    )
    expect(HostingRightsSchema.safeParse({ ...acabado, inviterFirstName: 'Ana' }).success).toBe(
      true,
    )
    // Sem a fonte do convite, nome nenhum.
    expect(
      HostingRightsSchema.safeParse({
        ...coberto,
        sources: ['family-plan'],
        inviterFirstName: 'Pedro',
      }).success,
    ).toBe(false)
    // Só o primeiro nome, na forma da régua: sobrenome, vazio, controle ou longo demais, não.
    for (const nome of ['Pedro Alves', '', ' ', 'Pe\u0000dro', '\u202ePedro', 'a'.repeat(41)])
      expect(HostingRightsSchema.safeParse({ ...coberto, inviterFirstName: nome }).success).toBe(
        false,
      )
  })

  test('MP-47 (29/12): a equipe nunca recebe o nome de quem convidou', () => {
    const comNome = {
      state: 'covered' as const,
      accessEnd: null,
      sources: ['invite' as const],
      inviterFirstName: 'Pedro',
    }
    expect(StaffHostingRightsSchema.safeParse(comNome).success).toBe(false)
    const semNome = staffHostingRightsOf(HostingRightsSchema.parse(comNome))
    expect(semNome).toEqual({ state: 'covered', accessEnd: null, sources: ['invite'] })
    expect(StaffHostingRightsSchema.safeParse(semNome).success).toBe(true)
    expect(staffHostingRightsOf({ state: 'none' })).toEqual({ state: 'none' })
  })

  test('o pedido é só o público e o perfil; a resposta devolve os dois', () => {
    expect(HostingRightsRequestSchema.safeParse({ audience: 'kids', profileId: ANA }).success).toBe(
      true,
    )
    expect(
      HostingRightsRequestSchema.safeParse({ audience: 'guest', profileId: ANA }).success,
    ).toBe(false)
    expect(
      HostingRightsResponseSchema.safeParse({
        audience: 'kids',
        profileId: ANA,
        rights: { state: 'none' },
      }).success,
    ).toBe(true)
  })
})
