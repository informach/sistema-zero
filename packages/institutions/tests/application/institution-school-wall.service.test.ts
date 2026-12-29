import { beforeEach, describe, expect, test } from 'bun:test'
import {
  SCHOOL_WALL_AUTHORS_MAX,
  SCHOOL_WALL_PAGE_MAX,
  SCHOOL_WALL_PAGE_SCAN_MAX,
  SCHOOL_WALL_REVIEW_MAX,
  type SchoolWallHubPost,
} from '@sistemazero/core/institutions'
import { InstitutionSchoolWallService } from '../../src/application/institution-school-wall.service'
import { SchoolNotFoundError } from '../../src/domain/school'
import { SchoolWallError } from '../../src/domain/school-wall'
import { silentLogger } from '../fakes/in-memory'
import { FakeSchoolWallGateway, InMemorySchoolWallWorld } from '../fakes/in-memory-school-wall'

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const QUINTO_B = '10000000-0000-4000-8000-000000000001'
const QUINTO_A = '10000000-0000-4000-8000-000000000002'
const SEXTO_A = '10000000-0000-4000-8000-000000000003'
const OUTRA_ESCOLA = '10000000-0000-4000-8000-000000000004'
const ANA = '20000000-0000-4000-8000-000000000001'
const BRUNO = '20000000-0000-4000-8000-000000000002'
const CAIO = '20000000-0000-4000-8000-000000000003'
const DUDA = '20000000-0000-4000-8000-000000000004'
const ENZO = '20000000-0000-4000-8000-000000000005'
const PAULA = '30000000-0000-4000-8000-000000000001'
const RITA = '30000000-0000-4000-8000-000000000002'
const LESSON = '40000000-0000-4000-8000-000000000001'
const BLOCK = '40000000-0000-4000-8000-000000000002'
const REQUEST = '40000000-0000-4000-8000-000000000003'
const FP1 = `v2:${'1'.repeat(64)}`
const FP2 = `v2:${'2'.repeat(64)}`

