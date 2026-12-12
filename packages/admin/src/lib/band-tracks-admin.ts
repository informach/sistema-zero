import {
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  type AgeBand,
  compareAgeBands,
  isAgeBand,
  nextAgeBand,
  previousAgeBand,
} from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsPatch,
  AgeBandSettingsView,
  BandCoverageView,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import {
  BAND_TRACK_MAX_GOALS,
  BAND_TRACK_MESSAGES,
  type BandTrackAudience,
  type BandTrackChest,
  type BandTrackItemInput,
  type BandTrackItemView,
  type BandTrackPatch,
  type BandTrackStartStats,
  type BandTrackStatus,
  type BandTrackSummary,
  type BandTrackView,
} from '@sistemazero/core/band-tracks'
import { AGE_BAND_BNCC_YEARS, type BnccYear } from '@sistemazero/core/bncc'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import {
  CREATOR_CAPABILITY_LABELS,
  type CreatorCapability,
  missingCapabilityDependencies,
  normalizeCapabilities,
} from '@sistemazero/core/creator-tools'
import {
  INSTITUTION_GRADE_LABELS,
  INSTITUTION_GRADES,
  type InstitutionGrade,
} from '@sistemazero/core/institutions'

/**
 * Faixas e trilhas no Admin (trilhas por faixa, U4): a lógica pura das telas. O servidor (Members)
 * decide e confere tudo; aqui só se monta o que a tela mostra (a matriz área × faixa, os rótulos,
 * a referência escolar, os recursos de cada faixa, a cobertura) e o pedido que ela envia.
 */

// ── Texto ───────────────────────────────────────────────────────────────────────────────────────

