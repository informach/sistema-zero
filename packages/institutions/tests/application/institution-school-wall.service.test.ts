import { beforeEach, describe, expect, test } from 'bun:test'
import type { SchoolWallHubPost } from '@sistemazero/core/institutions'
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
