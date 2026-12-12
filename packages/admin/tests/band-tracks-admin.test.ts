import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import {
  type AgeBandSettingsView,
  ageBandSettingsViews,
  type BandCoverageView,
  type LearningAreaView,
} from '@sistemazero/core/band-authoring'
import type { BandTrackSummary, BandTrackView } from '@sistemazero/core/band-tracks'
import {
  addUnit,
  areaSpanLabel,
  bandSettingsDraft,
  bandSettingsPatch,
  buildTrackMatrix,
  COVERAGE_BANDS,
  cellLines,
  challengesLabel,
  courseBandIssue,
  coverageCards,
  coverageReference,
  coverageRows,
  goalsFromText,
  itemMeta,
  itemsLabel,
  listJoin,
  liveTracksByBand,
  type MatrixCell,
  moldaLevel,
  moveItem,
  moveItemInUnit,
  newTrackForm,
  normalizeUnitItems,
  pintaLevel,
  removeUnit,
  schoolReference,
  toolPolicyIssues,
  trackCreateBody,
  trackForm,
  trackFormDirty,
  trackFormGroups,
  trackFormIssue,
  trackPatchBody,
  trackStatsLine,
  trackSummaryLine,
  tracksForItem,
  withMoldaLevel,
  withPintaLevel,
} from '../src/lib/band-tracks-admin'

/** Faixas e trilhas no Admin (trilhas por faixa, U4): a lógica pura das telas. */

const bands: AgeBandSettingsView[] = ageBandSettingsViews(new Map())

const area = (patch: Partial<LearningAreaView> & Pick<LearningAreaView, 'slug' | 'name'>) => ({
  fromBand: 'faisca' as const,
  toBand: 'visionario' as const,
  audience: 'learners' as const,
  sortOrder: 0,
  archived: false,
  ...patch,
})

const AREAS: LearningAreaView[] = [
  area({ slug: 'criacao-de-jogos', name: 'Criação de Jogos', toBand: 'realizador', sortOrder: 0 }),
  area({ slug: 'ciencias', name: 'Ciências', fromBand: 'explorador', sortOrder: 40 }),
  area({ slug: 'velha', name: 'Área antiga', archived: true, sortOrder: 90 }),
  area({ slug: 'guardada', name: 'Guardada com trilha', archived: true, sortOrder: 95 }),
  area({
    slug: 'para-pais',
    name: 'Para pais',
    fromBand: 'realizador',
    toBand: 'realizador',
    audience: 'parents',
    sortOrder: 100,
  }),
]

let seq = 0
const summary = (patch: Partial<BandTrackSummary>): BandTrackSummary => {
  seq += 1
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    name: `Trilha ${seq}`,
    audience: 'kids',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'faisca',
    nextTrackId: null,
    status: 'published',
    archived: false,
    items: 3,
    challenges: 0,
    ...patch,
  }
}

const jogosFaisca = summary({ ageBand: 'faisca', items: 6 })
const jogosExplorador = summary({ ageBand: 'explorador', items: 8, challenges: 1 })
const jogosExploradorRascunho = summary({ ageBand: 'explorador', status: 'draft', name: 'Outra' })
const jogosConstrutor = summary({ ageBand: 'construtor', status: 'draft', items: 9, challenges: 2 })
// As trilhas seguintes (de onde saem os desafios de cada faixa).
Object.assign(jogosFaisca, { nextTrackId: jogosExplorador.id })
Object.assign(jogosExplorador, { nextTrackId: jogosConstrutor.id })
const jogosRealizador = summary({ ageBand: 'realizador', audience: 'adult', items: 14 })
const cienciasExplorador = summary({ areaSlug: 'ciencias', ageBand: 'explorador', items: 3 })
const arquivada = summary({ areaSlug: 'ciencias', ageBand: 'construtor', archived: true })
const guardada = summary({ areaSlug: 'guardada', ageBand: 'inventor', items: 2 })
const pais = summary({
  areaSlug: 'para-pais',
  ageBand: 'realizador',
  audience: 'adult',
  items: 5,
})
const livre = summary({ areaSlug: null, ageBand: null, audience: 'adult', items: 4 })
const TRACKS = [
  jogosExploradorRascunho,
  jogosFaisca,
  jogosExplorador,
  jogosConstrutor,
  jogosRealizador,
  cienciasExplorador,
  arquivada,
  guardada,
  pais,
  livre,
]

