import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { changeDraft, publishBlock, publishDraft } from '../draft-authoring-helpers'
import { buildApp } from '../helpers'

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()
const adminHeaders = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }

const get = (app: App, path: string, headers: Record<string, string> = {}) =>
  app.handle(new Request(`http://localhost${path}`, { headers }))
const send = (
  app: App,
  path: string,
  method: string,
  body?: unknown,
  headers: Record<string, string> = {},
) =>
  app.handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )

const COURSE = {
  slug: 'curso-novo',
  title: 'Curso Novo',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'draft',
}

async function createCourse(app: App, over: Record<string, unknown> = {}) {
  const res = await send(app, '/members/admin/courses', 'POST', { ...COURSE, ...over })
  return readJson(res)
}

/** Simula o editor: lê a versão atual e a ecoa no PATCH. */
async function patchCourse(app: App, id: string, body: Record<string, unknown>) {
  const current = await readJson(await get(app, `/members/admin/courses/${id}`))
  return send(app, `/members/admin/courses/${id}`, 'PATCH', { ...body, version: current.version })
}

describe('Members HTTP — autoria: cursos', () => {
  test('ciclo de vida: criar → listar → árvore → editar → excluir', async () => {
    const { app } = buildApp()
    const created = await createCourse(app)
    expect(created.id).toBeTruthy()
    expect(created.status).toBe('draft')

    const list = await readJson(await get(app, '/members/admin/courses'))
    expect(list.total).toBe(1)
    expect(list.items[0].slug).toBe('curso-novo')

    const tree = await readJson(await get(app, `/members/admin/courses/${created.id}`))
    expect(tree.modules).toEqual([])

    const patched = await patchCourse(app, created.id, {
      ...COURSE,
      title: 'Curso Editado',
    })
    expect(patched.status).toBe(200)
    expect((await readJson(patched)).title).toBe('Curso Editado')

    expect((await send(app, `/members/admin/courses/${created.id}`, 'DELETE')).status).toBe(200)
    expect((await get(app, `/members/admin/courses/${created.id}`)).status).toBe(404)
  })

  test('PATCH exige a versão lida e rejeita uma edição concorrente obsoleta', async () => {
    const { app } = buildApp()
    const created = await createCourse(app)

    const first = await send(app, `/members/admin/courses/${created.id}`, 'PATCH', {
      ...COURSE,
      title: 'Edição atual',
      version: created.version,
    })
    expect(first.status).toBe(200)

    const stale = await send(app, `/members/admin/courses/${created.id}`, 'PATCH', {
      ...COURSE,
      title: 'Edição obsoleta',
      version: created.version,
    })
    expect(stale.status).toBe(409)

    const course = await readJson(await get(app, `/members/admin/courses/${created.id}`))
    expect(course.title).toBe('Edição atual')
  })

  test('salesPageUrl: cria, devolve na view, troca e limpa (metadata.salesPageUrl)', async () => {
    const { app } = buildApp()
    const created = await createCourse(app, {
      salesPageUrl: 'https://funil.example.com/oferta',
    })
    expect(created.salesPageUrl).toBe('https://funil.example.com/oferta')

    // PATCH troca a URL (form manda o estado completo).
    const patched = await patchCourse(app, created.id, {
      ...COURSE,
      salesPageUrl: 'https://funil.example.com/black-friday',
    })
    expect((await readJson(patched)).salesPageUrl).toBe('https://funil.example.com/black-friday')

    // E o catálogo do ALUNO enxerga a URL (precisa publicar: curso sem aula não
    // publica — então valida via GET admin mesmo).
    const fetched = await readJson(await get(app, `/members/admin/courses/${created.id}`))
    expect(fetched.salesPageUrl).toBe('https://funil.example.com/black-friday')

    // PATCH com null limpa (metadata volta a null — chave removida).
    const cleared = await patchCourse(app, created.id, {
      ...COURSE,
      salesPageUrl: null,
    })
    expect((await readJson(cleared)).salesPageUrl).toBeNull()
  })

  test('audience: cria default adult; explícito kids; PATCH ausente PRESERVA; troca explícita', async () => {
    const { app } = buildApp()
    // Sem o campo → adult (default da plataforma principal).
    const created = await createCourse(app)
    expect(created.audience).toBe('adult')

    // Explícito kids no create.
    const kids = await createCourse(app, { slug: 'curso-kids', audience: 'kids' })
    expect(kids.audience).toBe('kids')

    // PATCH SEM o campo preserva (build antigo do admin não rebaixa kids → adult).
    const preserved = await patchCourse(app, kids.id, {
      ...COURSE,
      slug: 'curso-kids',
      title: 'Curso Kids Editado',
    })
    expect((await readJson(preserved)).audience).toBe('kids')

    // PATCH explícito troca.
    const switched = await patchCourse(app, kids.id, {
      ...COURSE,
      slug: 'curso-kids',
      audience: 'adult',
    })
    expect((await readJson(switched)).audience).toBe('adult')
  })

  test('audience inválida → 400; filtro ?audience= na listagem admin', async () => {
    const { app } = buildApp()
    const bad = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      audience: 'teen',
    })
    expect(bad.status).toBe(400)

    await createCourse(app)
    await createCourse(app, { slug: 'curso-kids', audience: 'kids' })
    const onlyKids = await readJson(await get(app, '/members/admin/courses?audience=kids'))
    expect(onlyKids.total).toBe(1)
    expect(onlyKids.items[0].slug).toBe('curso-kids')
  })

  test('lote FC1: a lista e o curso não têm mais posição, papel nem hasShowcaseBlock', async () => {
    const { app } = buildApp()
    const created = await createCourse(app, { slug: 'curso-kids', audience: 'kids' })
    for (const field of ['careerSlot', 'journeyRole', 'hasShowcaseBlock', 'creatorPlanning'])
      expect(field in created).toBe(false)
    const list = await readJson(await get(app, '/members/admin/courses?audience=kids'))
    for (const field of ['careerSlot', 'journeyRole', 'hasShowcaseBlock', 'creatorPlanning'])
      expect(field in list.items[0]).toBe(false)
  })

  test('lote FC1: o Admin anterior que ainda manda careerSlot/journeyRole não posiciona o curso', async () => {
    const { app, courses } = buildApp()
    const created = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      slug: 'base-kids',
      audience: 'kids',
      careerSlot: 1,
      journeyRole: 'positioned',
    })
    expect(created.status).toBe(201)
    const body = await readJson(created)
    expect('careerSlot' in body).toBe(false)
    const patched = await patchCourse(app, body.id, {
      ...COURSE,
      slug: 'base-kids',
      audience: 'kids',
      careerSlot: null,
      journeyRole: 'reward',
    })
    expect(patched.status).toBe(200)
    const stored = courses.courses.find((course) => course.id === body.id)
    expect(stored && 'careerSlot' in stored).toBe(false)
    expect(stored && 'journeyRole' in stored).toBe(false)
  })

  test('⭐ Primeiros Passos só existe no eixo 2D (criar e editar)', async () => {
    // O select do admin nunca oferece o par; isto barra o pedido feito à mão.
    const { app } = buildApp()
    const res = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      slug: 'entrada-3d',
      audience: 'kids',
      level: 'primeiros-passos',
      track: '3d',
    })
    expect(res.status).toBe(400)
    expect((await readJson(res)).error.message).toBe('Primeiros Passos existe somente no eixo 2D')
    const entrada = await createCourse(app, {
      slug: 'entrada-2d',
      audience: 'kids',
      level: 'primeiros-passos',
      track: '2d',
    })
    const moved = await patchCourse(app, entrada.id, {
      ...COURSE,
      slug: 'entrada-2d',
      audience: 'kids',
      level: 'primeiros-passos',
      track: '3d',
    })
    expect(moved.status).toBe(400)
  })
})

