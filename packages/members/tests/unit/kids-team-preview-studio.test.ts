import { describe, expect, test } from 'bun:test'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { FreeStudioAccessService } from '../../src/application/studio/free-studio-access.service'
import { MultiplayerHostingService } from '../../src/application/studio/multiplayer-hosting.service'
import { resolveStudioFreeActor } from '../../src/interfaces/http/auth'

/**
 * A prévia da equipe no Kids (aceite da staging de 29/12/2026): o editor e a sala do Multiplayer
 * tratam o perfil da PRÓPRIA conta de quem é equipe pela mesma decisão. A borda é uma só
 * (`resolveStudioFreeActor`), e a sala usa a resposta do editor para o catálogo: o editor dá o
 * catálogo inteiro quando a staging confirma a prévia no Auth, e a sala abre igual; sem a
 * confirmação (fora da staging), os dois seguem a faixa e as conquistas do perfil.
 */
const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const SUPPORT = '44444444-4444-4444-a444-444444444444'
const NOW = new Date('2027-01-10T00:00:00.000Z')

/** A sessão de estudante de um perfil da própria conta, com o papel da CONTA (o gateway injeta). */
const staffProfile = {
  'x-auth-user-id': PROFILE,
  'x-auth-account-id': ACCOUNT,
  'x-auth-profile-name': 'Perfil%20Equipe%20QA',
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'student',
}
/** A mesma sessão numa conta comum: a criança de qualquer família. */
const childProfile = { ...staffProfile, 'x-auth-user-role': 'customer' }

const GAME_2D_BLOCK = 'sz_g2d_create_ship'

function setup(input: {
  earned: readonly string[]
  capabilities: readonly CreatorCapability[]
  /** A staging confere no Auth o papel atual, a titularidade do perfil e a situação. */
  staging: boolean
}) {
  const reads: string[] = []
  const activeTeam = async (accountId: string) => {
    reads.push('auth:team')
    return accountId === ACCOUNT
  }
  const editor = new FreeStudioAccessService(
    {
      async executeQualified() {
        reads.push('product')
        return {
          access: {
            grants: [],
            communities: ['estudio-completo'],
            hasMaster: false,
            hasMasterKids: false,
          },
          nextChangeAt: null,
          coverage: { 'estudio-completo': null },
        }
      },
    },
    {
      async execute() {
        reads.push('palette')
        return { blocks: [...input.earned] }
      },
    },
    {
      async capabilitiesOf() {
        reads.push('tools')
        return [...input.capabilities]
      },
    },
    input.staging
      ? {
          activeTeam,
          async ownsProfile(accountId, profileId) {
            reads.push('auth:owner')
            return accountId === ACCOUNT && profileId === PROFILE
          },
          async standing() {
            reads.push('auth:standing')
            return true
          },
        }
      : undefined,
  )
  const room = new MultiplayerHostingService({
    freeStudio: editor,
    parentControls: {
      async forChild() {
        return { ...DEFAULT_PARENT_CONTROLS, multiplayerHost: true, multiplayerParticipate: true }
      },
    },
    usage: {
      async today() {
        return { blocked: false, remainingSeconds: null }
      },
    },
    clock: () => NOW,
    resolveEdgeActor: resolveStudioFreeActor,
    sessions: {
      async regular() {
        return true
      },
      async study() {
        return true
      },
    },
    async standing() {
      return true
    },
    ...(input.staging ? { activeTeam } : {}),
  })
  return { editor, room, reads }
}

const host = (edge: Record<string, string>, extensions: string[], language = 'javascript') => ({
  purpose: 'host' as const,
  author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' as const },
  language,
  edge,
  extensions,
})

const regular = {
  'x-auth-user-id': ACCOUNT,
  'x-auth-user-status': 'active',
  'x-auth-app': 'familia',
  'x-auth-regular-session-id': crypto.randomUUID(),
  'x-auth-session-expires-at': new Date(Date.now() + 60_000).toISOString(),
}

for (const role of ['admin', 'superadmin']) {
  test(`Família e Kids de ${role} em staging mantêm paletas independentes`, async () => {
    const { editor, room, reads } = setup({
      earned: [GAME_2D_BLOCK],
      capabilities: ['studio'],
      staging: true,
    })
    const adult = resolveStudioFreeActor({ ...regular, 'x-auth-user-role': role }, 'adult')
    for (const language of ['javascript', 'python'] as const)
      expect(await editor.execute(adult, 'existing-pro', language)).toEqual({
        blocks: null,
        pro: true,
        modes: ['blocks', 'bridge'],
      })
    expect(reads).toEqual([])
    const headers = { ...staffProfile, 'x-auth-user-role': role }
    expect(() => resolveStudioFreeActor(headers, 'adult')).toThrow()
    const child = resolveStudioFreeActor(headers, 'kids')
    expect(await editor.execute(child)).toEqual({
      blocks: [GAME_2D_BLOCK],
      pro: false,
      modes: ['blocks'],
    })
    expect(reads).toEqual(['tools', 'palette'])
    await expect(editor.execute(child, 'creation', 'python')).rejects.toThrow('curso Python')
    await expect(editor.execute(child, 'existing-pro')).rejects.toThrow('faixa')
    expect(await room.decide(host(headers, ['world-3d']))).toMatchObject({
      allowed: false,
      reason: 'extension_locked',
    })
    expect((await editor.execute(adult)).blocks).toBeNull()
    await expect(editor.execute({ ...adult, userId: PROFILE })).rejects.toThrow('adulta')
    await expect(editor.execute({ ...adult, readOnly: true })).rejects.toThrow('suporte')
    const empty = setup({ earned: [], capabilities: ['studio'], staging: true })
    await expect(empty.editor.execute(child, 'discovery')).rejects.toThrow('curso')
    const younger = setup({ earned: [GAME_2D_BLOCK], capabilities: [], staging: true })
    await expect(younger.editor.execute(child)).rejects.toThrow('faixa')
  })
}

