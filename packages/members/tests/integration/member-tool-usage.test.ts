import { describe, expect, test } from 'bun:test'
import {
  PALETTE_LIBRARY_ITEM_ID,
  PALETTE_LIBRARY_KIND,
} from '../../src/domain/creations/palette-library'
import { buildApp } from '../helpers'

const ACCOUNT = 'a0000000-0000-4000-8000-000000000001'
const PROFILE_A = 'b0000000-0000-4000-8000-000000000002'
const PROFILE_B = 'c0000000-0000-4000-8000-000000000003'

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()
const get = (app: App, path: string) => app.handle(new Request(`http://localhost${path}`))

const usageOf = async (app: App, profileIds: string[] = []) => {
  const qs = profileIds.length > 0 ? `?profileIds=${profileIds.join(',')}` : ''
  return readJson(await get(app, `/members/admin/members/${ACCOUNT}/tool-usage${qs}`))
}

describe('admin tool-usage — uso por ferramenta na ficha', () => {
  test('sem uso e com hub fora: zeros nas ferramentas locais, clube/mural = null (nunca 500)', async () => {
    const { app } = buildApp()
    const body = await usageOf(app, [PROFILE_A, PROFILE_B])
    expect(body.learners).toHaveLength(3)
    const account = body.learners[0]
    expect(account.userId).toBe(ACCOUNT)
    expect(account.pensa).toEqual({ projects: 0, projectsCompleted: 0, lastActivityAt: null })
    expect(account.pinta).toEqual({ drawings: 0, deliveries: 0, lastActivityAt: null })
    expect(account.estudio).toEqual({ creations: 0, deliveries: 0, lastActivityAt: null })
    expect(account.molda).toEqual({ creations: 0, deliveries: 0, lastActivityAt: null })
    // Hub indisponível: null (≠ zero — o painel mostra "indisponível agora").
    expect(account.clube).toBeNull()
    expect(account.mural).toBeNull()
  })

  test('Pensa: projetos + ciclos concluídos + última atividade, por PERFIL', async () => {
    const { app, pensa } = buildApp()
    const base = {
      accountId: ACCOUNT,
      audience: 'kids' as const,
      kind: 'game' as const,
      status: 'active' as const,
      shareCode: null,
      createdAt: new Date('2026-06-01T10:00:00.000Z'),
    }
    pensa.projects.set('p1', {
      ...base,
      id: 'p1',
      userId: PROFILE_A,
      name: 'Jogo do Robô',
      updatedAt: new Date('2026-06-02T10:00:00.000Z'),
    })
    pensa.projects.set('p2', {
      ...base,
      id: 'p2',
      userId: PROFILE_A,
      name: 'Jogo da Nave',
      updatedAt: new Date('2026-06-03T10:00:00.000Z'),
    })
    pensa.completedProjects.add('p1')

    const body = await usageOf(app, [PROFILE_A, PROFILE_B])
    const a = body.learners.find((l: { userId: string }) => l.userId === PROFILE_A)
    expect(a.pensa.projects).toBe(2)
    expect(a.pensa.projectsCompleted).toBe(1)
    expect(a.pensa.lastActivityAt).toBe('2026-06-03T10:00:00.000Z')
    // O irmão B não herda nada.
    const b = body.learners.find((l: { userId: string }) => l.userId === PROFILE_B)
    expect(b.pensa.projects).toBe(0)
  })

  test('criações na nuvem: só vivas, confirmadas e fora da identidade exata da biblioteca contam', async () => {
    const { app, creations } = buildApp()
    const record = (over: Record<string, unknown>) => ({
      id: crypto.randomUUID(),
      userId: PROFILE_A,
      accountId: ACCOUNT,
      tool: 'pinta' as const,
      itemId: String(over.itemId ?? 'i1'),
      name: 'Desenho',
      kind: 'pixel-sprite',
      itemUpdatedAt: new Date('2026-06-02T09:00:00.000Z'),
      revision: 1,
      formatVersion: 1,
      bytes: 100,
      thumb: null,
      syncedAt: new Date('2026-06-02T09:00:01.000Z'),
      pending: null,
      lastReservedRevision: 1,
      storageRef: 'r2ugc:x',
      parts: [],
      deletedAt: null,
      createdAt: new Date('2026-06-01T09:00:00.000Z'),
      ...over,
    })
    creations.rows.set('k1', record({ itemId: 'i1' }))
    creations.rows.set('k2', record({ itemId: 'i2', itemUpdatedAt: new Date('2026-06-05') }))
    // Apagada (lixeira) e reservada-nunca-confirmada NÃO contam.
    creations.rows.set('k3', record({ itemId: 'i3', deletedAt: new Date('2026-06-06') }))
    creations.rows.set('k4', record({ itemId: 'i4', storageRef: null }))
    // Outra ferramenta não vaza.
    creations.rows.set('k5', record({ itemId: 'i5', tool: 'studio' }))
    // O Molda tem a sua própria contagem (modelos, texturas e céus), sem vazar para os irmãos.
    creations.rows.set(
      'k8',
      record({ itemId: 'i8', tool: 'molda', kind: 'model', itemUpdatedAt: new Date('2026-06-12') }),
    )
    creations.rows.set(
      'k9',
      record({ itemId: 'i9', tool: 'molda', kind: 'sky', deletedAt: new Date('2026-06-13') }),
    )
    // A biblioteca exata não é desenho; usar apenas o kind reservado não concede a isenção.
    creations.rows.set(
      'k6',
      record({
        itemId: PALETTE_LIBRARY_ITEM_ID,
        kind: PALETTE_LIBRARY_KIND,
        itemUpdatedAt: new Date('2026-06-10'),
      }),
    )
    creations.rows.set(
      'k7',
      record({
        itemId: 'desenho-falso',
        kind: PALETTE_LIBRARY_KIND,
        itemUpdatedAt: new Date('2026-06-11'),
      }),
    )

    const body = await usageOf(app, [PROFILE_A])
    const a = body.learners.find((l: { userId: string }) => l.userId === PROFILE_A)
    expect(a.pinta.drawings).toBe(3)
    expect(a.pinta.lastActivityAt).toBe('2026-06-11T00:00:00.000Z')
    expect(a.estudio.creations).toBe(1)
    expect(a.molda).toEqual({
      creations: 1,
      deliveries: 0,
      lastActivityAt: '2026-06-12T00:00:00.000Z',
    })
  })

  test('entregas de aula: o kind do BLOCO decide a ferramenta (Pinta, Estúdio e Molda)', async () => {
    const { app, courses, studioSubmissions } = buildApp()
    const bloco = (kind: 'pinta' | 'studio' | 'molda') => {
      const id = crypto.randomUUID()
      courses.blocks.push({
        id,
        lessonId: 'l1',
        kind,
        sortOrder: 0,
        content: { kind } as never,
      })
      return id
    }
    const entrega = (blockId: string, at: string, userId = PROFILE_A) =>
      studioSubmissions.submissions.push({
        id: crypto.randomUUID(),
        userId,
        blockId,
        lessonId: 'l1',
        courseId: 'c1',
        project: {},
        submittedAt: new Date(at),
      })
    const molda = bloco('molda')
    entrega(bloco('pinta'), '2026-06-01T10:00:00.000Z')
    entrega(bloco('studio'), '2026-06-02T10:00:00.000Z')
    entrega(molda, '2026-06-03T10:00:00.000Z')
    entrega(bloco('molda'), '2026-06-04T10:00:00.000Z')
    // A entrega do irmão não vaza, nem a de bloco que sumiu.
    entrega(molda, '2026-06-09T10:00:00.000Z', PROFILE_B)
    entrega(crypto.randomUUID(), '2026-06-10T10:00:00.000Z')

    const body = await usageOf(app, [PROFILE_A, PROFILE_B])
    const a = body.learners.find((l: { userId: string }) => l.userId === PROFILE_A)
    expect(a.pinta).toEqual({
      drawings: 0,
      deliveries: 1,
      lastActivityAt: '2026-06-01T10:00:00.000Z',
    })
    expect(a.estudio.deliveries).toBe(1)
    expect(a.molda).toEqual({
      creations: 0,
      deliveries: 2,
      lastActivityAt: '2026-06-04T10:00:00.000Z',
    })
    const b = body.learners.find((l: { userId: string }) => l.userId === PROFILE_B)
    expect(b.molda.deliveries).toBe(1)
  })

  test('hub disponível: clube/mural preenchidos por autor; sem atividade = zeros', async () => {
    const { app, hubActivityByAuthors } = buildApp()
    hubActivityByAuthors.items = [
      {
        authorId: PROFILE_A,
        clubThreads: 3,
        clubComments: 5,
        lastClubActivityAt: '2026-06-04T12:00:00.000Z',
        showcasePublished: 2,
        showcasePlays: 41,
        lastShowcaseAt: '2026-06-03T12:00:00.000Z',
      },
    ]
    const body = await usageOf(app, [PROFILE_A, PROFILE_B])
    const a = body.learners.find((l: { userId: string }) => l.userId === PROFILE_A)
    expect(a.clube).toEqual({
      posts: 3,
      comments: 5,
      lastActivityAt: '2026-06-04T12:00:00.000Z',
    })
    expect(a.mural).toEqual({
      published: 2,
      plays: 41,
      lastPublishedAt: '2026-06-03T12:00:00.000Z',
    })
    // B não tem atividade: hub VIVO → zeros (≠ null).
    const b = body.learners.find((l: { userId: string }) => l.userId === PROFILE_B)
    expect(b.clube).toEqual({ posts: 0, comments: 0, lastActivityAt: null })
  })

  test('userId com formato inválido → 400 (uuid validado na borda)', async () => {
    const { app } = buildApp()
    const res = await get(app, '/members/admin/members/nao-e-uuid/tool-usage')
    expect(res.status).toBe(400)
  })
})
