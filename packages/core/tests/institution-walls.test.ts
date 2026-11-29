import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CREATOR_SHOWCASE_SLUGS } from '../src/creations/community-access'
import {
  CREATORS_WALL_SLUG,
  defaultWallSlug,
  type EnrollmentMuralView,
  INSTITUTION_GRADES,
  INSTITUTION_KINDS,
  INSTITUTION_LINK_ROLES,
  INSTITUTION_STATUSES,
  INSTITUTION_WALL_CHANNEL,
  INSTITUTION_WALL_STAFF_ROLES,
  INSTITUTION_WALL_STATUSES,
  type InstitutionEnrollmentView,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionWallSyncInput,
  institutionMuralDefaultOn,
  institutionMuralToggleable,
  institutionWallChannels,
  institutionWallSlug,
  isInstitutionWallStaffRole,
  isKidsWallSlug,
  isMuralToggleRole,
  isNewWallPost,
  isWallKind,
  isWallSegment,
  MAX_WALL_PARTICIPANTS,
  MURAL_PENDING_SYNC_MESSAGE,
  type MyWallsView,
  type MyWallView,
  muralAdminTexts,
  muralConsentTexts,
  parseInstitutionWallSlug,
  parseInstitutionWallSyncInput,
  staffRolesFor,
  WALL_EMPTY_MESSAGE,
  WALL_EMPTY_PUBLISH_HINT,
  WALL_KINDS,
  WALL_MODERATION_SOURCES,
  WALL_NO_GRADE_MESSAGE,
  WALL_PAUSED_MESSAGE,
  WALL_SEGMENT_LABELS,
  WALL_SEGMENTS,
  type WallRemovedBy,
  type WallSegment,
  wallAuthorLine,
  wallCareTexts,
  wallGradeLabel,
  wallName,
  wallNavLabel,
  wallRemovedByPhrase,
  wallSegmentOfGrade,
  wallShareAudience,
  wallSubtitle,
} from '../src/institutions'
import { CLUBE_OFF_BY_PARENT_MESSAGE, DEFAULT_PARENT_CONTROLS } from '../src/parent-controls'

// O mural de cada instituição (Famílias e Escolas, lote 17): as réguas do contrato
// `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 2, 3, 13 e 15.3).

const ESCOLA_ID = '0000000a-0000-4000-8000-00000000000a'
const CLINICA_ID = '0000000b-0000-4000-8000-00000000000b'
const PROJETO_ID = '0000000c-0000-4000-8000-00000000000c'
const PERFIL_1 = '11111111-1111-4111-8111-111111111111'
const PERFIL_2 = '22222222-2222-4222-8222-222222222222'

function wall(over: Partial<MyWallView> & Pick<MyWallView, 'slug' | 'kind'>): MyWallView {
  return { institution: null, segment: null, canPublish: true, paused: false, ...over }
}

const CRIADORES = wall({ slug: CREATORS_WALL_SLUG, kind: 'criadores' })
const ESCOLA = wall({
  slug: institutionWallSlug(ESCOLA_ID),
  kind: 'instituicao',
  institution: { id: ESCOLA_ID, kind: 'escola', name: 'Colégio Araucária' },
  segment: 'anos-finais',
})
const CLINICA = wall({
  slug: institutionWallSlug(CLINICA_ID),
  kind: 'instituicao',
  institution: { id: CLINICA_ID, kind: 'clinica', name: 'Clínica Girassol' },
})
const PROJETO = wall({
  slug: institutionWallSlug(PROJETO_ID),
  kind: 'instituicao',
  institution: { id: PROJETO_ID, kind: 'parceira', name: 'Projeto Semear' },
})

