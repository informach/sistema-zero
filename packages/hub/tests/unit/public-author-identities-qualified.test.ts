import { expect, test } from 'bun:test'
import { PublicAuthorIdentities } from '../../src/application/public-author-identities'
import { hubSubjectSnapshot } from '../../src/domain/identity/hub-general-context'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

test('nome privado infantil não reaparece ao publicar/retag num espaço adulto', async () => {
  const f = hubGeneralIdentityFixture(),
    context = f.child(),
    row = {
      authorId: f.same,
      authorAccountId: f.creator,
      authorSubject: hubSubjectSnapshot(context),
      authorDisplayName: 'Nome privado histórico',
      authorPublic: true,
    }
  const reader = new PublicAuthorIdentities({
    getPublicProfileIdentities: async (ids) => {
      expect(ids).toEqual([f.same])
      return new Map()
    },
  })
  expect(await reader.one(row, 'adult', context)).toMatchObject({
    authorDisplayName: 'Criador(a)',
    authorPublic: false,
    viewerOwns: true,
  })
})
test('namespace qualificado separa adulto/perfil UUIDigual e não hidrata o adulto como criança', async () => {
  const f = hubGeneralIdentityFixture(),
    child = f.child(),
    adult = f.adult(),
    reader = new PublicAuthorIdentities({
      getPublicProfileIdentities: async () =>
        new Map([[f.same, { publicNickname: 'Nome escolhido', publicProfileEnabled: true }]]),
    }),
    rows = [
      {
        authorId: f.same,
        authorAccountId: f.creator,
        authorSubject: hubSubjectSnapshot(child),
        authorDisplayName: 'Privado',
        authorPublic: false,
      },
      {
        authorId: f.same,
        authorAccountId: f.same,
        authorSubject: hubSubjectSnapshot(adult),
        authorDisplayName: 'Adulto',
        authorPublic: false,
      },
    ]
  const projected = await reader.project(rows, 'kids', child)
  expect(projected[0]).toMatchObject({
    authorDisplayName: 'Nome escolhido',
    authorPublic: true,
    viewerOwns: true,
  })
  expect(projected[1]).toMatchObject({
    authorDisplayName: 'Criador(a)',
    authorPublic: false,
    viewerOwns: false,
  })
})
test('legado sem binding não ganha propriedade/link nem nome privado por coincidência de UUID', async () => {
  const f = hubGeneralIdentityFixture(),
    reader = new PublicAuthorIdentities({
      getPublicProfileIdentities: async () => {
        throw Error('Não deve buscar legado desconhecido')
      },
    }),
    row = {
      authorId: f.same,
      authorAccountId: f.creator,
      authorDisplayName: 'Privado',
      authorPublic: true,
    }
  expect(await reader.one(row, 'adult', f.child())).toMatchObject({
    authorDisplayName: 'Criador(a)',
    authorPublic: false,
    viewerOwns: false,
  })
})