test('o passe exige sessão própria e regular do Família com papel administrativo ativo', () => {
  for (const extra of [
    { 'x-auth-user-role': 'staff' },
    { 'x-auth-user-role': 'customer' },
    { 'x-auth-app': 'escola' },
    { 'x-auth-app': 'kids' },
    { 'x-auth-app': undefined },
    { 'x-auth-user-status': 'inactive' },
    { 'x-auth-regular-session-id': undefined },
    { 'x-auth-impersonator-id': SUPPORT },
    { 'x-auth-account-id': ACCOUNT },
    { 'x-auth-desktop-device-id': SUPPORT },
  ]) {
    expect(
      resolveStudioFreeActor({ ...regular, 'x-auth-user-role': 'admin', ...extra }, 'adult')
        .studioGrant,
    ).toBeUndefined()
  }
})

describe('a borda é uma só para o editor e para a sala', () => {
  test('o perfil da própria conta da equipe é a prévia; a criança comum não', () => {
    expect(resolveStudioFreeActor(staffProfile, 'kids')).toMatchObject({
      userId: PROFILE,
      accountId: ACCOUNT,
      privileged: true,
      readOnly: false,
    })
    expect(resolveStudioFreeActor(childProfile, 'kids').privileged).toBe(false)
  })

  test('suporte, tablet da escola, app Escola e computador nunca são a prévia', () => {
    for (const extra of [
      { 'x-auth-impersonator-id': SUPPORT },
      { 'x-auth-impersonation-mode': 'write' },
      { 'x-auth-kids-context': 'school' },
      { 'x-auth-kids-institution-id': SUPPORT },
      { 'x-auth-app': 'escola' },
      { 'x-auth-desktop-device-id': SUPPORT },
    ])
      expect(() => resolveStudioFreeActor({ ...staffProfile, ...extra }, 'kids')).toThrow()
  })
})

describe('o editor e a sala decidem igual', () => {
  test('staging: o perfil da equipe tem o catálogo inteiro no editor e na sala, sem conquista', async () => {
    const { editor, room, reads } = setup({ earned: [], capabilities: ['studio'], staging: true })
    const actor = resolveStudioFreeActor(staffProfile, 'kids')
    for (const language of ['javascript', 'python'] as const) {
      expect(await editor.execute(actor, 'creation', language)).toEqual({
        blocks: null,
        pro: true,
        modes: ['blocks', 'bridge'],
      })
      expect(await editor.execute(actor, 'existing-pro', language)).toMatchObject({ pro: true })
    }
    // A prévia confere o Auth; produto, faixa e conquistas do perfil não são lidos.
    expect(reads.filter((port) => !port.startsWith('auth:'))).toEqual([])
    for (const language of ['javascript', 'python'])
      expect(
        await room.decide(host(staffProfile, ['world-3d', 'multiplayer'], language)),
      ).toMatchObject({ allowed: true })
  })

  test('sem a confirmação da staging, o editor e a sala seguem a faixa e as conquistas do perfil', async () => {
    const { editor, room } = setup({
      earned: [GAME_2D_BLOCK],
      capabilities: ['studio'],
      staging: false,
    })
    const actor = resolveStudioFreeActor(staffProfile, 'kids')
    expect(await editor.execute(actor, 'creation', 'javascript')).toEqual({
      pro: false,
      modes: ['blocks'],
      blocks: [GAME_2D_BLOCK],
    })
    await expect(editor.execute(actor, 'creation', 'python')).rejects.toThrow('curso Python')
    expect(await room.decide(host(staffProfile, ['game-2d', 'multiplayer']))).toEqual({
      allowed: false,
      reason: 'extension_locked',
    })
  })

  test('criança comum, também na staging: o editor segue a faixa e a sala recusa o que ela ainda vai ganhar', async () => {
    const { editor, room, reads } = setup({
      earned: [GAME_2D_BLOCK],
      capabilities: ['studio'],
      staging: true,
    })
    const actor = resolveStudioFreeActor(childProfile, 'kids')
    expect(actor.privileged).toBe(false)
    expect(await editor.execute(actor, 'creation', 'javascript')).toEqual({
      pro: false,
      modes: ['blocks'],
      blocks: [GAME_2D_BLOCK],
    })
    expect(reads).toEqual(['product', 'tools', 'palette'])
    await expect(editor.execute(actor, 'creation', 'python')).rejects.toThrow('curso Python')
    await expect(editor.execute(actor, 'existing-pro', 'javascript')).rejects.toThrow('faixa')
    expect(await room.decide(host(childProfile, ['game-2d', 'multiplayer']))).toEqual({
      allowed: false,
      reason: 'extension_locked',
    })
  })

  test('a sessão de suporte num perfil da equipe não é prévia nem no editor nem na sala', async () => {
    const { room } = setup({ earned: [], capabilities: ['studio'], staging: true })
    const support = { ...staffProfile, 'x-auth-impersonator-id': SUPPORT }
    expect(() => resolveStudioFreeActor(support, 'kids')).toThrow()
    expect(await room.decide(host(support, ['multiplayer']))).toEqual({
      allowed: false,
      reason: 'session',
    })
  })
})
