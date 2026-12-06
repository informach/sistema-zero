import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { QUALIFICATION_CHECKS } from '@sistemazero/core/editorial'
import { CourseAdminService } from '../../src/application/content-admin/content-admin.service'
import {
  type EditorialActor,
  EditorialService,
} from '../../src/application/editorial/editorial.service'
import {
  FakeEditorialTargetStatus,
  InMemoryEditorialRepository,
} from '../fakes/editorial-in-memory'
import { buildApp, seedSampleCourse } from '../helpers'

/**
 * Esteira de publicação (melhoria do admin, Lote 8): a lista de qualificação trava a publicação,
 * a revisão final é de outra pessoa e, sem item na esteira, publicar segue como sempre.
 */
const helena: EditorialActor = { userId: randomUUID(), name: 'Helena', role: 'admin' }
const julio: EditorialActor = { userId: randomUUID(), name: 'Júlio', role: 'staff' }

function setup() {
  const repository = new InMemoryEditorialRepository()
  const targets = new FakeEditorialTargetStatus()
  const now = new Date('2026-12-03T12:00:00.000Z')
  return {
    repository,
    targets,
    service: new EditorialService(repository, { clock: () => now, targets }),
  }
}

async function markAll(service: EditorialService, id: string, kind: 'atividade' | 'curso') {
  for (const check of QUALIFICATION_CHECKS[kind])
    await service.setCheck(check.key === 'revisao_final' ? julio : helena, id, check.key, {
      done: true,
    })
}