/** "A", "A e B", "A, B e C". */
export function listJoin(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function itemsLabel(count: number): string {
  return plural(count, 'item', 'itens')
}

/** O número de desafios de uma faixa ("sem desafio" quando é zero). */
export function challengesLabel(count: number): string {
  return count === 0 ? 'sem desafio' : plural(count, 'desafio', 'desafios')
}

export const TRACK_STATUS_LABELS: Record<BandTrackStatus, string> = {
  published: 'no ar',
  draft: 'rascunho',
}

// ── Faixas ──────────────────────────────────────────────────────────────────────────────────────

/** O nome que a criança vê (o editado na autoria; sem a lista, o padrão do core). */
export function bandName(bands: readonly AgeBandSettingsView[] | null, band: AgeBand): string {
  return (
    bands?.find((item) => item.band === band)?.displayName ?? AGE_BAND_DEFINITIONS[band].defaultName
  )
}

/** A faixa anterior, que recebe os itens marcados como desafio numa trilha desta faixa. */
export function challengeBandOf(band: AgeBand | null): AgeBand | null {
  return band === null ? null : previousAgeBand(band)
}

/** "Ed. Infantil e 1º ano", "2º e 3º ano", "Ensino Médio"; o Realizador é dos adultos. */
export function schoolReference(band: AgeBand): string {
  const years = AGE_BAND_BNCC_YEARS[band]
  if (years.length === 0) return 'Adultos'
  const parts = years.map((year: BnccYear) =>
    year === 'ei' ? 'Ed. Infantil' : year === 'em' ? 'Ensino Médio' : `${year}º`,
  )
  return `${listJoin(parts)}${typeof years[years.length - 1] === 'number' ? ' ano' : ''}`
}

/** "do 2º e do 3º ano" (a frase da cobertura: "Explorador usa a referência ..."). */
export function coverageReference(band: AgeBand): string | null {
  const years = AGE_BAND_BNCC_YEARS[band]
  if (years.length === 0) return null
  const parts = years.map((year: BnccYear) =>
    year === 'ei' ? 'da Educação Infantil' : year === 'em' ? 'do Ensino Médio' : `do ${year}º`,
  )
  return `${listJoin(parts)}${typeof years[years.length - 1] === 'number' ? ' ano' : ''}`
}

/** As faixas que têm anos de referência da BNCC (o Realizador não tem). */
export const COVERAGE_BANDS: readonly AgeBand[] = AGE_BANDS.filter(
  (band) => AGE_BAND_BNCC_YEARS[band].length > 0,
)

export function gradesLabel(grades: readonly InstitutionGrade[]): string {
  return grades.length === 0
    ? 'Nenhum ano sugerido'
    : sortGrades(grades)
        .map((grade) => INSTITUTION_GRADE_LABELS[grade])
        .join(', ')
}

export function sortGrades(grades: readonly InstitutionGrade[]): InstitutionGrade[] {
  return INSTITUTION_GRADES.filter((grade) => grades.includes(grade))
}

/** As cores padrão das faixas (fundo escuro com texto branco, contraste AA), com nome para gente. */
const COLOR_NAMES: Readonly<Record<AgeBand, string>> = {
  faisca: 'Laranja',
  explorador: 'Verde-água',
  construtor: 'Azul',
  inventor: 'Roxo',
  arquiteto: 'Verde',
  visionario: 'Vermelho',
  realizador: 'Azul-noite',
}
export const BAND_COLOR_OPTIONS: readonly { value: string; label: string }[] = AGE_BANDS.map(
  (band) => ({ value: AGE_BAND_DEFINITIONS[band].defaultColor, label: COLOR_NAMES[band] }),
)

export interface BandSettingsDraft {
  displayName: string
  color: string
  phrase: string
  suggestedGrades: InstitutionGrade[]
  guideCourseId: string | null
}

export function bandSettingsDraft(view: AgeBandSettingsView): BandSettingsDraft {
  return {
    displayName: view.displayName,
    color: view.color,
    phrase: view.phrase,
    suggestedGrades: sortGrades(view.suggestedGrades),
    guideCourseId: view.guideCourseId,
  }
}

const COLOR_PATTERN = /^#[0-9a-f]{6}$/

/**
 * O pedido de mudança da faixa: só o que mudou em relação ao que está gravado. O valor igual ao
 * padrão do core vai como `null` (volta ao padrão e acompanha uma correção futura do padrão).
 */
export function bandSettingsPatch(
  view: AgeBandSettingsView,
  draft: BandSettingsDraft,
): { patch: AgeBandSettingsPatch | null; issue: string | null } {
  const base = AGE_BAND_DEFINITIONS[view.band]
  const name = draft.displayName.trim()
  const phrase = draft.phrase.trim()
  if (name.length < 2 || name.length > 30)
    return { patch: null, issue: 'O nome tem de 2 a 30 letras.' }
  if (phrase.length < 10 || phrase.length > 200)
    return { patch: null, issue: 'Escreva a frase da faixa com 10 a 200 letras.' }
  if (!COLOR_PATTERN.test(draft.color)) return { patch: null, issue: 'Escolha uma cor da lista.' }
  const patch: AgeBandSettingsPatch = {}
  if (name !== view.displayName) patch.displayName = name === base.defaultName ? null : name
  if (draft.color !== view.color)
    patch.color = draft.color === base.defaultColor ? null : draft.color
  if (phrase !== view.phrase) patch.phrase = phrase === base.defaultPhrase ? null : phrase
  const grades = sortGrades(draft.suggestedGrades)
  const sameGrades = (a: readonly InstitutionGrade[], b: readonly InstitutionGrade[]) =>
    a.length === b.length && sortGrades(a).every((grade, index) => grade === sortGrades(b)[index])
  if (!sameGrades(grades, view.suggestedGrades))
    patch.suggestedGrades = sameGrades(grades, base.suggestedGrades) ? null : grades
  if (draft.guideCourseId !== view.guideCourseId) patch.guideCourseId = draft.guideCourseId
  return { patch: Object.keys(patch).length > 0 ? patch : null, issue: null }
}

// ── Áreas ───────────────────────────────────────────────────────────────────────────────────────

/** A área tem trilha possível na faixa (entre a primeira e a última faixa dela). */
export function areaCoversBand(area: Pick<LearningAreaView, 'fromBand' | 'toBand'>, band: AgeBand) {
  return compareAgeBands(area.fromBand, band) <= 0 && compareAgeBands(band, area.toBand) <= 0
}

/** "Todas as faixas", "Faísca a Visionário", "Realizador · trilhas para pais". */
export function areaSpanLabel(
  area: Pick<LearningAreaView, 'fromBand' | 'toBand' | 'audience'>,
  bands: readonly AgeBandSettingsView[] | null,
): string {
  const all = area.fromBand === AGE_BANDS[0] && area.toBand === AGE_BANDS[AGE_BANDS.length - 1]
  const span = all
    ? 'Todas as faixas'
    : area.fromBand === area.toBand
      ? bandName(bands, area.fromBand)
      : `${bandName(bands, area.fromBand)} a ${bandName(bands, area.toBand)}`
  return area.audience === 'parents' ? `${span} · trilhas para pais` : span
}

export function sortAreas<T extends Pick<LearningAreaView, 'sortOrder' | 'name'>>(
  areas: readonly T[],
): T[] {
  return [...areas].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'pt-BR'),
  )
}

// ── Matriz de trilhas ───────────────────────────────────────────────────────────────────────────

export function newTrackHref(areaSlug: string, band: AgeBand): string {
  return `/admin/faixas/trilhas/nova?${new URLSearchParams({ area: areaSlug, faixa: band })}`
}

