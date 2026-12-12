import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { DEFAULT_LEARNING_AREAS, type LearningAreaView } from '@sistemazero/core/band-authoring'
import type {
  BandTrackAudience,
  BandTrackItemKind,
  BandTrackView,
} from '@sistemazero/core/band-tracks'
import { BandTrackService } from '../../src/application/band-tracks/band-track.service'
import {
  BandTrackError,
  type BandTrackItemRef,
  type BandTrackRecord,
  type BandTrackRepository,
} from '../../src/domain/band-tracks/band-tracks'

const ADMIN = { userId: randomUUID(), role: 'admin' }
const STAFF = { userId: randomUUID(), role: 'staff' }

type Ref = BandTrackItemRef
const curso = (ageBand: AgeBand | null, extra: Partial<Extract<Ref, { kind: 'course' }>> = {}) =>
  ({
    kind: 'course',
    id: randomUUID(),
    audience: 'kids',
    learner: 'child',
    modality: 'recorded',
    origin: 'app_specific',
    ageBand,
    allAges: false,
    ...extra,
  }) as Extract<Ref, { kind: 'course' }>

class MemoryTracks implements BandTrackRepository {
  tracks = new Map<string, BandTrackView & { record: BandTrackRecord }>()
  refs = new Map<string, Ref>()
  async summaries() {
    return []
  }
  coverageFacts: BandTrackRepository['coverageFacts'] = async () => []
  /** Quem começou cada curso (aluno → cursos), para as contagens de quem já começou. */
  starts = new Map<string, Set<string>>()
  startCountsAsked: string[][] = []
  async startCounts(courseIds: readonly string[]) {
    this.startCountsAsked.push([...courseIds])
    let started = 0
    let continued = 0
    for (const courses of this.starts.values()) {
      const inTrack = [...courses].filter((id) => courseIds.includes(id)).length
      if (inTrack >= 1) started += 1
      if (inTrack >= 2) continued += 1
    }
    return {
      started,
      continued,
      courses: courseIds.map((courseId) => ({
        courseId,
        started: [...this.starts.values()].filter((courses) => courses.has(courseId)).length,
      })),
    }
  }
  async itemsWithoutTrack() {
    return []
  }
  async activitiesWithoutTrack() {
    return []
  }
  async get(id: string) {
    return this.tracks.get(id) ?? null
  }
  async brief(id: string) {
    const track = this.tracks.get(id)
    return track
      ? {
          id,
          audience: track.audience,
          areaSlug: track.areaSlug,
          ageBand: track.ageBand,
          status: track.status,
          archived: track.archived,
        }
      : null
  }
  async pointingTo(id: string) {
    return [...this.tracks.values()]
      .filter((track) => track.nextTrackId === id)
      .map((track) => ({
        id: track.id,
        audience: track.audience,
        areaSlug: track.areaSlug,
        ageBand: track.ageBand,
        status: track.status,
        archived: track.archived,
      }))
  }
  async itemRefs(items: readonly { kind: BandTrackItemKind; id: string }[]) {
    return items.flatMap((item) => {
      const ref = this.refs.get(item.id)
      return ref && ref.kind === item.kind ? [ref] : []
    })
  }
  private save(
    id: string,
    audience: BandTrackAudience,
    record: BandTrackRecord,
    version: number,
  ): BandTrackView {
    const view = {
      id,
      audience,
      ...record,
      goals: [...record.goals],
      sortOrder: 0,
      units: (record.units ?? []).map((unit, position) => ({ ...unit, position })),
      version,
      updatedAt: new Date().toISOString(),
      items: record.items.map((item, position) => ({
        ...item,
        title: 'Item',
        state: 'live' as const,
        ageBand: (() => {
          const ref = this.refs.get(item.id)
          return ref && ref.kind !== 'library' ? ref.ageBand : null
        })(),
        allAges: false,
        position,
        unitId: item.unit ?? null,
      })),
    }
    this.tracks.set(id, { ...view, record })
    return view
  }
  async create(audience: BandTrackAudience, record: BandTrackRecord) {
    return this.save(randomUUID(), audience, record, 1)
  }
  async update(id: string, version: number, record: BandTrackRecord) {
    const current = this.tracks.get(id)
    if (!current || current.version !== version) return null
    return this.save(id, current.audience, record, version + 1)
  }
}