const cellOf = (rowSlug: string, band: string): MatrixCell => {
  const row = buildTrackMatrix(AREAS, TRACKS).rows.find((item) => item.area.slug === rowSlug)
  const cell = row?.cells.find((item) => item.band === band)
  if (!cell) throw new Error(`sem célula ${rowSlug}/${band}`)
  return cell
}

describe('textos', () => {
  test('listas, itens e desafios', () => {
    expect(listJoin([])).toBe('')
    expect(listJoin(['A'])).toBe('A')
    expect(listJoin(['A', 'B'])).toBe('A e B')
    expect(listJoin(['A', 'B', 'C'])).toBe('A, B e C')
    expect(itemsLabel(1)).toBe('1 item')
    expect(itemsLabel(6)).toBe('6 itens')
    expect(challengesLabel(0)).toBe('sem desafio')
    expect(challengesLabel(1)).toBe('1 desafio')
    expect(challengesLabel(2)).toBe('2 desafios')
  })

  test('a referência escolar sai dos anos da BNCC de cada faixa', () => {
    expect(AGE_BANDS.map(schoolReference)).toEqual([
      'Ed. Infantil e 1º ano',
      '2º e 3º ano',
      '4º e 5º ano',
      '6º e 7º ano',
      '8º e 9º ano',
      'Ensino Médio',
      'Adultos',
    ])
    expect(coverageReference('explorador')).toBe('do 2º e do 3º ano')
    expect(coverageReference('faisca')).toBe('da Educação Infantil e do 1º ano')
    expect(coverageReference('visionario')).toBe('do Ensino Médio')
    expect(coverageReference('realizador')).toBeNull()
    expect(COVERAGE_BANDS).not.toContain('realizador')
  })

  test('o alcance da área', () => {
    expect(areaSpanLabel(AREAS[0] as LearningAreaView, bands)).toBe('Todas as faixas')
    expect(areaSpanLabel(AREAS[1] as LearningAreaView, bands)).toBe('Explorador a Visionário')
    expect(areaSpanLabel(AREAS[4] as LearningAreaView, bands)).toBe(
      'Realizador · trilhas para pais',
    )
  })
})

