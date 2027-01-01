import { expect, test } from 'bun:test'
import { studioGate } from '../src/server/studio-gate'
import { studioGalleryOptions, studioToolsForSession } from '../src/server/studio-preview'
import { kidsTools } from './learner-tools-fixtures'

test('a prévia só muda o Estúdio em staging, com prova do Members e sem suporte', async () => {
  const previous = process.env.RAILWAY_ENVIRONMENT_NAME
  const learner = kidsTools(['pinta'], 'explorador')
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
    expect(await studioToolsForSession(learner, staff, read)).toBe(learner)
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    for (const other of [
      null,
      { ...staff, role: 'user' },
      { ...staff, role: 'admin' },
      { ...staff, role: 'superadmin' },
      { ...staff, act: {} },
      { ...staff, status: 'inactive' },
      { ...staff, kids: { kind: 'school' } },
      { ...staff, activeProfile: undefined },
    ]) {
      expect(await studioToolsForSession(learner, other, read)).toBe(learner)
    }
    expect(reads).toBe(0)
    for (const answer of [
      { status: 200, body: {} },
      { status: 403, body: { teamPreview: true } },
    ])
      expect(await studioToolsForSession(learner, staff, async () => answer)).toBe(learner)
    expect(
      await studioToolsForSession(learner, staff, async () => {
        throw Error('Auth')
      }),
    ).toBe(learner)
    const result = await studioToolsForSession(learner, staff, read)
    expect(result).toEqual({
      ...learner,
      catalog: 'all',
      capabilities: ['pinta', 'studio', 'bridge', 'pro'],
    })
    expect(studioGate(result, null)).toMatchObject({ kind: 'open', tier: { pro: true } })
    expect(studioGalleryOptions(result, staff.role, [])).toEqual({
      teamPreview: true,
      showExamples: true,
      multiplayerLab: true,
      showPythonCreation: true,
    })
    expect(studioGalleryOptions(learner, staff.role, []).teamPreview).toBe(false)
    expect(studioGalleryOptions(result, 'customer', []).teamPreview).toBe(false)
    expect(studioGalleryOptions(learner, staff.role, []).showPythonCreation).toBe(false)
    expect(studioGalleryOptions(result, 'customer', []).showPythonCreation).toBe(false)
    expect(studioGalleryOptions(learner, 'customer', ['sz_py_pass']).showPythonCreation).toBe(true)
    process.env.RAILWAY_ENVIRONMENT_NAME = 'production'
    expect(studioGalleryOptions(result, staff.role, []).teamPreview).toBe(false)
    expect(studioGalleryOptions(result, staff.role, []).showPythonCreation).toBe(false)
    expect(learner.catalog).toBe('earned')
    expect(learner.capabilities).toEqual(['pinta'])
  } finally {
    if (previous === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = previous
  }
})