const AREAS = new Map<string, LearningAreaView>(
  DEFAULT_LEARNING_AREAS.map((area) => [area.slug, { ...area, sortOrder: 0, archived: false }]),
)

function montar() {
  const tracks = new MemoryTracks()
  const service = new BandTrackService({
    tracks,
    areas: { findArea: async (slug) => AREAS.get(slug) ?? null },
  })
  const add = <T extends Ref>(ref: T): T => {
    tracks.refs.set(ref.id, ref)
    return ref
  }
  return { tracks, service, add }
}

async function recusa(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn()
  } catch (error) {
    if (error instanceof BandTrackError) return `${error.code}: ${error.message}`
    if (error instanceof Error) return error.message
  }
  throw new Error('não recusou')
}

const trilha = (extra: Record<string, unknown> = {}) => ({
  name: 'Criação de Jogos · Construtor',
  objective: 'Fazer jogos com placar, vidas e repetição.',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
  ...extra,
})

describe('a autoria das trilhas por faixa (T6)', () => {
  test('planeja biblioteca em rascunho e revalida publicação mesmo sem trocar os itens', async () => {
    const { service, add, tracks } = montar()
    const library = add({ kind: 'library', id: randomUUID(), published: false, liveBands: [] })
    const draft = await service.create(
      ADMIN,
      trilha({
        items: [{ kind: 'library', id: library.id, challenge: false }],
      }),
    )
    expect(draft.status).toBe('draft')
    expect(
      await recusa(() =>
        service.update(ADMIN, draft.id, {
          version: draft.version,
          status: 'published',
        }),
      ),
    ).toContain('Publique a biblioteca')
    tracks.refs.set(library.id, { ...library, published: true, liveBands: ['inventor'] })
    expect(
      await recusa(() =>
        service.update(ADMIN, draft.id, {
          version: draft.version,
          status: 'published',
        }),
      ),
    ).toContain('nesta faixa')
    tracks.refs.set(library.id, { ...library, published: true, liveBands: ['construtor'] })
    const published = await service.update(ADMIN, draft.id, {
      version: draft.version,
      status: 'published',
    })
    expect(published.status).toBe('published')
  })

  test('planejamento adulto não habilita execução infantil nem publicação da biblioteca no adulto', async () => {
    const { service, add } = montar()
    const library = add({ kind: 'library', id: randomUUID(), published: false, liveBands: [] })
    const draft = await service.create(
      ADMIN,
      trilha({
        audience: 'adult',
        areaSlug: null,
        ageBand: null,
        items: [{ kind: 'library', id: library.id, challenge: false }],
      }),
    )
    expect(draft.status).toBe('draft')
    expect(
      await recusa(() =>
        service.update(ADMIN, draft.id, {
          version: draft.version,
          status: 'published',
        }),
      ),
    ).toContain('não entram na trilha dos adultos')
  })

  test('o rascunho também recusa biblioteca publicada de outra faixa', async () => {
    const { service, add } = montar()
    const library = add({
      kind: 'library',
      id: randomUUID(),
      published: true,
      liveBands: ['inventor'],
    })
    expect(
      await recusa(() =>
        service.create(
          ADMIN,
          trilha({
            items: [{ kind: 'library', id: library.id, challenge: false }],
          }),
        ),
      ),
    ).toContain('nesta faixa')
  })

  test('cria em rascunho, com itens da faixa, metas e desafio; só a administração', async () => {
    const { service, add } = montar()
    const nave = add(curso('construtor'))
    const todas = add(curso('faisca', { allAges: true }))
    const placar = add({ kind: 'activity', id: randomUUID(), ageBand: 'construtor' })
    const track = await service.create(
      ADMIN,
      trilha({
        goals: ['Fazer a nave desviar e atirar', 'Guardar pontos no placar'],
        items: [
          { kind: 'course', id: nave.id, challenge: true },
          { kind: 'course', id: todas.id, challenge: false },
          { kind: 'activity', id: placar.id, challenge: true },
        ],
      }),
    )
    expect([track.status, track.items.length, track.goals]).toEqual([
      'draft',
      3,
      ['Fazer a nave desviar e atirar', 'Guardar pontos no placar'],
    ])
    expect(await recusa(() => service.create(STAFF, trilha()))).toBe(
      'Só a administração monta as trilhas.',
    )
  })

  test('recusa: faixa errada do item, público, ao vivo, desafio sem faixa anterior, área', async () => {
    const { service, add } = montar()
    const outra = add(curso('inventor'))
    const semFaixa = add(curso(null))
    const adulto = add(curso(null, { audience: 'adult' }))
    const aoVivo = add(curso('construtor', { modality: 'live' }))
    const atividade = add({ kind: 'activity', id: randomUUID(), ageBand: null })
    const item = (id: string, kind: 'course' | 'activity' = 'course', challenge = false) => ({
      kind,
      id,
      challenge,
    })
    for (const [extra, mensagem] of [
      [{ items: [item(outra.id)] }, 'é de outra faixa'],
      [{ items: [item(semFaixa.id)] }, 'é de outra faixa'],
      [{ items: [item(adulto.id)] }, 'não é do aplicativo'],
      [{ items: [item(aoVivo.id)] }, 'ao vivo'],
      [{ items: [item(atividade.id, 'activity')] }, 'Uma das atividades'],
      [{ items: [item(randomUUID())] }, 'não existe mais'],
      [
        { ageBand: 'faisca', areaSlug: 'arte', items: [item(semFaixa.id, 'course', true)] },
        'desafio',
      ],
      [{ ageBand: 'faisca', areaSlug: 'ciencias' }, 'não tem trilha nesta faixa'],
      [{ areaSlug: null }, 'tem uma área'],
      [{ areaSlug: 'para-pais' }, 'para pais'],
    ] as const)
      expect(await recusa(() => service.create(ADMIN, trilha(extra)))).toContain(mensagem)
    // A trilha livre aceita qualquer faixa; a dos adultos, os cursos deles e os da Jornada.
    const jornada = add(curso('explorador', { origin: 'shared_journey' }))
    expect(
      (
        await service.create(
          ADMIN,
          trilha({ ageBand: null, items: [item(outra.id), item(semFaixa.id)] }),
        )
      ).ageBand,
    ).toBeNull()
    expect(
      (
        await service.create(
          ADMIN,
          trilha({
            audience: 'adult',
            ageBand: 'realizador',
            items: [item(adulto.id), item(jornada.id)],
          }),
        )
      ).items,
    ).toHaveLength(2)
  })

  test('trilha seguinte: mesma área, faixa seguinte; quem aponta não quebra; publicar exige item', async () => {
    const { service, add } = montar()
    const inventor = await service.create(
      ADMIN,
      trilha({ name: 'Criação de Jogos · Inventor', ageBand: 'inventor' }),
    )
    const construtor = await service.create(ADMIN, trilha({ nextTrackId: inventor.id }))
    expect(construtor.nextTrackId).toBe(inventor.id)
    expect(
      await recusa(() =>
        service.create(ADMIN, trilha({ ageBand: 'explorador', nextTrackId: inventor.id })),
      ),
    ).toContain('faixa seguinte')
    expect(
      await recusa(() =>
        service.create(ADMIN, trilha({ areaSlug: 'computacao', nextTrackId: inventor.id })),
      ),
    ).toContain('mesma área')
    expect(
      await recusa(() =>
        service.update(ADMIN, inventor.id, { version: inventor.version, ageBand: 'arquiteto' }),
      ),
    ).toStartWith('BAND_TRACK_CONFLICT')
    expect(
      await recusa(() =>
        service.update(ADMIN, construtor.id, { version: construtor.version, status: 'published' }),
      ),
    ).toContain('pelo menos um item')
    const nave = add(curso('construtor'))
    const publicada = await service.update(ADMIN, construtor.id, {
      version: construtor.version,
      items: [{ kind: 'course', id: nave.id, challenge: false }],
      status: 'published',
    })
    expect([publicada.status, publicada.nextTrackId]).toEqual(['published', inventor.id])
    // Versão velha: conflito.
    expect(
      await recusa(() =>
        service.update(ADMIN, construtor.id, { version: construtor.version, name: 'Outra' }),
      ),
    ).toStartWith('BAND_TRACK_CONFLICT')
    expect(
      await recusa(() => service.update(ADMIN, randomUUID(), { version: 1, name: 'Outra' })),
    ).toStartWith('BAND_TRACK_NOT_FOUND')
  })

  test('a cobertura da faixa: as habilidades dos anos dela; faixa desconhecida = 404', async () => {
    const { tracks, service } = montar()
    tracks.coverageFacts = async () => [
      {
        kind: 'course',
        id: 'farol',
        title: 'A Chave do Farol',
        bnccCodes: ['EF03CO02'],
        socioSkills: ['pedir-ajuda'],
      },
    ]
    const view = await service.coverage('explorador')
    expect(
      view.components
        .flatMap((component) => component.skills)
        .find((skill) => skill.code === 'EF03CO02')?.items,
    ).toEqual([{ kind: 'course', id: 'farol', title: 'A Chave do Farol' }])
    expect(await recusa(() => service.coverage('adulto'))).toStartWith('BAND_TRACK_NOT_FOUND')
  })

  test('revisão: arquivar passa mesmo com item de outra faixa; atividade fora do adulto; seguinte arquivada', async () => {
    const { tracks, service, add } = montar()
    const nave = add(curso('construtor'))
    const track = await service.create(
      ADMIN,
      trilha({ items: [{ kind: 'course', id: nave.id, challenge: false }] }),
    )
    // O curso mudou de faixa depois (pela marcação): a trilha ainda arquiva e muda de nome.
    tracks.refs.set(nave.id, { ...curso('inventor'), id: nave.id })
    const renomeada = await service.update(ADMIN, track.id, {
      version: track.version,
      name: 'Outra trilha',
    })
    expect(
      (await service.update(ADMIN, track.id, { version: renomeada.version, archived: true }))
        .archived,
    ).toBe(true)
    const atividade = add({ kind: 'activity', id: randomUUID(), ageBand: null })
    expect(
      await recusa(() =>
        service.create(
          ADMIN,
          trilha({
            audience: 'adult',
            ageBand: 'realizador',
            items: [{ kind: 'activity', id: atividade.id, challenge: false }],
          }),
        ),
      ),
    ).toContain('jogadas no Kids')
    const inventor = await service.create(ADMIN, trilha({ name: 'Inventor', ageBand: 'inventor' }))
    await service.update(ADMIN, inventor.id, { version: inventor.version, archived: true })
    expect(
      await recusa(() => service.create(ADMIN, trilha({ nextTrackId: inventor.id }))),
    ).toContain('arquivada')
    // A mensagem do zod nunca sai em inglês.
    expect(await recusa(() => service.create(ADMIN, { ...trilha(), extra: 1 }))).toBe(
      'BAND_TRACK_INVALID: Confira o pedido.',
    )
    expect(await recusa(() => service.create(ADMIN, trilha({ name: 'ab' })))).toBe(
      'BAND_TRACK_INVALID: Dê um nome de 3 a 120 letras.',
    )
  })

  test('quem já começou: só os cursos contam, com o piso de privacidade; a equipe lê', async () => {
    const { tracks, service, add } = montar()
    const nave = add(curso('construtor'))
    const patrulha = add(curso('construtor'))
    const atividade = add({ kind: 'activity', id: randomUUID(), ageBand: 'construtor' })
    const track = await service.create(
      ADMIN,
      trilha({
        items: [
          { kind: 'course', id: nave.id, challenge: false },
          { kind: 'activity', id: atividade.id, challenge: false },
          { kind: 'course', id: patrulha.id, challenge: false },
        ],
      }),
    )
    for (let i = 0; i < 12; i += 1)
      tracks.starts.set(randomUUID(), new Set(i < 3 ? [nave.id, patrulha.id] : [nave.id]))
    // A atividade não entra na conta: só os cursos, na ordem da trilha.
    expect(await service.stats(track.id)).toEqual({
      trackId: track.id,
      started: null,
      continued: null,
    })
    expect(tracks.startCountsAsked).toEqual([[nave.id, patrulha.id]])
    for (let i = 0; i < 10; i += 1) tracks.starts.set(randomUUID(), new Set([nave.id, patrulha.id]))
    for (let i = 0; i < 10; i += 1) tracks.starts.set(randomUUID(), new Set([nave.id]))
    expect(await service.stats(track.id)).toMatchObject({ started: 32, continued: 13 })
    expect(await recusa(() => service.stats(randomUUID()))).toStartWith('BAND_TRACK_NOT_FOUND')
  })
})