describe('o vocabulário do mural', () => {
  test('a marca, as listas que viram CHECK no hub e o slug do Mural dos Criadores', () => {
    expect(WALL_KINDS).toEqual(['criadores', 'instituicao'])
    expect(isWallKind('criadores')).toBe(true)
    expect(isWallKind('instituicao')).toBe(true)
    for (const value of ['escola', 'Criadores', '', null, undefined, 1])
      expect(isWallKind(value)).toBe(false)
    // Em `preparando` o mural não existe: a coluna do hub só guarda as outras três.
    expect(INSTITUTION_WALL_STATUSES).toEqual(['em_uso', 'pausada', 'encerrada'])
    expect(INSTITUTION_STATUSES.filter((s) => s !== 'preparando')).toEqual([
      ...INSTITUTION_WALL_STATUSES,
    ])
    expect(WALL_MODERATION_SOURCES).toEqual(['equipe', 'instituicao'])
    expect(CREATORS_WALL_SLUG).toBe('mural-dos-criadores')
    expect(CREATORS_WALL_SLUG).toBe(CREATOR_SHOWCASE_SLUGS.kids)
  })

  test('os segmentos, na ordem, com os rótulos', () => {
    expect(WALL_SEGMENTS).toEqual(['anos-iniciais', 'anos-finais', 'ensino-medio'])
    expect(WALL_SEGMENT_LABELS).toEqual({
      'anos-iniciais': 'Anos iniciais',
      'anos-finais': 'Anos finais',
      'ensino-medio': 'Ensino médio',
    })
    for (const segment of WALL_SEGMENTS) expect(isWallSegment(segment)).toBe(true)
    for (const value of ['parede', 'Anos finais', 'ef6', '', null, 3])
      expect(isWallSegment(value)).toBe(false)
  })
})

describe('o segmento pelo ano escolar (regra adotada 4)', () => {
  test('os 12 anos', () => {
    const table: Record<InstitutionGrade, WallSegment> = {
      ef1: 'anos-iniciais',
      ef2: 'anos-iniciais',
      ef3: 'anos-iniciais',
      ef4: 'anos-iniciais',
      ef5: 'anos-iniciais',
      ef6: 'anos-finais',
      ef7: 'anos-finais',
      ef8: 'anos-finais',
      ef9: 'anos-finais',
      em1: 'ensino-medio',
      em2: 'ensino-medio',
      em3: 'ensino-medio',
    }
    expect(Object.keys(table)).toEqual([...INSTITUTION_GRADES])
    for (const grade of INSTITUTION_GRADES) expect(wallSegmentOfGrade(grade)).toBe(table[grade])
  })

  test('ano ausente ou fora do vocabulário lança: segmento inventado abriria um canal', () => {
    for (const value of [undefined, null, '', 'EF6', 'ef10', 'em0', 'constructor', 'toString', 6])
      expect(() => wallSegmentOfGrade(value as unknown as InstitutionGrade)).toThrow(RangeError)
  })
})

describe('os canais do servidor da instituição', () => {
  test('escola: os três segmentos, nesta ordem; clínica e parceira: só a parede', () => {
    expect(institutionWallChannels('escola')).toEqual([
      { slug: 'anos-iniciais', name: 'Anos iniciais', segment: 'anos-iniciais' },
      { slug: 'anos-finais', name: 'Anos finais', segment: 'anos-finais' },
      { slug: 'ensino-medio', name: 'Ensino médio', segment: 'ensino-medio' },
    ])
    expect(INSTITUTION_WALL_CHANNEL).toBe('parede')
    for (const kind of ['clinica', 'parceira'] as const)
      expect(institutionWallChannels(kind)).toEqual([
        { slug: 'parede', name: 'Parede', segment: null },
      ])
  })
})

