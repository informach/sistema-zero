import { beforeEach, describe, expect, test } from 'bun:test'
import type { RightsInterval } from '@sistemazero/core/multiplayer/hosted-play'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio'
import type { AccessCheckService } from '../../src/application/access-check/access-check.service'
import {
  CommitCreationUploadService,
  GetCreationDownloadService,
  ReserveCreationUploadService,
  resetToolOwnershipCacheForTests,
} from '../../src/application/creations/creations.service'
import { studioWorkWindow } from '../../src/domain/creations/studio-work-continuity'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { InMemoryCreationsRepository } from '../fakes/creations-in-memory'

const child = '22222222-2222-4222-8222-222222222222'
const family = '33333333-3333-4333-8333-333333333333'
const DAY = 86_400_000
const T = Date.parse('2027-03-01T00:00:00.000Z')

const interval = (startsAt: string, endsAt: string | null): RightsInterval => ({
  startsAt,
  endsAt,
  sourceId: `entitlement:${startsAt}`,
  sourceVersion: 1,
  benefits: { singlePlayer: true, multiplayer: false },
})
const ended = [interval('2026-01-01T00:00:00.000Z', new Date(T).toISOString())]

describe('MP-11 (Passo 2): a janela do projeto do Estúdio depois de T', () => {
  const created = new Date(T - 10 * DAY)
  const at = (offset: number) =>
    studioWorkWindow({ intervals: ended, now: new Date(T + offset), workCreatedAt: created })

  test('as bordas exatas: T + 30 dias edita até antes; T + 90 dias consulta até antes', () => {
    expect(at(-1).state).toBe('covered')
    expect(at(0).state).toBe('edit')
    expect(at(30 * DAY - 1).state).toBe('edit')
    expect(at(30 * DAY).state).toBe('consult')
    expect(at(90 * DAY - 1).state).toBe('consult')
    expect(at(90 * DAY).state).toBe('closed')
    expect(at(0)).toMatchObject({
      rightsEnd: '2027-03-01T00:00:00.000Z',
      editUntil: '2027-03-31T00:00:00.000Z',
      // 90 dias do MESMO T, sem somar os 30.
      consultUntil: '2027-05-30T00:00:00.000Z',
    })
  })

  test('o projeto que nasceu depois de T nunca tem continuidade', () => {
    expect(
      studioWorkWindow({ intervals: ended, now: new Date(T + DAY), workCreatedAt: new Date(T) })
        .state,
    ).toBe('closed')
  })

  test('sem fonte nenhuma não existe T e nenhum prazo é inventado', () => {
    expect(
      studioWorkWindow({ intervals: [], now: new Date(T), workCreatedAt: created }).state,
    ).toBe('no-source')
  })

  test('renovar volta a cobrir (o direito de agora decide)', () => {
    const renewed = [...ended, interval(new Date(T + 40 * DAY).toISOString(), null)]
    expect(
      studioWorkWindow({ intervals: renewed, now: new Date(T + 45 * DAY), workCreatedAt: created })
        .state,
    ).toBe('covered')
  })
})

function setup(options: { owned: () => boolean; intervals?: readonly RightsInterval[] }) {
  let now = T - 10 * DAY
  const clock = () => new Date(now)
  const creations = new InMemoryCreationsRepository()
  const accessCheck = {
    async execute(_account: string, refs: string[]) {
      return {
        grants: options.owned() ? refs : [],
        communities: [],
        hasMaster: false,
        hasMasterKids: false,
      }
    },
  } as unknown as AccessCheckService
  const reads: string[] = []
  const sources = {
    async intervalsOf(audience: 'kids' | 'adult', subjectId: string, accountId: string) {
      reads.push(`${audience}:${subjectId}:${accountId}`)
      return options.intervals ?? ended
    },
  }
  const reserve = new ReserveCreationUploadService(
    creations,
    accessCheck,
    clock,
  ).withStudioContinuity(sources)
  const download = new GetCreationDownloadService(creations, { accessCheck, sources, clock })
  return {
    reserve,
    download,
    creations,
    reads,
    setNow(value: number) {
      now = value
    },
  }
}

