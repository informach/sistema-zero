/**
 * O rascunho do Estúdio e do Pinta DENTRO da fase, guardado na conta (10/10/2026), e o critério
 * "envio em dia" que ele torna possível.
 *
 * A forma da aula é a da aula 2 do Cadê: a entrega numa parte de entrega, uma parte de
 * personalizar marcada com o critério e um fechamento depois.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  defaultLessonSection,
  type LessonSection,
  type SectionProgressView,
} from '@sistemazero/core/learning'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { RevokeEntitlementService } from '../../src/application/revoke-entitlement/revoke-entitlement.service'
import { buildApp, grantLifetime, lessonBlockRevisionForTest, seedSampleCourse } from '../helpers'
import { currentOwnedLessonCompatibilityHttp } from '../support/current-owned-lesson-compatibility-http'

const USER = '11111111-1111-4111-8111-111111111111'
const OUTRO = '22222222-2222-4222-8222-222222222222'
const REVISION = '12345678901234567890123456789012'
const impressao = (letra: string) => `v1:${letra.repeat(64)}`
/** Um projeto de verdade do Estúdio (tipo, modo e os três arquivos), como o navegador o envia. */
const projetoDoEstudio = (name: string) => ({
  ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
  formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
  mode: 'blocks',
  name,
  files: { 'index.html': '', 'style.css': '', 'script.js': '' },
})
const MODELO = sceneToJson(
  createLessonSceneDocument({
    start: { kind: 'template', templateId: 'nave' },
    modelName: 'minha-nave',
    id: 'modelo-da-aula',
  }),
)

