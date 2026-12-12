import { type AgeBand, AgeBandSchema, nextAgeBand } from '@sistemazero/core/age-bands'
import {
  type BandCoverageView,
  bandCoverageView,
  learningAreaCoversBand,
} from '@sistemazero/core/band-authoring'
import {
  BAND_TRACK_LOOSE_ACTIVITIES_LIMIT,
  BAND_TRACK_MESSAGES,
  type BandTrackAudience,
  BandTrackCreateSchema,
  type BandTrackItemInput,
  type BandTrackMatrixView,
  BandTrackPatchSchema,
  type BandTrackStartStats,
  type BandTrackView,
  bandTrackAudienceIssue,
  bandTrackChallengeIssue,
  bandTrackStartStats,
  bandTrackUnitIssue,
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

const OWN_MESSAGES = new Set<string>(Object.values(BAND_TRACK_MESSAGES))

/** As regras e as mensagens próprias do core vão para a tela; a forma do zod vira o campo. */
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (parsed.success) return parsed.data
  const issue = parsed.error.issues[0]
  if (issue && (issue.code === 'custom' || OWN_MESSAGES.has(issue.message)))
    throw bandTrackInvalid(issue.message)
  const field = issue?.path.join('.') ?? ''
  throw bandTrackInvalid(field ? `Confira o campo ${field}.` : 'Confira o pedido.')
}

/** O que mudou num patch: só isso é conferido de novo (arquivar ou renomear sempre passa). */
interface Changed {
  readonly band: boolean
  readonly area: boolean
  readonly items: boolean
  readonly next: boolean
  readonly publish: boolean
}
const ALL_CHANGED: Changed = { band: true, area: true, items: true, next: true, publish: true }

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
    const [tracks, itemsWithoutTrack, activitiesWithoutTrack] = await Promise.all([
      this.deps.tracks.summaries(),
      this.deps.tracks.itemsWithoutTrack(MATRIX_UNASSIGNED_LIMIT),
      this.deps.tracks.activitiesWithoutTrack(BAND_TRACK_LOOSE_ACTIVITIES_LIMIT),
    ])
    return { tracks, itemsWithoutTrack, activitiesWithoutTrack }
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

  /**
   * Quem já começou a trilha (veio da tela antiga de trilhas, lote FE): só os itens que são curso
   * contam (atividade da biblioteca não entra), com o piso de privacidade do core.
   */
  async stats(id: string): Promise<BandTrackStartStats> {
    const track = await this.deps.tracks.get(id)
    if (!track) throw notFound()
    const courseIds = track.items.filter((item) => item.kind === 'course').map((item) => item.id)
    return bandTrackStartStats(track.id, await this.deps.tracks.startCounts(courseIds))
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
      units: track.units,
    }
    await this.assertRecord(null, track.audience, record, ALL_CHANGED)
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
        current.items.map(({ kind, id: itemId, challenge, unitId }) => ({
          kind,
          id: itemId,
          challenge,
          unit: unitId ?? null,
        })),
      status: patch.status ?? current.status,
      featured: patch.featured ?? current.featured,
      archived: patch.archived ?? current.archived,
      // Marco B (B5): as unidades de agora quando o patch não as manda (os ids ficam).
      units:
        patch.units ??
        (current.units ?? []).map(({ id: unitId, title, chest, summary, animation }) => ({
          id: unitId,
          title,
          chest,
          summary: summary ?? null,
          animation: animation ?? null,
        })),
    }
    await this.assertRecord(id, current.audience, record, {
      band: record.ageBand !== current.ageBand,
      area: record.areaSlug !== current.areaSlug,
      items: patch.items !== undefined || patch.units !== undefined,
      next: record.nextTrackId !== current.nextTrackId,
      publish: record.status === 'published' && current.status !== 'published',
    })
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
    changed: Changed,
  ): Promise<void> {
    const band = record.ageBand
    if (changed.band || changed.area) {
      const audienceIssue = bandTrackAudienceIssue(audience, band)
      if (audienceIssue) throw bandTrackInvalid(audienceIssue)
      if (band !== null && record.areaSlug === null)
        throw bandTrackInvalid('A trilha de uma faixa tem uma área.')
      if (record.areaSlug) {
        const area = await this.deps.areas.findArea(record.areaSlug)
        if (!area || area.archived) throw bandTrackInvalid('Escolha uma área que está em uso.')
        if (area.audience === 'parents' && audience !== 'adult')
          throw bandTrackInvalid('A área para pais é só das trilhas dos adultos.')
        if (band && !learningAreaCoversBand(area, band))
          throw bandTrackInvalid('Esta área não tem trilha nesta faixa.')
      }
    }
    if (changed.items || changed.band || changed.publish) {
      const challengeIssue = bandTrackChallengeIssue(band, record.items)
      if (challengeIssue) throw bandTrackInvalid(challengeIssue)
      const unitIssue = bandTrackUnitIssue(record.units ?? [], record.items)
      if (unitIssue) throw bandTrackInvalid(unitIssue)
      await this.assertItems(audience, band, record.items, record.status === 'published')
    }
    if (
      (changed.publish || changed.items) &&
      record.status === 'published' &&
      record.items.length === 0
    )
      throw bandTrackInvalid('Ponha pelo menos um item antes de publicar.')
    if (changed.next || changed.band || changed.area) await this.assertNext(id, audience, record)
  }

  private async assertItems(
    audience: BandTrackAudience,
    band: AgeBand | null,
    items: readonly BandTrackItemInput[],
    publishing: boolean,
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
      } else if (audience === 'adult' && (publishing || ref.kind === 'activity'))
        throw bandTrackInvalid(
          'As atividades da biblioteca são jogadas no Kids: não entram na trilha dos adultos.',
        )
      else if (ref.kind === 'library') {
        // A etapa biblioteca inteira (Marco B): na trilha com faixa, a criança vê só as atividades
        // da faixa da trilha; sem nenhuma no ar, a etapa ficaria vazia.
        if (publishing && !ref.published)
          throw bandTrackInvalid('Publique a biblioteca antes de publicar esta trilha.')
        if (checkBand && (publishing || ref.liveBands.length > 0) && !ref.liveBands.includes(band))
          throw bandTrackInvalid(
            'A biblioteca não tem atividade no ar nesta faixa: publique uma antes de pôr a biblioteca inteira.',
          )
      } else if (checkBand && ref.ageBand !== band)
        throw bandTrackInvalid('Uma das atividades é de outra faixa (ou não está no ar com faixa).')
    }
  }

  private async assertNext(
    id: string | null,
    audience: BandTrackAudience,
    record: BandTrackRecord,
  ): Promise<void> {
    if (!record.nextTrackId) return
    if (record.nextTrackId === id) throw bandTrackInvalid('A trilha seguinte é outra trilha.')
    const next = await this.deps.tracks.brief(record.nextTrackId)
    if (next?.archived) throw bandTrackInvalid('A trilha seguinte está arquivada.')
    if (next && next.audience !== audience)
      throw bandTrackInvalid('A trilha seguinte é do mesmo aplicativo.')
    const expected = record.ageBand ? nextAgeBand(record.ageBand) : null
    if (!next || !expected || next.ageBand !== expected || next.areaSlug !== record.areaSlug)
      throw bandTrackInvalid('A trilha seguinte é da mesma área, na faixa seguinte.')
  }
}