describe('Members HTTP — autoria: a trava do Mural saiu (lote FC1)', () => {
  /** Módulo + aula publicada + opcionalmente o bloco de Estúdio de vitrine. */
  async function addLesson(
    app: App,
    courseId: string,
    opts: { showcase: boolean },
  ): Promise<{ lessonId: string; blockId: string | null }> {
    const mod = await readJson(
      await send(app, `/members/admin/courses/${courseId}/modules`, 'POST', {
        title: 'Módulo 1',
        summary: null,
      }),
    )
    const lesson = await readJson(
      await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
        slug: `aula-${opts.showcase ? 'vitrine' : 'comum'}`,
        title: 'Aula',
        estimatedMinutes: null,
        isPublished: true,
      }),
    )
    let blockId: string | null = null
    if (opts.showcase) {
      const block = await readJson(
        await publishBlock(app, lesson.id, {
          content: {
            kind: 'studio',
            initialProject: { formatVersion: 2, name: 'Jogo', files: { 'index.html': '' } },
            showcase: { enabled: true, title: 'Meu jogo' },
          },
        }),
      )
      blockId = block.document.blocks.at(-1).id
    }
    expect((await publishDraft(app, lesson.id)).status).toBe(200)
    return { lessonId: lesson.id, blockId }
  }

  test('curso Kids publica sem aula de vitrine', async () => {
    const { app } = buildApp()
    const course = await createCourse(app, { slug: 'kids-sem-vitrine', audience: 'kids' })
    await addLesson(app, course.id, { showcase: false })
    const res = await patchCourse(app, course.id, {
      ...COURSE,
      slug: 'kids-sem-vitrine',
      audience: 'kids',
      status: 'published',
    })
    expect(res.status).toBe(200)
    expect((await readJson(res)).status).toBe('published')
  })

  test('a última vitrine de um curso Kids publicado pode sair', async () => {
    const { app } = buildApp()
    const course = await createCourse(app, { slug: 'kids-vitrine', audience: 'kids' })
    const { lessonId, blockId } = await addLesson(app, course.id, { showcase: true })
    expect(
      (
        await patchCourse(app, course.id, {
          ...COURSE,
          slug: 'kids-vitrine',
          audience: 'kids',
          status: 'published',
        })
      ).status,
    ).toBe(200)
    if (!blockId) throw new Error('Missing showcase')
    await changeDraft(app, lessonId, { type: 'remove-block', blockId })
    expect((await publishDraft(app, lessonId)).status).toBe(200)
  })
})

