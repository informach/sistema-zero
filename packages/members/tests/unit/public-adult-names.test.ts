import { expect, test } from 'bun:test'
import { readPublicAdultNames } from '../../src/application/profiles/public-adult-names'

test('nome público adulto só vem do apelido atual e desaparece se moderado, ausente ou indisponível', async () => {
  const ids = ['public', 'moderated', 'missing', 'unrequested']
  const names = await readPublicAdultNames(
    {
      getAdultPublicIdentities: async () =>
        new Map([
          ['public', { nickname: ' Lua ', moderated: false }],
          ['moderated', { nickname: 'Nome retirado', moderated: true }],
          ['missing', { nickname: null, moderated: false }],
          ['outside', { nickname: 'Outra conta', moderated: false }],
        ]),
    },
    ids,
  )
  expect(names).toEqual(
    new Map([
      ['public', 'Lua'],
      ['moderated', null],
      ['missing', null],
      ['unrequested', null],
    ]),
  )
  expect(await readPublicAdultNames(null, ids)).toEqual(new Map(ids.map((id) => [id, null])))
  expect(
    await readPublicAdultNames(
      {
        getAdultPublicIdentities: async () => {
          throw new Error('offline')
        },
      },
      ids,
    ),
  ).toEqual(new Map())
})
