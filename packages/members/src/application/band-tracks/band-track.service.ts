import { type AgeBand, AgeBandSchema, nextAgeBand } from '@sistemazero/core/age-bands'
import {
  type BandCoverageView,
  bandCoverageView,
  learningAreaCoversBand,
} from '@sistemazero/core/band-authoring'
import {
  type BandTrackAudience,
  BandTrackCreateSchema,
  type BandTrackItemInput,
  type BandTrackMatrixView,
  BandTrackPatchSchema,
  type BandTrackView,
  bandTrackAudienceIssue,
  bandTrackChallengeIssue,
} from '@sistemazero/core/band-tracks'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { z } from 'zod'
import type { BandAuthoringRepository } from '../../domain/band-authoring/band-authoring'
import {
  BandTrackError,
  type BandTrackItemRef,
  type BandTrackRecord,
  type BandTrackRepository,
  bandTrackInvalid,
} from '../../domain/band-tracks/band-tracks'

export interface BandTrackActor {
  readonly userId: string
  readonly role: string
}

const MATRIX_UNASSIGNED_LIMIT = 50

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (parsed.success) return parsed.data
  const issue = parsed.error.issues[0]
  if (issue?.code === 'custom') throw bandTrackInvalid(issue.message)
  // As mensagens próprias do core (nome, objetivo, metas, teto) já falam português.
  if (issue && !issue.message.startsWith('Invalid') && !issue.message.startsWith('Too '))
    throw bandTrackInvalid(issue.message)
  const field = issue?.path.join('.') ?? ''
  throw bandTrackInvalid(field ? `Confira o campo ${field}.` : 'Confira o pedido.')
}

function assertAdmin(actor: BandTrackActor): void {
  if (!TEAM_ADMIN_ROLES.some((role) => role === actor.role))
    throw new ForbiddenError('Só a administração monta as trilhas.')
}

const notFound = () => new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')
const conflict = () =>
  new BandTrackError(
    'BAND_TRACK_CONFLICT',
    'Outra pessoa mudou esta trilha enquanto você editava. Abra de novo para ver a versão atual.',
  )

/** O curso cabe no aplicativo da trilha (a mesma regra da Jornada única para o adulto). */
function courseFitsAudience(
  course: Extract<BandTrackItemRef, { kind: 'course' }>,
  audience: BandTrackAudience,
): boolean {
  if (audience === 'kids') return course.audience === 'kids' && course.learner === 'child'
  return (
    course.audience === 'adult' ||
    course.learner === 'parents' ||
    course.origin === 'shared_journey'
  )
}

/**
 * Trilhas por faixa (T6): a autoria das trilhas (área × faixa, itens em ordem, desafios para a faixa
 * anterior, trilha seguinte, metas e publicação). A forma mora no core; aqui, o que depende do
 * banco: a área em uso que cobre a faixa, os itens que existem e cabem no público e na faixa, a
 * trilha seguinte da mesma área e da faixa seguinte.
 */
export class BandTrackService {
  constructor(
    private readonly deps: {
      tracks: BandTrackRepository
      areas: Pick<BandAuthoringRepository, 'findArea'>
      clock?: () => Date
    },
  ) {}

  private now(): Date {
    return (this.deps.clock ?? (() => new Date()))()
  }

  async matrix(): Promise<BandTrackMatrixView> {
    const [tracks, itemsWithoutTrack] = await Promise.all([
      this.deps.tracks.summaries(),
      this.deps.tracks.itemsWithoutTrack(MATRIX_UNASSIGNED_LIMIT),
    ])
    return { tracks, itemsWithoutTrack }
  }

  /** A cobertura da BNCC e das competências socioemocionais pelas trilhas publicadas da faixa. */
  async coverage(rawBand: string): Promise<BandCoverageView> {
    const band = AgeBandSchema.safeParse(rawBand)
    if (!band.success)
      throw new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta faixa.')
    return bandCoverageView(band.data, await this.deps.tracks.coverageFacts(band.data))
  }

  async get(id: string): Promise<BandTrackView> {
    const track = await this.deps.tracks.get(id)
    if (!track) throw notFound()
    return track
  }

  async create(actor: BandTrackActor, input: unknown): Promise<BandTrackView> {
    assertAdmin(actor)
    const track = parse(BandTrackCreateSchema, input)
    const record: BandTrackRecord = {
      name: track.name,
      objective: track.objective,
      areaSlug: track.areaSlug,
      ageBand: track.ageBand,
      nextTrackId: track.nextTrackId,
      goals: track.goals,
      items: track.items,
      status: 'draft',
      featured: false,
      archived: false,
    }
    await this.assertRecord(null, track.audience, record)
    return this.deps.tracks.create(track.audience, record, actor.userId, this.now())
  }

