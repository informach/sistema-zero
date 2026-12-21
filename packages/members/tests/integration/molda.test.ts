/**
 * Bloco de aula do MOLDA (29/11/2026) — ponta a ponta pelo HTTP.
 *
 * Como o Pinta, o bloco REUSA a rota, o service e a tabela do Estúdio. O que estes testes protegem
 * é o que NÃO é compartilhado: o kind exigido (e o código do erro), o leitor estrito do documento
 * 3D, o teto de triângulos do professor, o gate próprio da conclusão e o campo `moldaState`.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createLessonAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { MAX_MOLDA_LESSON_CHARS } from '../../src/domain/course/lesson-block'
import { publishBlock } from '../draft-authoring-helpers'
import type { InMemoryCourseRepository } from '../fakes/in-memory'
import { buildApp, grantLifetime, lessonBlockRevisionForTest, seedSampleCourse } from '../helpers'
import { currentOwnedLessonCompatibilityHttp } from '../support/current-owned-lesson-compatibility-http'

const USER = '33333333-3333-4333-8333-333333333333'
const authHeaders = { 'x-auth-user-id': USER, 'content-type': 'application/json' }

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

/** O modelo que a criança faz: a nave pronta do Molda, com o nome do bloco. */
const MODELO = sceneToJson(
  createLessonSceneDocument({
    start: { kind: 'template', templateId: 'nave' },
    modelName: 'minha-nave',
    id: 'modelo-da-aula',
  }),
) as unknown as Record<string, unknown>

const BLOCO = {
  kind: 'molda',
  start: { kind: 'template', templateId: 'nave' },
  modelName: 'minha-nave',
}

function seedMoldaBlock(
  courses: InMemoryCourseRepository,
  lessonId: string,
  content: Record<string, unknown> = {},
): string {
  const blockId = randomUUID()
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'molda',
    sortOrder: 30,
    contentRevision: randomUUID().replaceAll('-', ''),
    content: { ...BLOCO, ...content } as never,
  })
  return blockId
}

function seedPintaLikeStudioBlock(courses: InMemoryCourseRepository, lessonId: string): string {
  const blockId = randomUUID()
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'studio',
    sortOrder: 20,
    contentRevision: randomUUID().replaceAll('-', ''),
    content: {
      kind: 'studio',
      // A base do bloco é um projeto de verdade do Estúdio (tipo, modo e os três arquivos): a
      // entrega nativa confere a base publicada antes de responder pelo bloco.
      initialProject: {
        ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
        formatVersion: 2,
        mode: 'blocks',
        name: 'p',
        files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      },
    },
  })
  return blockId
}

const path = (lessonId: string, blockId: string) =>
  `http://localhost/members/lessons/${lessonId}/blocks/${blockId}/molda-submission`

/** O corpo cru, como o navegador o manda (sem completar o comando). */
const enviarCru = (app: App, lessonId: string, blockId: string, body: unknown) =>
  app.handle(
    new Request(path(lessonId, blockId), {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(body),
    }),
  )

/**
 * A entrega como o bloco 3D a faz hoje: o comando leva o nonce da operação e a revisão PUBLICADA
 * do bloco (a mesma que o GET da aula devolve).
 */
const enviar = async (app: App, lessonId: string, blockId: string, body: Record<string, unknown>) =>
  enviarCru(app, lessonId, blockId, {
    operationId: randomUUID(),
    revision: await lessonBlockRevisionForTest(app, blockId),
    ...body,
  })

const carregar = (app: App, lessonId: string, blockId: string) =>
  app.handle(new Request(path(lessonId, blockId), { headers: authHeaders }))

const concluir = (app: App, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: authHeaders,
    }),
  )