function setup(
  opts: {
    audience?: 'adult' | 'kids'
    parents?: boolean
    personalizar?: LessonSection['completion']
    matricula?: { subscriptionId?: string; expiresAt?: Date }
    /** O espaço de trabalho da fase: o Estúdio (padrão) ou um bloco de Molda (29/11/2026). */
    ferramenta?: 'studio' | 'molda'
  } = {},
) {
  const molda = opts.ferramenta === 'molda'
  let agora = new Date('2026-10-10T12:00:00.000Z')
  const env = buildApp({ now: agora })
  const audience = opts.audience ?? 'adult'
  const course = seedSampleCourse(env.courses, 'curso-demo', 'published', audience)
  if (opts.parents) {
    const parentCourse = env.courses.courses.find((item) => item.id === course.courseId)
    if (!parentCourse) throw new Error('Curso parental da fixture ausente.')
    parentCourse.learner = 'parents'
  }
  const draftAudience = opts.parents ? 'adult' : audience
  const lessonId = course.lessonIds[0] as string
  grantLifetime(env.entitlements, { userId: USER, courseRef: course.slug, ...opts.matricula })
  // A fixture usa a conta como perfil Kids admitido (o acesso ao curso Kids confere o registro).
  if (audience === 'kids') env.kidsJourneySnapshots.owners.set(USER, USER)
  env.courses.blocks = env.courses.blocks.filter((b) => b.lessonId !== lessonId)
  const projeto = randomUUID()
  const fecho = randomUUID()
  const ids = { contar: randomUUID(), personalizar: randomUUID(), conclusao: randomUUID() }
  env.courses.blocks.push(
    molda
      ? {
          id: projeto,
          lessonId,
          kind: 'molda',
          sortOrder: 0,
          contentRevision: REVISION,
          content: {
            kind: 'molda',
            purpose: 'submission',
            start: { kind: 'template', templateId: 'nave' },
            modelName: 'minha-nave',
          } as never,
        }
      : {
          id: projeto,
          lessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: REVISION,
          content: {
            kind: 'studio',
            purpose: 'submission',
            initialProject: projetoDoEstudio('Jogo da aula') as never,
          },
        },
    {
      id: fecho,
      lessonId,
      kind: 'interactive',
      sortOrder: 1,
      contentRevision: REVISION,
      content: {
        kind: 'interactive',
        title: 'Confira',
        instructions: 'Leia.',
        required: false,
        hints: [],
        activity: { type: 'html', html: '<p>Fim.</p>' },
        checkpoint: {
          prompt: 'Pronto?',
          choices: [
            { id: 'sim', label: 'Sim' },
            { id: 'nao', label: 'Não' },
          ],
          correctChoiceId: 'sim',
          explanation: 'Isso.',
        },
      },
    },
  )
  const sections: LessonSection[] = [
    {
      ...defaultLessonSection(ids.contar, 'Cada personagem vale um achado', [projeto]),
      intent: 'delivery',
      workspaceBlockId: projeto,
      completion: { version: 1, blockIds: [projeto] },
    },
    {
      ...defaultLessonSection(ids.personalizar, 'Deixe o jogo com a sua cara', []),
      intent: 'closing',
      workspaceBlockId: projeto,
      completion: opts.personalizar ?? { version: 1, blockIds: [], submissionUpToDate: true },
    },
    {
      ...defaultLessonSection(ids.conclusao, 'Publique seu jogo', [fecho]),
      intent: 'closing',
      workspaceBlockId: projeto,
      completion: { version: 1, blockIds: [fecho] },
    },
  ]
  env.learningRepository.structures.set(lessonId, { revision: randomUUID(), sections })
  const request = async (
    path: string,
    method = 'GET',
    body?: unknown,
    user = USER,
    headers: Record<string, string> = {},
  ) => {
    if (draftAudience === 'adult') {
      const current = await currentOwnedLessonCompatibilityHttp(
        env,
        path,
        method,
        body,
        user,
        headers,
      )
      if (current) return current
    }
    return env.app.handle(
      new Request(
        `http://localhost/members${path}${path.startsWith('/creations/') && draftAudience === 'adult' && !path.includes('audience=') ? `${path.includes('?') ? '&' : '?'}audience=adult` : ''}`,
        {
          method,
          headers: {
            'content-type': 'application/json',
            'x-auth-user-id': user,
            ...(draftAudience === 'kids' && path.startsWith('/creations/')
              ? { 'x-auth-account-id': user }
              : {}),
            ...headers,
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        },
      ),
    )
  }
  const avancar = (minutos: number) => {
    agora = new Date(agora.getTime() + minutos * 60_000)
    env.clockRef.now = agora
  }
  /** A entrega como o bloco a faz hoje: nonce da operação + a revisão publicada do bloco. */
  const enviar = async (fingerprint?: string) => {
    const comando = {
      operationId: randomUUID(),
      revision: await lessonBlockRevisionForTest(env.app, projeto),
      ...(fingerprint ? { fingerprint } : {}),
    }
    return molda
      ? request(`/lessons/${lessonId}/blocks/${projeto}/molda-submission`, 'POST', {
          ...comando,
          scene: MODELO,
        })
      : request(`/lessons/${lessonId}/blocks/${projeto}/studio-submission`, 'POST', {
          ...comando,
          project: projetoDoEstudio('Meu jogo'),
        })
  }
  const tool = molda ? 'lesson-molda' : 'lesson-studio'
  const formatVersion = molda ? 2 : STUDIO_PROJECT_FORMAT_VERSION
  /** Reserva + confirma o rascunho do bloco (o PUT no R2 é do BFF; aqui não importa). */
  const guardarRascunho = async (fingerprint: string | undefined, user = USER) => {
    const reserva = await request(
      `/creations/${tool}/${projeto}/upload`,
      'POST',
      {
        formatVersion,
        name: 'Meu jogo',
        kind: molda ? 'model' : 'classic',
        itemUpdatedAt: agora.toISOString(),
        bytes: 100,
        ...(fingerprint ? { fingerprint } : {}),
      },
      user,
    )
    if (reserva.status !== 200) return reserva
    const { revision } = (await reserva.json()) as { revision: number }
    return request(
      `/creations/${tool}/${projeto}/commit`,
      'POST',
      { revision, verifiedPartHashes: [], verifiedFormatVersion: formatVersion },
      user,
    )
  }
  const progresso = async () =>
    (
      (await (await request(`/courses/${course.slug}/lessons/${lessonId}`)).json()) as {
        sectionProgress: SectionProgressView
      }
    ).sectionProgress
  const parte = async (id: keyof typeof ids) =>
    (await progresso()).sections.find((s) => s.id === ids[id])
  const navegar = (id: keyof typeof ids) =>
    request(`/lessons/${lessonId}/navigation`, 'PUT', { sectionId: ids[id] })
  return {
    ...env,
    course,
    lessonId,
    projeto,
    request,
    avancar,
    enviar,
    guardarRascunho,
    progresso,
    parte,
    navegar,
  }
}

describe('o rascunho da fase guardado na conta', () => {
  test.each([
    'studio',
    'molda',
  ] as const)('curso parental Kids guarda e retoma %s no namespace adulto', async (ferramenta) => {
    const ctx = setup({ audience: 'kids', parents: true, ferramenta })
    const fingerprint = impressao('a')
    expect((await ctx.guardarRascunho(fingerprint)).status).toBe(200)
    const tool = ferramenta === 'molda' ? 'lesson-molda' : 'lesson-studio'
    const read = await ctx.request(`/creations/${tool}/${ctx.projeto}/download`)
    expect(read.status).toBe(200)
    expect(await read.json()).toMatchObject({ summary: { contentFingerprint: fingerprint } })
    expect(await ctx.creations.get(USER, tool, ctx.projeto)).toBeNull()
    expect(
      [...ctx.creations.rows.values()].find(
        (row) => row.audience === 'adult' && row.itemId === ctx.projeto,
      )?.accountId,
    ).toBe(USER)
    expect((await ctx.guardarRascunho(impressao('b'), OUTRO)).status).toBe(403)
  })

  test('curso parental recusa gravador Kids e perfil infantil inclusive com UUID igual ao adulto', async () => {
    const ctx = setup({ audience: 'kids', parents: true })
    const body = {
      name: 'QA',
      kind: 'classic',
      bytes: 100,
      formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      itemUpdatedAt: '2026-10-10T12:00:00Z',
    }
    expect(
      (
        await ctx.request(
          `/creations/lesson-studio/${ctx.projeto}/upload?audience=kids`,
          'POST',
          body,
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await ctx.request(
          `/creations/lesson-studio/${ctx.projeto}/upload?audience=kids`,
          'POST',
          body,
          USER,
          { 'x-auth-account-id': USER, 'x-auth-kids-context': 'student' },
        )
      ).status,
    ).toBe(404)
    for (const childId of [USER, OUTRO]) {
      const result = await ctx.request(
        `/creations/lesson-studio/${ctx.projeto}/upload`,
        'POST',
        body,
        childId,
        {
          'x-auth-account-id': USER,
          'x-auth-kids-context': 'student',
        },
      )
      expect(result.status).toBe(403)
    }
    expect(ctx.creations.rows.size).toBe(0)
    const other = seedSampleCourse(ctx.courses, 'outro-curso-sem-matricula', 'published', 'adult')
    const blockId = randomUUID()
    ctx.courses.blocks.push({
      id: blockId,
      lessonId: other.lessonIds[0],
      kind: 'studio',
      sortOrder: 0,
      content: { kind: 'studio', initialProject: projetoDoEstudio('Outro curso') },
    })
    expect(
      (await ctx.request(`/creations/lesson-studio/${blockId}/upload`, 'POST', body)).status,
    ).toBe(403)
    expect(ctx.creations.rows.size).toBe(0)
  })

  test.each([
    'studio',
    'molda',
  ] as const)('curso parental confere envio em dia de %s pelo dono adulto', async (ferramenta) => {
    const ctx = setup({ audience: 'kids', parents: true, ferramenta })
    expect((await ctx.enviar(impressao('a'))).status).toBe(200)
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(impressao('b'))).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.pendingItems[0]?.kind).toBe('submission-outdated')
    expect((await ctx.navegar('conclusao')).status).toBe(423)
    ctx.avancar(1)
    expect((await ctx.enviar(impressao('b'))).status).toBe(200)
    expect((await ctx.navegar('conclusao')).status).toBe(200)
  })

  test('rascunho Pinta capacidade 4 recusa gravador 3 antes e depois do commit', async () => {
    const ctx = setup()
    ctx.courses.blocks = ctx.courses.blocks.map((block) =>
      block.id === ctx.projeto
        ? {
            ...block,
            kind: 'pinta' as const,
            content: {
              kind: 'pinta' as const,
              initialAsset: {
                id: 'mapa',
                kind: 'tilemap',
                name: 'mapa',
                createdAt: 1,
                updatedAt: 1,
                schema: 5,
                tilesetId: 'pecas',
                cols: 1,
                rows: 1,
                layers: [{ id: 'chao', name: 'Chão', visible: true, cells: [-1], offsetX: 0.25 }],
              },
            },
          }
        : block,
    )
    const path = `/creations/lesson-pinta/${ctx.projeto}`
    const body = {
      name: 'mapa',
      kind: 'tilemap',
      bytes: 100,
      itemUpdatedAt: '2026-10-10T12:00:00Z',
      baseRevision: 0,
    }
    const response = await ctx.request(`${path}/upload`, 'POST', { ...body, formatVersion: 4 })
    expect(response.status).toBe(200)
    const { revision } = (await response.json()) as { revision: number }
    for (const confirmed of [false, true]) {
      if (confirmed)
        expect((await ctx.request(`${path}/commit`, 'POST', { revision })).status).toBe(200)
      const refused = await ctx.request(`${path}/upload`, 'POST', {
        ...body,
        formatVersion: 3,
        baseRevision: confirmed ? revision : 0,
      })
      expect(refused.status).toBe(409)
      expect(await refused.json()).toMatchObject({
        error: { code: 'CREATION_CLIENT_OUTDATED' },
        details: { requiredVersion: 4 },
      })
    }
  })
  test('rascunho do Molda do Construtor, do Inventor e do Arquiteto (3, 4 e 5) guarda e volta com a versão', async () => {
    // 17/12/2026: a página da aula passou a declarar a versão do documento (com o piso do passo
    // publicado). O members guarda qualquer geração; quem recusa o 6 é a página que lê.
    const ctx = setup({ ferramenta: 'molda' })
    const path = `/creations/lesson-molda/${ctx.projeto}`
    let base = 0
    for (const formatVersion of [3, 4, 5]) {
      const reserva = await ctx.request(`${path}/upload`, 'POST', {
        formatVersion,
        name: 'nave',
        kind: 'model',
        bytes: 100,
        itemUpdatedAt: '2026-10-10T12:00:00Z',
        baseRevision: base,
        fingerprint: impressao(String(formatVersion)),
      })
      expect(reserva.status).toBe(200)
      const { revision } = (await reserva.json()) as { revision: number }
      const commit = await ctx.request(`${path}/commit`, 'POST', {
        revision,
        verifiedPartHashes: [],
        verifiedFormatVersion: formatVersion,
      })
      expect(commit.status).toBe(200)
      base = revision
      const lida = await ctx.request(`${path}/download`)
      expect(lida.status).toBe(200)
      expect(await lida.json()).toMatchObject({ summary: { formatVersion, revision } })
    }
    // Declarar menos do que o item tem é recusado: por isso a página nunca desce do passo.
    const abaixo = await ctx.request(`${path}/upload`, 'POST', {
      formatVersion: 2,
      name: 'nave',
      kind: 'model',
      bytes: 100,
      itemUpdatedAt: '2026-10-10T12:00:00Z',
      baseRevision: base,
    })
    expect(abaixo.status).toBe(409)
    expect(await abaixo.json()).toMatchObject({
      error: { code: 'CREATION_CLIENT_OUTDATED' },
      details: { requiredVersion: 5 },
    })
  })
  test('id de bloco inválido é 400 sem consultar o repositório', async () => {
    const ctx = setup()
    ctx.courses.findBlockLessonId = async () => {
      throw new Error('invalid ID reached database')
    }
    for (const tool of ['lesson-studio', 'lesson-pinta']) {
      const response = await ctx.request(`/creations/${tool}/not-a-uuid/upload`, 'POST', {
        formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
        name: 'x',
        kind: 'classic',
        bytes: 100,
        itemUpdatedAt: '2026-10-10T12:00:00Z',
      })
      expect(response.status).toBe(400)
    }
  })
  test.each([
    'kids',
    'adult',
  ] as const)('reserva pela FASE de %s, sem licença livre, e conserva a impressão', async (audience) => {
    const ctx = setup({ audience })
    const commit = await ctx.guardarRascunho(impressao('a'))
    expect(commit.status).toBe(200)
    const baixar = await ctx.request(`/creations/lesson-studio/${ctx.projeto}/download`)
    expect(baixar.status).toBe(200)
    const ticket = (await baixar.json()) as { summary: { contentFingerprint?: string } }
    expect(ticket.summary.contentFingerprint).toBe(impressao('a'))
  })
  test.each([
    'kids',
    'adult',
  ] as const)('rascunho de %s recusa o contexto da outra plataforma', async (audience) => {
    const ctx = setup({ audience })
    const other = audience === 'adult' ? 'kids' : 'adult'
    const response = await ctx.request(
      `/creations/lesson-studio/${ctx.projeto}/upload?audience=${other}`,
      'POST',
      {
        name: 'Projeto',
        kind: 'classic',
        bytes: 100,
        formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
        itemUpdatedAt: '2026-10-10T12:00:00Z',
      },
    )
    // Neither an adult choosing Kids nor a child choosing adult may select the removed writer.
    expect(response.status).toBe(403)
  })

  test('quem não tem o curso, ou o tipo errado de rascunho, não guarda', async () => {
    const ctx = setup()
    expect((await ctx.guardarRascunho(impressao('a'), OUTRO)).status).toBe(403)
    const pinta = await ctx.request(`/creations/lesson-pinta/${ctx.projeto}/upload`, 'POST', {
      name: 'x',
      kind: 'pixel-sprite',
      itemUpdatedAt: '2026-10-10T12:00:00.000Z',
      bytes: 10,
    })
    expect(pinta.status).toBe(404)
    const inexistente = await ctx.request(
      `/creations/lesson-studio/${randomUUID()}/upload`,
      'POST',
      {
        formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
        name: 'x',
        kind: 'classic',
        itemUpdatedAt: '2026-10-10T12:00:00.000Z',
        bytes: 10,
      },
    )
    expect(inexistente.status).toBe(404)
  })

  test('a matrícula revogada para de guardar na hora, sem esperar o minuto do cache', async () => {
    const ctx = setup({ matricula: { subscriptionId: 'assinatura-1' } })
    expect((await ctx.guardarRascunho(impressao('a'))).status).toBe(200)
    await new RevokeEntitlementService({
      entitlements: ctx.entitlements,
      clock: () => ctx.clockRef.now,
    }).cancel('assinatura-1')
    expect((await ctx.guardarRascunho(impressao('b'))).status).toBe(403)
  })

  test('a matrícula que vence dentro do minuto do cache não ganha o minuto inteiro', async () => {
    const vence = new Date('2026-10-10T12:00:30.000Z')
    const ctx = setup({ matricula: { expiresAt: vence } })
    expect((await ctx.guardarRascunho(impressao('a'))).status).toBe(200)
    ctx.clockRef.now = new Date(vence.getTime() + 1_000)
    expect((await ctx.guardarRascunho(impressao('b'))).status).toBe(403)
  })

  test('impressão fora do formato é recusada na borda', async () => {
    const ctx = setup()
    const reserva = await ctx.request(`/creations/lesson-studio/${ctx.projeto}/upload`, 'POST', {
      formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      name: 'x',
      kind: 'classic',
      itemUpdatedAt: '2026-10-10T12:00:00.000Z',
      bytes: 10,
      fingerprint: 'abc',
    })
    expect(reserva.status).toBe(400)
  })
})

