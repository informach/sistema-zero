/**
 * Revisão da Etapa 6.4 do Multiplayer: a baixa V1 com o leitor selado do Estúdio (`studioReader`,
 * o caminho que a sala online usa) diz a fonte SEMPRE, inclusive `legacy`. Assim quem precisa saber
 * se a cópia V1 é a última (o BFF da sala online) distingue "legacy" de "a leitura do modo falhou"
 * (sem fonte). Os outros leitores (a lista, a baixa sem `studioReader`) seguem como antes: a fonte
 * só fora do `legacy`, e nada quando a leitura falha.
 */
import { describe, expect, test } from 'bun:test'
import type { CreationSourceMode } from '../../src/domain/ports/creation-source-mode.port'
import { withCreationSource } from '../../src/interfaces/http/routes/creations.routes'

const ticket = { storageKey: 'k', revision: 7 }
const source = (mode: CreationSourceMode) => ({ mode: async () => mode })
const failing = {
  mode: async (): Promise<CreationSourceMode> => {
    throw new Error('controle da fonte fora do ar')
  },
}
/** A baixa lida como um objeto qualquer: a fonte é um campo a mais, que o teste confere. */
const read = (reader: { mode(): Promise<CreationSourceMode> }, options?: { explicit?: boolean }) =>
  withCreationSource<Record<string, unknown>>(reader, Promise.resolve(ticket), options)

describe('a fonte na baixa V1 com o leitor selado do Estúdio', () => {
  test('com `explicit`, cada modo diz a fonte, inclusive `legacy`', async () => {
    const explicit = { explicit: true }
    expect(await read(source('legacy'), explicit)).toEqual({
      ...ticket,
      creationSource: 'legacy',
    })
    expect(await read(source('frozen'), explicit)).toEqual({
      ...ticket,
      creationSource: 'migrating',
    })
    expect(await read(source('canonical'), explicit)).toEqual({
      ...ticket,
      creationSource: 'canonical_subject',
    })
  })

  test('com `explicit`, a leitura do modo que falha deixa a resposta SEM fonte (quem lê decide fechado)', async () => {
    const answer = await read(failing, { explicit: true })
    expect(answer).toEqual(ticket)
    expect('creationSource' in answer).toBe(false)
  })

  test('sem `explicit`, nada muda: `legacy` e a falha seguem sem fonte', async () => {
    expect(await read(source('legacy'))).toEqual(ticket)
    expect(await read(failing)).toEqual(ticket)
    expect(await read(source('canonical'))).toEqual({
      ...ticket,
      creationSource: 'canonical_subject',
    })
  })
})
