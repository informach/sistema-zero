/**
 * Bloco de aula do PINTA — ponta a ponta pelo HTTP.
 *
 * O bloco REUSA a rota, o service e a tabela do Estúdio; o que estes testes protegem é
 * justamente o que NÃO é compartilhado: o kind exigido, o código do erro, o gate próprio e o
 * campo `pintaState` da projeção. Um bloco que aceitasse entrega pelo caminho do Estúdio (ou
 * vice-versa) passaria batido em toda a suíte existente.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createAsset,
  createLessonAsset,
  pintaAssetFromWire,
  pintaAssetToWire,
} from '@sistemazero/pinta/assets'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { canonicalizeBlockContent } from '../../src/application/content-admin/content-admin.service'
import { publishBlock } from '../draft-authoring-helpers'
import type { InMemoryCourseRepository } from '../fakes/in-memory'
import { createPintaModelAuthoringFixture } from '../fixtures/pinta-model-authoring'
import { buildApp, grantLifetime, lessonBlockRevisionForTest, seedSampleCourse } from '../helpers'

const USER = '33333333-3333-3333-3333-333333333333'
const authHeaders = { 'x-auth-user-id': USER, 'content-type': 'application/json' }
// Operador explícito da fixture HTTP das conversas; a fonte Auth real é qualificada no SQL/probe.
const conversationHeaders = {
  'x-auth-user-id': '55555555-5555-4555-8555-555555555555',
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': '66666666-6666-4666-8666-666666666666',
}
const conversationSubject = encodeURIComponent(
  JSON.stringify({ kind: 'adult_account', accountId: USER }),
)

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

/** O desenho que a professora configurou: um personagem 32x32 de pixel art. */
const INITIAL_ASSET = pintaAssetToWire({
  ...createLessonAsset('pixel-sprite', 32, 'heroi'),
  id: 'asset-aula',
}) as Record<string, unknown>

const DESENHO_DA_CRIANCA = (() => {
  const asset = pintaAssetFromWire(INITIAL_ASSET)
  if (asset?.kind !== 'pixel-sprite') throw new Error('fixture Pinta inválida')
  const firstCel = asset.animations[0]?.frames[0]?.[0]
  if (firstCel) firstCel.data[0] = 7
  return pintaAssetToWire({ ...asset, name: 'heroi', updatedAt: 123 }) as Record<string, unknown>
})()

const VECTOR_BACKGROUND_ASSET = pintaAssetToWire({
  ...createLessonAsset('vector-background', 240, 'cenario'),
  id: 'asset-cenario',
}) as Record<string, unknown>

function seedPintaBlock(
  courses: InMemoryCourseRepository,
  lessonId: string,
  content: Record<string, unknown> = {},
): string {
  const blockId = randomUUID()
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'pinta',
    sortOrder: 30,
    content: { kind: 'pinta', initialAsset: INITIAL_ASSET, ...content },
  })
  return blockId
}

function seedStudioBlock(
  courses: InMemoryCourseRepository,
  lessonId: string,
  content: Record<string, unknown> = {},
): string {
  const blockId = randomUUID()
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'studio',
    sortOrder: 20,
    content: {
      kind: 'studio',
      // A base do bloco é um projeto de verdade do Estúdio (tipo, modo e os três arquivos): a
      // entrega nativa confere a base publicada antes de aceitar o projeto da criança.
      initialProject: {
        ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
        formatVersion: 2,
        mode: 'blocks',
        name: 'p',
        files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      },
      ...content,
    },
  })
  return blockId
}

/** O corpo cru, como o navegador o manda (sem completar o comando). */
const enviarCru = (app: App, lessonId: string, blockId: string, body: unknown) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/pinta-submission`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(body),
    }),
  )

/**
 * A entrega como o bloco de desenho a faz hoje: o comando leva o nonce da operação e a revisão
 * PUBLICADA do bloco (a mesma que o GET da aula devolve).
 */
const enviar = async (app: App, lessonId: string, blockId: string, body: Record<string, unknown>) =>
  enviarCru(app, lessonId, blockId, {
    operationId: randomUUID(),
    revision: await lessonBlockRevisionForTest(app, blockId),
    ...body,
  })

const carregar = (app: App, lessonId: string, blockId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/pinta-submission`, {
      headers: authHeaders,
    }),
  )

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