  async update(actor: BandTrackActor, id: string, input: unknown): Promise<BandTrackView> {
    assertAdmin(actor)
    const patch = parse(BandTrackPatchSchema, input)
    const current = await this.deps.tracks.get(id)
    if (!current) throw notFound()
    if (patch.version !== current.version) throw conflict()
    const record: BandTrackRecord = {
      name: patch.name ?? current.name,
      objective: patch.objective ?? current.objective,
      areaSlug: patch.areaSlug === undefined ? current.areaSlug : patch.areaSlug,
      ageBand: patch.ageBand === undefined ? current.ageBand : patch.ageBand,
      nextTrackId: patch.nextTrackId === undefined ? current.nextTrackId : patch.nextTrackId,
      goals: patch.goals ?? current.goals,
      items:
        patch.items ??
        current.items.map(({ kind, id: itemId, challenge }) => ({ kind, id: itemId, challenge })),
      status: patch.status ?? current.status,
      featured: patch.featured ?? current.featured,
      archived: patch.archived ?? current.archived,
    }
    await this.assertRecord(id, current.audience, record)
    // Quem aponta para esta como trilha seguinte continua valendo (mesma área, faixa seguinte).
    if (record.areaSlug !== current.areaSlug || record.ageBand !== current.ageBand) {
      const pointing = await this.deps.tracks.pointingTo(id)
      if (
        pointing.some(
          (track) =>
            track.areaSlug !== record.areaSlug ||
            !track.ageBand ||
            nextAgeBand(track.ageBand) !== record.ageBand,
        )
      )
        throw new BandTrackError(
          'BAND_TRACK_CONFLICT',
          'Outra trilha aponta para esta como a seguinte: mude a área ou a faixa dela antes.',
        )
    }
    const updated = await this.deps.tracks.update(id, patch.version, record, this.now())
    if (!updated) throw conflict()
    return updated
  }

  private async assertRecord(
    id: string | null,
    audience: BandTrackAudience,
    record: BandTrackRecord,
  ): Promise<void> {
    const band = record.ageBand
    const audienceIssue = bandTrackAudienceIssue(audience, band)
    if (audienceIssue) throw bandTrackInvalid(audienceIssue)
    const challengeIssue = bandTrackChallengeIssue(band, record.items)
    if (challengeIssue) throw bandTrackInvalid(challengeIssue)
    if (band !== null && record.areaSlug === null)
      throw bandTrackInvalid('A trilha de uma faixa tem uma área.')
    if (record.status === 'published' && record.items.length === 0)
      throw bandTrackInvalid('Ponha pelo menos um item antes de publicar.')
    if (record.areaSlug) {
      const area = await this.deps.areas.findArea(record.areaSlug)
      if (!area || area.archived) throw bandTrackInvalid('Escolha uma área que está em uso.')
      if (area.audience === 'parents' && audience !== 'adult')
        throw bandTrackInvalid('A área para pais é só das trilhas dos adultos.')
      if (band && !learningAreaCoversBand(area, band))
        throw bandTrackInvalid('Esta área não tem trilha nesta faixa.')
    }
    await this.assertItems(audience, band, record.items)
    await this.assertNext(id, record)
  }

  private async assertItems(
    audience: BandTrackAudience,
    band: AgeBand | null,
    items: readonly BandTrackItemInput[],
  ): Promise<void> {
    if (items.length === 0) return
    const refs = await this.deps.tracks.itemRefs(items)
    if (refs.length !== items.length)
      throw bandTrackInvalid('Um dos itens da trilha não existe mais.')
    // A faixa do item só é conferida nas trilhas das crianças: a trilha livre aceita qualquer
    // faixa, e a dos adultos reúne o conteúdo deles.
    const checkBand = band !== null && audience === 'kids'
    for (const ref of refs) {
      if (ref.kind === 'course') {
        if (ref.modality !== 'recorded')
          throw bandTrackInvalid('A trilha reúne cursos gravados; oficinas ao vivo ficam à parte.')
        if (!courseFitsAudience(ref, audience))
          throw bandTrackInvalid('Um dos cursos não é do aplicativo desta trilha.')
        if (checkBand && ref.ageBand !== band && !ref.allAges)
          throw bandTrackInvalid('Um dos cursos é de outra faixa (ou ainda não tem faixa).')
      } else if (checkBand && ref.ageBand !== band)
        throw bandTrackInvalid('Uma das atividades é de outra faixa (ou não está no ar com faixa).')
    }
  }

  private async assertNext(id: string | null, record: BandTrackRecord): Promise<void> {
    if (!record.nextTrackId) return
    if (record.nextTrackId === id) throw bandTrackInvalid('A trilha seguinte é outra trilha.')
    const next = await this.deps.tracks.brief(record.nextTrackId)
    const expected = record.ageBand ? nextAgeBand(record.ageBand) : null
    if (!next || !expected || next.ageBand !== expected || next.areaSlug !== record.areaSlug)
      throw bandTrackInvalid('A trilha seguinte é da mesma área, na faixa seguinte.')
  }
}