describe('esteira de publicação', () => {
  test('a revisão final é de outra pessoa e exige saber quem fez', async () => {
    const { service } = setup()
    const sem = await service.create(helena, { kind: 'atividade', title: 'Corrida de regras' })
    await expect(
      service.setCheck(julio, sem.id, 'revisao_final', { done: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    const item = await service.create(helena, {
      kind: 'atividade',
      title: 'Corrida de regras',
      author: { userId: helena.userId, name: helena.name },
    })
    await expect(
      service.setCheck(helena, item.id, 'revisao_final', { done: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_SAME_REVIEWER' })
    const done = await service.setCheck(julio, item.id, 'revisao_final', {
      done: true,
      note: 'Conferi no tablet.',
    })
    expect(done.checks).toEqual([
      expect.objectContaining({
        key: 'revisao_final',
        doneBy: { userId: julio.userId, name: 'Júlio' },
      }),
    ])
    // Quem revisou não pode virar quem fez: a revisão deixa de valer.
    const swapped = await service.update(helena, item.id, {
      version: done.version,
      author: { userId: julio.userId, name: julio.name },
    })
    expect(swapped.checks).toEqual([])
  })

  test('autor e revisor iguais e conferência de fora da lista são recusados', async () => {
    const { service } = setup()
    const me = { userId: helena.userId, name: helena.name }
    await expect(
      service.create(helena, { kind: 'curso', title: 'Vilão em aliado', author: me, reviewer: me }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    const item = await service.create(helena, { kind: 'curso', title: 'Vilão em aliado' })
    await expect(
      service.setCheck(helena, item.id, 'regra_principal', { done: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    await expect(
      service.create(helena, {
        kind: 'curso',
        title: 'Vilão em aliado',
        target: { kind: 'library', id: randomUUID() },
      }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
  })

  test('sem conteúdo apontado, publica pelo quadro só com a lista completa', async () => {
    const { service } = setup()
    const item = await service.create(helena, {
      kind: 'atividade',
      title: 'Corrida de regras',
      author: { userId: helena.userId, name: helena.name },
    })
    await expect(
      service.update(helena, item.id, { version: item.version, stage: 'publicado' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
    await markAll(service, item.id, 'atividade')
    const fresh = await service.get(item.id)
    const published = await service.update(helena, item.id, {
      version: fresh.version,
      stage: 'publicado',
    })
    expect(published.stage).toBe('publicado')
    expect(published.publishedAt).toBe('2026-12-03T12:00:00.000Z')
    await expect(
      service.setCheck(helena, item.id, 'acessibilidade', { done: false }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_LOCKED' })
    await expect(
      service.update(helena, item.id, { version: published.version, title: 'Outro nome' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_LOCKED' })
  })

  test('aparelho (tablet por ferramenta): marca depois de publicado e não entra na lista', async () => {
    const { service } = setup()
    const item = await service.create(helena, {
      kind: 'curso',
      title: 'Oficina de jogos',
      author: { userId: helena.userId, name: helena.name },
    })
    await markAll(service, item.id, 'curso')
    const fresh = await service.get(item.id)
    // A lista da publicação não exige o tablet.
    await service.update(helena, item.id, { version: fresh.version, stage: 'publicado' })
    const marked = await service.setCheck(helena, item.id, 'tablet_estudio', { done: true })
    expect(marked.checks.some((check) => check.key === 'tablet_estudio')).toBe(true)
    await expect(
      service.setCheck(helena, item.id, 'testado_celular', { done: false }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_LOCKED' })
    await expect(
      service.setCheck(helena, item.id, 'tablet_qualquer', { done: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_LOCKED' })
  })

  test('versão velha vira conflito', async () => {
    const { service } = setup()
    const item = await service.create(helena, { kind: 'aula', title: 'Aula do farol' })
    await service.update(helena, item.id, { version: item.version, stage: 'producao' })
    await expect(
      service.update(julio, item.id, { version: item.version, stage: 'qualificacao' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_VERSION_CONFLICT' })
  })

  test('só a administração escolhe quem faz e quem revisa', async () => {
    const { service } = setup()
    const input = {
      targetKind: 'course',
      targetId: randomUUID(),
      roles: [{ person: { userId: julio.userId, name: julio.name }, role: 'autor' }],
    }
    await expect(service.replaceContentRoles(julio, input)).rejects.toThrow('administração')
    const saved = await service.replaceContentRoles(helena, input)
    expect(saved.roles).toHaveLength(1)
    await expect(
      service.replaceContentRoles(helena, { ...input, roles: [input.roles[0], input.roles[0]] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
  })
})

describe('trava da publicação no curso', () => {
  test('sem item na esteira, o curso publica como sempre', async () => {
    const ctx = buildApp()
    const seeded = seedSampleCourse(ctx.courses, 'curso-sem-esteira', 'draft')
    const { service } = setup()
    const course = ctx.courses.courses.find((candidate) => candidate.id === seeded.courseId)!
    const updated = await new CourseAdminService(
      ctx.courses,
      ctx.courses,
      async () => false,
      service,
    ).update(course.id, { ...course, salesPageUrl: null, status: 'published' })
    expect(updated.status).toBe('published')
  })

  test('o serviço avisa antes da publicação quando falta qualificar o item aberto', async () => {
    const ctx = buildApp()
    const seeded = seedSampleCourse(ctx.courses, 'curso-na-esteira', 'draft')
    const { service } = setup()
    const item = await service.create(helena, {
      kind: 'curso',
      title: 'Curso na esteira',
      author: { userId: helena.userId, name: helena.name },
      target: { kind: 'course', id: seeded.courseId },
    })
    const course = ctx.courses.courses.find((candidate) => candidate.id === seeded.courseId)!
    const admin = new CourseAdminService(ctx.courses, ctx.courses, async () => false, service)
    const fields = { ...course, salesPageUrl: null, status: 'published' as const }
    await expect(admin.update(course.id, fields)).rejects.toMatchObject({
      code: 'EDITORIAL_NOT_QUALIFIED',
    })
    expect(course.status).toBe('draft')
    // O quadro não publica conteúdo que ainda não está no ar: quem publica é o editor do curso.
    await expect(
      service.update(helena, item.id, { version: item.version, stage: 'publicado' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    await markAll(service, item.id, 'curso')
    expect((await admin.update(course.id, fields)).status).toBe('published')
    // Card closure belongs to the SQL transaction, exercised by editorial-publication-review.
  })
})

describe('o aviso antecipado de qualificação', () => {
  const lessonId = randomUUID()
  const courseId = randomUUID()
  const target = { kind: 'lesson' as const, id: lessonId, parentId: courseId }
  const me = { userId: helena.userId, name: helena.name }

  test('aula no ar: uma pauta nova não trava; o item em Qualificação trava até completar', async () => {
    const { service } = setup()
    await service.create(helena, { kind: 'explicacao', title: 'Explicar o laço', target })
    expect(await service.assertReady('lesson', lessonId, { goingLive: false })).toBeUndefined()
    // Ao pôr no ar, a explicação que nasceu das dúvidas e está no começo não trava (a aula pode
    // voltar ao ar); o item da própria aula trava até a lista completar.
    expect(await service.assertReady('lesson', lessonId, { goingLive: true })).toBeUndefined()
    await service.create(helena, { kind: 'aula', title: 'A própria aula', target })
    await expect(
      service.assertReady('lesson', lessonId, { goingLive: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
    const correcao = await service.create(helena, {
      kind: 'correcao',
      title: 'Corrigir o minuto 3',
      target,
      author: me,
    })
    await service.update(helena, correcao.id, { version: correcao.version, stage: 'qualificacao' })
    await expect(
      service.assertReady('lesson', lessonId, { goingLive: false }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
  })

  test('o aviso antecipado não fecha itens e uma conferência retirada volta a impedir a publicação', async () => {
    const { service } = setup()
    const item = await service.create(helena, {
      kind: 'aula',
      title: 'Aula do farol',
      target,
      author: me,
    })
    for (const check of QUALIFICATION_CHECKS.aula)
      await service.setCheck(check.key === 'revisao_final' ? julio : helena, item.id, check.key, {
        done: true,
      })
    await service.assertReady('lesson', lessonId, { goingLive: true })
    expect((await service.get(item.id)).stage).toBe('pauta')
    const novo = await service.create(helena, { kind: 'correcao', title: 'Nova correção', target })
    await service.setCheck(helena, item.id, 'materiais', { done: false })
    await expect(
      service.assertReady('lesson', lessonId, { goingLive: true }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
    expect((await service.get(item.id)).stage).toBe('pauta')
    expect((await service.get(novo.id)).stage).toBe('pauta')
    await service.setCheck(helena, item.id, 'materiais', { done: true })
    await service.assertReady('lesson', lessonId, { goingLive: true })
    expect((await service.get(item.id)).stage).toBe('pauta')
    expect((await service.get(novo.id)).stage).toBe('pauta')
  })

  test('item cujo conteúdo já está no ar fecha pelo quadro com a lista completa', async () => {
    const { service, targets } = setup()
    const item = await service.create(helena, {
      kind: 'correcao',
      title: 'Corrigir o minuto 3',
      target,
      author: me,
    })
    for (const check of QUALIFICATION_CHECKS.correcao)
      await service.setCheck(check.key === 'revisao_final' ? julio : helena, item.id, check.key, {
        done: true,
      })
    const fresh = await service.get(item.id)
    await expect(
      service.update(helena, item.id, { version: fresh.version, stage: 'publicado' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    targets.live.add(`lesson:${lessonId}`)
    const published = await service.update(helena, item.id, {
      version: fresh.version,
      stage: 'publicado',
    })
    expect(published.stage).toBe('publicado')
  })

  test('a revisão final é conferida de novo no repositório, mesmo com o aviso da tela vencido', async () => {
    const { repository } = setup()
    const item = await repository.create(
      {
        kind: 'aula',
        title: 'Aula do farol',
        audience: null,
        target: null,
        author: me,
        reviewer: null,
        dueOn: null,
        origin: null,
        notes: null,
      },
      me,
      new Date(),
    )
    await expect(
      repository.setCheck(item.id, 'revisao_final', { done: true, by: me, note: null }, new Date()),
    ).rejects.toMatchObject({ code: 'EDITORIAL_SAME_REVIEWER' })
  })
})