export const trackHref = (id: string) => `/admin/faixas/trilhas/${id}`

export type MatrixCell =
  | { readonly kind: 'not-applicable'; readonly band: AgeBand }
  | { readonly kind: 'empty'; readonly band: AgeBand; readonly createHref: string }
  | {
      readonly kind: 'track'
      readonly band: AgeBand
      readonly track: BandTrackSummary
      /** Outras trilhas não arquivadas na mesma célula (o servidor não impede). */
      readonly others: readonly BandTrackSummary[]
      /** Itens da trilha seguinte (no ar) marcados como desafio para esta faixa. */
      readonly challenges: number
    }

export interface MatrixRow {
  readonly area: LearningAreaView
  readonly cells: readonly MatrixCell[]
}

export interface TrackMatrix {
  readonly rows: readonly MatrixRow[]
  /** As trilhas dos adultos nas áreas para pais (fora da matriz das crianças). */
  readonly parents: readonly BandTrackSummary[]
  /** As trilhas livres ("Para todas as idades"): sem faixa, nos dois aplicativos. */
  readonly free: readonly BandTrackSummary[]
  /** Trilhas com faixa numa área que não está na matriz (não deveria acontecer). */
  readonly others: readonly BandTrackSummary[]
}

/** As trilhas não arquivadas da célula, a publicada primeiro (a ordem do servidor desempata). */
function cellTracks(
  tracks: readonly BandTrackSummary[],
  areaSlug: string,
  band: AgeBand,
): BandTrackSummary[] {
  const inCell = tracks.filter(
    (track) => !track.archived && track.areaSlug === areaSlug && track.ageBand === band,
  )
  return [
    ...inCell.filter((track) => track.status === 'published'),
    ...inCell.filter((track) => track.status !== 'published'),
  ]
}

/**
 * A matriz área × faixa. Uma área só tem célula nas faixas entre a primeira e a última dela
 * (fora disso, "não se aplica"). O número de desafios de uma faixa é quantos itens da trilha
 * seguinte (mesma área, faixa seguinte, no ar) estão marcados como desafio para ela.
 */
export function buildTrackMatrix(
  areas: readonly LearningAreaView[],
  tracks: readonly BandTrackSummary[],
): TrackMatrix {
  const active = tracks.filter((track) => !track.archived)
  const learnerAreas = sortAreas(areas.filter((area) => area.audience === 'learners'))
  // A área arquivada só aparece enquanto ainda tiver trilha com faixa nela.
  const shown = learnerAreas.filter(
    (area) =>
      !area.archived ||
      active.some((track) => track.areaSlug === area.slug && track.ageBand !== null),
  )
  const rows = shown.map((area): MatrixRow => {
    const cells = AGE_BANDS.map((band): MatrixCell => {
      const inCell = cellTracks(active, area.slug, band)
      const [track, ...others] = inCell
      if (!track) {
        if (!areaCoversBand(area, band)) return { kind: 'not-applicable', band }
        return { kind: 'empty', band, createHref: newTrackHref(area.slug, band) }
      }
      // Os desafios desta faixa saem da trilha seguinte que ela aponta (publicada e da faixa à
      // frente, a mesma régua do servidor).
      const next = nextAgeBand(band)
      const nextTrack = track.nextTrackId
        ? active.find(
            (item) =>
              item.id === track.nextTrackId && item.status === 'published' && item.ageBand === next,
          )
        : undefined
      return { kind: 'track', band, track, others, challenges: nextTrack?.challenges ?? 0 }
    })
    return { area, cells }
  })
  const rowSlugs = new Set(shown.map((area) => area.slug))
  const parentSlugs = new Set(
    areas.filter((area) => area.audience === 'parents').map((area) => area.slug),
  )
  const parents = active.filter(
    (track) => track.ageBand !== null && track.areaSlug !== null && parentSlugs.has(track.areaSlug),
  )
  const free = active.filter((track) => track.ageBand === null)
  const others = active.filter(
    (track) =>
      track.ageBand !== null &&
      !(
        track.areaSlug !== null &&
        (rowSlugs.has(track.areaSlug) || parentSlugs.has(track.areaSlug))
      ),
  )
  return { rows, parents, free, others }
}

/** As duas linhas da célula com trilha: "6 itens" e "1 desafio" (ou "rascunho"). */
export function cellLines(cell: Extract<MatrixCell, { kind: 'track' }>): [string, string] {
  return [
    itemsLabel(cell.track.items),
    cell.track.status === 'published' ? challengesLabel(cell.challenges) : 'rascunho',
  ]
}