const carryover = (app: App, lessonId: string, blockId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/pinta-carryover`, {
      headers: authHeaders,
    }),
  )

function cenario() {
  const { app, courses, entitlements } = buildApp()
  const { slug, lessonIds } = seedSampleCourse(courses)
  grantLifetime(entitlements, { userId: USER, courseRef: slug })
  const [lessonId, lessonId2] = lessonIds
  if (!lessonId || !lessonId2) throw new Error('fixture sem aula')
  return { app, courses, slug, lessonId, lessonId2 }
}

describe('bloco Pinta — entrega', () => {
  test('a criança envia o desenho e o recupera depois (retomar num navegador novo)', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    const enviado = await enviar(app, lessonId, blockId, {
      asset: DESENHO_DA_CRIANCA,
      message: 'terminei!',
    })
    expect(enviado.status).toBe(200)
    expect((await readJson(enviado)).submittedAt).toBeString()

    const voltou = await carregar(app, lessonId, blockId)
    expect(voltou.status).toBe(200)
    // ⚠️ O campo é `asset`, não `project`: quem consome é o bloco de desenho.
    const returnedAsset = (await readJson(voltou)).asset
    expect(returnedAsset).toMatchObject({ id: 'asset-aula', name: 'heroi' })
    const restored = pintaAssetFromWire(returnedAsset)
    expect(restored?.kind).toBe('pixel-sprite')
    if (restored?.kind !== 'pixel-sprite') throw new Error('asset retornado inválido')
    expect(restored.animations[0]?.frames[0]?.[0]?.data[0]).toBe(7)
  })

  test('o corpo antigo, sem o nonce da operação ou sem a revisão do bloco, é recusado (400) e nada é guardado', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)
    const revision = await lessonBlockRevisionForTest(app, blockId)

    const antigo = await enviarCru(app, lessonId, blockId, { asset: DESENHO_DA_CRIANCA })
    expect(antigo.status).toBe(400)
    const semRevisao = await enviarCru(app, lessonId, blockId, {
      operationId: randomUUID(),
      asset: DESENHO_DA_CRIANCA,
    })
    expect(semRevisao.status).toBe(400)
    const semNonce = await enviarCru(app, lessonId, blockId, {
      revision,
      asset: DESENHO_DA_CRIANCA,
    })
    expect(semNonce.status).toBe(400)

    expect((await readJson(await carregar(app, lessonId, blockId))).asset).toBeNull()
    const completion = await concluir(app, lessonId)
    expect(completion.status).toBe(409)
    expect((await readJson(completion)).error.code).toBe('PINTA_GATE_NOT_SUBMITTED')
  })

  test('voz para texto: o recado FALADO do desenho chega marcado à equipe; sem o campo, digitado', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)
    // As conversas da equipe exigem a sessão própria regular do operador (a fonte Auth real é
    // qualificada no SQL e no probe) e o sujeito EXPLÍCITO: aqui, o adulto dono da entrega.
    const adminRaw = (path: string) =>
      app.handle(
        new Request(`http://localhost/members/admin${path}`, {
          headers: path.startsWith('/teacher-threads') ? conversationHeaders : undefined,
        }),
      )
    const admin = (path: string) => adminRaw(path).then(readJson)

    const falado = await enviar(app, lessonId, blockId, {
      asset: DESENHO_DA_CRIANCA,
      message: 'desenhei um dragão',
      messageSpoken: true,
    })
    expect(falado.status).toBe(200)
    expect(await admin(`/blocks/${blockId}/studio-submissions/${USER}`)).toMatchObject({
      message: 'desenhei um dragão',
      messageSpoken: true,
    })
    const { thread } = await admin(
      `/teacher-threads/by-context?subject=${conversationSubject}&contextType=studio_submission&contextRef=${blockId}`,
    )
    expect(thread.messages[0]).toMatchObject({ body: 'desenhei um dragão', spoken: true })
    // A consulta antiga por UUID solto (sem dizer se é adulto ou perfil) é recusada.
    expect(
      (
        await adminRaw(
          `/teacher-threads/by-context?userId=${USER}&contextType=studio_submission&contextRef=${blockId}`,
        )
      ).status,
    ).toBe(400)
    const activity = await admin(`/members/${USER}/activity`)
    expect(
      activity.items.find((i: { kind: string }) => i.kind === 'pinta_submission'),
    ).toMatchObject({ messageSpoken: true })

    expect(
      (await enviar(app, lessonId, blockId, { asset: DESENHO_DA_CRIANCA, message: 'pronto' }))
        .status,
    ).toBe(200)
    expect(await admin(`/blocks/${blockId}/studio-submissions/${USER}`)).toMatchObject({
      message: 'pronto',
      messageSpoken: false,
    })
  })

  test('desenho com PALETA PERSONALIZADA atravessa o servidor intacto', async () => {
    // O members roda o MESMO sanitize do Pinta na borda (pintaAssetFromWire):
    // se a chave `customPalette` fosse podada aqui, a paleta embutida no
    // desenho da criança sumiria em silêncio no round-trip enviar→retomar.
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    const customPalette = {
      name: 'Minhas cores',
      colors: ['', '#101010', '#202020', ...Array.from({ length: 13 }, () => '')],
    }
    const comPaleta = { ...DESENHO_DA_CRIANCA, paletteId: 'custom', customPalette }
    expect((await enviar(app, lessonId, blockId, { asset: comPaleta })).status).toBe(200)

    const voltou = await readJson(await carregar(app, lessonId, blockId))
    expect(voltou.asset.paletteId).toBe('custom')
    expect(voltou.asset.customPalette).toEqual(customPalette)
  })

  test('sem nunca ter enviado, o GET devolve null em vez de erro', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    const res = await carregar(app, lessonId, blockId)
    expect(res.status).toBe(200)
    expect((await readJson(res)).asset).toBeNull()
  })

  test('🚨 a rota do Pinta NÃO aceita um bloco de Estúdio', async () => {
    // Sem esta separação, um bloco entregaria pelo caminho do outro e o gate da aula (que olha
    // o kind) nunca destravaria — a criança enviaria e continuaria presa.
    const { app, courses, lessonId } = cenario()
    const studioId = seedStudioBlock(courses, lessonId)

    const res = await enviar(app, lessonId, studioId, { asset: DESENHO_DA_CRIANCA })
    expect(res.status).toBe(404)
    expect((await readJson(res)).error.code).toBe('PINTA_BLOCK_NOT_FOUND')
  })

  test('desenho sem um kind conhecido é recusado na BORDA', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    const res = await enviar(app, lessonId, blockId, {
      asset: { id: 'x', name: 'y', kind: 'inventado' },
    })
    // 400 é a convenção do serviço para entrada inválida (o error-handler normaliza).
    expect(res.status).toBe(400)
  })

  // O documento do Pinta aceita LER conjuntos de até 256 peças; a aula segue com o teto de 64.
  test('conjunto de peças acima do teto da aula é recusado; no teto, passa', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)
    const base = createAsset({ kind: 'tileset', name: 'pecas', tileSize: 16 })
    if (base.kind !== 'tileset') throw new Error('fixture Pinta inválida')
    const peca = base.tiles[0]
    if (!peca) throw new Error('fixture Pinta sem peça')
    const comPecas = (quantas: number) =>
      pintaAssetToWire({
        ...base,
        tiles: Array.from({ length: quantas }, () => ({ ...peca, data: peca.data.slice() })),
        solid: Array.from({ length: quantas }, () => false),
      })

    const noTeto = await enviar(app, lessonId, blockId, { asset: comPecas(64) })
    expect(noTeto.status).toBeLessThan(300)
    const acima = await enviar(app, lessonId, blockId, { asset: comPecas(65) })
    expect(acima.status).toBe(400)
  })

  test('kind conhecido com estrutura incompleta é recusado e não abre o gate', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    const res = await enviar(app, lessonId, blockId, {
      asset: { id: 'x', name: 'y', kind: 'pixel-sprite' },
    })
    expect(res.status).toBe(400)

    const completion = await concluir(app, lessonId)
    expect(completion.status).toBe(409)
    expect((await readJson(completion)).error.code).toBe('PINTA_GATE_NOT_SUBMITTED')
  })
})