const abrirAula = (app: App, slug: string, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/courses/${slug}/lessons/${lessonId}`, {
      headers: authHeaders,
    }),
  )

function cenario() {
  const environment = buildApp(),
    { app, courses, entitlements } = environment
  const { slug, lessonIds } = seedSampleCourse(courses)
  grantLifetime(entitlements, { userId: USER, courseRef: slug })
  const [lessonId] = lessonIds
  if (!lessonId) throw new Error('fixture sem aula')
  return { app, courses, slug, lessonId, environment }
}

describe('bloco Molda — entrega', () => {
  test('a criança envia o modelo e o recupera depois, no JSON canônico', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)

    expect((await readJson(await carregar(app, lessonId, blockId))).scene).toBeNull()
    const enviado = await enviar(app, lessonId, blockId, { scene: MODELO, message: 'pronto!' })
    expect(enviado.status).toBe(200)
    expect((await readJson(enviado)).submittedAt).toBeString()

    const voltou = await carregar(app, lessonId, blockId)
    expect(voltou.status).toBe(200)
    const scene = (await readJson(voltou)).scene
    expect(scene).toMatchObject({ id: 'modelo-da-aula', name: 'minha-nave', formatVersion: 2 })
    expect(JSON.stringify(scene)).toBe(JSON.stringify(MODELO))
  })

  test('o corpo antigo, sem o nonce da operação ou sem a revisão do bloco, é recusado (400) e nada é guardado', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)
    const revision = await lessonBlockRevisionForTest(app, blockId)

    expect((await enviarCru(app, lessonId, blockId, { scene: MODELO })).status).toBe(400)
    expect(
      (await enviarCru(app, lessonId, blockId, { operationId: randomUUID(), scene: MODELO }))
        .status,
    ).toBe(400)
    expect((await enviarCru(app, lessonId, blockId, { revision, scene: MODELO })).status).toBe(400)

    expect((await readJson(await carregar(app, lessonId, blockId))).scene).toBeNull()
    const completion = await concluir(app, lessonId)
    expect(completion.status).toBe(409)
    expect((await readJson(completion)).error.code).toBe('MOLDA_GATE_NOT_SUBMITTED')
  })

  test('documento torto, de outra geração ou sem o envelope é recusado e não abre o gate', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)

    const torto = await enviar(app, lessonId, blockId, { scene: { ...MODELO, nodes: 'x' } })
    expect(torto.status).toBe(400)
    expect((await enviar(app, lessonId, blockId, { scene: { formatVersion: 1 } })).status).toBe(400)
    expect((await enviar(app, lessonId, blockId, { scene: { formatVersion: '2' } })).status).toBe(
      400,
    )
    expect((await enviar(app, lessonId, blockId, { asset: MODELO })).status).toBe(400)
    const completion = await concluir(app, lessonId)
    expect(completion.status).toBe(409)
    expect((await readJson(completion)).error.code).toBe('MOLDA_GATE_NOT_SUBMITTED')
  })

  test('modelo de outra geração recebe a frase que manda atualizar a página', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)
    // 6 = o Visionário (18/12/2026): o futuro passou a ser o 7.
    const res = await enviar(app, lessonId, blockId, { scene: { ...MODELO, formatVersion: 7 } })
    expect(res.status).toBe(400)
    expect((await readJson(res)).error.message).toBe(
      'Atualize a página e abra o modelo no Molda antes de enviar.',
    )
  })

  test('modelo válido acima de MAX_MOLDA_LESSON_CHARS → 413, sem abrir o gate', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)
    // Uma imagem RGBA de 589 × 589 em base64: o JSON canônico passa do teto de negócio
    // (1.800.000) e fica abaixo do teto de transporte da rota (2 MiB).
    const lado = 589
    const grande = {
      ...MODELO,
      images: [
        {
          id: 'imagem-grande',
          name: 'grande',
          width: lado,
          height: lado,
          encoding: 'rgba',
          layers: [
            {
              id: 'camada-1',
              name: 'c',
              visible: true,
              opacity: 1,
              pixels: Buffer.alloc(lado * lado * 4).toString('base64'),
            },
          ],
        },
      ],
    }
    const tamanho = JSON.stringify(grande).length
    expect(tamanho).toBeGreaterThan(MAX_MOLDA_LESSON_CHARS)
    expect(tamanho).toBeLessThan(2 * 1024 * 1024 - 1024)
    const res = await enviar(app, lessonId, blockId, { scene: grande })
    expect(res.status).toBe(413)
    expect((await concluir(app, lessonId)).status).toBe(409)
  })

  test('o teto de triângulos do professor vale no servidor', async () => {
    const { app, courses, lessonId } = cenario()
    const apertado = seedMoldaBlock(courses, lessonId, { maxTriangles: 4 })
    const res = await enviar(app, lessonId, apertado, { scene: MODELO })
    expect(res.status).toBe(400)
    expect((await readJson(res)).error.message).toContain('4 triângulos')
  })

  test('🚨 a rota do Molda NÃO aceita um bloco de Estúdio, nem a do Pinta aceita o Molda', async () => {
    const { app, courses, lessonId } = cenario()
    const studioId = seedPintaLikeStudioBlock(courses, lessonId)
    const res = await enviar(app, lessonId, studioId, { scene: MODELO })
    expect(res.status).toBe(404)
    expect((await readJson(res)).error.code).toBe('MOLDA_BLOCK_NOT_FOUND')

    const moldaId = seedMoldaBlock(courses, lessonId)
    const pelaRotaDoPinta = await app.handle(
      new Request(
        `http://localhost/members/lessons/${lessonId}/blocks/${moldaId}/pinta-submission`,
        { headers: authHeaders },
      ),
    )
    expect(pelaRotaDoPinta.status).toBe(404)

    // E o POST da rota do Pinta contra o bloco de Molda também não entrega nada.
    const postPeloPinta = await app.handle(
      new Request(
        `http://localhost/members/lessons/${lessonId}/blocks/${moldaId}/pinta-submission`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            operationId: randomUUID(),
            revision: await lessonBlockRevisionForTest(app, moldaId),
            asset: pintaAssetToWire(createLessonAsset('vector-sprite', 64, 'chave')),
          }),
        },
      ),
    )
    expect(postPeloPinta.status).toBe(404)
    expect((await readJson(postPeloPinta)).error.code).toBe('PINTA_BLOCK_NOT_FOUND')
    expect((await readJson(await carregar(app, lessonId, moldaId))).scene).toBeNull()
  })

  test('🚨 a aula NÃO conclui sem o modelo enviado (409); depois de enviar, conclui', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)

    const antes = await concluir(app, lessonId)
    expect(antes.status).toBe(409)
    expect((await readJson(antes)).error.code).toBe('MOLDA_GATE_NOT_SUBMITTED')

    expect((await enviar(app, lessonId, blockId, { scene: MODELO })).status).toBe(200)
    expect((await concluir(app, lessonId)).status).toBe(200)
  })

  test('o modo exploração não trava a conclusão nem aceita entrega', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId, { purpose: 'experiment' })
    expect((await enviar(app, lessonId, blockId, { scene: MODELO })).status).toBe(404)
    expect((await concluir(app, lessonId)).status).toBe(200)
  })

  test('a entrega aparece na ficha 360 como `molda_submission`', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId)
    await enviar(app, lessonId, blockId, { scene: MODELO })
    const activity = await readJson(
      await app.handle(new Request(`http://localhost/members/admin/members/${USER}/activity`)),
    )
    expect(activity.items.some((i: { kind: string }) => i.kind === 'molda_submission')).toBe(true)
  })
})