const upload = (itemId: string, baseRevision: number) => ({
  userId: child,
  accountId: family,
  privileged: false,
  tool: 'studio' as const,
  itemId,
  name: 'Meu jogo',
  kind: 'game-2d',
  itemUpdatedAt: new Date(T - 10 * DAY),
  bytes: 100,
  formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
  baseRevision,
})

async function saved(s: ReturnType<typeof setup>, itemId: string) {
  const ticket = await s.reserve.execute(upload(itemId, 0))
  await new CommitCreationUploadService(s.creations, () => new Date(T - 10 * DAY)).execute({
    userId: child,
    tool: 'studio',
    itemId,
    revision: ticket.revision,
    verifiedPartHashes: [],
    verifiedFormatVersion: STUDIO_PROJECT_FORMAT_VERSION,
  })
}

describe('MP-11 (Passo 2): o Estúdio aplica a janela ao salvar e ao abrir', () => {
  beforeEach(() => resetToolOwnershipCacheForTests())

  test('depois de T, sem a porta, nada muda: salvar é recusado como antes', async () => {
    let owned = true
    const s = setup({ owned: () => owned })
    await saved(s, 'jogo-1')
    owned = false
    s.setNow(T + DAY)
    const bare = new ReserveCreationUploadService(
      s.creations,
      {
        execute: async () => ({
          grants: [],
          communities: [],
          hasMaster: false,
          hasMasterKids: false,
        }),
      } as unknown as AccessCheckService,
      () => new Date(T + DAY),
    )
    await expect(bare.execute(upload('jogo-1', 1))).rejects.toBeInstanceOf(AccessDeniedError)
  })

  test('até T + 30 dias salva o projeto que já existia; projeto novo nunca', async () => {
    let owned = true
    const s = setup({ owned: () => owned })
    await saved(s, 'jogo-1')
    owned = false
    s.setNow(T + 29 * DAY)
    expect((await s.reserve.execute(upload('jogo-1', 1))).revision).toBe(2)
    expect(s.reads).toEqual([`kids:${child}:${family}`])
    await expect(s.reserve.execute(upload('jogo-novo', 0))).rejects.toBeInstanceOf(
      AccessDeniedError,
    )
  })

  test('depois de T + 30 dias não salva, mas abre e baixa até T + 90', async () => {
    let owned = true
    const s = setup({ owned: () => owned })
    await saved(s, 'jogo-1')
    owned = false
    s.setNow(T + 30 * DAY)
    await expect(s.reserve.execute(upload('jogo-1', 1))).rejects.toThrow(
      'O prazo para editar este projeto terminou. Você ainda pode abrir e baixar uma cópia.',
    )
    const ticket = await s.download.execute(child, 'studio', 'jogo-1', undefined, {
      accountId: family,
      privileged: false,
    })
    expect(ticket).toBeTruthy()
    s.setNow(T + 90 * DAY)
    await expect(s.reserve.execute(upload('jogo-1', 1))).rejects.toThrow(
      'O prazo para abrir este projeto terminou.',
    )
    await expect(
      s.download.execute(child, 'studio', 'jogo-1', undefined, {
        accountId: family,
        privileged: false,
      }),
    ).rejects.toThrow('O prazo para abrir este projeto terminou.')
  })

  test('a equipe e a leitura sem dono (Pensa, sala) não passam pela janela', async () => {
    let owned = true
    const s = setup({ owned: () => owned })
    await saved(s, 'jogo-1')
    owned = false
    s.setNow(T + 200 * DAY)
    expect(
      await s.download.execute(child, 'studio', 'jogo-1', undefined, {
        accountId: family,
        privileged: true,
      }),
    ).toBeTruthy()
    expect(await s.download.execute(child, 'studio', 'jogo-1')).toBeTruthy()
    expect(s.reads).toEqual([])
  })

  test('com o direito valendo, abrir não lê fonte nenhuma', async () => {
    const s = setup({ owned: () => true })
    await saved(s, 'jogo-1')
    s.setNow(T + 200 * DAY)
    await s.download.execute(child, 'studio', 'jogo-1', undefined, {
      accountId: family,
      privileged: false,
    })
    expect(s.reads).toEqual([])
  })
})