describe('bloco Pinta — gate da conclusão', () => {
  test('🚨 a aula NÃO conclui enquanto o desenho não for enviado (409)', async () => {
    const { app, courses, lessonId } = cenario()
    seedPintaBlock(courses, lessonId)

    const res = await concluir(app, lessonId)
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('PINTA_GATE_NOT_SUBMITTED')
  })

  test('depois de enviar, conclui', async () => {
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    await enviar(app, lessonId, blockId, { asset: DESENHO_DA_CRIANCA })
    const res = await concluir(app, lessonId)
    expect(res.status).toBe(200)
  })

  test('editar o bloco PRESERVA a entrega antiga (o desenho é trabalho da criança)', async () => {
    // ⚠️ Comportamento REVERTIDO em 08/2026: a regra "editar o bloco apaga a
    // entrega" (espelhada do Estúdio) destruiu entregas reais em produção — o
    // save na nuvem da criança sumia a cada retoque da professora no bloco.
    // Editar o bloco não toca mais a entrega; o gate segue aberto para quem já
    // enviou. Se um dia for preciso "pedir de novo" após mudar a proposta, o
    // caminho é um marcador de reenvio (migration), nunca apagar o desenho.
    const { app, courses, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId)

    expect((await enviar(app, lessonId, blockId, { asset: DESENHO_DA_CRIANCA })).status).toBe(200)

    const edited = await publishBlock(
      app,
      lessonId,
      { content: { kind: 'pinta', initialAsset: INITIAL_ASSET, allowTools: ['pencil'] } },
      {},
      blockId,
    )
    expect(edited.status, await edited.clone().text()).toBe(200)

    const kept = await readJson(await carregar(app, lessonId, blockId))
    expect(kept.asset).toMatchObject({ id: 'asset-aula', name: 'heroi' })
    const restored = pintaAssetFromWire(kept.asset)
    if (restored?.kind !== 'pixel-sprite') throw new Error('asset retornado inválido')
    expect(restored.animations[0]?.frames[0]?.[0]?.data[0]).toBe(7)
    expect((await concluir(app, lessonId)).status).toBe(200)
  })

  test('o gate do Pinta e o do Estúdio coexistem na MESMA aula', async () => {
    // Uma aula pode pedir as duas coisas; enviar uma não pode destravar a outra.
    const { app, courses, lessonId } = cenario()
    const pintaId = seedPintaBlock(courses, lessonId)
    seedStudioBlock(courses, lessonId)

    await enviar(app, lessonId, pintaId, { asset: DESENHO_DA_CRIANCA })
    const res = await concluir(app, lessonId)
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('STUDIO_GATE_NOT_SUBMITTED')
  })
})