describe('o critério "envio em dia"', () => {
  test('aceita v2 no envio e no commit, sem trancar uma entrega v1 pela migração', async () => {
    const ctx = setup()
    const first = `v2:${'a'.repeat(64)}`
    const next = `v2:${'b'.repeat(64)}`
    expect((await ctx.enviar(impressao('a'))).status).toBe(200)
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(first)).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.pendingItems).toEqual([])
    expect((await ctx.enviar(first)).status).toBe(200)
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(next)).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.pendingItems).toEqual([
      { kind: 'submission-outdated', text: 'Você mudou o projeto depois de enviar. Envie de novo' },
    ])
    const ticket = (await (
      await ctx.request(`/creations/lesson-studio/${ctx.projeto}/download`)
    ).json()) as { summary: { contentFingerprint: string } }
    expect(ticket.summary.contentFingerprint).toBe(next)
  })

  test('mudou depois de enviar: a parte pede "Envie de novo" e avançar é recusado', async () => {
    const ctx = setup()
    expect((await ctx.enviar(impressao('a'))).status).toBe(200)
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(impressao('b'))).status).toBe(200)
    const personalizar = await ctx.parte('personalizar')
    expect(personalizar?.status).toBe('available')
    expect(personalizar?.pendingItems).toEqual([
      { kind: 'submission-outdated', text: 'Você mudou o projeto depois de enviar. Envie de novo' },
    ])
    expect((await ctx.navegar('conclusao')).status).toBe(423)
    // Reenviou o projeto de agora: em dia.
    ctx.avancar(1)
    expect((await ctx.enviar(impressao('b'))).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
    expect((await ctx.navegar('conclusao')).status).toBe(200)
  })

  test('uma leitura passiva NÃO congela a parte; avançar congela', async () => {
    const ctx = setup()
    await ctx.enviar(impressao('a'))
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('a'))
    // Em dia: a tela mostra a parte concluída (o botão de seguir acende)…
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
    // …mas ela não foi gravada: uma alteração que chega depois volta a pedir o reenvio.
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('c'))
    expect((await ctx.parte('personalizar'))?.pendingItems[0]?.kind).toBe('submission-outdated')
    ctx.avancar(1)
    await ctx.enviar(impressao('c'))
    expect((await ctx.navegar('conclusao')).status).toBe(200)
    // Depois de avançar, a parte é marco: mexer de novo não a reabre.
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('d'))
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
  })

  test('abrir a fase NA parte marcada não a congela (só o que fica ANTES do destino)', async () => {
    const ctx = setup()
    await ctx.enviar(impressao('a'))
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('a'))
    expect((await ctx.navegar('personalizar')).status).toBe(200)
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('e'))
    expect((await ctx.parte('personalizar'))?.pendingItems[0]?.kind).toBe('submission-outdated')
  })

  test('sem impressão de um dos lados (cliente antigo), o critério deixa passar', async () => {
    const ctx = setup()
    await ctx.enviar()
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('b'))
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
    expect((await ctx.navegar('conclusao')).status).toBe(200)
  })

  test('um envio mais novo que o rascunho guardado está em dia', async () => {
    const ctx = setup()
    await ctx.guardarRascunho(impressao('b'))
    ctx.avancar(1)
    await ctx.enviar(impressao('a'))
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
  })

  test('a parte sem o critério segue como sempre', async () => {
    const ctx = setup({ personalizar: { version: 1, blockIds: [] } })
    await ctx.enviar(impressao('a'))
    ctx.avancar(1)
    await ctx.guardarRascunho(impressao('b'))
    // Sem critério nenhum é questão de autoria, não de reenvio.
    const personalizar = await ctx.parte('personalizar')
    expect(personalizar?.pendingItems.some((i) => i.kind === 'submission-outdated')).toBe(false)
  })
})