describe('matriz de trilhas', () => {
  test('as linhas: áreas de quem aprende, a arquivada só enquanto tem trilha', () => {
    const matrix = buildTrackMatrix(AREAS, TRACKS)
    expect(matrix.rows.map((row) => row.area.slug)).toEqual([
      'criacao-de-jogos',
      'ciencias',
      'guardada',
    ])
    expect(matrix.rows.every((row) => row.cells.length === AGE_BANDS.length)).toBe(true)
  })

  test('não se aplica fora das faixas da área; criar onde cabe e não há trilha', () => {
    expect(cellOf('ciencias', 'faisca').kind).toBe('not-applicable')
    expect(cellOf('ciencias', 'realizador').kind).toBe('not-applicable')
    const empty = cellOf('ciencias', 'inventor')
    expect(empty).toEqual({
      kind: 'empty',
      band: 'inventor',
      createHref: '/admin/faixas/trilhas/nova?area=ciencias&faixa=inventor',
    })
    // A trilha arquivada não ocupa a célula.
    expect(cellOf('ciencias', 'construtor').kind).toBe('empty')
  })

  test('a publicada vem primeiro e os desafios vêm da trilha seguinte no ar', () => {
    const faisca = cellOf('criacao-de-jogos', 'faisca')
    if (faisca.kind !== 'track') throw new Error('esperava trilha')
    expect(faisca.challenges).toBe(1)
    expect(cellLines(faisca)).toEqual(['6 itens', '1 desafio'])

    const explorador = cellOf('criacao-de-jogos', 'explorador')
    if (explorador.kind !== 'track') throw new Error('esperava trilha')
    expect(explorador.track.id).toBe(jogosExplorador.id)
    expect(explorador.others.map((track) => track.id)).toEqual([jogosExploradorRascunho.id])
    // A trilha seguinte (Construtor) ainda é rascunho: os desafios dela não chegam às crianças.
    expect(cellLines(explorador)).toEqual(['8 itens', 'sem desafio'])

    const construtor = cellOf('criacao-de-jogos', 'construtor')
    if (construtor.kind !== 'track') throw new Error('esperava trilha')
    expect(cellLines(construtor)).toEqual(['9 itens', 'rascunho'])

    // O Realizador é dos adultos e não tem faixa seguinte.
    const realizador = cellOf('criacao-de-jogos', 'realizador')
    if (realizador.kind !== 'track') throw new Error('esperava trilha')
    expect(realizador.track.id).toBe(jogosRealizador.id)
    expect(cellLines(realizador)).toEqual(['14 itens', 'sem desafio'])
  })

  test('para pais e livres ficam fora da matriz; arquivadas não aparecem', () => {
    const matrix = buildTrackMatrix(AREAS, TRACKS)
    expect(matrix.parents.map((track) => track.id)).toEqual([pais.id])
    expect(matrix.free.map((track) => track.id)).toEqual([livre.id])
    expect(matrix.others).toEqual([])
    expect(trackSummaryLine(pais)).toBe('5 cursos · no ar')
    expect(trackSummaryLine(jogosConstrutor)).toBe('9 itens · rascunho')
  })

  test('trilhas no ar por faixa e onde um item sem trilha pode entrar', () => {
    const live = liveTracksByBand(TRACKS)
    expect(live.get('explorador')).toBe(2)
    expect(live.get('construtor')).toBe(0)
    expect(live.get('realizador')).toBe(2)
    expect(tracksForItem(TRACKS, { kind: 'course', ageBand: null })).toEqual([])
    expect(tracksForItem(TRACKS, { kind: 'activity', ageBand: 'realizador' })).toEqual([])
    expect(
      tracksForItem(TRACKS, { kind: 'course', ageBand: 'explorador' }).map((track) => track.id),
    ).toEqual([jogosExploradorRascunho.id, jogosExplorador.id, cienciasExplorador.id])
  })
})

describe('editar a faixa', () => {
  const explorador = bands[1] as AgeBandSettingsView

  test('sem mudança, nada a enviar', () => {
    expect(bandSettingsPatch(explorador, bandSettingsDraft(explorador))).toEqual({
      patch: null,
      issue: null,
    })
  })

  test('só o que mudou; o valor do padrão volta como null', () => {
    const custom: AgeBandSettingsView = {
      ...explorador,
      displayName: 'Exploradores',
      color: '#1b5cf3',
      suggestedGrades: ['ef3'],
    }
    const draft = {
      ...bandSettingsDraft(custom),
      displayName: ' Explorador ',
      color: '#0b6b74',
      suggestedGrades: ['ef3', 'ef2'] as const,
    }
    expect(
      bandSettingsPatch(custom, { ...draft, suggestedGrades: [...draft.suggestedGrades] }),
    ).toEqual({
      patch: { displayName: null, color: null, suggestedGrades: null },
      issue: null,
    })
    expect(
      bandSettingsPatch(explorador, {
        ...bandSettingsDraft(explorador),
        phrase: 'Uma frase nova para a faixa.',
        guideCourseId: '11111111-1111-4111-8111-111111111111',
      }).patch,
    ).toEqual({
      phrase: 'Uma frase nova para a faixa.',
      guideCourseId: '11111111-1111-4111-8111-111111111111',
    })
  })

  test('recusa nome curto, frase curta e cor fora do formato', () => {
    const base = bandSettingsDraft(explorador)
    expect(bandSettingsPatch(explorador, { ...base, displayName: 'E' }).issue).toBe(
      'O nome tem de 2 a 30 letras.',
    )
    expect(bandSettingsPatch(explorador, { ...base, phrase: 'curta' }).issue).toContain('10 a 200')
    expect(bandSettingsPatch(explorador, { ...base, color: 'azul' }).issue).toBe(
      'Escolha uma cor da lista.',
    )
  })
})