describe('Members HTTP — autoria: cursos (validações de borda)', () => {
  test('slug de curso duplicado → 409 DUPLICATE_SLUG', async () => {
    const { app } = buildApp()
    await createCourse(app)
    const dup = await send(app, '/members/admin/courses', 'POST', COURSE)
    expect(dup.status).toBe(409)
    expect((await readJson(dup)).error.code).toBe('DUPLICATE_SLUG')
  })

  test('slug inválido (maiúsculas/espaços) → 400', async () => {
    const { app } = buildApp()
    const bad = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      slug: 'Slug Inválido',
    })
    expect(bad.status).toBe(400)
  })
})

describe('Members HTTP — autoria: árvore de conteúdo', () => {
  async function seedTree(app: App) {
    const course = await createCourse(app)
    const mod = await readJson(
      await send(app, `/members/admin/courses/${course.id}/modules`, 'POST', {
        title: 'Módulo 1',
        summary: null,
      }),
    )
    const lesson = await readJson(
      await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
        slug: 'aula-1',
        title: 'Aula 1',
        estimatedMinutes: 5,
      }),
    )
    return { course, mod, lesson }
  }

  test('curso → módulo → aula → blocos; árvore e conteúdo refletem', async () => {
    const { app } = buildApp()
    const { course, lesson } = await seedTree(app)

    const b1 = await publishBlock(app, lesson.id, {
      content: { kind: 'rich_text', markdown: '# Olá' },
    })
    expect(b1.status).toBe(200)
    await publishBlock(app, lesson.id, {
      content: { kind: 'video', provider: 'youtube', src: 'https://y/1' },
    })

    const tree = await readJson(await get(app, `/members/admin/courses/${course.id}`))
    expect(tree.modules).toHaveLength(1)
    expect(tree.modules[0].lessons).toHaveLength(1)

    const content = await readJson(await get(app, `/members/admin/lessons/${lesson.id}/content`))
    expect(content.blocks.map((b: { kind: string }) => b.kind)).toEqual(['rich_text', 'video'])
  })

  test('slug de aula duplicado no mesmo curso → 409', async () => {
    const { app } = buildApp()
    const { mod } = await seedTree(app)
    const dup = await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
      slug: 'aula-1',
      title: 'Outra',
      estimatedMinutes: null,
    })
    expect(dup.status).toBe(409)
  })

  test('bloco de vídeo sem src → 400 (validação da união)', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)
    const bad = await publishBlock(app, lesson.id, {
      content: { kind: 'video', provider: 'youtube' },
    })
    expect(bad.status).toBe(400)
  })

  test('bloco Pro exige modelo conhecido e árvore de projeto', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)
    const project = {
      formatVersion: 2,
      name: 'Projeto Pro',
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      kind: 'pro',
      tree: { 'index.html': { kind: 'file', content: '<main>Oi</main>' } },
      proMeta: { templateId: 'modelo-inventado', devScript: 'dev' },
    }

    const invalid = await publishBlock(app, lesson.id, {
      content: { kind: 'studio', initialProject: project },
    })
    expect(invalid.status).toBe(400)
    expect((await readJson(invalid)).error.message).toContain('modelo Pro válido')

    const valid = await publishBlock(app, lesson.id, {
      content: {
        kind: 'studio',
        initialProject: {
          ...project,
          proMeta: { templateId: 'react-ts', devScript: 'dev' },
        },
      },
    })
    expect(valid.status).toBe(200)
  })

  test('autoria recusa projeto inicial de aba antiga sem publicar conteúdo', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)
    const result = await publishBlock(app, lesson.id, {
      content: {
        kind: 'studio',
        initialProject: { formatVersion: 1, name: 'Original', files: { 'index.html': '' } },
      },
    })
    expect(result.status).toBe(400)
    expect((await readJson(result)).error.message).toContain('Studio atualizado')
  })

  test('bloco embed v3 (só html) e bloco ebook → 201; embed sem html → 400', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)
    const ebookAttachmentId = randomUUID()
    expect(
      (
        await changeDraft(app, lesson.id, {
          type: 'attachments',
          attachments: [
            {
              id: ebookAttachmentId,
              label: 'Livro',
              url: 'r2priv:admin/attachments/livro.pdf',
              fileType: 'application/pdf',
              sizeBytes: null,
            },
          ],
        })
      ).status,
    ).toBe(200)

    const embed = await publishBlock(app, lesson.id, {
      content: { kind: 'embed', html: '<canvas id="demo"></canvas>' },
    })
    expect(embed.status).toBe(200)

    const ebook = await publishBlock(app, lesson.id, {
      content: { kind: 'ebook', attachmentId: ebookAttachmentId, title: 'Livro' },
    })
    expect(ebook.status).toBe(200)

    const noHtml = await publishBlock(app, lesson.id, {
      content: { kind: 'embed' },
    })
    expect(noHtml.status).toBe(400)
  })

  test('bloco "em breve": publica sozinho ou junto ao certificado em qualquer ordem', async () => {
    const { app } = buildApp()
    const { mod, lesson } = await seedTree(app)

    const semRecado = await publishBlock(app, lesson.id, {
      content: { kind: 'coming_soon' },
    })
    expect(semRecado.status).toBe(200)

    const comRecado = await publishBlock(app, lesson.id, {
      content: { kind: 'coming_soon', message: 'Essa aula chega semana que vem!' },
    })
    expect(comRecado.status).toBe(200)

    // A primeira emissão é bloqueada no servidor enquanto a aula estiver em breve.
    const outraAula = await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
      slug: 'aula-diploma',
      title: 'Diploma',
      isPublished: true,
    }).then(readJson)

    const certificado = await publishBlock(app, outraAula.id, {
      content: { kind: 'certificate' },
    })
    expect(certificado.status).toBe(200)

    const preparandoCertificado = await publishBlock(app, outraAula.id, {
      content: { kind: 'coming_soon' },
    })
    expect(preparandoCertificado.status).toBe(200)

    // O bloqueio temporário não permite criar dois certificados no mesmo curso.
    const duplicado = await publishBlock(app, lesson.id, {
      content: { kind: 'certificate' },
    })
    expect(duplicado.status).toBe(400)

    // Sentido inverso, em outro curso: preparar a aula antes de incluir o certificado.
    const inverse = buildApp().app
    const { lesson: futura } = await seedTree(inverse)
    expect(
      (await publishBlock(inverse, futura.id, { content: { kind: 'coming_soon' } })).status,
    ).toBe(200)
    expect(
      (await publishBlock(inverse, futura.id, { content: { kind: 'certificate' } })).status,
    ).toBe(200)
  })

  test('embed sandbox: tokens seguros → 201; allow-same-origin (escapa do iframe) → 400', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)

    const safe = await publishBlock(app, lesson.id, {
      content: { kind: 'embed', html: '<canvas></canvas>', sandbox: 'allow-scripts allow-forms' },
    })
    expect(safe.status).toBe(200)

    // `allow-same-origin` num srcDoc roda o HTML na ORIGIN do community → XSS.
    const sameOrigin = await publishBlock(app, lesson.id, {
      content: {
        kind: 'embed',
        html: '<canvas></canvas>',
        sandbox: 'allow-scripts allow-same-origin',
      },
    })
    expect(sameOrigin.status).toBe(400)

    const topNav = await publishBlock(app, lesson.id, {
      content: { kind: 'embed', html: '<canvas></canvas>', sandbox: 'allow-top-navigation' },
    })
    expect(topNav.status).toBe(400)
  })

  test('quiz incoerente → 400 (correta inexistente, <2 alternativas, sem correta); válido → 201', async () => {
    const { app } = buildApp()
    const { lesson } = await seedTree(app)
    const choices = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ]

    // Gabarito apontando para alternativa que não existe → questão impossível.
    const orphan = await publishBlock(app, lesson.id, {
      content: {
        kind: 'quiz',
        questions: [{ id: 'q1', prompt: 'P?', choices, correctChoiceIds: ['z'] }],
      },
    })
    expect(orphan.status).toBe(400)

    const oneChoice = await publishBlock(app, lesson.id, {
      content: {
        kind: 'quiz',
        questions: [
          { id: 'q1', prompt: 'P?', choices: [{ id: 'a', label: 'A' }], correctChoiceIds: ['a'] },
        ],
      },
    })
    expect(oneChoice.status).toBe(400)

    const noCorrect = await publishBlock(app, lesson.id, {
      content: {
        kind: 'quiz',
        questions: [{ id: 'q1', prompt: 'P?', choices, correctChoiceIds: [] }],
      },
    })
    expect(noCorrect.status).toBe(400)

    const ok = await publishBlock(app, lesson.id, {
      content: {
        kind: 'quiz',
        questions: [{ id: 'q1', prompt: 'P?', choices, correctChoiceIds: ['b'] }],
      },
    })
    expect(ok.status).toBe(200)

    // Quiz sem questões segue permitido (rascunho em construção no builder).
    const empty = await publishBlock(app, lesson.id, {
      content: { kind: 'quiz', questions: [] },
    })
    expect(empty.status).toBe(200)

    // ...MAS quiz COM nota de corte e sem questões → 400 (gate impossível de
    // satisfazer travaria a conclusão da aula para sempre).
    const gatedEmpty = await publishBlock(app, lesson.id, {
      content: { kind: 'quiz', passingScore: 50, questions: [] },
    })
    expect(gatedEmpty.status).toBe(400)
  })

  test('excluir módulo remove as aulas em cascata', async () => {
    const { app } = buildApp()
    const { course, mod, lesson } = await seedTree(app)
    expect((await send(app, `/members/admin/modules/${mod.id}`, 'DELETE')).status).toBe(200)

    const tree = await readJson(await get(app, `/members/admin/courses/${course.id}`))
    expect(tree.modules).toHaveLength(0)
    expect((await get(app, `/members/admin/lessons/${lesson.id}/content`)).status).toBe(404)
  })
})