/** "5 cursos · no ar" (adultos) ou "4 itens · rascunho" (Kids, que também tem atividades). */
export function trackSummaryLine(track: BandTrackSummary): string {
  const count =
    track.audience === 'adult' ? plural(track.items, 'curso', 'cursos') : itemsLabel(track.items)
  return `${count} · ${TRACK_STATUS_LABELS[track.status]}`
}

/** Quantas trilhas de cada faixa estão no ar (publicadas e não arquivadas). */
export function liveTracksByBand(tracks: readonly BandTrackSummary[]): Map<AgeBand, number> {
  const counts = new Map(AGE_BANDS.map((band): [AgeBand, number] => [band, 0]))
  for (const track of tracks)
    if (!track.archived && track.status === 'published' && track.ageBand)
      counts.set(track.ageBand, (counts.get(track.ageBand) ?? 0) + 1)
  return counts
}

/** As trilhas onde um item ainda sem trilha pode entrar: as da faixa dele, do aplicativo certo. */
export function tracksForItem(
  tracks: readonly BandTrackSummary[],
  item: {
    kind: BandTrackItemInput['kind']
    ageBand: AgeBand | null
    audiences?: readonly BandTrackAudience[]
  },
): BandTrackSummary[] {
  if (item.ageBand === null) return []
  const audiences: readonly BandTrackAudience[] =
    item.kind === 'activity' || item.kind === 'library'
      ? ['kids']
      : (item.audiences ?? (item.ageBand === 'realizador' ? [] : ['kids']))
  return tracks.filter(
    (track) =>
      !track.archived && track.ageBand === item.ageBand && audiences.includes(track.audience),
  )
}

// ── Editar uma trilha ───────────────────────────────────────────────────────────────────────────

export interface TrackFormItem {
  readonly kind: BandTrackItemView['kind']
  readonly id: string
  readonly title: string
  readonly state: BandTrackItemView['state']
  readonly ageBand: AgeBand | null
  readonly allAges: boolean
  readonly challenge: boolean
  /** Acrescentado agora sem a faixa conhecida (a atividade): o servidor confere ao salvar. */
  readonly bandUnknown?: boolean
  /** Na etapa biblioteca inteira: quantas atividades dela estão no ar. */
  readonly libraryActivities?: number
  /** A unidade do item (Marco B, B5); `null` ou ausente = a primeira. */
  readonly unit?: string | null
}

/** Uma unidade da trilha no editor (Marco B, B5). O id é gerado aqui e fica estável. */
export interface TrackFormUnit {
  readonly id: string
  readonly title: string
  /** O prêmio próprio do baú; `null` = o padrão. */
  readonly chest: BandTrackChest | null
  /** O resumo e a animação (Marco B, B6), como os do módulo do curso. */
  readonly summary: string | null
  readonly animation: ModuleAnimation | null
}

export interface TrackForm {
  name: string
  objective: string
  audience: BandTrackAudience
  areaSlug: string | null
  ageBand: AgeBand | null
  nextTrackId: string | null
  goalsText: string
  items: TrackFormItem[]
  /** As unidades em ordem (Marco B, B5); vazia ou ausente = a "Unidade 1" implícita. */
  units?: TrackFormUnit[]
}

export function trackForm(track: BandTrackView): TrackForm {
  return {
    name: track.name,
    objective: track.objective,
    audience: track.audience,
    areaSlug: track.areaSlug,
    ageBand: track.ageBand,
    nextTrackId: track.nextTrackId,
    goalsText: track.goals.join('\n'),
    units: (track.units ?? []).map(({ id, title, chest, summary, animation }) => ({
      id,
      title,
      chest,
      summary: summary ?? null,
      animation: animation ?? null,
    })),
    items: [...track.items]
      .sort((a, b) => a.position - b.position)
      .map(
        ({ kind, id, title, state, ageBand, allAges, challenge, libraryActivities, unitId }) => ({
          kind,
          id,
          title,
          state,
          ageBand,
          allAges,
          challenge,
          ...(kind === 'library' ? { libraryActivities: libraryActivities ?? 0 } : {}),
          unit: unitId ?? null,
        }),
      ),
  }
}

/** A trilha nova que veio da célula "criar" da matriz (`?area=&faixa=`). */
export function newTrackForm(
  query: { area?: string | null; faixa?: string | null },
  areas: readonly LearningAreaView[],
  bands: readonly AgeBandSettingsView[] | null,
): TrackForm {
  const band = isAgeBand(query.faixa) ? query.faixa : null
  const area = areas.find((item) => item.slug === query.area && !item.archived) ?? null
  const fits = area !== null && (band === null || areaCoversBand(area, band))
  return {
    name: area && band && fits ? `${area.name} · ${bandName(bands, band)}` : '',
    objective: '',
    audience: area?.audience === 'parents' ? 'adult' : 'kids',
    areaSlug: fits ? area.slug : null,
    ageBand: band,
    nextTrackId: null,
    goalsText: '',
    items: [],
  }
}