const VIEW: BandTrackView = {
  id: '99999999-9999-4999-8999-999999999999',
  name: 'Criação de Jogos · Construtor',
  objective: 'Jogos de nave e o seu primeiro jogo.',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
  nextTrackId: null,
  goals: ['Fazer a nave desviar', 'Guardar pontos'],
  status: 'published',
  featured: false,
  archived: false,
  sortOrder: 0,
  version: 4,
  updatedAt: '2026-12-07T12:00:00.000Z',
  items: [
    {
      kind: 'course',
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      title: 'Patrulha Espacial',
      state: 'live',
      ageBand: 'construtor',
      allAges: false,
      challenge: false,
      position: 1,
    },
    {
      kind: 'course',
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      title: 'Nave Contra Asteroides',
      state: 'live',
      ageBand: 'construtor',
      allAges: false,
      challenge: true,
      position: 0,
    },
  ],
}

describe('editar a trilha', () => {
  test('o formulário segue a posição dos itens e o patch leva só o que mudou', () => {
    const form = trackForm(VIEW)
    expect(form.items.map((item) => item.title)).toEqual([
      'Nave Contra Asteroides',
      'Patrulha Espacial',
    ])
    expect(trackFormDirty(VIEW, form)).toBe(false)
    expect(trackPatchBody(VIEW, form, { status: 'published' })).toEqual({ version: 4 })

    const changed = {
      ...form,
      name: '  Jogos · Construtor ',
      goalsText: 'Fazer a nave desviar\n\n  Guardar pontos  \nMostrar o placar',
      items: moveItem(form.items, 0, 1),
    }
    expect(trackFormDirty(VIEW, changed)).toBe(true)
    expect(trackPatchBody(VIEW, changed, { status: 'draft' })).toEqual({
      version: 4,
      name: 'Jogos · Construtor',
      goals: ['Fazer a nave desviar', 'Guardar pontos', 'Mostrar o placar'],
      items: [
        { kind: 'course', id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', challenge: false },
        { kind: 'course', id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', challenge: true },
      ],
      status: 'draft',
    })
    expect(trackPatchBody(VIEW, form, { archived: true })).toEqual({ version: 4, archived: true })
  })

  test('moveItem não sai da lista', () => {
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3])
    expect(moveItem([1, 2, 3], 2, 1)).toEqual([1, 2, 3])
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 3, 2])
    expect(goalsFromText(' a \n\n b ')).toEqual(['a', 'b'])
  })

  test('a trilha nova da célula "criar" e o corpo da criação', () => {
    const form = newTrackForm({ area: 'ciencias', faixa: 'inventor' }, AREAS, bands)
    expect(form).toMatchObject({
      name: 'Ciências · Inventor',
      audience: 'kids',
      areaSlug: 'ciencias',
      ageBand: 'inventor',
    })
    // A área não tem a faixa: a faixa fica, a área não.
    expect(newTrackForm({ area: 'ciencias', faixa: 'faisca' }, AREAS, bands)).toMatchObject({
      areaSlug: null,
      ageBand: 'faisca',
      name: '',
    })
    expect(newTrackForm({ area: 'para-pais', faixa: 'realizador' }, AREAS, bands).audience).toBe(
      'adult',
    )
    expect(newTrackForm({ faixa: 'nao-existe' }, AREAS, bands).ageBand).toBeNull()
    expect(
      trackCreateBody({ ...form, objective: ' Luz, som e o farol. ', goalsText: 'Ver a luz' }),
    ).toEqual({
      name: 'Ciências · Inventor',
      objective: 'Luz, som e o farol.',
      audience: 'kids',
      areaSlug: 'ciencias',
      ageBand: 'inventor',
      nextTrackId: null,
      goals: ['Ver a luz'],
      items: [],
    })
  })

  test('o que impede salvar, na voz do servidor', () => {
    const ok = { ...trackForm(VIEW) }
    expect(trackFormIssue(ok, AREAS)).toBeNull()
    expect(trackFormIssue({ ...ok, name: 'ab' }, AREAS)).toBe('Dê um nome de 3 a 120 letras.')
    expect(trackFormIssue({ ...ok, objective: 'curta' }, AREAS)).toContain('objetivo')
    expect(trackFormIssue({ ...ok, goalsText: 'ab' }, AREAS)).toContain('meta')
    expect(trackFormIssue({ ...ok, goalsText: 'meta\n'.repeat(9) }, AREAS)).toBe(
      'No máximo 8 metas.',
    )
    expect(trackFormIssue({ ...ok, areaSlug: null }, AREAS)).toBe(
      'A trilha de uma faixa tem uma área.',
    )
    expect(trackFormIssue({ ...ok, areaSlug: 'ciencias', ageBand: 'faisca' }, AREAS)).toBe(
      'Esta área não tem trilha nesta faixa.',
    )
    expect(trackFormIssue({ ...ok, ageBand: 'realizador' }, AREAS)).toBeNull()
    expect(trackFormIssue({ ...ok, areaSlug: 'para-pais' }, AREAS)).toBe(
      'A área para pais é só das trilhas dos adultos.',
    )
    expect(trackFormIssue({ ...ok, ageBand: 'faisca' }, AREAS)).toBe(
      'Só a trilha de uma faixa com faixa anterior tem itens de desafio.',
    )
  })

  test('a linha de cada item e a faixa do curso escolhido', () => {
    const [nave] = trackForm(VIEW).items
    if (!nave) throw new Error('sem item')
    expect(itemMeta(nave, bands)).toBe('Curso · faixa Construtor')
    expect(itemMeta({ ...nave, ageBand: null, allAges: true, state: 'draft' }, bands)).toBe(
      'Curso · para todas as idades · rascunho',
    )
    expect(itemMeta({ ...nave, kind: 'activity', ageBand: null, bandUnknown: true }, bands)).toBe(
      'Atividade · a faixa é conferida ao salvar',
    )

    expect(
      courseBandIssue('construtor', 'kids', { ageBand: 'construtor', allAges: false }, bands),
    ).toBeNull()
    expect(
      courseBandIssue('construtor', 'kids', { ageBand: 'inventor', allAges: true }, bands),
    ).toBeNull()
    expect(courseBandIssue(null, 'kids', { ageBand: 'inventor', allAges: false }, bands)).toBeNull()
    expect(
      courseBandIssue('realizador', 'adult', { ageBand: null, allAges: false }, bands),
    ).toBeNull()
    expect(
      courseBandIssue('construtor', 'kids', { ageBand: 'inventor', allAges: false }, bands),
    ).toContain('faixa Inventor')
    expect(
      courseBandIssue('construtor', 'kids', { ageBand: null, allAges: false }, bands),
    ).toContain('ainda não tem faixa')
  })
})

