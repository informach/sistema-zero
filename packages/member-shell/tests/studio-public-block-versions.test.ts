import { expect, mock, test } from 'bun:test'
import { createEmptyProject } from '@sistemazero/studio/project'

// As versões nomeadas dos blocos (Construtor e Explorador, 11/12/2026) são o caderno da criança:
// o jogo publicado no Mural leva só os blocos de agora, e a marca "veio do Zappy" vai junto deles.

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'public-versions-fixture-secret-with-32-characters'
const { studioPublicProject } = await import('../src/server/studio-publication')

test('a publicação tira as versões e mantém os blocos de agora', () => {
  const blocksState = {
    blocks: {
      languageVersion: 0,
      blocks: [{ type: 'sz_frame_events', id: 'a', data: '{"szZappy":true}' }],
    },
  }
  const project = {
    ...createEmptyProject('01J0000000000000000000PUBV', 'Pega estrela'),
    blocksState,
    blockVersions: [{ id: 'v1', name: 'Versão 1', createdAt: 1, blocksState }],
  }
  const published = studioPublicProject(project)
  expect('blockVersions' in published).toBe(false)
  expect(published.blocksState).toEqual(blocksState)
  // O projeto da criança não muda.
  expect(project.blockVersions).toHaveLength(1)
})