async function failure(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

function code(error: unknown) {
  return error instanceof SchoolWallError ? error.code : null
}

describe('C4: o mural da escola no serviço das escolas', () => {
  let world: InMemorySchoolWallWorld
  let gateway: FakeSchoolWallGateway
  let wall: InstitutionSchoolWallService

  function post(
    profileId: string,
    patch: Partial<Omit<SchoolWallHubPost, 'createdAt' | 'updatedAt'>> = {},
  ) {
    const blockId = patch.blockId ?? crypto.randomUUID()
    const revision = patch.revision ?? 1
    const contentFingerprint = patch.contentFingerprint ?? FP1
    gateway.setSource(
      { profileId, lessonId: LESSON, blockId },
      { revision, contentFingerprint, title: 'O farol que pisca' },
    )
    return gateway.seed({
      id: crypto.randomUUID(),
      institutionId: A,
      profileId,
      classId: QUINTO_B,
      lessonId: LESSON,
      blockId,
      revision,
      contentFingerprint,
      title: 'O farol que pisca',
      status: 'aprovado',
      reason: null,
      decidedByAccountId: PAULA,
      decidedRole: 'professor',
      decidedAt: '2026-12-06T11:00:00.000Z',
      ...patch,
    })
  }

  const paula = { userId: PAULA, name: 'Paula', roles: ['professor' as const] }
  const rita = { userId: RITA, name: 'Rita', roles: ['coordenacao' as const] }

  beforeEach(() => {
    world = new InMemorySchoolWallWorld()
    gateway = new FakeSchoolWallGateway()
    wall = new InstitutionSchoolWallService({ tenant: world.tenant, gateway, logger: silentLogger })
    world.addSchool(A)
    world.addSchool(B, { name: 'Colégio Araucária' })
    world.addSchool(C, { kind: 'clinica', name: 'Clínica Girassol' })
    world.addStudent(A, {
      profileId: ANA,
      classId: QUINTO_B,
      className: '5º ano B',
      grade: 'ef5',
      fullName: 'Ana Clara Ferreira',
    })
    world.addStudent(A, {
      profileId: BRUNO,
      classId: QUINTO_B,
      className: '5º ano B',
      grade: 'ef5',
      fullName: 'Bruno Tavares',
    })
    world.addStudent(A, {
      profileId: CAIO,
      classId: QUINTO_A,
      className: '5º ano A',
      grade: 'ef5',
      fullName: 'Caio Nunes',
    })
    world.addStudent(A, {
      profileId: DUDA,
      classId: SEXTO_A,
      className: '6º ano A',
      grade: 'ef6',
      fullName: 'Duda Prado',
    })
    world.addStudent(B, {
      profileId: ENZO,
      classId: OUTRA_ESCOLA,
      className: '5º ano B',
      grade: 'ef5',
      fullName: 'Enzo Barros',
    })
    world.members.push({ institutionId: A, userId: PAULA, role: 'professor' })
    world.members.push({ institutionId: A, userId: RITA, role: 'coordenacao' })
    world.teachers.push({ institutionId: A, classId: QUINTO_B, userId: PAULA })
  })

  test('o aluno vê só os jogos aprovados do mesmo segmento, com o apelido e sem o nome', async () => {
    post(BRUNO)
    post(CAIO)
    post(DUDA) // anos finais: fora do segmento da Ana
    post(BRUNO, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    const view = await wall.studentWall(A, ANA, { view: 'todos' })
    expect(view.schoolName).toBe('Escola Ipê Amarelo')
    expect(view.canPublish).toBe(true)
    expect(view.items.map((item) => item.authorNickname).sort()).toEqual(['Bruno T.', 'Caio N.'])
    expect(JSON.stringify(view).includes('Tavares')).toBe(false)
    expect(view.items.every((item) => item.state === 'no_mural' && item.reason === null)).toBe(true)
    // A autoridade mandada ao hub: só os alunos ativos do segmento (nunca o 6º ano nem outra escola).
    const authors = gateway.queries.at(-1)?.authors ?? []
    expect([...authors].sort()).toEqual([ANA, BRUNO, CAIO].sort())
    expect(gateway.queries.at(-1)?.statuses).toEqual(['aprovado'])
    // Minha turma: só o 5º B.
    const turma = await wall.studentWall(A, ANA, { view: 'turma' })
    expect(turma.items.map((item) => item.authorNickname)).toEqual(['Bruno T.'])
  })

  test('editar invalida a aprovação: o jogo sai do mural e o autor vê "mudou"', async () => {
    const approved = post(BRUNO)
    // O Bruno guardou outra versão no rascunho da aula (outra revisão e impressão).
    gateway.setSource(
      { profileId: BRUNO, lessonId: LESSON, blockId: approved.blockId },
      { revision: 2, contentFingerprint: FP2, title: 'O farol que pisca' },
    )
    expect((await wall.studentWall(A, ANA, { view: 'todos' })).items).toEqual([])
    const mine = await wall.studentWall(A, BRUNO, { view: 'meus' })
    expect(mine.items.map((item) => item.state)).toEqual(['mudou'])
    expect(code(await failure(wall.studentPlay(A, ANA, approved.id)))).toBe(
      'SCHOOL_WALL_POST_NOT_FOUND',
    )
    // O jogo apagado também sai.
    gateway.setSource({ profileId: BRUNO, lessonId: LESSON, blockId: approved.blockId }, null)
    expect((await wall.studentWall(A, ANA, { view: 'todos' })).items).toEqual([])
  })

  test('jogar abre só a versão aprovada; quem saiu da escola some do mural', async () => {
    const approved = post(BRUNO)
    const played = await wall.studentPlay(A, ANA, approved.id)
    expect(played.post.authorNickname).toBe('Bruno T.')
    expect((played.download as { profileId: string }).profileId).toBe(BRUNO)
    // A matrícula do Bruno encerrou: o jogo dele sai de tudo (lista, detalhe e jogar).
    const bruno = world.students.find((s) => s.profileId === BRUNO)
    if (bruno) bruno.active = false
    expect((await wall.studentWall(A, ANA, { view: 'todos' })).items).toEqual([])
    expect(code(await failure(wall.studentPlay(A, ANA, approved.id)))).toBe(
      'SCHOOL_WALL_POST_NOT_FOUND',
    )
    // Quem não tem matrícula ativa nesta escola: 404 (a rota tenta corrigir o perfil pelo Auth).
    expect(await failure(wall.studentWall(A, BRUNO, {}))).toBeInstanceOf(SchoolNotFoundError)
    // Outra escola nunca vê os jogos desta (a sessão da escola B lê o espaço da B).
    expect((await wall.studentWall(B, ENZO, { view: 'todos' })).items).toEqual([])
  })

  test('clínica, escola encerrada e pausada: o mural fecha ou só lê', async () => {
    world.addStudent(C, {
      profileId: crypto.randomUUID(),
      classId: crypto.randomUUID(),
      className: 'Grupo',
      grade: 'ef3',
      fullName: 'Criança da Clínica',
    })
    const clinicKid = world.students.at(-1)?.profileId ?? ''
    expect(code(await failure(wall.studentWall(C, clinicKid, {})))).toBe('SCHOOL_WALL_CLOSED')
    world.addSchool(A, { status: 'encerrada' })
    expect(code(await failure(wall.studentWall(A, ANA, {})))).toBe('SCHOOL_WALL_CLOSED')
    world.addSchool(A, { status: 'pausada' })
    const paused = await wall.studentWall(A, ANA, {})
    expect(paused.paused).toBe(true)
    expect(paused.canPublish).toBe(false)
    const submit = {
      lessonId: LESSON,
      blockId: BLOCK,
      revision: 1,
      contentFingerprint: FP1,
      requestId: REQUEST,
    }
    expect(code(await failure(wall.studentSubmit(A, ANA, submit)))).toBe('SCHOOL_WALL_PAUSED')
    expect(gateway.submits.length).toBe(0)
  })

  test('mandar: a versão confirmada conferida no Members, o título da aula e a turma de agora', async () => {
    const submit = {
      lessonId: LESSON,
      blockId: BLOCK,
      revision: 2,
      contentFingerprint: FP2,
      requestId: REQUEST,
    }
    // Nada publicável (sem vitrine ou nada guardado).
    expect(code(await failure(wall.studentSubmit(A, ANA, submit)))).toBe(
      'SCHOOL_WALL_NOT_PUBLISHABLE',
    )
    gateway.setSource(
      { profileId: ANA, lessonId: LESSON, blockId: BLOCK },
      { revision: 3, contentFingerprint: FP1, title: 'O farol que pisca' },
    )
    // A versão que o tablet leu já não é a de agora.
    expect(code(await failure(wall.studentSubmit(A, ANA, submit)))).toBe(
      'SCHOOL_WALL_SOURCE_CHANGED',
    )
    expect(gateway.submits.length).toBe(0)
    const sent = await wall.studentSubmit(A, ANA, {
      ...submit,
      revision: 3,
      contentFingerprint: FP1,
    })
    expect(sent.created).toBe(true)
    expect(sent.post.state).toBe('esperando')
    expect(gateway.submits[0]).toMatchObject({
      institutionId: A,
      profileId: ANA,
      classId: QUINTO_B,
      title: 'O farol que pisca',
    })
    // Corpo torto: 400 antes de qualquer leitura.
    expect(code(await failure(wall.studentSubmit(A, ANA, { ...submit, revision: 0 })))).toBe(
      'SCHOOL_WALL_INVALID',
    )
  })

  test('a professora só alcança as turmas dela; a coordenação, a escola inteira', async () => {
    const waiting = post(BRUNO, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    post(CAIO, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    const review = await wall.review(A, paula, {})
    expect(review.pending.map((item) => item.studentName)).toEqual(['Bruno Tavares'])
    expect(review.pendingCount).toBe(1)
    expect([...(gateway.queries.at(-1)?.authors ?? [])].sort()).toEqual([ANA, BRUNO].sort())
    expect(await wall.attention(A, paula)).toEqual({
      pending: 1,
      classes: [{ classId: QUINTO_B, pending: 1 }],
    })
    // A coordenação conta as duas turmas, cada uma com o seu jogo esperando.
    const counted = await wall.attention(A, rita)
    expect([counted.pending, counted.classes.map((c) => c.classId).sort()]).toEqual([
      2,
      [QUINTO_A, QUINTO_B].sort(),
    ])
    // A turma de outra pessoa: 404.
    expect(await failure(wall.review(A, paula, { classId: QUINTO_A }))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    const all = await wall.review(A, rita, {})
    expect(all.pending.map((item) => item.studentName).sort()).toEqual([
      'Bruno Tavares',
      'Caio Nunes',
    ])
    // A professora não decide o jogo de outra turma (o autor fora do alcance dela).
    const caio = gateway.posts.find((p) => p.profileId === CAIO)
    if (!caio) throw new Error('envio do Caio')
    expect(
      code(
        await failure(
          wall.decide(A, paula, caio.id, {
            decision: 'aprovar',
            revision: caio.revision,
            contentFingerprint: caio.contentFingerprint,
          }),
        ),
      ),
    ).toBe('SCHOOL_WALL_POST_NOT_FOUND')
    expect(waiting.status).toBe('esperando')
  })

  test('aprovar prende a revisão: o jogo que mudou não é aprovado; o vínculo é conferido no Auth', async () => {
    const waiting = post(BRUNO, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    const approve = {
      decision: 'aprovar',
      revision: waiting.revision,
      contentFingerprint: waiting.contentFingerprint,
    }
    // A pessoa viu outra versão.
    expect(
      code(
        await failure(wall.decide(A, paula, waiting.id, { ...approve, contentFingerprint: FP2 })),
      ),
    ).toBe('SCHOOL_WALL_SOURCE_CHANGED')
    // O aluno mudou o jogo depois do envio: a fonte de agora não é a do envio.
    gateway.setSource(
      { profileId: BRUNO, lessonId: LESSON, blockId: waiting.blockId },
      { revision: 2, contentFingerprint: FP2, title: 'O farol que pisca' },
    )
    expect(code(await failure(wall.decide(A, paula, waiting.id, approve)))).toBe(
      'SCHOOL_WALL_SOURCE_CHANGED',
    )
    expect(gateway.decisions.length).toBe(0)
    gateway.setSource(
      { profileId: BRUNO, lessonId: LESSON, blockId: waiting.blockId },
      { revision: 1, contentFingerprint: FP1, title: 'O farol que pisca' },
    )
    const decided = await wall.decide(A, paula, waiting.id, approve)
    expect(decided.post.state).toBe('no_mural')
    expect(gateway.decisions[0]?.actor).toEqual({ accountId: PAULA, role: 'professor' })
    expect(gateway.linkChecks.some((c) => c.userId === PAULA && c.institutionId === A)).toBe(true)
    // O vínculo encerrado no Auth: ninguém decide.
    gateway.revokedLinks.add(`${A}:${PAULA}`)
    const removed = await failure(
      wall.decide(A, paula, waiting.id, { ...approve, decision: 'retirar', reason: 'Saiu.' }),
    )
    expect(removed === null ? 'decidiu' : 'recusou').toBe('recusou')
  })

  test('revisão final: com a escola pausada, a equipe tira do mural e recusa, mas não aprova', async () => {
    const onWall = post(BRUNO)
    const waiting = post(ANA, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    const other = post(CAIO, {
      classId: QUINTO_A,
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    world.addSchool(A, { status: 'pausada' })
    // Os alunos ainda veem e jogam o jogo aprovado na escola pausada.
    expect((await wall.studentWall(A, CAIO, {})).items.map((i) => i.id)).toContain(onWall.id)
    // Aprovar continua fechado.
    expect(
      code(
        await failure(
          wall.decide(A, paula, waiting.id, {
            decision: 'aprovar',
            revision: waiting.revision,
            contentFingerprint: waiting.contentFingerprint,
          }),
        ),
      ),
    ).toBe('SCHOOL_WALL_PAUSED')
    expect(gateway.decisions.length).toBe(0)
    // Tirar do mural e não aprovar valem: a professora na turma dela, com o vínculo no Auth.
    const removed = await wall.decide(A, paula, onWall.id, {
      decision: 'retirar',
      revision: onWall.revision,
      contentFingerprint: onWall.contentFingerprint,
      reason: 'Vamos rever este jogo juntos.',
    })
    expect(removed.post.state).toBe('retirado')
    expect(gateway.linkChecks.some((c) => c.userId === PAULA && c.institutionId === A)).toBe(true)
    const refused = await wall.decide(A, paula, waiting.id, {
      decision: 'recusar',
      revision: waiting.revision,
      contentFingerprint: waiting.contentFingerprint,
      reason: 'Falta o fim do jogo.',
    })
    expect(refused.post.state).toBe('recusado')
    expect((await wall.studentWall(A, CAIO, {})).items.map((i) => i.id)).not.toContain(onWall.id)
    // A turma de outra professora continua fora do alcance dela, pausada ou não.
    expect(
      await failure(
        wall.decide(A, paula, other.id, {
          decision: 'recusar',
          revision: other.revision,
          contentFingerprint: other.contentFingerprint,
          reason: 'Não é da turma.',
        }),
      ),
    ).toBeInstanceOf(SchoolWallError)
    // O vínculo encerrado no Auth: ninguém tira, nem com a escola pausada.
    const again = post(DUDA, { classId: SEXTO_A })
    gateway.revokedLinks.add(`${A}:${RITA}`)
    expect(
      (await failure(
        wall.decide(A, rita, again.id, {
          decision: 'retirar',
          revision: again.revision,
          contentFingerprint: again.contentFingerprint,
          reason: 'Saiu.',
        }),
      )) === null,
    ).toBe(false)
    // Encerrada, ninguém decide.
    expect(gateway.decisions.length).toBe(2)
    world.addSchool(A, { status: 'encerrada' })
    expect(
      (await failure(
        wall.decide(A, paula, waiting.id, {
          decision: 'retirar',
          revision: waiting.revision,
          contentFingerprint: waiting.contentFingerprint,
          reason: 'Encerrada.',
        }),
      )) === null,
    ).toBe(false)
    expect(gateway.decisions.length).toBe(2)
  })

  test('revisão final: mais alunos que o teto do hub: lotes de autores, o aluno do fim abre o mural e as contas são exatas', async () => {
    const many = Array.from(
      { length: 2100 },
      (_, i) => `21000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    )
    many.forEach((profileId, i) => {
      world.addStudent(A, {
        profileId,
        classId: QUINTO_A,
        className: '5º ano A',
        grade: 'ef5',
        fullName: `Aluno ${String(i).padStart(4, '0')} Silva`,
      })
    })
    const last = many[2099] ?? ''
    // 30 jogos aprovados, dos dois lados do teto, intercalados no tempo.
    const approved = Array.from({ length: 30 }, (_, i) =>
      post(many[i % 2 === 0 ? i : 2099 - i] ?? '', { classId: QUINTO_A }),
    )
    const waiting = [2050, 2060, 2070].map((i) =>
      post(many[i] ?? '', {
        classId: QUINTO_A,
        status: 'esperando',
        decidedAt: null,
        decidedByAccountId: null,
        decidedRole: null,
      }),
    )
    // O aluno depois do teto abre o mural e lê todos os jogos, do mais novo ao mais velho, sem
    // repetir nem pular, pelo "Ver mais".
    const seen: string[] = []
    let cursor: string | undefined
    for (let guard = 0; guard < 10; guard += 1) {
      const page = await wall.studentWall(A, last, cursor ? { cursor } : {})
      seen.push(...page.items.map((item) => item.id))
      cursor = page.nextCursor ?? undefined
      if (!cursor) break
    }
    expect(seen).toEqual([...approved].reverse().map((p) => p.id))
    // A coordenação conta e revisa todos, também os do fim da lista.
    expect((await wall.attention(A, rita)).pending).toBe(3)
    const review = await wall.review(A, rita, {})
    expect(review.pendingCount).toBe(3)
    expect(review.pending.map((item) => item.id).sort()).toEqual(waiting.map((p) => p.id).sort())
    const decided = await wall.decide(A, rita, waiting[2]?.id ?? '', {
      decision: 'aprovar',
      revision: 1,
      contentFingerprint: FP1,
    })
    expect(decided.post.state).toBe('no_mural')
    // Nenhum pedido ao hub passou do teto; a lista foi dividida.
    const sizes = [...gateway.queries, ...gateway.counts, ...gateway.decisions].map(
      (q) => q.authors.length,
    )
    expect(sizes.every((n) => n > 0 && n <= SCHOOL_WALL_AUTHORS_MAX)).toBe(true)
    expect(gateway.queries.some((q) => q.authors.includes(last))).toBe(true)
  })

  test('a resposta torta do hub (outro autor, outra escola) nunca chega à tela', async () => {
    const intruder = post(DUDA)
    gateway.leak = [{ ...intruder, institutionId: B }]
    expect(code(await failure(wall.studentWall(A, ANA, { view: 'todos' })))).toBe(
      'SCHOOL_WALL_UNAVAILABLE',
    )
    gateway.leak = []
    gateway.hubDown = true
    expect(code(await failure(wall.studentWall(A, ANA, {})))).toBe('SCHOOL_WALL_UNAVAILABLE')
    gateway.hubDown = false
    post(BRUNO)
    gateway.membersDown = true
    expect(code(await failure(wall.studentWall(A, ANA, {})))).toBe('SCHOOL_WALL_UNAVAILABLE')
  })

  const waitingPatch = {
    status: 'esperando' as const,
    decidedAt: null,
    decidedByAccountId: null,
    decidedRole: null,
  }
  /** O aluno guardou outra versão do jogo depois do envio (o envio vira `mudou`). */
  function change(seeded: SchoolWallHubPost) {
    gateway.setSource(
      { profileId: seeded.profileId, lessonId: seeded.lessonId, blockId: seeded.blockId },
      { revision: seeded.revision + 1, contentFingerprint: FP2, title: 'O farol que pisca' },
    )
  }

  test('revisão do C4: o cursor vai ao hub e volta, sem repetir nem pular; o torto é 400', async () => {
    for (let index = 0; index < SCHOOL_WALL_PAGE_MAX + 6; index += 1) post(BRUNO)
    const first = await wall.studentWall(A, ANA, { view: 'todos' })
    expect(first.items.length).toBe(SCHOOL_WALL_PAGE_MAX)
    expect(first.nextCursor === null).toBe(false)
    const second = await wall.studentWall(A, ANA, {
      view: 'todos',
      cursor: first.nextCursor ?? undefined,
    })
    expect(gateway.queries.at(-1)?.cursor).toBe(first.nextCursor ?? 'sem cursor')
    expect(second.items.length).toBe(6)
    expect(second.nextCursor).toBeNull()
    const ids = [...first.items, ...second.items].map((item) => item.id)
    expect(new Set(ids).size).toBe(SCHOOL_WALL_PAGE_MAX + 6)
    // O cursor torto é recusado (nunca vira a primeira página de novo) e não chega ao hub.
    const asked = gateway.queries.length
    for (const cursor of ['torto', `2026-12-06T12:00:00Z|${crypto.randomUUID()}`])
      expect(code(await failure(wall.studentWall(A, ANA, { view: 'todos', cursor })))).toBe(
        'SCHOOL_WALL_INVALID',
      )
    expect(gateway.queries.length).toBe(asked)
  })

  test('revisão do C4: a página que sai inteira na conferência segue lendo, com teto', async () => {
    // Os 6 mais antigos estão no mural; os 24 mais novos mudaram depois da aprovação.
    for (let index = 0; index < 6; index += 1) post(BRUNO)
    for (let index = 0; index < SCHOOL_WALL_PAGE_MAX; index += 1) change(post(BRUNO))
    const asked = gateway.queries.length
    const view = await wall.studentWall(A, ANA, { view: 'todos' })
    expect(view.items.length).toBe(6)
    expect(view.nextCursor).toBeNull()
    expect(gateway.queries.length - asked).toBe(2)
    // Tudo mudou: o serviço para no teto e devolve o cursor (a tela mostra "Ver mais", não o vazio).
    for (let index = 0; index < SCHOOL_WALL_PAGE_MAX * SCHOOL_WALL_PAGE_SCAN_MAX; index += 1)
      change(post(BRUNO))
    const before = gateway.queries.length
    const empty = await wall.studentWall(A, ANA, { view: 'todos' })
    expect(empty.items).toEqual([])
    expect(empty.nextCursor === null).toBe(false)
    expect(gateway.queries.length - before).toBe(SCHOOL_WALL_PAGE_SCAN_MAX)
    // O "Ver mais" continua de onde parou e chega aos 6 do mural.
    const more = await wall.studentWall(A, ANA, {
      view: 'todos',
      cursor: empty.nextCursor ?? undefined,
    })
    expect(more.items.length).toBe(6)
  })

  test('revisão do C4: "Meus" mostra só o envio mais novo de cada jogo', async () => {
    const game = crypto.randomUUID()
    post(ANA, { blockId: game, status: 'recusado', reason: 'Falta o placar.' })
    post(ANA, { ...waitingPatch, blockId: game, revision: 2, contentFingerprint: FP2 })
    post(ANA, { blockId: crypto.randomUUID(), status: 'retirado', reason: 'Saiu do mural.' })
    const mine = await wall.studentWall(A, ANA, { view: 'meus' })
    expect(mine.items.map((item) => `${item.state}:${item.reason}`)).toEqual([
      'retirado:Saiu do mural.',
      'esperando:null',
    ])
    expect(gateway.queries.at(-1)?.latestPerGame).toBe(true)
    // Os colegas não pedem esse filtro (lá só vale o aprovado de agora).
    await wall.studentWall(A, ANA, { view: 'todos' })
    expect(gateway.queries.at(-1)?.latestPerGame === true).toBe(false)
  })

  test('revisão do C4: o jogo que mudou pode ser não aprovado ou tirado; aprovar segue preso', async () => {
    const waiting = post(BRUNO, waitingPatch)
    change(waiting)
    const seen = { revision: waiting.revision, contentFingerprint: waiting.contentFingerprint }
    expect(
      code(await failure(wall.decide(A, paula, waiting.id, { decision: 'aprovar', ...seen }))),
    ).toBe('SCHOOL_WALL_SOURCE_CHANGED')
    // Não aprovar leva a versão que a pessoa viu (a do envio) e não lê a fonte no Members.
    const read = gateway.sourcesCalls
    const refused = await wall.decide(A, paula, waiting.id, {
      decision: 'recusar',
      ...seen,
      reason: 'Mande de novo a versão nova.',
    })
    expect([refused.post.state, refused.post.reason]).toEqual([
      'recusado',
      'Mande de novo a versão nova.',
    ])
    expect(gateway.sourcesCalls).toBe(read)
    // O aprovado que mudou: tirar do mural.
    const approved = post(ANA)
    change(approved)
    const removed = await wall.decide(A, paula, approved.id, {
      decision: 'retirar',
      revision: approved.revision,
      contentFingerprint: approved.contentFingerprint,
      reason: 'Mudou depois da aprovação.',
    })
    expect(removed.post.state).toBe('retirado')
    // O aluno tira o próprio envio que mudou.
    const mine = post(ANA, { ...waitingPatch, blockId: crypto.randomUUID() })
    change(mine)
    const listed = await wall.studentWall(A, ANA, { view: 'meus' })
    expect(listed.items.find((item) => item.id === mine.id)?.state).toBe('mudou')
    expect(await wall.studentWithdraw(A, ANA, mine.id)).toEqual({ withdrawn: true })
    expect(mine.status).toBe('cancelado')
  })

  test('revisão do C4: a decisão gravada no hub responde pelo envio gravado, mesmo sem o Members', async () => {
    const waiting = post(BRUNO, waitingPatch)
    gateway.afterDecide = () => {
      gateway.membersDown = true
    }
    const decided = await wall.decide(A, paula, waiting.id, {
      decision: 'aprovar',
      revision: waiting.revision,
      contentFingerprint: waiting.contentFingerprint,
    })
    expect(decided.post.state).toBe('no_mural')
    expect(waiting.status).toBe('aprovado')
  })

  test('revisão do C4: a atenção e o número da aba são a conta exata do hub, por turma de agora', async () => {
    for (let index = 0; index < 120; index += 1) post(CAIO, waitingPatch)
    for (let index = 0; index < 3; index += 1) post(BRUNO, waitingPatch)
    change(post(ANA, waitingPatch))
    post(ANA) // aprovado: não conta
    const counted = await wall.attention(A, rita)
    expect(counted).toEqual({
      pending: 124,
      classes: [
        { classId: QUINTO_A, pending: 120 },
        { classId: QUINTO_B, pending: 4 },
      ],
    })
    expect(gateway.counts.at(-1)?.statuses).toEqual(['esperando'])
    // A professora do 5º B: só a turma dela, com o jogo que mudou na conta.
    expect(await wall.attention(A, paula)).toEqual({
      pending: 4,
      classes: [{ classId: QUINTO_B, pending: 4 }],
    })
    // O P2 do 5º A: o número exato, a lista até o teto.
    const review = await wall.review(A, rita, { classId: QUINTO_A })
    expect([review.pendingCount, review.pending.length]).toEqual([120, SCHOOL_WALL_REVIEW_MAX])
    const quintoB = await wall.review(A, paula, { classId: QUINTO_B })
    expect(quintoB.pendingCount).toBe(4)
    expect(quintoB.pending.filter((item) => item.state === 'mudou').length).toBe(1)
  })

  test('C5, aceite do mural: mandar pela aula, a professora aprovar, o colega jogar, editar tirar do mural, mandar de novo, tirar e retirar', async () => {
    const game = { profileId: ANA, lessonId: LESSON, blockId: BLOCK }
    const source = (revision: number, contentFingerprint: string) =>
      gateway.setSource(game, { revision, contentFingerprint, title: 'O farol que pisca' })
    const send = (revision: number, contentFingerprint: string) =>
      wall.studentSubmit(A, ANA, {
        lessonId: LESSON,
        blockId: BLOCK,
        revision,
        contentFingerprint,
        requestId: crypto.randomUUID(),
      })
    const colleagues = async () =>
      (await wall.studentWall(A, BRUNO, { view: 'todos' })).items.map((item) => item.id)
    const mine = async () =>
      (await wall.studentWall(A, ANA, { view: 'meus' })).items.map((item) => [
        item.state,
        item.reason,
      ])

    // 1. A Ana manda o jogo confirmado da aula (revisão 1): espera a professora.
    source(1, FP1)
    const first = await send(1, FP1)
    expect([first.created, first.post.state]).toEqual([true, 'esperando'])
    expect(await colleagues()).toEqual([])
    // Mandar de novo a mesma versão devolve o mesmo envio.
    expect((await send(1, FP1)).created).toBe(false)
    // 2. A professora do 5º B vê o jogo esperando, e a conta da aba é a da atenção do P1.
    const review = await wall.review(A, paula, { classId: QUINTO_B })
    expect(review.pending.map((item) => item.studentName)).toEqual(['Ana Clara Ferreira'])
    expect(review.pendingCount).toBe((await wall.attention(A, paula)).pending)
    // 3. Aprovar prende a revisão e a impressão que ela viu.
    const approved = await wall.decide(A, paula, first.post.id, {
      decision: 'aprovar',
      revision: 1,
      contentFingerprint: FP1,
    })
    expect(approved.post.state).toBe('no_mural')
    expect((await wall.attention(A, paula)).pending).toBe(0)
    // 4. O colega do segmento vê e joga a versão aprovada; os anos finais não veem.
    expect(await colleagues()).toEqual([first.post.id])
    const played = await wall.studentPlay(A, BRUNO, first.post.id)
    expect((played.download as { item: { revision: number } }).item.revision).toBe(1)
    expect((await wall.studentWall(A, CAIO, { view: 'todos' })).items.length).toBe(1)
    expect((await wall.studentWall(A, DUDA, { view: 'todos' })).items).toEqual([])
    // 5. A Ana edita o jogo (no tablet ou em casa: a fonte é a mesma): ele sai do mural.
    source(2, FP2)
    expect(await colleagues()).toEqual([])
    expect(code(await failure(wall.studentPlay(A, BRUNO, first.post.id)))).toBe(
      'SCHOOL_WALL_POST_NOT_FOUND',
    )
    expect(await mine()).toEqual([['mudou', null]])
    // 6. Ela manda a versão nova: substitui a antiga, que não herda a aprovação.
    const second = await send(2, FP2)
    expect([second.created, second.post.state]).toEqual([true, 'esperando'])
    expect(gateway.posts.find((item) => item.id === first.post.id)?.status).toBe('substituido')
    expect(await mine()).toEqual([['esperando', null]])
    expect(await colleagues()).toEqual([])
    await wall.decide(A, paula, second.post.id, {
      decision: 'aprovar',
      revision: 2,
      contentFingerprint: FP2,
    })
    expect(await colleagues()).toEqual([second.post.id])
    // 7. A professora tira do mural, com o motivo que a Ana lê.
    await wall.decide(A, paula, second.post.id, {
      decision: 'retirar',
      revision: 2,
      contentFingerprint: FP2,
      reason: 'Vamos ver juntos o placar.',
    })
    expect(await colleagues()).toEqual([])
    expect(await mine()).toEqual([['retirado', 'Vamos ver juntos o placar.']])
    expect(code(await failure(wall.studentPlay(A, BRUNO, second.post.id)))).toBe(
      'SCHOOL_WALL_POST_NOT_FOUND',
    )
    // 8. A Ana manda de novo e desiste: ela mesma retira o envio que espera.
    source(3, FP1)
    const third = await send(3, FP1)
    expect(await wall.studentWithdraw(A, ANA, third.post.id)).toEqual({ withdrawn: true })
    expect(await colleagues()).toEqual([])
    expect((await wall.attention(A, paula)).pending).toBe(0)
  })

  test('o aluno tira o próprio envio; o de outro aluno não', async () => {
    const mine = post(ANA, {
      status: 'esperando',
      decidedAt: null,
      decidedByAccountId: null,
      decidedRole: null,
    })
    const other = post(BRUNO)
    expect(code(await failure(wall.studentWithdraw(A, ANA, other.id)))).toBe(
      'SCHOOL_WALL_POST_NOT_FOUND',
    )
    expect(await wall.studentWithdraw(A, ANA, mine.id)).toEqual({ withdrawn: true })
    expect(mine.status).toBe('cancelado')
  })
})
