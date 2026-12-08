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

describe('a fonte na baixa V1 com o leitor selado do Estúdio', () => {
  test('com `explicit`, cada modo diz a fonte, inclusive `legacy`', async () => {
    const explicit = { explicit: true }
    expect(await withCreationSource(source('legacy'), Promise.resolve(ticket), explicit)).toEqual({
      ...ticket,
      creationSource: 'legacy',
    })
    expect(await withCreationSource(source('frozen'), Promise.resolve(ticket), explicit)).toEqual({
      ...ticket,
      creationSource: 'migrating',
    })
    expect(
      await withCreationSource(source('canonical'), Promise.resolve(ticket), explicit),
    ).toEqual({ ...ticket, creationSource: 'canonical_subject' })
  })

  test('com `explicit`, a leitura do modo que falha deixa a resposta SEM fonte (quem lê decide fechado)', async () => {
    const answer = await withCreationSource(failing, Promise.resolve(ticket), { explicit: true })
    expect(answer).toEqual(ticket)
    expect('creationSource' in answer).toBe(false)
  })

  test('sem `explicit`, nada muda: `legacy` e a falha seguem sem fonte', async () => {
    expect(await withCreationSource(source('legacy'), Promise.resolve(ticket))).toEqual(ticket)
    expect(await withCreationSource(failing, Promise.resolve(ticket))).toEqual(ticket)
    expect(await withCreationSource(source('canonical'), Promise.resolve(ticket))).toEqual({
      ...ticket,
      creationSource: 'canonical_subject',
    })
  })
})