/** "Nesta trilha você vai": uma linha por meta, sem as linhas vazias. */
export function goalsFromText(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

/** O que impede de salvar, na voz do servidor (as mensagens próprias do core). */
export function trackFormIssue(form: TrackForm, areas: readonly LearningAreaView[]): string | null {
  const name = form.name.trim()
  if (name.length < 3 || name.length > 120) return BAND_TRACK_MESSAGES.name
  const objective = form.objective.trim()
  if (objective.length < 10 || objective.length > 500) return BAND_TRACK_MESSAGES.objective
  const goals = goalsFromText(form.goalsText)
  if (goals.length > BAND_TRACK_MAX_GOALS) return BAND_TRACK_MESSAGES.goals
  if (goals.some((goal) => goal.length < 3 || goal.length > 120)) return BAND_TRACK_MESSAGES.goal
  if (form.ageBand !== null) {
    if (form.audience === 'adult' && form.ageBand !== 'realizador')
      return 'As trilhas dos adultos ficam na faixa Realizador (ou são livres).'
    if (form.areaSlug === null) return 'A trilha de uma faixa tem uma área.'
  }
  if (form.areaSlug !== null) {
    const area = areas.find((item) => item.slug === form.areaSlug)
    if (!area) return 'Escolha uma área que está em uso.'
    if (area.audience === 'parents' && form.audience !== 'adult')
      return 'A área para pais é só das trilhas dos adultos.'
    if (form.ageBand !== null && !areaCoversBand(area, form.ageBand))
      return 'Esta área não tem trilha nesta faixa.'
  }
  if (form.items.some((item) => item.challenge) && challengeBandOf(form.ageBand) === null)
    return 'Só a trilha de uma faixa com faixa anterior tem itens de desafio.'
  return null
}

const itemKey = (item: Pick<TrackFormItem, 'kind' | 'id'>) => `${item.kind}:${item.id}`

export function itemInputs(items: readonly TrackFormItem[]): BandTrackItemInput[] {
  return items.map(({ kind, id, challenge, unit }) => ({
    kind,
    id,
    challenge,
    ...(unit ? { unit } : {}),
  }))
}

// ── As unidades no editor (Marco B, B5) ─────────────────────────────────────────────────────

/** Os grupos do editor: as unidades (ou a "Unidade 1" implícita) com os índices dos itens. */
export function trackFormGroups(form: Pick<TrackForm, 'units' | 'items'>): {
  unit: TrackFormUnit | null
  title: string
  indexes: number[]
}[] {
  const units = form.units ?? []
  if (units.length === 0)
    return [{ unit: null, title: 'Unidade 1', indexes: form.items.map((_, index) => index) }]
  const groups = units.map((unit) => ({ unit, title: unit.title, indexes: [] as number[] }))
  form.items.forEach((item, index) => {
    const group = groups.find((entry) => entry.unit.id === item.unit) ?? groups[0]
    group?.indexes.push(index)
  })
  return groups
}

/** Os itens na ordem das unidades (o que a criança vê), cada um com a unidade explícita. */
export function normalizeUnitItems(form: Pick<TrackForm, 'units' | 'items'>): TrackFormItem[] {
  const groups = trackFormGroups(form)
  return groups.flatMap((group) =>
    group.indexes.flatMap((index) => {
      const item = form.items[index]
      return item ? [{ ...item, unit: group.unit?.id ?? null }] : []
    }),
  )
}

/** Sobe ou desce um item dentro da unidade dele. */
export function moveItemInUnit(
  form: Pick<TrackForm, 'units' | 'items'>,
  index: number,
  delta: -1 | 1,
): TrackFormItem[] {
  const group = trackFormGroups(form).find((entry) => entry.indexes.includes(index))
  if (!group) return [...form.items]
  const at = group.indexes.indexOf(index)
  const other = group.indexes[at + delta]
  if (other === undefined) return [...form.items]
  const next = [...form.items]
  const a = next[index]
  const b = next[other]
  if (!a || !b) return next
  next[index] = b
  next[other] = a
  return next
}

/** Uma unidade nova: sem prêmio próprio, sem resumo e sem animação. */
const EMPTY_UNIT = { chest: null, summary: null, animation: null } as const

/**
 * "Nova unidade": a primeira vez transforma a "Unidade 1" implícita em unidade de verdade (com
 * os itens de agora) e acrescenta a segunda; depois, acrescenta no fim.
 */
export function addUnit(
  form: Pick<TrackForm, 'units' | 'items'>,
  newId: () => string,
): Pick<TrackForm, 'units' | 'items'> {
  const units = form.units ?? []
  if (units.length === 0) {
    const first = { id: newId(), title: 'Unidade 1', ...EMPTY_UNIT }
    return {
      units: [first, { id: newId(), title: 'Unidade 2', ...EMPTY_UNIT }],
      items: form.items.map((item) => ({ ...item, unit: first.id })),
    }
  }
  return {
    units: [...units, { id: newId(), title: `Unidade ${units.length + 1}`, ...EMPTY_UNIT }],
    items: form.items,
  }
}

/** Tira uma unidade: os itens dela vão para a anterior (ou para a primeira que sobra). */
export function removeUnit(
  form: Pick<TrackForm, 'units' | 'items'>,
  unitId: string,
): Pick<TrackForm, 'units' | 'items'> {
  const units = form.units ?? []
  const at = units.findIndex((unit) => unit.id === unitId)
  const rest = units.filter((unit) => unit.id !== unitId)
  const target = rest[Math.max(0, at - 1)] ?? null
  return {
    units: rest,
    items: form.items.map((item) =>
      item.unit === unitId || (at === 0 && !item.unit)
        ? { ...item, unit: target?.id ?? null }
        : item,
    ),
  }
}

/** O corpo de `POST /api/members/faixas/trilhas`. */
export function trackCreateBody(form: TrackForm) {
  return {
    name: form.name.trim(),
    objective: form.objective.trim(),
    audience: form.audience,
    areaSlug: form.areaSlug,
    ageBand: form.ageBand,
    nextTrackId: form.nextTrackId,
    goals: goalsFromText(form.goalsText),
    items: itemInputs(normalizeUnitItems(form)),
    ...(form.units?.length ? { units: form.units } : {}),
  }
}

/**
 * O corpo de `PATCH /api/members/faixas/trilhas/[id]`: a versão lida e só o que mudou (o servidor
 * confere de novo apenas o que mudou; arquivar ou renomear sempre passa).
 */
export function trackPatchBody(
  track: BandTrackView,
  form: TrackForm,
  extra: Pick<BandTrackPatch, 'status' | 'archived'> = {},
): BandTrackPatch {
  const before = trackForm(track)
  const patch: BandTrackPatch = { version: track.version }
  const name = form.name.trim()
  const objective = form.objective.trim()
  if (name !== before.name) patch.name = name
  if (objective !== before.objective) patch.objective = objective
  if (form.areaSlug !== before.areaSlug) patch.areaSlug = form.areaSlug
  if (form.ageBand !== before.ageBand) patch.ageBand = form.ageBand
  if (form.nextTrackId !== before.nextTrackId) patch.nextTrackId = form.nextTrackId
  const goals = goalsFromText(form.goalsText)
  if (goals.join('\n') !== goalsFromText(before.goalsText).join('\n')) patch.goals = goals
  const items = normalizeUnitItems(form)
  const beforeItems = normalizeUnitItems(before)
  const sameItems =
    items.length === beforeItems.length &&
    items.every((item, index) => {
      const other = beforeItems[index]
      return (
        other &&
        itemKey(item) === itemKey(other) &&
        item.challenge === other.challenge &&
        (item.unit ?? null) === (other.unit ?? null)
      )
    })
  const sameUnits = JSON.stringify(form.units ?? []) === JSON.stringify(before.units ?? [])
  // As unidades e os itens vão juntos (o servidor confere que cada item está numa unidade dela).
  if (!sameItems || !sameUnits) {
    patch.items = itemInputs(items)
    if ((form.units ?? []).length > 0 || (before.units ?? []).length > 0)
      patch.units = [...(form.units ?? [])]
  }
  if (extra.status !== undefined && extra.status !== track.status) patch.status = extra.status
  if (extra.archived !== undefined && extra.archived !== track.archived)
    patch.archived = extra.archived
  return patch
}

/** O formulário tem mudanças ainda não gravadas. */
export function trackFormDirty(track: BandTrackView, form: TrackForm): boolean {
  return Object.keys(trackPatchBody(track, form)).length > 1
}

export function moveItem<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta
  if (target < 0 || target >= items.length) return [...items]
  const next = [...items]
  const [item] = next.splice(index, 1)
  if (item !== undefined) next.splice(target, 0, item)
  return next
}