describe('Members HTTP — autoria: publicação por aula', () => {
  async function seedDraftTree(app: App) {
    const course = await createCourse(app)
    const mod = await readJson(
      await send(app, `/members/admin/courses/${course.id}/modules`, 'POST', {
        title: 'Módulo 1',
        summary: null,
      }),
    )
    const lesson = await readJson(
      await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
        slug: 'aula-1',
        title: 'Aula 1',
        estimatedMinutes: 5,
      }),
    )
    return { course, mod, lesson }
  }

  test('aula nova nasce rascunho; publicação explícita torna a aula disponível', async () => {
    const { app } = buildApp()
    const { lesson } = await seedDraftTree(app)
    expect(lesson.isPublished).toBe(false)

    const patched = await readJson(await publishDraft(app, lesson.id, true))
    expect(patched.isPublished).toBe(true)
  })

  test('criar curso já published → 409 NO_PUBLISHED_LESSON (nasce sem aulas)', async () => {
    const { app } = buildApp()
    const res = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      status: 'published',
    })
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('NO_PUBLISHED_LESSON')
  })

  test('publicar curso sem aula publicada → 409; com ≥1 publicada → 200', async () => {
    const { app } = buildApp()
    const { course, lesson } = await seedDraftTree(app)

    const blocked = await patchCourse(app, course.id, {
      ...COURSE,
      status: 'published',
    })
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('NO_PUBLISHED_LESSON')

    await publishDraft(app, lesson.id, true)
    const ok = await patchCourse(app, course.id, {
      ...COURSE,
      status: 'published',
    })
    expect(ok.status).toBe(200)
    expect((await readJson(ok)).status).toBe('published')
  })

  test('árvore do admin mostra aulas rascunho (visão de autoria)', async () => {
    const { app } = buildApp()
    const { course, lesson } = await seedDraftTree(app)
    const tree = await readJson(await get(app, `/members/admin/courses/${course.id}`))
    expect(tree.modules[0].lessons).toHaveLength(1)
    expect(tree.modules[0].lessons[0].id).toBe(lesson.id)
    expect(tree.modules[0].lessons[0].isPublished).toBe(false)
  })

  /** Curso PUBLICADO com 1 aula publicada (o cenário dos guards "por baixo"). */
  async function seedPublishedTree(app: App) {
    const { course, mod, lesson } = await seedDraftTree(app)
    await publishDraft(app, lesson.id, true)
    await patchCourse(app, course.id, {
      ...COURSE,
      status: 'published',
    })
    return { course, mod, lesson }
  }

  test('despublicar a ÚLTIMA aula publicada de curso published → 409 (invariante por baixo)', async () => {
    const { app } = buildApp()
    const { lesson } = await seedPublishedTree(app)

    const blocked = await publishDraft(app, lesson.id, false)
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('NO_PUBLISHED_LESSON')
  })

  test('excluir a ÚLTIMA aula publicada → 409; com outra publicada → 200', async () => {
    const { app } = buildApp()
    const { mod, lesson } = await seedPublishedTree(app)

    const blocked = await send(app, `/members/admin/lessons/${lesson.id}`, 'DELETE')
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('NO_PUBLISHED_LESSON')

    // Com uma 2ª aula publicada, a exclusão passa (sobra ≥1).
    const second = await send(app, `/members/admin/modules/${mod.id}/lessons`, 'POST', {
      slug: 'aula-2',
      title: 'Aula 2',
      estimatedMinutes: null,
      isPublished: true,
    }).then(readJson)
    expect((await publishDraft(app, second.id)).status).toBe(200)
    expect((await send(app, `/members/admin/lessons/${lesson.id}`, 'DELETE')).status).toBe(200)
  })

  test('excluir o módulo com as ÚLTIMAS aulas publicadas → 409; curso draft → 200', async () => {
    const { app } = buildApp()
    const { course, mod } = await seedPublishedTree(app)

    const blocked = await send(app, `/members/admin/modules/${mod.id}`, 'DELETE')
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('NO_PUBLISHED_LESSON')

    // Curso despublicado → módulo pode sair livremente.
    await patchCourse(app, course.id, { ...COURSE, status: 'draft' })
    expect((await send(app, `/members/admin/modules/${mod.id}`, 'DELETE')).status).toBe(200)
  })

  test('despublicar aula de curso DRAFT segue livre (guard só vale para published)', async () => {
    const { app } = buildApp()
    const { lesson } = await seedDraftTree(app)
    await publishDraft(app, lesson.id, true)
    const ok = await publishDraft(app, lesson.id, false)
    expect(ok.status).toBe(200)
    expect((await readJson(ok)).isPublished).toBe(false)
  })
})