describe('o slug do mural', () => {
  test('mural-<id> em minúsculas, ida e volta', () => {
    const upper = 'ABCDEF01-2345-4678-9ABC-DEF012345678'
    const slug = institutionWallSlug(upper)
    expect(slug).toBe('mural-abcdef01-2345-4678-9abc-def012345678')
    expect(parseInstitutionWallSlug(slug)).toBe(upper.toLowerCase())
    expect(institutionWallSlug(parseInstitutionWallSlug(slug) as string)).toBe(slug)
    expect(institutionWallSlug(ESCOLA_ID)).toBe(`mural-${ESCOLA_ID}`)
  })

  test('só a forma canônica é slug de mural (maiúsculas e lixo, não)', () => {
    for (const value of [
      'MURAL-abcdef01-2345-4678-9abc-def012345678',
      'mural-ABCDEF01-2345-4678-9ABC-DEF012345678',
      'mural-abcdef01-2345-4678-9abc-def01234567',
      'mural-abcdef01-2345-4678-9abc-def0123456789',
      ' mural-abcdef01-2345-4678-9abc-def012345678',
      'mural-abcdef01-2345-4678-9abc-def012345678 ',
      'mural-abcdef01-2345-4678-9abc-def012345678/x',
      'mural-',
      'mural-dos-criadores',
      'mural-dos-criadores-adulto',
      'abcdef01-2345-4678-9abc-def012345678',
      '',
    ])
      expect(parseInstitutionWallSlug(value)).toBeNull()
    expect(parseInstitutionWallSlug(42 as unknown as string)).toBeNull()
  })

  test('id que não é uuid lança', () => {
    for (const value of ['', 'abc', '../escola', `${ESCOLA_ID}x`, 'mural-dos-criadores'])
      expect(() => institutionWallSlug(value)).toThrow(RangeError)
  })

  test('slug de mural Kids: o dos Criadores ou o de uma instituição', () => {
    expect(isKidsWallSlug(CREATORS_WALL_SLUG)).toBe(true)
    expect(isKidsWallSlug(institutionWallSlug(CLINICA_ID))).toBe(true)
    for (const value of [
      CREATOR_SHOWCASE_SLUGS.adult,
      'clube-dos-criadores',
      'Mural-dos-criadores',
      'MURAL-DOS-CRIADORES',
      `mural-${ESCOLA_ID.toUpperCase()}`,
      '',
    ])
      expect(isKidsWallSlug(value)).toBe(false)
  })
})

describe('quem cuida do mural e o interruptor', () => {
  test('os papéis por tipo: escola com gestão, coordenação e professor; o resto com a coordenação', () => {
    expect(INSTITUTION_WALL_STAFF_ROLES).toEqual({
      escola: ['gestao', 'coordenacao', 'professor'],
      clinica: ['coordenacao'],
      parceira: ['coordenacao'],
    })
    for (const kind of INSTITUTION_KINDS)
      for (const role of INSTITUTION_WALL_STAFF_ROLES[kind])
        expect(staffRolesFor(kind)).toContain(role)
  })

  test('o profissional e o aluno nunca cuidam do mural', () => {
    const expected: Record<InstitutionKind, string[]> = {
      escola: ['gestao', 'coordenacao', 'professor'],
      clinica: ['coordenacao'],
      parceira: ['coordenacao'],
    }
    for (const kind of INSTITUTION_KINDS)
      for (const role of INSTITUTION_LINK_ROLES)
        expect(isInstitutionWallStaffRole(kind, role)).toBe(expected[kind].includes(role))
    expect(
      isInstitutionWallStaffRole('hospital' as unknown as InstitutionKind, 'coordenacao'),
    ).toBe(false)
  })

  test('só a clínica começa desligada, liga e desliga, e só pela coordenação', () => {
    expect(institutionMuralDefaultOn('escola')).toBe(true)
    expect(institutionMuralDefaultOn('parceira')).toBe(true)
    expect(institutionMuralDefaultOn('clinica')).toBe(false)
    expect(institutionMuralToggleable('clinica')).toBe(true)
    expect(institutionMuralToggleable('escola')).toBe(false)
    expect(institutionMuralToggleable('parceira')).toBe(false)
    for (const kind of INSTITUTION_KINDS)
      for (const role of INSTITUTION_LINK_ROLES)
        expect(isMuralToggleRole(kind, role)).toBe(kind === 'clinica' && role === 'coordenacao')
  })
})

