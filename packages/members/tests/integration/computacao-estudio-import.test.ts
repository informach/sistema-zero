import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { isLearningManifest } from '@sistemazero/core/learning'
import { loadStudioAuthoringPolicy } from '../../src/infrastructure/config/studio-authoring-policy'
import { changeDraft, draftRequest, readDraft } from '../draft-authoring-helpers'
import { buildApp, seedSampleCourse } from '../helpers'

for (const [faixa, numero] of [
  ['arquiteto', 4],
  ['visionario', 1],
  ['realizador', 3],
] as const) {
  test(`Computação · ${faixa} · aula ${numero} preserva a prática opcional ao publicar pelo Admin`, async () => {
    const document: unknown = await Bun.file(
      `${import.meta.dir}/../../../../docs/aulas-interativas/${faixa}/computacao/nativo/aula-${numero}.manifesto.json`,
    ).json()
    if (!isLearningManifest(document)) throw Error('Manifesto inválido')
    const studioAuthoringPolicy = await loadStudioAuthoringPolicy({
      STUDIO_AUTHORING_POLICY_SHA256:
        '022e5b54bce19be4a83b90fad0049b8d951e0d88d9e9cdb2eb6a896bf17544d8',
    })
    if (!studioAuthoringPolicy) throw Error('Catálogo ausente')
    const { app, courses, learningRepository } = buildApp({
      requireAdmin: true,
      studioAuthoringPolicy,
    })
    const course = seedSampleCourse(courses, document.courseSlug, 'published', 'kids')
    const lessonId = course.lessonIds[1]
    const lesson = courses.lessons.find((item) => item.id === lessonId)
    if (!lesson || !lessonId) throw Error('Aula ausente')
    lesson.slug = document.lessonSlug
    const request = (action: string, body: unknown) =>
      app.handle(
        new Request(`http://localhost/members/admin/lessons/${lessonId}/${action}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
            'x-auth-user-role': 'admin',
            'x-auth-user-status': 'active',
          },
          body: JSON.stringify(body),
        }),
      )
    async function importar() {
      const preview = await request('import-preview', { document, mode: 'preserve' })
      const result = (await preview.json()) as { fingerprint: string }
      expect(preview.status, JSON.stringify(result)).toBe(200)
      const applied = await request('import-learning', {
        document,
        mode: 'preserve',
        expectedFingerprint: result.fingerprint,
        operationId: randomUUID(),
      })
      expect(applied.status, await applied.text()).toBe(200)
    }
    await importar()
    const antes = await readDraft(app, lessonId)
    const conferir = async (acao: string, readyVideoIds: string[]) =>
      draftRequest(app, lessonId, acao, 'POST', {
        expectedRevision: (await readDraft(app, lessonId)).revision,
        operationId: randomUUID(),
        readyVideoIds,
      })
    const avisos = await conferir('/validate', [])
    const pendentes = (await avisos.json()) as { blockId: string; message: string }[]
    expect(avisos.status).toBe(200)
    const ids = antes.document.plannedVideos.map((v) => v.blockId)
    expect(ids).toHaveLength(2)
    expect(pendentes.every((i) => ids.includes(i.blockId))).toBe(true)
    expect(
      pendentes
        .filter((i) => /vídeo pendente/i.test(i.message))
        .map((i) => i.blockId)
        .sort(),
    ).toEqual([...ids].sort())
    const semVideos = await conferir('/publish', [])
    expect(semVideos.status).toBe(400)
    const videos = ['100000001', '100000002']
    // A entrega do Admin atualiza o bloco e o vínculo de cada vídeo. Aqui a mídia
    // é simulada na memória, sem chamadas ao Vimeo ou a uma conta de aluno.
    for (const [i, id] of ids.entries()) {
      const bloco = await changeDraft(app, lessonId, {
        type: 'block',
        block: {
          id,
          content: { kind: 'video', provider: 'vimeo', src: `https://vimeo.com/${videos[i]}` },
        },
      })
      expect(bloco.status, await bloco.text()).toBe(200)
    }
    const vinculados = await changeDraft(app, lessonId, {
      type: 'planned-videos',
      plannedVideos: antes.document.plannedVideos.map((v, i) => ({
        ...v,
        videoId: videos[i] ?? null,
      })),
    })
    expect(vinculados.status, await vinculados.text()).toBe(200)
    await importar()
    const draft = await readDraft(app, lessonId)
    expect(draft.document.plannedVideos.map((v) => v.videoId)).toEqual(videos)
    expect(draft.document.blocks.map((b) => b.id)).toEqual(antes.document.blocks.map((b) => b.id))
    const valido = await conferir('/validate', videos)
    expect(await valido.json()).toEqual([])
    const publicado = await conferir('/publish', videos)
    expect(publicado.status, await publicado.text()).toBe(200)
    const atual = await courses.findLessonWithContent(lessonId)
    expect(atual?.blocks.map((b) => b.kind)).toEqual([
      'video',
      'dialogue',
      'video',
      'studio',
      'interactive',
    ])
    const partes = learningRepository.structures.get(lessonId)?.sections
    expect(partes).toHaveLength(3)
    const parte = partes?.[1]
    const video = atual?.blocks[2],
      projeto = atual?.blocks[3],
      jogo = atual?.blocks[4]
    if (!video || !projeto || !jogo) throw Error('Publicação incompleta')
    expect(projeto.content).toMatchObject({ kind: 'studio', purpose: 'experiment' })
    expect(jogo.content).toMatchObject({ kind: 'interactive', required: true })

    expect(parte?.workspaceBlockId).toBe(projeto.id)
    expect(parte?.completion?.blockIds).toEqual([video.id])
    expect(parte?.completion?.projectChecks).toHaveLength(3)
    expect(parte?.completion?.projectChecks?.every((c) => c.optional)).toBe(true)
    expect(partes?.[2]?.completion?.blockIds).toEqual([jogo.id])
  })
}
