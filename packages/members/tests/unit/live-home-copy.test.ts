import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { LIVE_HOME_COPY_TERMS_VERSION } from '@sistemazero/core/live'
import { LiveHomeCopyService } from '../../src/application/live/live-home-copy.service'
import type {
  LiveHomeCreation,
  LiveHomeCreationIndex,
  LiveHomeProjectStorage,
} from '../../src/domain/ports/live-home-projects.port'
import { liveFixture } from '../fakes/live-fixture'
import { liveParentActor, liveParentAuthorityFixture } from '../fakes/live-parent-authority'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const CLASSIC = { formatVersion: 2, kind: 'classic' }

/**
 * Item 10: a família traz um projeto de casa para a oficina. O Members confere o responsável e a
 * vaga, remonta a criação guardada (manifesto + partes conferidas pelo hash), confere o ambiente
 * do primeiro projeto da oficina, guarda a cópia e a sala semeia o projeto dela.
 */
async function setup() {
  const f = await liveFixture()
  for (const block of f.courses.blocks.values()) block.initialProject = { ...CLASSIC, id: 'base' }
  const asset = { id: 'a1', kind: 'image', data: 'data:image/png;base64,AA' }
  const assetText = canonicalJson(asset)
  const objects = new Map<string, string>([
    [
      'creations/x/studio/jogo/3.json.gz',
      JSON.stringify({
        format: 'sz-studio-parts',
        version: 1,
        program: { ...CLASSIC, id: 'jogo', name: 'Meu jogo', assets: [] },
        assets: [sha(assetText)],
      }),
    ],
    ['creations/x/studio/jogo/parts/a.gz', assetText],
  ])
  const copies = new Map<string, string>()
  const creation = (overrides: Partial<LiveHomeCreation> = {}): LiveHomeCreation => ({
    itemId: 'jogo',
    name: 'Meu jogo',
    kind: 'classic',
    revision: 3,
    storageRef: 'creations/x/studio/jogo/3.json.gz',
    partKeys: new Map([[sha(assetText), 'creations/x/studio/jogo/parts/a.gz']]),
    sealed: false,
    ...overrides,
  })
  let current: LiveHomeCreation | null = creation()
  const reads: string[] = []
  const index: LiveHomeCreationIndex = {
    async candidates(learnerId) {
      reads.push(learnerId)
      return current
        ? [
            {
              itemId: current.itemId,
              name: current.name,
              kind: current.kind,
              revision: current.revision,
              updatedAt: new Date().toISOString(),
            },
          ]
        : []
    },
    async current(learnerId, itemId) {
      reads.push(learnerId)
      return current?.itemId === itemId ? current : null
    },
  }
  const storage: LiveHomeProjectStorage = {
    async readCreationText(key) {
      return objects.get(key) ?? null
    },
    async writeCopy(key, text) {
      copies.set(key, text)
    },
    async readCopy(key) {
      return copies.get(key) ?? null
    },
  }
  let revision = 0
  const service = new LiveHomeCopyService({
    repository: f.repository,
    courses: f.courses,
    workspaces: {
      findByKey: async () => (revision ? ({ revision } as never) : null),
    },
    parentAuthority: liveParentAuthorityFixture(f.clock, f.sessions, f.guardians),
    index,
    storage,
    clock: f.clock,
    id: randomUUID,
  })
  const accept = (itemId = 'jogo') => ({
    itemId,
    termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
    accepted: true,
  })
  return {
    ...f,
    service,
    accept,
    copies,
    objects,
    reads,
    setCreation: (value: LiveHomeCreation | null) => {
      current = value
    },
    creation,
    startWorkspace: (value: number) => {
      revision = value
    },
  }
}