/** O nome de cada tipo de etapa (Marco B: a biblioteca inteira). */
export const ITEM_KIND_LABELS: Record<TrackFormItem['kind'], string> = {
  course: 'Curso',
  activity: 'Atividade',
  library: 'Biblioteca inteira',
}

export function hasItem(items: readonly TrackFormItem[], item: Pick<TrackFormItem, 'kind' | 'id'>) {
  return items.some((current) => itemKey(current) === itemKey(item))
}

/** "Curso · faixa Construtor", "Atividade · rascunho", "Curso · para todas as idades". */
export function itemMeta(
  item: TrackFormItem,
  bands: readonly AgeBandSettingsView[] | null,
): string {
  const parts = [ITEM_KIND_LABELS[item.kind]]
  if (item.kind === 'library' && item.libraryActivities !== undefined)
    parts.push(
      item.libraryActivities === 1
        ? '1 atividade publicada'
        : `${item.libraryActivities} atividades publicadas`,
    )
  if (item.bandUnknown) parts.push('a faixa é conferida ao salvar')
  else if (item.ageBand) parts.push(`faixa ${bandName(bands, item.ageBand)}`)
  else if (item.allAges) parts.push('para todas as idades')
  else parts.push('sem faixa')
  if (item.state === 'draft')
    parts.push(
      item.kind === 'course'
        ? 'rascunho'
        : item.kind === 'library'
          ? 'sem atividade no ar'
          : 'sem revisão no ar',
    )
  if (item.state === 'archived') parts.push('arquivado')
  return parts.join(' · ')
}