describe('Members HTTP — autoria: reordenação', () => {
  test('reordenar módulos troca a ordem; ids errados → 400', async () => {
    const { app } = buildApp()
    const course = await createCourse(app)
    const m1 = await readJson(
      await send(app, `/members/admin/courses/${course.id}/modules`, 'POST', {
        title: 'A',
        summary: null,
      }),
    )
    const m2 = await readJson(
      await send(app, `/members/admin/courses/${course.id}/modules`, 'POST', {
        title: 'B',
        summary: null,
      }),
    )

    const ok = await send(app, `/members/admin/courses/${course.id}/modules/reorder`, 'POST', {
      orderedIds: [m2.id, m1.id],
    })
    expect(ok.status).toBe(200)
    const tree = await readJson(await get(app, `/members/admin/courses/${course.id}`))
    expect(tree.modules.map((m: { title: string }) => m.title)).toEqual(['B', 'A'])

    const bad = await send(app, `/members/admin/courses/${course.id}/modules/reorder`, 'POST', {
      orderedIds: [m1.id],
    })
    expect(bad.status).toBe(400)

    // Id repetido (mesmo tamanho, ambos ∈ atuais) corromperia o sortOrder → 400.
    const dup = await send(app, `/members/admin/courses/${course.id}/modules/reorder`, 'POST', {
      orderedIds: [m1.id, m1.id],
    })
    expect(dup.status).toBe(400)
    // A ordem anterior (B, A) permanece intacta.
    const tree2 = await readJson(await get(app, `/members/admin/courses/${course.id}`))
    expect(tree2.modules.map((m: { title: string }) => m.title)).toEqual(['B', 'A'])
  })
})

describe('Members HTTP — autoria: not found + RBAC', () => {
  test('editar/excluir inexistente → 404', async () => {
    const { app } = buildApp()
    const rid = '00000000-0000-0000-0000-000000000000'
    expect(
      (await send(app, `/members/admin/courses/${rid}`, 'PATCH', { ...COURSE, version: 0 })).status,
    ).toBe(404)
    expect(
      (await send(app, `/members/admin/modules/${rid}`, 'PATCH', { title: 'x', summary: null }))
        .status,
    ).toBe(404)
    expect((await send(app, `/members/admin/blocks/${rid}`, 'DELETE')).status).toBe(404)
  })

  test('com requireAdmin: sem role → 401; customer → 403; admin → 201', async () => {
    const { app } = buildApp({ requireAdmin: true })
    expect((await send(app, '/members/admin/courses', 'POST', COURSE)).status).toBe(401)
    expect(
      (
        await send(app, '/members/admin/courses', 'POST', COURSE, {
          'x-auth-user-role': 'customer',
        })
      ).status,
    ).toBe(403)
    expect((await send(app, '/members/admin/courses', 'POST', COURSE, adminHeaders)).status).toBe(
      201,
    )
  })
})