describe('bloco Molda — rascunho guardado na conta (`lesson-molda`)', () => {
  const reservar = async (env: ReturnType<typeof buildApp>, tool: string, blockId: string) => {
    const response = await currentOwnedLessonCompatibilityHttp(
      env,
      `/creations/${tool}/${blockId}/upload?audience=adult`,
      'POST',
      {
        formatVersion: 2,
        name: 'minha-nave',
        kind: 'model',
        bytes: 100,
        itemUpdatedAt: '2026-10-10T12:00:00.000Z',
      },
      USER,
      {},
    )
    if (!response) throw new Error('Private adult draft fixture unavailable.')
    return response
  }

  test('o bloco de Molda guarda rascunho como `lesson-molda`, e só ele', async () => {
    const { environment, courses, lessonId } = cenario()
    const moldaId = seedMoldaBlock(courses, lessonId)
    const studioId = seedPintaLikeStudioBlock(courses, lessonId)

    expect((await reservar(environment, 'lesson-molda', moldaId)).status).toBe(200)
    expect((await reservar(environment, 'lesson-molda', studioId)).status).toBe(404)
    expect((await reservar(environment, 'lesson-pinta', moldaId)).status).toBe(404)
    expect((await reservar(environment, 'lesson-molda', 'nao-e-uuid')).status).toBe(400)
  })
})