describe('recursos das ferramentas', () => {
  test('os níveis do Pinta e do Molda vão e voltam', () => {
    expect(pintaLevel(['studio'])).toBe('none')
    expect(pintaLevel(['pinta'])).toBe('essential')
    expect(pintaLevel(['pinta', 'pinta-complete'])).toBe('complete')
    expect(withPintaLevel(['studio', 'pinta'], 'complete')).toEqual([
      'studio',
      'pinta',
      'pinta-complete',
    ])
    expect(withPintaLevel(['pinta', 'pinta-complete'], 'none')).toEqual([])
    expect(moldaLevel(['molda', 'molda-intermediate'])).toBe('intermediate')
    expect(withMoldaLevel(['molda'], 'professional')).toEqual([
      'molda',
      'molda-intermediate',
      'molda-professional',
    ])
    expect(withMoldaLevel(['studio', 'molda', 'molda-intermediate'], 'basic')).toEqual([
      'studio',
      'molda',
    ])
  })

  test('aponta o que o servidor recusaria', () => {
    expect(toolPolicyIssues(['studio', 'pensa'])).toEqual([
      'Planejador com Zappy precisa de Zappy no Estúdio e no Pensa.',
    ])
    expect(toolPolicyIssues(['studio', 'ai', 'pensa'])).toEqual([])
  })
})