/**
 * Quem já começou a trilha (lote FE). Conta alunos distintos e só os itens que são curso. Um
 * número também some para proteger um complemento pequeno: `null` não quer dizer necessariamente
 * menos de dez.
 */
export function trackStatsLine(stats: BandTrackStartStats, audience: BandTrackAudience): string {
  const who = audience === 'kids' ? 'crianças' : 'pessoas'
  const started = stats.started === null ? 'não exibido por privacidade' : `${stats.started} ${who}`
  const continued =
    stats.continued === null ? 'não exibido por privacidade' : String(stats.continued)
  return `Começaram: ${started} · Seguiram para outro curso da trilha: ${continued}`
}

/**
 * O curso escolhido cabe numa trilha do Kids com faixa? (a mesma régua do servidor: a faixa do
 * curso é a da trilha, ou o curso é "para todas as idades").
 */
export function courseBandIssue(
  trackBand: AgeBand | null,
  audience: BandTrackAudience,
  course: { ageBand: AgeBand | null; allAges: boolean },
  bands: readonly AgeBandSettingsView[] | null,
): string | null {
  if (trackBand === null || audience !== 'kids' || course.allAges) return null
  if (course.ageBand === trackBand) return null
  return course.ageBand === null
    ? 'Este curso ainda não tem faixa. Dê a faixa dele em Cursos (aba Faixa e marcações) antes.'
    : `Este curso é da faixa ${bandName(bands, course.ageBand)}. Mude a faixa dele ou marque "para todas as idades" em Cursos antes.`
}

// ── Recursos das ferramentas ────────────────────────────────────────────────────────────────────

export type PintaLevel = 'none' | 'essential' | 'complete'
export type MoldaLevel = 'none' | 'basic' | 'intermediate' | 'professional'

export const PINTA_LEVEL_OPTIONS: readonly { value: PintaLevel; label: string }[] = [
  { value: 'none', label: 'Sem Pinta' },
  { value: 'essential', label: 'Essencial' },
  { value: 'complete', label: 'Completo' },
]
export const MOLDA_LEVEL_OPTIONS: readonly { value: MoldaLevel; label: string }[] = [
  { value: 'none', label: 'Sem Molda' },
  { value: 'basic', label: 'Básico' },
  { value: 'intermediate', label: 'Intermediário' },
  { value: 'professional', label: 'Profissional' },
]

/** As linhas de liga e desliga, na ordem da prancha (Pinta e Molda são de nível). */
export const TOOL_SWITCH_ROWS: readonly { capability: CreatorCapability; label: string }[] = [
  { capability: 'studio', label: 'Estúdio em blocos' },
  { capability: 'pensa', label: 'Planejador com IA do Pensa' },
  { capability: 'ai', label: CREATOR_CAPABILITY_LABELS.ai },
  { capability: 'bridge', label: CREATOR_CAPABILITY_LABELS.bridge },
  { capability: 'pro', label: CREATOR_CAPABILITY_LABELS.pro },
]

export function pintaLevel(capabilities: readonly CreatorCapability[]): PintaLevel {
  if (!capabilities.includes('pinta')) return 'none'
  return capabilities.includes('pinta-complete') ? 'complete' : 'essential'
}