test('Realizador Kids conserva público, atividades e a separação da trilha seguinte adulta', async () => {
  const { service, add } = montar()
  const course = add(curso('realizador'))
  const activity = add({ kind: 'activity', id: randomUUID(), ageBand: 'realizador' })
  const kids = await service.create(
    ADMIN,
    trilha({
      ageBand: 'realizador',
      items: [
        { kind: 'course', id: course.id, challenge: false },
        { kind: 'activity', id: activity.id, challenge: false },
      ],
    }),
  )
  expect(kids.audience).toBe('kids')
  expect(kids.ageBand).toBe('realizador')
  expect(kids.items).toHaveLength(2)
  const adult = await service.create(ADMIN, trilha({ audience: 'adult', ageBand: 'realizador' }))
  expect(
    await recusa(() =>
      service.create(ADMIN, trilha({ ageBand: 'visionario', nextTrackId: adult.id })),
    ),
  ).toContain('mesmo aplicativo')
  expect(
    (await service.create(ADMIN, trilha({ ageBand: 'visionario', nextTrackId: kids.id })))
      .nextTrackId,
  ).toBe(kids.id)
})

test('a biblioteca inteira como etapa: planejamento em rascunho; publicação no Kids com atividade no ar da faixa', async () => {
  const { service, add } = montar()
  const regras = add({
    kind: 'library',
    id: randomUUID(),
    published: true,
    liveBands: ['construtor', 'inventor'],
  })
  const outra = add({ kind: 'library', id: randomUUID(), published: true, liveBands: ['faisca'] })
  const rascunho = add({ kind: 'library', id: randomUUID(), published: false, liveBands: [] })
  const track = await service.create(
    ADMIN,
    trilha({ items: [{ kind: 'library', id: regras.id, challenge: false }] }),
  )
  expect(track.items.map((item) => item.kind)).toEqual(['library'])
  expect(
    await recusa(() =>
      service.create(
        ADMIN,
        trilha({ items: [{ kind: 'library', id: outra.id, challenge: false }] }),
      ),
    ),
  ).toContain('não tem atividade no ar nesta faixa')
  const adult = await service.create(
    ADMIN,
    trilha({
      audience: 'adult',
      ageBand: 'realizador',
      items: [{ kind: 'library', id: regras.id, challenge: false }],
    }),
  )
  expect(
    await recusa(() =>
      service.update(ADMIN, adult.id, {
        version: adult.version,
        status: 'published',
      }),
    ),
  ).toContain('não entram na trilha dos adultos')
  // A trilha livre aceita a biblioteca ainda sem atividade no ar (a criança só a vê depois).
  const livre = await service.create(
    ADMIN,
    trilha({
      areaSlug: null,
      ageBand: null,
      items: [{ kind: 'library', id: rascunho.id, challenge: false }],
    }),
  )
  expect(livre.items).toHaveLength(1)
  const matriz = await service.matrix()
  expect(matriz.activitiesWithoutTrack).toEqual([])
})