describe('bloco Pinta — cadeia entre aulas (carryover)', () => {
  test('a 2ª aula da cadeia abre com o desenho entregue na 1ª', async () => {
    const { app, courses, lessonId, lessonId2 } = cenario()
    const bloco1 = seedPintaBlock(courses, lessonId, { chain: 'heroi' })
    const bloco2 = seedPintaBlock(courses, lessonId2, { chain: 'heroi' })

    await enviar(app, lessonId, bloco1, { asset: { ...DESENHO_DA_CRIANCA, name: 'heroi-v2' } })

    const res = await carryover(app, lessonId2, bloco2)
    expect(res.status).toBe(200)
    expect((await readJson(res)).asset).toMatchObject({ name: 'heroi-v2' })
  })

  test('sem cadeia, ou sem entrega na anterior, devolve null (cai no desenho do professor)', async () => {
    const { app, courses, lessonId, lessonId2 } = cenario()
    const avulso = seedPintaBlock(courses, lessonId2)
    seedPintaBlock(courses, lessonId, { chain: 'heroi' })
    const naCadeia = seedPintaBlock(courses, lessonId2, { chain: 'heroi' })

    expect((await readJson(await carryover(app, lessonId2, avulso))).asset).toBeNull()
    // Cadeia existe, mas a criança nunca entregou na aula 1.
    expect((await readJson(await carryover(app, lessonId2, naCadeia))).asset).toBeNull()
  })

  test('🚨 a cadeia do Pinta NÃO puxa a entrega de um bloco de Estúdio com o mesmo nome', async () => {
    // Cadeias de kinds diferentes são independentes: semear o editor de desenho com um PROJETO
    // de código quebraria o bloco em silêncio.
    const { app, courses, lessonId, lessonId2 } = cenario()
    const studioId = seedStudioBlock(courses, lessonId, { chain: 'heroi' })
    const bloco2 = seedPintaBlock(courses, lessonId2, { chain: 'heroi' })

    const entregou = await app.handle(
      new Request(
        `http://localhost/members/lessons/${lessonId}/blocks/${studioId}/studio-submission`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            operationId: randomUUID(),
            revision: await lessonBlockRevisionForTest(app, studioId),
            // Um projeto de verdade do Estúdio: o envelope mínimo antigo (sem tipo e modo) é recusado.
            project: {
              ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
              formatVersion: 2,
              mode: 'blocks',
              name: 'p',
              files: { 'index.html': '<p>oi</p>', 'style.css': '', 'script.js': '' },
            },
          }),
        },
      ),
    )
    // ⚠️ Anti-vácuo: sem entrega gravada, o `null` abaixo não provaria nada.
    expect(entregou.status, await entregou.clone().text()).toBe(200)

    expect((await readJson(await carryover(app, lessonId2, bloco2))).asset).toBeNull()
  })

  test('a rota do carryover do Pinta recusa um bloco de Estúdio', async () => {
    const { app, courses, lessonId } = cenario()
    const studioId = seedStudioBlock(courses, lessonId)

    const res = await carryover(app, lessonId, studioId)
    expect(res.status).toBe(404)
    expect((await readJson(res)).error.code).toBe('PINTA_BLOCK_NOT_FOUND')
  })
})

