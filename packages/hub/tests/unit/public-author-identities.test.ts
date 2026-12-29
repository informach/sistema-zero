import { expect, test } from 'bun:test'
import { AdultAuthorNames } from '../../src/application/adult-author-names'
import { PublicAuthorIdentities } from '../../src/application/public-author-identities'
import {
  type HubSubjectSnapshot,
  hubSubjectSnapshot,
} from '../../src/domain/identity/hub-general-context'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

/**
 * A identidade pública sai do VÍNCULO de sujeito do registro (`authorSubject`), nunca da audiência
 * do espaço nem de UUID igual. As provas de namespace/propriedade ficam em
 * `public-author-identities-qualified.test.ts`; aqui, o lote único, o nome privado e as falhas.
 */
const fixture = hubGeneralIdentityFixture()
const childSubject: HubSubjectSnapshot = hubSubjectSnapshot(fixture.child())
const child = {
  authorId: fixture.same,
  authorAccountId: fixture.creator,
  authorSubject: childSubject,
  authorDisplayName: 'Maria Silva Santos',
  authorPublic: true,
}
/** O registro antigo: os mesmos IDs, sem vínculo de sujeito. */
const { authorSubject: _unbound, ...legacy } = child

test('sem fonte adulta composta, post antigo nunca expõe nome privado da conta', async () => {
  const row = {
    ...legacy,
    authorAccountId: fixture.same,
    authorSubject: hubSubjectSnapshot(fixture.adult()),
    authorDisplayName: 'Mariana Costa Nome Privado',
  }
  for (const projection of [
    new PublicAuthorIdentities(),
    new PublicAuthorIdentities(undefined, new AdultAuthorNames()),
  ]) {
    const result = await projection.one(row, 'adult')
    expect(result.authorDisplayName).toBe('Criador(a)')
    expect(JSON.stringify(result)).not.toContain(row.authorDisplayName)
  }
})

test('old posts and comments resolve the current full nickname in one batch, never the private snapshot', async () => {
  let calls = 0
  const names = new PublicAuthorIdentities({
    getPublicProfileIdentities: async (ids) => {
      calls++
      expect(ids).toEqual([fixture.same])
      return new Map([[fixture.same, { publicNickname: 'Fada Azul', publicProfileEnabled: false }]])
    },
  })
  const result = await names.project([child, { ...child, id: 'comment' }], 'kids')
  expect(result.map((r) => r.authorDisplayName)).toEqual(['Fada Azul', 'Fada Azul'])
  expect(result.every((r) => !r.authorPublic)).toBe(true)
  expect(calls).toBe(1)
  expect(child.authorDisplayName).toBe('Maria Silva Santos')
})

test('missing identity, old records and upstream failures are generic, including same-ID legacy profiles', async () => {
  let lookups = 0
  const names = new PublicAuthorIdentities({
    getPublicProfileIdentities: async () => {
      lookups++
      throw new Error('offline')
    },
  })
  // Vínculo infantil com a fonte fora: genérico, sem link de perfil.
  expect(await names.one(child, 'kids')).toMatchObject({
    authorDisplayName: 'Criador(a)',
    authorPublic: false,
  })
  expect(lookups).toBe(1)
  // Registro antigo sem vínculo: nem a audiência adulta nem o UUID igual devolvem o nome privado,
  // e a fonte de perfis nem é consultada por ele.
  for (const audience of ['kids', 'adult'])
    for (const row of [
      legacy,
      { ...legacy, authorAccountId: null },
      { ...legacy, authorAccountId: legacy.authorId },
    ]) {
      const projected = await names.one(row, audience)
      expect(projected).toMatchObject({ authorDisplayName: 'Criador(a)', authorPublic: false })
      expect(JSON.stringify(projected)).not.toContain('Maria Silva Santos')
    }
  expect(lookups).toBe(1)
  // O vínculo adulto não transforma o retrato antigo em apelido atual.
  const adult = {
    ...legacy,
    authorAccountId: legacy.authorId,
    authorSubject: hubSubjectSnapshot(fixture.adult()),
    authorDisplayName: 'Ana Criadora',
  }
  const projected: Record<string, unknown> = await names.one(adult, 'adult')
  expect(projected).toEqual({ ...adult, authorDisplayName: 'Criador(a)', viewerOwns: false })
  expect(lookups).toBe(1)
})

test('same-ID legacy profiles use the current alias; staff never expose historical account names', async () => {
  const sameId = hubGeneralIdentityFixture(),
    staff = hubGeneralIdentityFixture(),
    archived = hubGeneralIdentityFixture()
  const asked: string[][] = []
  const names = new PublicAuthorIdentities({
    getPublicProfileIdentities: async (ids) => {
      asked.push(ids)
      return new Map([
        [sameId.same, { publicNickname: 'Fada Azul', publicProfileEnabled: false }],
        [staff.same, { publicNickname: 'Apelido que não é da equipe', publicProfileEnabled: true }],
      ])
    },
  })
  const result = await names.project(
    [
      // Perfil-padrão legado: o UUID do perfil é o da conta; quem o distingue é o vínculo infantil.
      {
        ...child,
        authorId: sameId.same,
        authorAccountId: sameId.creator,
        authorSubject: hubSubjectSnapshot(sameId.child()),
      },
      // Equipe: vínculo adulto atestado; não é hidratada como criança nem expõe o nome da conta.
      {
        ...child,
        authorId: staff.same,
        authorAccountId: staff.same,
        authorSubject: hubSubjectSnapshot(staff.adult('staff')),
        authorDisplayName: 'Ana',
        authorPublic: false,
      },
      // Perfil com vínculo, mas sem identidade pública atual (arquivado).
      {
        ...child,
        authorId: archived.same,
        authorAccountId: archived.creator,
        authorSubject: hubSubjectSnapshot(archived.child()),
      },
    ],
    'kids',
  )
  expect(result.map((row) => [row.authorDisplayName, row.authorPublic])).toEqual([
    ['Fada Azul', false],
    ['Criador(a)', false],
    ['Criador(a)', false],
  ])
  // Um lote só, e só com os perfis infantis: a conta da equipe nunca vai à fonte de apelidos.
  expect(asked).toEqual([[sameId.same, archived.same]])
})