describe('item 10: projeto de casa na oficina', () => {
  test('o responsável vê as criações da criança e traz uma; a cópia guardada é o projeto remontado', async () => {
    const f = await setup()
    const listed = await f.service.candidates(f.parent, f.enrollment.id)
    expect(listed.creations.map((item) => item.itemId)).toEqual(['jogo'])
    expect(listed.current).toBeNull()
    expect(listed.started).toBe(false)
    expect(f.reads.every((id) => id === f.child.id)).toBe(true)

    const chosen = await f.service.choose(f.parent, f.enrollment.id, f.accept())
    expect(chosen).toMatchObject({ name: 'Meu jogo' })
    const [key, text] = [...f.copies.entries()][0]!
    expect(key).toStartWith(`live-home-copies/v1/${f.enrollment.id}/`)
    expect(JSON.parse(text)).toMatchObject({
      id: 'jogo',
      name: 'Meu jogo',
      assets: [{ id: 'a1', kind: 'image' }],
    })
    const aggregate = await f.repository.findByEnrollment(f.enrollment.id)
    const seat = aggregate!.enrollments.find((item) => item.id === f.enrollment.id)!
    expect(seat.homeCopies).toHaveLength(1)
    expect(seat.homeCopies![0]).toMatchObject({
      source: { itemId: 'jogo', revision: 3 },
      acceptedBy: f.parent.id,
    })
    // A semente da sala confere o hash da cópia; alterada, não vira projeto.
    const seeded = await f.service.seed(seat, seat.homeCopies![0]!.projectKey)
    expect(seeded?.project).toMatchObject({ id: 'jogo' })
    f.copies.set(key, `${text} `)
    expect(await f.service.seed(seat, seat.homeCopies![0]!.projectKey)).toBeNull()
    expect(f.service.provenanceFor(seat, seat.homeCopies![0]!.projectKey)).toMatchObject({
      name: 'Meu jogo',
    })
  })

  test('sem a guarda da criança, sem sessão atual ou outra família: nada é lido', async () => {
    const f = await setup()
    const stranger = liveParentActor(randomUUID(), randomUUID(), f.clock())
    f.sessions.set(stranger.id, stranger.sessionId!)
    await expect(f.service.choose(stranger, f.enrollment.id, f.accept())).rejects.toThrow()
    await expect(f.service.candidates(stranger, f.enrollment.id)).rejects.toThrow()
    // A criança e a equipe não usam esta porta.
    await expect(f.service.candidates(f.child, f.enrollment.id)).rejects.toThrow()
    await expect(f.service.candidates(f.teacher, f.enrollment.id)).rejects.toThrow()
    expect(f.reads).toEqual([])
    expect(f.copies.size).toBe(0)
  })

  test('aceite fora do texto vigente, projeto já começado, selado, parte adulterada e outro ambiente são recusados', async () => {
    const f = await setup()
    await expect(
      f.service.choose(f.parent, f.enrollment.id, { ...f.accept(), termsVersion: 'velho' }),
    ).rejects.toThrow('texto do aceite mudou')
    await expect(
      f.service.choose(f.parent, f.enrollment.id, { ...f.accept(), accepted: false }),
    ).rejects.toThrow()
    f.setCreation(f.creation({ sealed: true }))
    await expect(f.service.choose(f.parent, f.enrollment.id, f.accept())).rejects.toThrow('cenário')
    f.setCreation(f.creation())
    f.objects.set('creations/x/studio/jogo/parts/a.gz', '{"id":"outro"}')
    await expect(f.service.choose(f.parent, f.enrollment.id, f.accept())).rejects.toThrow(
      'não confere',
    )
    f.objects.set(
      'creations/x/studio/jogo/3.json.gz',
      JSON.stringify({ formatVersion: 3, kind: 'pro', programmingLanguage: 'python', id: 'jogo' }),
    )
    await expect(f.service.choose(f.parent, f.enrollment.id, f.accept())).rejects.toThrow(
      'tipo de Estúdio diferente',
    )
    f.startWorkspace(2)
    await expect(f.service.choose(f.parent, f.enrollment.id, f.accept())).rejects.toThrow(
      'já começou',
    )
    expect(f.copies.size).toBe(0)
  })
})