describe('cobertura da BNCC', () => {
  const item = (title: string) => ({ kind: 'course' as const, id: title, title })
  const view: BandCoverageView = {
    band: 'explorador',
    components: [
      {
        component: 'EF:CO',
        label: 'Computação',
        total: 3,
        covered: 1,
        skills: [
          { code: 'EF02CO02', text: 'Repetições simples.', items: [item('Moedas'), item('Robô')] },
          { code: 'EF03CO04', text: 'Informação e dado.', items: [] },
          { code: 'EF03CO07', text: 'Pesquisar.', items: [] },
        ],
      },
    ],
    socio: [
      { skill: 'pedir-ajuda', label: 'Pedir ajuda', items: [item('Farol')] },
      { skill: 'rever-uma-decisao', label: 'Rever uma decisão', items: [] },
    ],
  }

  test('um cartão por componente e o das competências, com o que falta', () => {
    expect(coverageCards(view)).toEqual([
      {
        key: 'EF:CO',
        label: 'Computação',
        covered: 1,
        total: 3,
        note: 'Faltam EF03CO04 e EF03CO07.',
      },
      {
        key: 'socio',
        label: 'Socioemocionais',
        covered: 1,
        total: 2,
        note: 'Falta Rever uma decisão.',
      },
    ])
  })

  test('as linhas, todas ou só as que faltam', () => {
    expect(coverageRows(view, 'EF:CO', false)).toEqual([
      { code: 'EF02CO02', text: 'Repetições simples.', items: ['Moedas', 'Robô'] },
      { code: 'EF03CO04', text: 'Informação e dado.', items: [] },
      { code: 'EF03CO07', text: 'Pesquisar.', items: [] },
    ])
    expect(coverageRows(view, 'EF:CO', true).map((row) => row.code)).toEqual([
      'EF03CO04',
      'EF03CO07',
    ])
    expect(coverageRows(view, 'socio', true)).toEqual([
      { code: null, text: 'Rever uma decisão', items: [] },
    ])
  })
})

describe('quem já começou a trilha (lote FE)', () => {
  const trackId = '00000000-0000-4000-8000-000000000001'
  test('o número com o piso; o escondido diz que é por privacidade', () => {
    expect(trackStatsLine({ trackId, started: 14, continued: null }, 'adult')).toBe(
      'Começaram: 14 pessoas · Seguiram para outro curso da trilha: não exibido por privacidade',
    )
    expect(trackStatsLine({ trackId, started: 32, continued: 13 }, 'kids')).toBe(
      'Começaram: 32 crianças · Seguiram para outro curso da trilha: 13',
    )
    expect(trackStatsLine({ trackId, started: null, continued: null }, 'kids')).toBe(
      'Começaram: não exibido por privacidade · Seguiram para outro curso da trilha: não exibido por privacidade',
    )
  })
})