describe('bloco Pinta — autoria da cadeia (o tipo é load-bearing)', () => {
  let models: ReturnType<typeof createPintaModelAuthoringFixture>
  beforeAll(() => {
    models = createPintaModelAuthoringFixture()
  })
  afterAll(() => {
    models.close()
  })
  const authoringApp = () => buildApp({ pintaLessonModelSource: models.source })
  const enviarAdmin = (app: App, path: string, method: string, body: unknown) =>
    app.handle(
      new Request(`http://localhost${path}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )

  /** Curso com DUAS aulas, criadas pela autoria (o guard consulta o ContentAdminRepository). */
  async function arvore(app: App) {
    const curso = await readJson(
      await enviarAdmin(app, '/members/admin/courses', 'POST', {
        slug: 'curso-pinta',
        title: 'Curso Pinta',
        subtitle: null,
        description: null,
        coverImageUrl: null,
        status: 'draft',
      }),
    )
    const mod = await readJson(
      await enviarAdmin(app, `/members/admin/courses/${curso.id}/modules`, 'POST', {
        title: 'Módulo 1',
        summary: null,
      }),
    )
    const aulas = []
    for (const [i, slug] of ['aula-1', 'aula-2'].entries()) {
      aulas.push(
        await readJson(
          await enviarAdmin(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
            slug,
            title: `Aula ${i + 1}`,
            estimatedMinutes: 5,
          }),
        ),
      )
    }
    return { curso, aulas }
  }

  const blocoPinta = (app: App, lessonId: string, content: Record<string, unknown>) =>
    models.publish(app, lessonId, {
      content: { kind: 'pinta', initialAsset: INITIAL_ASSET, ...content },
    })

  test('autoria recusa snapshot com kind conhecido mas estrutura incompleta', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)
    const res = await blocoPinta(app, aulas[0].id, {
      initialAsset: { id: 'x', name: 'y', kind: 'pixel-sprite' },
    })

    expect(res.status).toBe(400)
  })

  test('leitura histórica conserva os limites de peças do formato legado', () => {
    const base = createAsset({ kind: 'tileset', name: 'pecas', tileSize: 16 })
    if (base.kind !== 'tileset' || !base.tiles[0]) throw new Error('fixture sem peça')
    const tile = base.tiles[0]
    const initialAsset = (count: number) =>
      pintaAssetToWire({
        ...base,
        tiles: Array.from({ length: count }, () => ({ ...tile, data: tile.data.slice() })),
        solid: Array.from({ length: count }, () => false),
      })
    expect(() =>
      canonicalizeBlockContent({ kind: 'pinta', initialAsset: initialAsset(64) }),
    ).not.toThrow()
    expect(() =>
      canonicalizeBlockContent({ kind: 'pinta', initialAsset: initialAsset(65) }),
    ).toThrow('limites')
  })

  test('leitura histórica conserva os limites de colunas, linhas e camadas do formato legado', () => {
    const base = createAsset({
      kind: 'tilemap',
      name: 'mapa',
      tilesetId: 'pecas',
      cols: 2,
      rows: 2,
    })
    if (base.kind !== 'tilemap') throw new Error('fixture sem mapa')
    const tileLayer = base.layers[0]
    if (!tileLayer || tileLayer.kind === 'objects' || tileLayer.kind === 'group')
      throw new Error('fixture sem chão')
    for (const [cols, rows] of [
      [128, 1],
      [1, 128],
    ]) {
      const map = {
        ...base,
        cols: cols!,
        rows: rows!,
        layers: [{ ...tileLayer, cells: new Int16Array(cols! * rows!).fill(-1) }],
      }
      expect(() =>
        canonicalizeBlockContent({ kind: 'pinta', initialAsset: pintaAssetToWire(map) }),
      ).not.toThrow()
    }
    const invalid = [
      {
        ...base,
        cols: 129,
        rows: 1,
        layers: [{ ...tileLayer, cells: new Int16Array(129).fill(-1) }],
      },
      {
        ...base,
        cols: 1,
        rows: 129,
        layers: [{ ...tileLayer, cells: new Int16Array(129).fill(-1) }],
      },
      {
        ...base,
        layers: Array.from({ length: 9 }, (_, i) => ({ ...tileLayer, id: `layer-${i}` })),
      },
    ]
    for (const map of invalid) {
      expect(() =>
        canonicalizeBlockContent({ kind: 'pinta', initialAsset: pintaAssetToWire(map) }),
      ).toThrow('limites')
    }
  })

  test('🚨 dois tipos diferentes na MESMA cadeia → 409 nomeando a aula que já a usa', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    expect((await blocoPinta(app, aulas[0].id, { chain: 'heroi' })).status).toBe(200)

    const conflito = await blocoPinta(app, aulas[1].id, {
      chain: 'heroi',
      initialAsset: VECTOR_BACKGROUND_ASSET,
    })
    expect(conflito.status).toBe(409)
    const { error } = await readJson(conflito)
    expect(error.code).toBe('PINTA_CHAIN_TYPE_MISMATCH')
    // A mensagem precisa ser ACIONÁVEL: nomeia a aula culpada e o tipo dela.
    expect(error.message).toContain('Aula 1')
    expect(error.message).toContain('Personagem (pixel art)')
  })

  test('mesmo tipo na cadeia passa; cadeia com nome diferente também', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    await blocoPinta(app, aulas[0].id, { chain: 'heroi' })
    expect((await blocoPinta(app, aulas[1].id, { chain: 'heroi' })).status).toBe(200)
    expect(
      (
        await blocoPinta(app, aulas[1].id, {
          chain: 'cenario',
          initialAsset: VECTOR_BACKGROUND_ASSET,
        })
      ).status,
    ).toBe(200)
  })

  test('vaga de arte: a autoria guarda o nome e a imagem que o desenho substitui', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    const res = await blocoPinta(app, aulas[0].id, {
      artSlot: { name: 'minha-chave', replaces: 'chave-dourada' },
    })

    expect(res.status).toBe(200)
    const bloco = await readJson(res)
    expect(bloco.document.blocks.at(-1).content.artSlot).toEqual({
      name: 'minha-chave',
      replaces: 'chave-dourada',
    })
  })

  test('vaga de arte: nome fora da régua de imagem do Estúdio → 400', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    for (const artSlot of [{ name: 'Minha Chave' }, { name: 'minha-chave', replaces: 'Chave' }]) {
      const res = await blocoPinta(app, aulas[0].id, { artSlot })
      expect(res.status, JSON.stringify(artSlot)).toBe(400)
    }
  })

  test('vaga de arte: precisa do desenho enviado no bloco (sem galeria e sem exploração)', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    const experimento = await blocoPinta(app, aulas[0].id, {
      artSlot: { name: 'minha-chave' },
      purpose: 'experiment',
    })
    expect(experimento.status).toBe(400)
    expect((await readJson(experimento)).error.message).toContain('vaga de arte')
  })

  test('canonicaliza o nome da cadeia antes de validar e persistir', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)

    const res = await blocoPinta(app, aulas[0].id, { chain: '\t heroi\u00a0' })

    expect(res.status).toBe(200)
    const bloco = await readJson(res)
    expect(bloco.document.blocks.at(-1).content.chain).toBe('heroi')
  })

  test('reeditar o PRÓPRIO bloco não conflita consigo mesmo', async () => {
    // Sem a exclusão do próprio id, trocar o tipo de um bloco que já está na cadeia (sozinho)
    // seria impossível — ele brigaria com a versão anterior de si.
    const { app } = authoringApp()
    const { aulas } = await arvore(app)
    const bloco = await readJson(await blocoPinta(app, aulas[0].id, { chain: 'heroi' }))

    const res = await models.publish(
      app,
      aulas[0].id,
      {
        content: {
          kind: 'pinta',
          initialAsset: VECTOR_BACKGROUND_ASSET,
          chain: 'heroi',
        },
      },
      {},
      bloco.document.blocks.at(-1).id,
    )
    expect(res.status).toBe(200)
  })

  test('bloco de Estúdio com o mesmo nome de cadeia não conflita', async () => {
    const { app } = authoringApp()
    const { aulas } = await arvore(app)
    await publishBlock(app, aulas[0].id, {
      content: {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'p', files: { 'index.html': '' } },
        chain: 'heroi',
      },
    })

    expect((await blocoPinta(app, aulas[1].id, { chain: 'heroi' })).status).toBe(200)
  })
})

describe('bloco Pinta — projeção da aula', () => {
  test('o bloco chega ao aluno com a config e o `pintaState`', async () => {
    const { app, courses, slug, lessonId } = cenario()
    const blockId = seedPintaBlock(courses, lessonId, {
      allowTools: ['pencil', 'eraser'],
    })

    const antes = await readJson(await abrirAula(app, slug, lessonId))
    const bloco = antes.blocks.find((b: { id: string }) => b.id === blockId)
    // A config vai INTEIRA: é o que monta o editor da criança.
    expect(bloco.content.allowTools).toEqual(['pencil', 'eraser'])
    expect(bloco.content.initialAsset.kind).toBe('pixel-sprite')
    expect(bloco.pintaState).toMatchObject({ submitted: false })
    // ⚠️ O estado do Pinta NÃO vaza para o campo do Estúdio (o front escolhe pelo kind).
    expect(bloco.studioState).toBeUndefined()

    await enviar(app, lessonId, blockId, { asset: DESENHO_DA_CRIANCA })

    const depois = await readJson(await abrirAula(app, slug, lessonId))
    const atualizado = depois.blocks.find((b: { id: string }) => b.id === blockId)
    expect(atualizado.pintaState.submitted).toBe(true)
  })
})

describe('vaga de arte na aula da criança', () => {
  test('o Pinta leva a vaga que preenche e o Estúdio as vagas que importa, só os nomes', async () => {
    const { app, courses, slug, lessonId } = cenario()
    seedPintaBlock(courses, lessonId, {
      artSlot: { name: 'minha-chave', replaces: 'chave-dourada' },
    })
    seedStudioBlock(courses, lessonId, { artSlots: [{ name: 'minha-chave', mode: 'add' }] })

    const res = await abrirAula(app, slug, lessonId)
    expect(res.status).toBe(200)
    const aula = await readJson(res)
    const pinta = aula.blocks.find((b: { kind: string }) => b.kind === 'pinta')
    const studio = aula.blocks.find((b: { kind: string }) => b.kind === 'studio')
    expect(pinta.content.artSlot).toEqual({ name: 'minha-chave', replaces: 'chave-dourada' })
    expect(studio.content.artSlots).toEqual([{ name: 'minha-chave', mode: 'add' }])
  })
})