describe('o corpo da sincronização', () => {
  const valid = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    kind: 'clinica',
    name: 'Clínica Girassol',
    status: 'em_uso',
    muralOn: true,
    participants: [PERFIL_1, PERFIL_2],
    version: 1795952458884,
    ...over,
  })

  test('o corpo válido volta com o nome normalizado e os uuids em minúsculas', () => {
    const parsed = parseInstitutionWallSyncInput(
      valid({ name: '  Clínica   Girassol ', participants: [PERFIL_1.toUpperCase(), PERFIL_2] }),
    )
    const expected: InstitutionWallSyncInput = {
      kind: 'clinica',
      name: 'Clínica Girassol',
      status: 'em_uso',
      muralOn: true,
      participants: [PERFIL_1, PERFIL_2],
      version: 1795952458884,
    }
    expect(parsed).toEqual(expected)
  })

  test('todas as situações passam (o hub decide o que fazer com preparando e encerrada)', () => {
    for (const status of INSTITUTION_STATUSES)
      expect(parseInstitutionWallSyncInput(valid({ status }))?.status).toBe(status)
  })

  test('fora da clínica a lista de participantes sai vazia', () => {
    for (const kind of ['escola', 'parceira'] as const)
      expect(parseInstitutionWallSyncInput(valid({ kind }))?.participants).toEqual([])
    expect(parseInstitutionWallSyncInput(valid({ participants: [] }))?.participants).toEqual([])
  })

  test('participantes repetidos recusam, também em maiúsculas', () => {
    expect(parseInstitutionWallSyncInput(valid({ participants: [PERFIL_1, PERFIL_1] }))).toBeNull()
    expect(
      parseInstitutionWallSyncInput(valid({ participants: [PERFIL_1, PERFIL_1.toUpperCase()] })),
    ).toBeNull()
    // A forma da lista vale em todo tipo, mesmo onde ela sai vazia.
    expect(
      parseInstitutionWallSyncInput(valid({ kind: 'escola', participants: [PERFIL_1, PERFIL_1] })),
    ).toBeNull()
  })

  test('o teto de participantes', () => {
    const ids = (n: number) =>
      Array.from({ length: n }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`)
    expect(MAX_WALL_PARTICIPANTS).toBe(1000)
    expect(
      parseInstitutionWallSyncInput(valid({ participants: ids(MAX_WALL_PARTICIPANTS) }))
        ?.participants,
    ).toHaveLength(MAX_WALL_PARTICIPANTS)
    expect(
      parseInstitutionWallSyncInput(valid({ participants: ids(MAX_WALL_PARTICIPANTS + 1) })),
    ).toBeNull()
  })

  test('a versão é inteiro positivo', () => {
    for (const version of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '1', null, 2 ** 53])
      expect(parseInstitutionWallSyncInput(valid({ version }))).toBeNull()
    expect(parseInstitutionWallSyncInput(valid({ version: 1 }))?.version).toBe(1)
  })

  test('tipo, situação, nome e interruptor fora da régua recusam', () => {
    for (const over of [
      { kind: 'hospital' },
      { kind: 'Escola' },
      { status: 'ativa' },
      { name: 'x' },
      { name: 'x'.repeat(161) },
      { name: 42 },
      { muralOn: 'true' },
      { muralOn: 1 },
      { participants: undefined },
      { participants: 'a,b' },
      { participants: [PERFIL_1, 'perfil'] },
      { participants: [PERFIL_1, 7] },
    ])
      expect(parseInstitutionWallSyncInput(valid(over))).toBeNull()
    for (const input of [null, undefined, [], 'x', 1, true])
      expect(parseInstitutionWallSyncInput(input)).toBeNull()
  })

  test('campo desconhecido é ignorado (institutions novo com hub antigo)', () => {
    expect(parseInstitutionWallSyncInput(valid({ grades: ['ef6'] }))).toEqual(
      parseInstitutionWallSyncInput(valid()),
    )
  })
})

describe('o padrão do Compartilhar (regra adotada 63)', () => {
  test('o mural do post de agora vence, se a criança ainda publica nele', () => {
    expect(defaultWallSlug([CRIADORES, ESCOLA, CLINICA], CLINICA.slug)).toBe(CLINICA.slug)
    expect(defaultWallSlug([CRIADORES, ESCOLA], ESCOLA.slug)).toBe(ESCOLA.slug)
  })

  test('o post num mural onde não publica mais: o Mural dos Criadores', () => {
    const paused = { ...ESCOLA, canPublish: false, paused: true }
    expect(defaultWallSlug([paused, CRIADORES], ESCOLA.slug)).toBe(CREATORS_WALL_SLUG)
    // A clínica que a criança deixou não está mais na lista.
    expect(defaultWallSlug([CRIADORES, ESCOLA], CLINICA.slug)).toBe(CREATORS_WALL_SLUG)
    expect(defaultWallSlug([ESCOLA, CRIADORES])).toBe(CREATORS_WALL_SLUG)
    expect(defaultWallSlug([ESCOLA, CRIADORES], null)).toBe(CREATORS_WALL_SLUG)
  })

  test('sem os Criadores: escola, projeto e clínica, nessa ordem', () => {
    expect(defaultWallSlug([CLINICA, PROJETO, ESCOLA])).toBe(ESCOLA.slug)
    expect(defaultWallSlug([CLINICA, PROJETO])).toBe(PROJETO.slug)
    expect(defaultWallSlug([CLINICA])).toBe(CLINICA.slug)
    // O Mural dos Criadores só de visita (sem publicar) não é padrão.
    expect(defaultWallSlug([{ ...CRIADORES, canPublish: false }, CLINICA, ESCOLA])).toBe(
      ESCOLA.slug,
    )
  })

  test('nenhum mural para publicar: nenhum padrão', () => {
    expect(defaultWallSlug([])).toBeNull()
    expect(defaultWallSlug([{ ...ESCOLA, canPublish: false }], ESCOLA.slug)).toBeNull()
  })

  test('a vista da criança tem as chaves do contrato', () => {
    const view: MyWallsView = {
      creators: 'not-in-plan',
      walls: [ESCOLA],
      defaultWall: defaultWallSlug([ESCOLA]),
    }
    expect(view.defaultWall).toBe(ESCOLA.slug)
  })
})

describe('os textos do mural (seção 13)', () => {
  test('o nome e o rótulo do menu; dois murais do mesmo tipo levam o nome da instituição', () => {
    expect(wallName(CRIADORES)).toBe('Mural dos Criadores')
    expect(wallName(ESCOLA)).toBe('Mural da escola')
    expect(wallName(CLINICA)).toBe('Mural da clínica')
    expect(wallName(PROJETO)).toBe('Mural do projeto')
    const all = [CRIADORES, ESCOLA, CLINICA, PROJETO]
    expect(all.map((w) => wallNavLabel(w, all))).toEqual([
      'Mural dos Criadores',
      'Mural da escola',
      'Mural da clínica',
      'Mural do projeto',
    ])
    const outra = wall({
      slug: institutionWallSlug('0000000d-0000-4000-8000-00000000000d'),
      kind: 'instituicao',
      institution: {
        id: '0000000d-0000-4000-8000-00000000000d',
        kind: 'escola',
        name: ' Escola  Aurora ',
      },
    })
    const two = [ESCOLA, outra, CLINICA]
    expect(two.map((w) => wallNavLabel(w, two))).toEqual([
      'Mural · Colégio Araucária',
      'Mural · Escola Aurora',
      'Mural da clínica',
    ])
  })

  test('o ano curto do filtro e do cartão', () => {
    expect(INSTITUTION_GRADES.map(wallGradeLabel)).toEqual([
      '1º ano',
      '2º ano',
      '3º ano',
      '4º ano',
      '5º ano',
      '6º ano',
      '7º ano',
      '8º ano',
      '9º ano',
      '1ª série',
      '2ª série',
      '3ª série',
    ])
  })

  test('o subtítulo da escola: um ano, dois anos, ensino médio, segmento sem jogo', () => {
    const escola = (grades: InstitutionGrade[], segment: WallSegment | null = 'anos-finais') =>
      wallSubtitle({
        institutionKind: 'escola',
        institutionName: 'Colégio Araucária',
        segment,
        grades,
      })
    expect(escola(['ef6', 'ef7'])).toBe(
      'Jogos do 6º e do 7º ano do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola(['ef6'])).toBe(
      'Jogos do 6º ano do Colégio Araucária. Só essa turma vê este mural.',
    )
    expect(escola(['ef8', 'ef6', 'ef7', 'ef6'])).toBe(
      'Jogos do 6º, do 7º e do 8º ano do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola(['em2', 'em1'], 'ensino-medio')).toBe(
      'Jogos da 1ª e da 2ª série do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola(['em1'], 'ensino-medio')).toBe(
      'Jogos da 1ª série do Colégio Araucária. Só essa turma vê este mural.',
    )
    expect(escola(['em1', 'ef9'])).toBe(
      'Jogos do 9º ano e da 1ª série do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola([], 'anos-finais')).toBe(
      'Jogos dos anos finais do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola([], 'anos-iniciais')).toBe(
      'Jogos dos anos iniciais do Colégio Araucária. Só essas turmas veem este mural.',
    )
    expect(escola([], 'ensino-medio')).toBe(
      'Jogos do ensino médio do Colégio Araucária. Só essas turmas veem este mural.',
    )
    // Sem segmento é a criança sem ano (o recado `WALL_NO_GRADE_MESSAGE` vem junto).
    expect(escola([], null)).toBe(
      'Jogos das turmas do Colégio Araucária. Só essas turmas veem este mural.',
    )
  })

  test('o subtítulo com e sem artigo, na clínica e no projeto', () => {
    const subtitle = (institutionKind: InstitutionKind, institutionName: string) =>
      wallSubtitle({ institutionKind, institutionName, segment: null, grades: [] })
    expect(
      wallSubtitle({
        institutionKind: 'escola',
        institutionName: 'Araucária',
        segment: 'anos-finais',
        grades: ['ef6'],
      }),
    ).toBe('Jogos do 6º ano de Araucária. Só essa turma vê este mural.')
    expect(subtitle('clinica', 'Clínica Girassol')).toBe(
      'Jogos das crianças da Clínica Girassol que participam do mural. Só quem participa vê este mural.',
    )
    expect(subtitle('clinica', 'Girassol')).toBe(
      'Jogos das crianças de Girassol que participam do mural. Só quem participa vê este mural.',
    )
    expect(subtitle('parceira', 'Projeto Semear')).toBe(
      'Jogos das crianças do Projeto Semear. Só quem faz parte do projeto vê este mural.',
    )
    // Ano e segmento não mudam a clínica nem o projeto.
    expect(
      wallSubtitle({
        institutionKind: 'parceira',
        institutionName: 'Projeto Semear',
        segment: 'anos-finais',
        grades: ['ef6'],
      }),
    ).toBe(subtitle('parceira', 'Projeto Semear'))
  })

  test('quem vê, na opção do Compartilhar', () => {
    expect(wallShareAudience(CRIADORES)).toBe('Com crianças do Brasil inteiro.')
    expect(wallShareAudience(ESCOLA)).toBe('Só as turmas do Colégio Araucária veem.')
    expect(wallShareAudience(CLINICA)).toBe('Só quem participa do mural da Clínica Girassol vê.')
    expect(wallShareAudience(PROJETO)).toBe('Só quem faz parte do Projeto Semear vê.')
  })

  test('a linha do autor no cartão', () => {
    expect(wallAuthorLine('Sofia', 'ef6')).toBe('de Sofia · 6º ano')
    expect(wallAuthorLine('  Sofia  S. ', 'em1')).toBe('de Sofia S. · 1ª série')
    expect(wallAuthorLine('Sofia', null)).toBe('de Sofia')
  })

  test('o cartão "Quem cuida deste mural"', () => {
    expect(wallCareTexts('escola')).toEqual({
      title: 'Quem cuida deste mural',
      text: 'A equipe do Sistema Zero e a escola cuidam do que aparece aqui. Publicar um jogo no mural da escola conta para a sua Jornada.',
    })
    expect(wallCareTexts('clinica').text).toBe(
      'A equipe do Sistema Zero e a clínica cuidam do que aparece aqui. Publicar um jogo no mural da clínica conta para a sua Jornada.',
    )
    expect(wallCareTexts('parceira').text).toBe(
      'A equipe do Sistema Zero e o projeto cuidam do que aparece aqui. Publicar um jogo no mural do projeto conta para a sua Jornada.',
    )
  })

  test('quem tirou do ar (avisos da equipe)', () => {
    const phrases: Record<WallRemovedBy, string | null> = {
      equipe: null,
      escola: 'A escola tirou do ar.',
      clinica: 'A clínica tirou do ar.',
      parceira: 'O projeto tirou do ar.',
    }
    for (const [by, phrase] of Object.entries(phrases))
      expect(wallRemovedByPhrase(by as WallRemovedBy)).toBe(phrase)
  })

  test('os recados da página', () => {
    expect(WALL_PAUSED_MESSAGE).toBe(
      'O mural está pausado. Dá para ver e jogar, mas não publicar agora.',
    )
    expect(WALL_NO_GRADE_MESSAGE).toBe('O mural da escola abre quando a escola informar o seu ano.')
    expect(WALL_EMPTY_MESSAGE).toBe('Ainda não há jogos neste mural.')
    expect(WALL_EMPTY_PUBLISH_HINT).toBe('Publique o seu e ele aparece aqui.')
    expect(MURAL_PENDING_SYNC_MESSAGE).toBe('O mural ainda está sendo preparado.')
  })

  test('a autorização da família na página da inscrição', () => {
    const base = { childName: ' Theo ', institutionName: 'Clínica Girassol' }
    expect(muralConsentTexts({ ...base, on: false })).toEqual({
      heading: 'Mural da Clínica Girassol',
      status:
        'O mural da clínica está desligado. Se a clínica ligar, Theo só participa com a sua autorização.',
      label:
        'Deixar Theo participar do mural da clínica. As outras famílias da clínica vão ver os jogos de Theo e saber que Theo tem atendimento ali.',
      saved: 'Autorização guardada.',
      removed: 'Theo não participa mais do mural da clínica.',
    })
    expect(muralConsentTexts({ ...base, on: true }).status).toBe(
      'O mural da clínica está ligado. Theo só participa com a sua autorização.',
    )
    expect(muralConsentTexts({ ...base, institutionName: 'Girassol', on: true }).heading).toBe(
      'Mural de Girassol',
    )
  })

  test('o bloco "Mural" do Admin', () => {
    const clinica = (on: boolean, consents: number | null) =>
      muralAdminTexts({ kind: 'clinica', name: 'Clínica Girassol', on, consents })
    expect(clinica(false, 3)).toEqual({
      status:
        'Desligado. Se ligar, cada família decide, na área dos pais, se a criança participa. Quem não autorizar não aparece.',
      action: 'Ligar o mural da Clínica Girassol',
    })
    expect(clinica(true, 4)).toEqual({
      status: 'Ligado. 4 famílias autorizaram.',
      action: 'Desligar o mural',
    })
    expect(clinica(true, 1).status).toBe('Ligado. 1 família autorizou.')
    expect(clinica(true, 0).status).toBe('Ligado. Nenhuma família autorizou ainda.')
    expect(clinica(true, null).status).toBe('Ligado.')
    expect(
      muralAdminTexts({ kind: 'escola', name: 'Colégio Araucária', on: true, consents: null }),
    ).toEqual({
      status: 'O mural da escola está ligado para as crianças com vínculo, separado por segmento.',
      action: null,
    })
    expect(
      muralAdminTexts({ kind: 'parceira', name: 'Projeto Semear', on: true, consents: null }),
    ).toEqual({
      status: 'O mural do projeto está ligado para as crianças com vínculo.',
      action: null,
    })
    // Escola e projeto ficam sempre ligados; se a linha disser o contrário, a frase não mente.
    expect(
      muralAdminTexts({ kind: 'escola', name: 'Colégio Araucária', on: false, consents: null })
        .status,
    ).toBe('O mural da escola está desligado.')
  })

  test('nenhuma frase usa artigo ou pronome para a criança, nem travessão', () => {
    const child = 'Ariel'
    const texts: string[] = [
      WALL_PAUSED_MESSAGE,
      WALL_NO_GRADE_MESSAGE,
      WALL_EMPTY_MESSAGE,
      MURAL_PENDING_SYNC_MESSAGE,
      CLUBE_OFF_BY_PARENT_MESSAGE,
    ]
    const names = ['Colégio Araucária', 'Clínica Girassol', 'Projeto Semear', 'Girassol']
    const gradeSets: InstitutionGrade[][] = [
      [],
      ['ef6'],
      ['ef6', 'ef7'],
      ['em1', 'em2'],
      ['ef9', 'em1'],
    ]
    for (const institutionName of names)
      for (const institutionKind of INSTITUTION_KINDS) {
        for (const segment of [null, ...WALL_SEGMENTS])
          for (const grades of gradeSets)
            texts.push(wallSubtitle({ institutionKind, institutionName, segment, grades }))
        const w = wall({
          slug: institutionWallSlug(ESCOLA_ID),
          kind: 'instituicao',
          institution: { id: ESCOLA_ID, kind: institutionKind, name: institutionName },
        })
        texts.push(wallName(w), wallNavLabel(w, [w, { ...w, slug: CLINICA.slug }]))
        texts.push(wallShareAudience(w))
        const care = wallCareTexts(institutionKind)
        texts.push(care.title, care.text)
        for (const on of [true, false]) {
          const consent = muralConsentTexts({ childName: child, institutionName, on })
          texts.push(consent.heading, consent.status, consent.label, consent.saved, consent.removed)
          for (const consents of [null, 0, 1, 4]) {
            const admin = muralAdminTexts({
              kind: institutionKind,
              name: institutionName,
              on,
              consents,
            })
            texts.push(admin.status, admin.action ?? '')
          }
        }
      }
    texts.push(wallName(CRIADORES), wallShareAudience(CRIADORES))
    for (const by of ['equipe', ...INSTITUTION_KINDS] as WallRemovedBy[])
      texts.push(wallRemovedByPhrase(by) ?? '')
    for (const grade of [null, ...INSTITUTION_GRADES]) texts.push(wallAuthorLine(child, grade))

    for (const text of texts) {
      const padded = ` ${text.toLowerCase()} `
      for (const pronoun of [' ele ', ' ela ', ' dele ', ' dela ', ' nele ', ' nela ', ' lhe '])
        expect(padded.includes(pronoun)).toBe(false)
      for (const article of [' o ', ' a ', ' do ', ' da ', ' no ', ' na ', ' pelo ', ' pela '])
        expect(padded.includes(`${article}${child.toLowerCase()}`)).toBe(false)
      expect(/[—–]/.test(text)).toBe(false)
    }
    // A única frase com "ele" fala do jogo ("Publique o seu e ele aparece aqui."), nunca da criança.
    expect(/[—–]/.test(WALL_EMPTY_PUBLISH_HINT)).toBe(false)
  })
})

describe('o selo "Novo" (7 dias)', () => {
  const now = new Date('2026-12-10T12:00:00.000Z')
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
  const DAY = 24 * 60 * 60 * 1000

  test('no limite de 7 dias', () => {
    expect(isNewWallPost(ago(0), now)).toBe(true)
    expect(isNewWallPost(ago(6 * DAY), now)).toBe(true)
    expect(isNewWallPost(ago(7 * DAY - 1), now)).toBe(true)
    expect(isNewWallPost(ago(7 * DAY), now)).toBe(false)
    expect(isNewWallPost(ago(30 * DAY), now)).toBe(false)
  })

  test('relógio adiantado conta como novo; data ilegível, não', () => {
    expect(isNewWallPost(ago(-60_000), now)).toBe(true)
    expect(isNewWallPost('ontem', now)).toBe(false)
    expect(isNewWallPost('', now)).toBe(false)
    expect(isNewWallPost(ago(0), new Date(Number.NaN))).toBe(false)
  })
})

describe('a vista da inscrição com o mural da clínica', () => {
  const enrollment: InstitutionEnrollmentView = {
    id: '00000000-0000-4000-8000-0000000000e1',
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'confirmada',
    payable: false,
    institutionSellsCodePlan: true,
    child: { profileId: PERFIL_1, name: 'Theo' },
    grade: null,
    professionalName: null,
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo…',
      at: '2026-12-01T12:00:00.000Z',
    },
    confirmedAt: '2026-12-01T12:05:00.000Z',
    endedAt: null,
    createdAt: '2026-12-01T12:00:00.000Z',
  }

  test('o campo é opcional (serviço antigo), nulo fora da clínica ou o estado do mural', () => {
    expect('mural' in enrollment).toBe(false)
    const off: InstitutionEnrollmentView = { ...enrollment, institutionKind: 'escola', mural: null }
    expect(off.mural).toBeNull()
    const mural: EnrollmentMuralView = {
      on: true,
      consent: true,
      consentAt: '2026-12-02T09:00:00.000Z',
    }
    const clinic: InstitutionEnrollmentView = { ...enrollment, mural }
    expect(clinic.mural).toEqual({ on: true, consent: true, consentAt: '2026-12-02T09:00:00.000Z' })
  })
})

describe('a chave dos pais do Clube', () => {
  test('a frase da tela neutra, e a chave continua ligada por padrão', () => {
    expect(CLUBE_OFF_BY_PARENT_MESSAGE).toBe(
      'O Clube dos Criadores está desligado para você agora.',
    )
    expect(DEFAULT_PARENT_CONTROLS.clube).toBe(true)
  })
})

describe('o arquivo do mural', () => {
  test('roda no navegador: só importa o vocabulário das instituições e o slug dos Criadores', () => {
    const source = readFileSync(join(import.meta.dir, '../src/institutions/walls.ts'), 'utf8')
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1])
    expect(imports.sort()).toEqual(['../creations/community-access', './index'])
  })
})