test('Realizador mantém públicos explícitos na matriz, autoria e colocação de itens', () => {
  const kids = summary({ ageBand: 'realizador', audience: 'kids', name: 'Realizador no Kids' })
  const all = [...TRACKS, kids]
  const row = buildTrackMatrix(AREAS, all).rows.find(
    (item) => item.area.slug === 'criacao-de-jogos',
  )
  const cell = row?.cells.find((item) => item.band === 'realizador')
  if (cell?.kind !== 'track') throw new Error('Célula Realizador ausente')
  expect([cell.track, ...cell.others].map((item) => item.id)).toContain(jogosRealizador.id)
  expect([cell.track, ...cell.others].map((item) => item.id)).toContain(kids.id)
  expect(
    newTrackForm({ area: 'criacao-de-jogos', faixa: 'realizador' }, AREAS, bands).audience,
  ).toBe('kids')
  expect(newTrackForm({ area: 'para-pais', faixa: 'realizador' }, AREAS, bands).audience).toBe(
    'adult',
  )
  expect(
    tracksForItem(all, { kind: 'activity', ageBand: 'realizador' }).map((item) => item.id),
  ).toEqual([kids.id])
  expect(
    tracksForItem(all, { kind: 'course', ageBand: 'realizador', audiences: ['kids'] }).map(
      (item) => item.id,
    ),
  ).toEqual([kids.id])
  expect(
    tracksForItem(all, { kind: 'course', ageBand: 'realizador', audiences: ['adult'] }).map(
      (item) => item.id,
    ),
  ).toContain(jogosRealizador.id)
  expect(tracksForItem(all, { kind: 'course', ageBand: 'realizador' })).toEqual([])
  expect(
    tracksForItem(all, { kind: 'course', ageBand: 'realizador', audiences: ['kids', 'adult'] }).map(
      (item) => item.id,
    ),
  ).toEqual(expect.arrayContaining([kids.id, jogosRealizador.id]))
})

describe('as unidades no editor (Marco B, B5)', () => {
  const item = (id: string, unit: string | null = null) => ({
    kind: 'course' as const,
    id,
    title: id,
    state: 'live' as const,
    ageBand: null,
    allAges: false,
    challenge: false,
    unit,
  })
  let n = 0
  const novoId = () => `u${++n}`

  test('a primeira "Nova unidade" transforma a implícita e acrescenta a segunda', () => {
    const form = addUnit({ units: [], items: [item('a'), item('b')] }, novoId)
    expect(form.units?.map((unit) => unit.title)).toEqual(['Unidade 1', 'Unidade 2'])
    expect(form.items.map((entry) => entry.unit)).toEqual(['u1', 'u1'])
    expect(addUnit(form, novoId).units?.at(-1)?.title).toBe('Unidade 3')
  })

  test('agrupar, subir dentro da unidade, apagar a unidade e a ordem que vai ao servidor', () => {
    const units = [
      { id: 'x', title: 'Primeira', chest: null, summary: null, animation: null },
      { id: 'y', title: 'Segunda', chest: null, summary: null, animation: null },
    ]
    const form = { units, items: [item('a', 'y'), item('b', 'x'), item('c', 'y')] }
    expect(trackFormGroups(form).map((group) => group.indexes)).toEqual([[1], [0, 2]])
    expect(normalizeUnitItems(form).map((entry) => entry.id)).toEqual(['b', 'a', 'c'])
    expect(moveItemInUnit(form, 2, -1).map((entry) => entry.id)).toEqual(['c', 'b', 'a'])
    const semSegunda = removeUnit(form, 'y')
    expect(semSegunda.units?.map((unit) => unit.id)).toEqual(['x'])
    expect(semSegunda.items.map((entry) => entry.unit)).toEqual(['x', 'x', 'x'])
    const semNenhuma = removeUnit(
      {
        units: [{ id: 'x', title: 'Primeira', chest: null, summary: null, animation: null }],
        items: [item('a', 'x')],
      },
      'x',
    )
    expect([semNenhuma.units, semNenhuma.items[0]?.unit]).toEqual([[], null])
  })
})