test('as unidades da trilha (Marco B, B5): itens nas unidades; mudar sem mandar as unidades as mantém', async () => {
  const { service, add } = montar()
  const nave = add(curso('construtor'))
  const placar = add({ kind: 'activity', id: randomUUID(), ageBand: 'construtor' })
  const u1 = randomUUID()
  const u2 = randomUUID()
  const track = await service.create(
    ADMIN,
    trilha({
      units: [
        { id: u1, title: 'Primeiros passos', chest: null },
        { id: u2, title: 'Placar', chest: { xp: 90, coins: 40 } },
      ],
      items: [
        { kind: 'course', id: nave.id, challenge: false, unit: u1 },
        { kind: 'activity', id: placar.id, challenge: false, unit: u2 },
      ],
    }),
  )
  expect(track.units?.map((unit) => [unit.title, unit.position])).toEqual([
    ['Primeiros passos', 0],
    ['Placar', 1],
  ])
  const renamed = await service.update(ADMIN, track.id, { version: 1, name: 'Outro nome bom' })
  expect(renamed.units?.map((unit) => unit.id)).toEqual([u1, u2])
  expect(renamed.items.map((item) => item.unitId)).toEqual([u1, u2])
  // Tirar a unidade sem mover o item dela recusa.
  expect(
    await recusa(() =>
      service.update(ADMIN, track.id, {
        version: 2,
        units: [{ id: u1, title: 'Primeiros passos', chest: null }],
      }),
    ),
  ).toContain('unidade que não existe')
})