describe('bloco Molda — projeção da aula', () => {
  test('o bloco chega ao aluno com a config e o `moldaState`', async () => {
    const { app, courses, slug, lessonId } = cenario()
    const blockId = seedMoldaBlock(courses, lessonId, { allowTools: 'basic', maxTriangles: 2000 })

    const antes = await readJson(await abrirAula(app, slug, lessonId))
    const bloco = antes.blocks.find((b: { id: string }) => b.id === blockId)
    expect(bloco.content).toMatchObject({ ...BLOCO, allowTools: 'basic', maxTriangles: 2000 })
    expect(bloco.moldaState).toMatchObject({ submitted: false })
    expect(bloco.studioState).toBeUndefined()
    expect(bloco.pintaState).toBeUndefined()

    await enviar(app, lessonId, blockId, { scene: MODELO })
    const depois = await readJson(await abrirAula(app, slug, lessonId))
    const atualizado = depois.blocks.find((b: { id: string }) => b.id === blockId)
    expect(atualizado.moldaState.submitted).toBe(true)
  })
})

describe('bloco Molda — autoria', () => {
  const enviarAdmin = (app: App, url: string, body: unknown) =>
    app.handle(
      new Request(`http://localhost${url}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )

  async function aula(app: App) {
    const created = await readJson(
      await enviarAdmin(app, '/members/admin/courses', {
        slug: 'curso-molda',
        title: 'Curso Molda',
        subtitle: null,
        description: null,
        coverImageUrl: null,
        status: 'draft',
      }),
    )
    const mod = await readJson(
      await enviarAdmin(app, `/members/admin/courses/${created.id}/modules`, {
        title: 'Módulo 1',
        summary: null,
      }),
    )
    return readJson(
      await enviarAdmin(app, `/members/admin/modules/${mod.id}/lessons`, {
        slug: 'aula-1',
        title: 'Aula 1',
        estimatedMinutes: 5,
      }),
    )
  }

  test('publica o bloco com todos os campos e guarda como veio', async () => {
    const { app } = buildApp()
    const { id } = await aula(app)
    const content = {
      ...BLOCO,
      purpose: 'submission',
      allowTools: 'intermediate',
      maxTriangles: 3000,
      artSlot: { name: 'minha-nave' },
    }
    const res = await publishBlock(app, id, { content })
    expect(res.status).toBe(200)
    expect((await readJson(res)).document.blocks.at(-1).content).toEqual(content)
  })

  test('recusa modelo pronto, nome, faixa, teto e vaga fora da régua', async () => {
    const { app } = buildApp()
    const { id } = await aula(app)
    for (const ruim of [
      { start: { kind: 'template', templateId: 'dragao' } },
      { modelName: 'Minha Nave' },
      { allowTools: 'all' },
      { maxTriangles: 20_001 },
      { artSlot: { name: 'minha-nave', replaces: 'nave' } },
      { purpose: 'experiment', artSlot: { name: 'minha-nave' } },
    ]) {
      const res = await publishBlock(app, id, { content: { ...BLOCO, ...ruim } })
      expect(res.status, JSON.stringify(ruim)).toBe(400)
    }
  })
})