export function withPintaLevel(
  capabilities: readonly CreatorCapability[],
  level: PintaLevel,
): readonly CreatorCapability[] {
  const rest = capabilities.filter((item) => item !== 'pinta' && item !== 'pinta-complete')
  const add: CreatorCapability[] =
    level === 'none' ? [] : level === 'essential' ? ['pinta'] : ['pinta', 'pinta-complete']
  return normalizeCapabilities([...rest, ...add])
}

export function moldaLevel(capabilities: readonly CreatorCapability[]): MoldaLevel {
  if (!capabilities.includes('molda')) return 'none'
  if (capabilities.includes('molda-professional')) return 'professional'
  return capabilities.includes('molda-intermediate') ? 'intermediate' : 'basic'
}

export function withMoldaLevel(
  capabilities: readonly CreatorCapability[],
  level: MoldaLevel,
): readonly CreatorCapability[] {
  const molda: readonly CreatorCapability[] = ['molda', 'molda-intermediate', 'molda-professional']
  const rest = capabilities.filter((item) => !molda.includes(item))
  const count = { none: 0, basic: 1, intermediate: 2, professional: 3 }[level]
  return normalizeCapabilities([...rest, ...molda.slice(0, count)])
}

export function withCapability(
  capabilities: readonly CreatorCapability[],
  capability: CreatorCapability,
  on: boolean,
): readonly CreatorCapability[] {
  const rest = capabilities.filter((item) => item !== capability)
  return normalizeCapabilities(on ? [...rest, capability] : rest)
}

/** O que o servidor recusaria na política de uma faixa (uma capacidade sem a que ela precisa). */
export function toolPolicyIssues(capabilities: readonly CreatorCapability[]): string[] {
  return missingCapabilityDependencies(capabilities).map(
    ({ capability, requires }) =>
      `${CREATOR_CAPABILITY_LABELS[capability]} precisa de ${CREATOR_CAPABILITY_LABELS[requires]}.`,
  )
}

export function sameCapabilities(
  a: readonly CreatorCapability[],
  b: readonly CreatorCapability[],
): boolean {
  const left = normalizeCapabilities(a)
  const right = normalizeCapabilities(b)
  return left.length === right.length && left.every((item, index) => item === right[index])
}

// ── Cobertura da BNCC ───────────────────────────────────────────────────────────────────────────

export const SOCIO_COVERAGE_KEY = 'socio'

export interface CoverageCard {
  readonly key: string
  readonly label: string
  readonly covered: number
  readonly total: number
  /** O que falta, a partir dos códigos (ou das competências), sem texto inventado. */
  readonly note: string
}

function missingNote(missing: readonly string[], many: string): string {
  if (missing.length === 0) return 'Todas têm item.'
  if (missing.length > 4) return `Faltam ${missing.length} ${many}.`
  return `${missing.length === 1 ? 'Falta' : 'Faltam'} ${listJoin(missing)}.`
}

/** Um cartão por componente da BNCC e um das competências socioemocionais. */
export function coverageCards(view: BandCoverageView): CoverageCard[] {
  const components = view.components.map((component) => ({
    key: component.component,
    label: component.label,
    covered: component.covered,
    total: component.total,
    note: missingNote(
      component.skills.filter((skill) => skill.items.length === 0).map((skill) => skill.code),
      'habilidades',
    ),
  }))
  const socioMissing = view.socio.filter((item) => item.items.length === 0)
  return [
    ...components,
    {
      key: SOCIO_COVERAGE_KEY,
      label: 'Socioemocionais',
      covered: view.socio.length - socioMissing.length,
      total: view.socio.length,
      note: missingNote(
        socioMissing.map((item) => item.label),
        'competências',
      ),
    },
  ]
}

export interface CoverageRow {
  readonly code: string | null
  readonly text: string
  readonly items: readonly string[]
}

/** As linhas da tabela do cartão escolhido ("Só as que faltam" = sem nenhum item). */
export function coverageRows(
  view: BandCoverageView,
  key: string,
  onlyMissing: boolean,
): CoverageRow[] {
  const rows: CoverageRow[] =
    key === SOCIO_COVERAGE_KEY
      ? view.socio.map((item) => ({
          code: null,
          text: item.label,
          items: item.items.map((entry) => entry.title),
        }))
      : (view.components
          .find((component) => component.component === key)
          ?.skills.map((skill) => ({
            code: skill.code,
            text: skill.text,
            items: skill.items.map((entry) => entry.title),
          })) ?? [])
  return onlyMissing ? rows.filter((row) => row.items.length === 0) : rows
}

/** A fração para a barra (0 a 1). */
export function coverageRatio(card: Pick<CoverageCard, 'covered' | 'total'>): number {
  return card.total === 0 ? 0 : Math.min(1, card.covered / card.total)
}
