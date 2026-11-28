import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'

const clock = () => new Date('2026-11-28T12:00:00Z')

describe('ParentControlsService: posse do perfil', () => {
  test('perfil sem registro na Jornada: o auth decide', async () => {
    const repo = new InMemoryParentControlsRepository()
    const account = randomUUID()
    const profile = randomUUID()
    const asked: string[][] = []
    const service = new ParentControlsService(repo, clock, async (accountId, profileId) => {
      asked.push([accountId, profileId])
      return true
    })
    expect(await service.read(account, profile)).toEqual(DEFAULT_PARENT_CONTROLS)
    expect(asked).toEqual([[account, profile]])
  })

  test('o auth diz que não é da conta: 404 e nada gravado', async () => {
    const repo = new InMemoryParentControlsRepository()
    const service = new ParentControlsService(repo, clock, async () => false)
    let code = ''
    try {
      await service.save(randomUUID(), randomUUID(), { aiChat: false }, randomUUID())
    } catch (error) {
      code = (error as { code?: string }).code ?? ''
    }
    expect(code).toBe('CONTENT_NOT_FOUND')
    expect(repo.rows.size).toBe(0)
  })

  test('com o registro na Jornada, o auth nem é consultado', async () => {
    const repo = new InMemoryParentControlsRepository()
    const account = randomUUID()
    const profile = randomUUID()
    repo.admitKidsProfile(profile, account)
    let calls = 0
    const service = new ParentControlsService(repo, clock, async () => {
      calls++
      return false
    })
    await service.read(account, profile)
    expect(calls).toBe(0)
  })

  test('a conversa com IA: equipe e adulto passam; no Kids vale a chave do perfil', async () => {
    const repo = new InMemoryParentControlsRepository()
    const service = new ParentControlsService(repo, clock)
    const account = randomUUID()
    const profile = randomUUID()
    repo.admitKidsProfile(profile, account)
    await service.save(account, profile, { aiChat: false }, account)
    expect(
      await service.aiChatAllowed({ userId: profile, accountId: account, privileged: false }),
    ).toBe(false)
    expect(
      await service.aiChatAllowed({ userId: profile, accountId: account, privileged: true }),
    ).toBe(true)
    expect(
      await service.aiChatAllowed({
        userId: profile,
        accountId: account,
        privileged: false,
        audience: 'adult',
      }),
    ).toBe(true)
    repo.failReads = true
    let failed = false
    try {
      await service.aiChatAllowed({ userId: profile, accountId: account, privileged: false })
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
  })
})
