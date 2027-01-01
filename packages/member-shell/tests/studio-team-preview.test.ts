import { expect, test } from 'bun:test'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'
import {
  studioTeamLab,
  studioTeamPreviewTools,
  unreleasedExtensionsRefused,
} from '../src/server/studio-team-preview'
import { learnerToolsFixture, staffToolsFixture } from './fixtures/learner-tools'

test('o laboratório é o catálogo inteiro com papel de equipe', () => {
  expect(studioTeamLab(staffToolsFixture(), 'staff')).toBe(true)
  expect(studioTeamLab(staffToolsFixture(), 'admin')).toBe(false)
  expect(studioTeamLab(staffToolsFixture(), 'superadmin')).toBe(false)
  expect(studioTeamLab(staffToolsFixture(), 'user')).toBe(false)
  expect(studioTeamLab(staffToolsFixture(), undefined)).toBe(false)
  expect(studioTeamLab(learnerToolsFixture(['studio', 'ai']), 'staff')).toBe(false)
})

test('a extensão em construção só passa pelo laboratório; fora da lista, nada é recusado aqui', () => {
  expect(STUDIO_UNRELEASED_EXTENSION_IDS).toContain('multiplayer')
  expect(unreleasedExtensionsRefused(['game-2d', 'multiplayer'], false)).toEqual(['multiplayer'])
  expect(unreleasedExtensionsRefused(['game-2d', 'multiplayer', 'multiplayer'], false)).toEqual([
    'multiplayer',
  ])
  expect(unreleasedExtensionsRefused(['game-2d', 'multiplayer'], true)).toEqual([])
  expect(unreleasedExtensionsRefused(['game-2d', 'cena-viva'], false)).toEqual([])
  // O lançamento: o id sai da lista e a regra de cada caminho volta a decidir.
  expect(unreleasedExtensionsRefused(['game-2d', 'multiplayer'], false, [])).toEqual([])
})

test('a pré-visualização da equipe pede a prova do Members só para a equipe num perfil, na staging', async () => {
  const previous = process.env.RAILWAY_ENVIRONMENT_NAME
  const learner = learnerToolsFixture(['ai'])
  const staff = {
    id: 'perfil',
    activeProfile: { accountId: 'conta' },
    status: 'active',
    role: 'staff',
    kids: { kind: 'student' },
  }
  let reads = 0
  const read = async () => {
    reads++
    return { status: 200, body: { teamPreview: true } }
  }
  try {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'production'
    expect(await studioTeamPreviewTools(learner, staff, read)).toBe(learner)
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    for (const other of [null, { ...staff, role: 'user' }, { ...staff, act: {} }]) {
      expect(await studioTeamPreviewTools(learner, other, read)).toBe(learner)
    }
    expect(reads).toBe(0)
    const tools = await studioTeamPreviewTools(learner, staff, read)
    expect(tools).toEqual({
      ...learner,
      catalog: 'all',
      capabilities: ['ai', 'studio', 'bridge', 'pro'],
    })
    expect(studioTeamLab(tools, staff.role)).toBe(true)
    // A leitura que falha não abre nada.
    expect(
      await studioTeamPreviewTools(learner, staff, async () => {
        throw Error('Members fora')
      }),
    ).toBe(learner)
  } finally {
    if (previous === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = previous
  }
})