describe('o critério "envio em dia" com um bloco de Molda (29/11/2026)', () => {
  test('sem envio a parte pede o modelo 3D; o rascunho `lesson-molda` mais novo pede reenvio', async () => {
    const ctx = setup({ ferramenta: 'molda' })
    // Nada enviado: a parte da entrega pede o modelo, com a pendência do Molda; as seguintes travam.
    expect((await ctx.parte('contar'))?.pendingItems).toEqual([
      { kind: 'MOLDA_GATE_NOT_SUBMITTED', text: 'Envie seu modelo 3D para o professor' },
    ])
    // O caminho do pé: o envio aparece uma vez só, mesmo pedido pelo bloco e pelo "envio em dia".
    expect((await ctx.parte('contar'))?.steps).toMatchObject([
      { kind: 'MOLDA_GATE_NOT_SUBMITTED', done: false },
    ])
    expect((await ctx.parte('personalizar'))?.pendingItems[0]?.kind).toBe('locked')
    expect((await ctx.parte('personalizar'))?.steps).toBeUndefined()
    expect((await ctx.enviar(impressao('a'))).status).toBe(200)
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(impressao('a'))).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
    // Mudou o modelo depois de enviar (o rascunho do bloco subiu com outra impressão).
    ctx.avancar(1)
    expect((await ctx.guardarRascunho(impressao('b'))).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.pendingItems).toEqual([
      {
        kind: 'submission-outdated',
        text: 'Você mudou o modelo 3D depois de enviar. Envie de novo',
      },
    ])
    expect((await ctx.navegar('conclusao')).status).toBe(423)
    ctx.avancar(1)
    expect((await ctx.enviar(impressao('b'))).status).toBe(200)
    expect((await ctx.parte('personalizar'))?.status).toBe('completed')
    expect((await ctx.navegar('conclusao')).status).toBe(200)
  })
})
