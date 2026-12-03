/**
 * A leitura das vagas de arte pela criança (etapa 3 de
 * `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`): o bloco de Estúdio pede os
 * desenhos das vagas que importa e recebe a entrega do PRÓPRIO perfil no bloco de Pinta de cada
 * vaga. A régua é a do carryover: acesso pela conta, conteúdo pelo perfil, mesma porta da aula.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createLessonAsset, pintaAssetFromWire, pintaAssetToWire } from '@sistemazero/pinta/assets'
import type { InMemoryCourseRepository } from '../fakes/in-memory'
import { buildApp, grantLifetime, lessonBlockRevisionForTest, seedSampleCourse } from '../helpers'

const CRIANCA = '33333333-3333-3333-3333-333333333333'
const IRMA = '44444444-4444-4444-4444-444444444444'
type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()
const headers = (userId: string) => ({
  'x-auth-user-id': userId,
  'content-type': 'application/json',
})

const CHAVE_DA_AULA = pintaAssetToWire({
  ...createLessonAsset('vector-sprite', 64, 'chave'),
  id: 'asset-chave',
}) as Record<string, unknown>

/** O desenho que uma criança entrega: a chave da aula com um nome próprio. */
function desenho(nome: string) {
  const asset = pintaAssetFromWire(CHAVE_DA_AULA)
  if (!asset) throw new Error('fixture Pinta inválida')
  return pintaAssetToWire({ ...asset, name: nome, updatedAt: Date.now() }) as Record<
    string,
    unknown
  >
}

function bloco(
  courses: InMemoryCourseRepository,
  lessonId: string,
  content: object,
  sortOrder = 30,
) {
  const id = randomUUID()
  courses.blocks.push({
    id,
    lessonId,
    kind: (content as { kind: 'pinta' | 'studio' | 'molda' }).kind,
    sortOrder,
    content: content as never,
  })
  return id
}

function cenario() {
  const { app, courses, entitlements } = buildApp()
  const { slug, lessonIds } = seedSampleCourse(courses)
  for (const userId of [CRIANCA, IRMA]) grantLifetime(entitlements, { userId, courseRef: slug })
  const [aulaDoDesenho, aulaDoJogo] = lessonIds
  if (!aulaDoDesenho || !aulaDoJogo) throw new Error('fixture sem aula')
  const pinta = bloco(courses, aulaDoDesenho, {
    kind: 'pinta',
    initialAsset: CHAVE_DA_AULA,
    artSlot: { name: 'minha-chave', replaces: 'chave-dourada' },
  })
  const estudio = bloco(courses, aulaDoJogo, {
    kind: 'studio',
    initialProject: { formatVersion: 2, name: 'chave-do-farol', files: { 'index.html': '' } },
    artSlots: [
      { name: 'minha-chave', mode: 'add' },
      { name: 'meu-farol', mode: 'replace' },
    ],
  })
  return { app, courses, aulaDoDesenho, aulaDoJogo, pinta, estudio }
}

const vagas = (app: App, userId: string, lessonId: string, blockId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/art-slots`, {
      headers: headers(userId),
    }),
  )

const entregar = async (
  app: App,
  userId: string,
  lessonId: string,
  blockId: string,
  asset: object,
) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/pinta-submission`, {
      method: 'POST',
      headers: headers(userId),
      body: JSON.stringify({
        operationId: randomUUID(),
        revision: await lessonBlockRevisionForTest(app, blockId),
        asset,
      }),
    }),
  )

