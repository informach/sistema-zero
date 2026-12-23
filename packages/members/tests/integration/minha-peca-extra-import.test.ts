import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { isLearningManifest, manifestoParaDestino } from '@sistemazero/core/learning'
import { draftRequest, readDraft } from '../draft-authoring-helpers'
import { buildApp, seedSampleCourse } from '../helpers'

// O extra do Construtor "Minha primeira peça", o primeiro contato com o Molda: as duas aulas
// importam e reimportam com os mesmos ids. A Aula 1 chega com o bloco de Molda (vazio, faixa
// básica, teto de triângulos e a vaga de arte `minha-peca`); a Aula 2 com o Estúdio 3D que importa
// a vaga (`add`), sem nenhum modelo de mesmo nome no jogo, e com os objetivos da peça. O seed só
// reserva a `aula-1`: a `aula-2` é criada no Admin antes de importar (aqui, a segunda aula do curso
// de exemplo).
for (const audience of ['kids', 'adult'] as const)
  test(`Minha primeira peça ${audience}: as duas aulas importam e reimportam com o Molda e o Estúdio 3D`, async () => {
    const env = buildApp({ requireAdmin: true })
    const slug = `jornada-construtor-extra-3${audience === 'adult' ? '-adulto' : ''}`
    const course = seedSampleCourse(env.courses, slug, 'published', audience)
    for (const [index, lessonSlug] of (['aula-1', 'aula-2'] as const).entries()) {
      const lessonId = course.lessonIds[index]!
      const lesson = env.courses.lessons.find((l) => l.id === lessonId)!
      lesson.slug = lessonSlug
      const authored: unknown = await Bun.file(
        resolve(
          import.meta.dirname,
          `../../../../docs/aulas-interativas/construtor/minha-primeira-peca/minha-peca-${lessonSlug}.manifesto.json`,
        ),
      ).json()
      if (!isLearningManifest(authored)) throw Error('Autoria inválida')
      const document = manifestoParaDestino(authored, { courseSlug: slug, lessonSlug })
      const request = (action: string, body: unknown) =>
        env.app.handle(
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
      let firstIds: string[] = []
      for (let round = 0; round < 2; round++) {
        const preview = await request('import-preview', { document, mode: 'preserve' })
        const proposal = (await preview.json()) as { fingerprint: string }
        expect(preview.status, JSON.stringify(proposal)).toBe(200)
        const applied = await request('import-learning', {
          document,
          mode: 'preserve',
          expectedFingerprint: proposal.fingerprint,
          operationId: randomUUID(),
        })
        expect(applied.status, await applied.text()).toBe(200)
        const draft = await readDraft(env.app, lessonId)
        const ids = draft.document.blocks.map((b) => b.id)
        if (round === 0) firstIds = ids
        else expect(ids).toEqual(firstIds)
        const contents = draft.document.blocks.map((b) => b.content as Record<string, unknown>)
        if (lessonSlug === 'aula-1') {
          const molda = contents.find((c) => c.kind === 'molda')
          expect(molda).toEqual({
            kind: 'molda',
            start: { kind: 'empty' },
            modelName: 'minha-peca',
            purpose: 'submission',
            allowTools: 'basic',
            maxTriangles: 2000,
            artSlot: { name: 'minha-peca' },
          })
          expect(contents.some((c) => c.kind === 'studio')).toBe(false)
        } else {
          const studio = contents.find((c) => c.kind === 'studio')
          expect(studio?.artSlots).toEqual([{ name: 'minha-peca', mode: 'add' }])
          const initial = studio?.initialProject as {
            installedExtensions?: { id: string }[]
            assets?: { name: string; kind: string }[]
          }
          expect(initial.installedExtensions?.map((e) => e.id)).toEqual(['game-3d'])
          expect(initial.assets?.map((a) => [a.name, a.kind])).toEqual([
            ['heroi-do-molda', 'model3d'],
          ])
          const checks = draft.document.sections.flatMap(
            (s) =>
              (s as { completion?: { projectChecks?: { id: string }[] } }).completion
                ?.projectChecks ?? [],
          )
          expect(checks.map((c) => c.id)).toEqual([
            'peca-criada',
            'peca-no-lugar',
            'peca-na-base',
            'peca-carregada',
            'achei-a-peca',
          ])
        }
      }
      // O "Conferir" pode acusar os vídeos ainda não gravados, mas nunca o bloco do Molda, o projeto
      // nem os objetivos. Na Aula 2 ele acusa a vaga: a Aula 1 (que a preenche) ainda está só no
      // rascunho, e a conferência das vagas do curso lê os blocos publicados. É o aviso do README:
      // publicar a Aula 1 antes da Aula 2. Com a Aula 1 publicada, a vaga fica em ordem
      // (`docs/aulas-interativas-tecnico/qa/minha-peca.test.ts`, com a régua do core).
      const draft = await readDraft(env.app, lessonId)
      const res = await draftRequest(env.app, lessonId, '/validate', 'POST', {
        expectedRevision: draft.revision,
        operationId: randomUUID(),
        readyVideoIds: [],
      })
      expect(res.status).toBe(200)
      const issues = (await res.json()) as { message: string }[]
      expect(issues.some((issue) => /vídeo pendente/i.test(issue.message))).toBe(true)
      expect(issues.some((issue) => issue.message.includes('Em Material do curso'))).toBe(false)
      const vaga = issues.filter((i) => /vaga de arte "minha-peca"/.test(i.message))
      expect(vaga.map((i) => /nenhum .* preenche essa vaga/.test(i.message))).toEqual(
        lessonSlug === 'aula-2' ? [true] : [],
      )
      expect(
        issues.filter(
          (i) =>
            !vaga.includes(i) && /objetivo|projeto|estúdio|molda|triângulo|modelo/i.test(i.message),
        ),
        JSON.stringify(issues),
      ).toEqual([])
    }
  })