describe('vagas de arte: a criança recebe o próprio desenho no jogo', () => {
  test('sem entrega, as vagas voltam vazias, com o modo e a imagem substituída', async () => {
    const { app, aulaDoJogo, estudio } = cenario()

    const res = await vagas(app, CRIANCA, aulaDoJogo, estudio)
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({
      slots: [
        {
          name: 'minha-chave',
          mode: 'add',
          replaces: 'chave-dourada',
          assetKind: 'image',
          asset: null,
        },
        { name: 'meu-farol', mode: 'replace', replaces: null, assetKind: null, asset: null },
      ],
    })
  })

  test('depois de entregar, a vaga traz o desenho; o reenvio troca pelo mais novo', async () => {
    const { app, aulaDoDesenho, aulaDoJogo, pinta, estudio } = cenario()

    const entregue = await entregar(app, CRIANCA, aulaDoDesenho, pinta, desenho('primeira'))
    expect({ status: entregue.status, body: await entregue.json() }).toMatchObject({ status: 200 })
    let [chave] = (await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).slots
    expect(chave.asset).toMatchObject({ id: 'asset-chave', name: 'primeira' })

    await entregar(app, CRIANCA, aulaDoDesenho, pinta, desenho('redesenhada'))
    ;[chave] = (await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).slots
    expect(chave.asset).toMatchObject({ name: 'redesenhada' })
  })

  test('nunca o desenho de outro perfil', async () => {
    const { app, aulaDoDesenho, aulaDoJogo, pinta, estudio } = cenario()

    await entregar(app, IRMA, aulaDoDesenho, pinta, desenho('da-irma'))
    const [chave] = (await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).slots
    expect(chave.asset).toBeNull()
  })

  test('desenho em aula rascunho não entra no jogo', async () => {
    const { app, courses, aulaDoDesenho, aulaDoJogo, pinta, estudio } = cenario()
    await entregar(app, CRIANCA, aulaDoDesenho, pinta, desenho('antes'))
    const aula = courses.lessons.find((l) => l.id === aulaDoDesenho)
    if (!aula) throw new Error('aula sumiu')
    aula.isPublished = false

    const [chave] = (await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).slots
    expect(chave).toMatchObject({ asset: null, replaces: null })
  })

  test('Estúdio sem vaga devolve lista vazia; bloco que não é Estúdio é 404', async () => {
    const { app, courses, aulaDoDesenho, aulaDoJogo, pinta } = cenario()
    const semVaga = bloco(
      courses,
      aulaDoJogo,
      {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'p', files: { 'index.html': '' } },
      },
      40,
    )

    expect(await readJson(await vagas(app, CRIANCA, aulaDoJogo, semVaga))).toEqual({ slots: [] })
    expect((await vagas(app, CRIANCA, aulaDoDesenho, pinta)).status).toBe(404)
  })

  test('sem matrícula no curso, a rota recusa', async () => {
    const { app, aulaDoJogo, estudio } = cenario()
    const res = await vagas(app, '55555555-5555-5555-5555-555555555555', aulaDoJogo, estudio)
    expect(res.status).toBe(403)
  })
})

describe('vagas de arte: o modelo 3D do Molda (29/11/2026)', () => {
  test('a vaga preenchida por um bloco de Molda traz o modelo entregue, marcado como model3d', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: CRIANCA, courseRef: slug })
    const [aulaDoModelo, aulaDoJogo] = lessonIds
    if (!aulaDoModelo || !aulaDoJogo) throw new Error('fixture sem aula')
    const molda = bloco(courses, aulaDoModelo, {
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'minha-nave',
      artSlot: { name: 'minha-nave' },
    })
    const estudio = bloco(courses, aulaDoJogo, {
      kind: 'studio',
      initialProject: { formatVersion: 2, name: 'jogo-3d', files: { 'index.html': '' } },
      artSlots: [{ name: 'minha-nave', mode: 'add' }],
    })

    expect(await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).toEqual({
      slots: [
        { name: 'minha-nave', mode: 'add', replaces: null, assetKind: 'model3d', asset: null },
      ],
    })

    const scene = sceneToJson(
      createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'minha-nave' }),
    )
    const enviado = await app.handle(
      new Request(
        `http://localhost/members/lessons/${aulaDoModelo}/blocks/${molda}/molda-submission`,
        {
          method: 'POST',
          headers: headers(CRIANCA),
          body: JSON.stringify({
            operationId: randomUUID(),
            revision: await lessonBlockRevisionForTest(app, molda),
            scene,
          }),
        },
      ),
    )
    expect({ status: enviado.status, body: await enviado.json() }).toMatchObject({ status: 200 })
    const [vaga] = (await readJson(await vagas(app, CRIANCA, aulaDoJogo, estudio))).slots
    expect(vaga.assetKind).toBe('model3d')
    expect(vaga.asset).toMatchObject({ formatVersion: 2, name: 'minha-nave' })
  })
})
