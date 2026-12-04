/**
 * "O Jogo do Meu Jeito" reescrito (29/11/2026) pela fronteira HTTP da importação: UM curso com as
 * oito aulas (Estúdio nas 1, 6, 7 e 8; Pinta nas 2 a 5), no Kids e no adulto
 * (`manifestoParaDestino`, mesmo conteúdo editorial).
 *
 * Cada aula começa como o curso antigo a deixou (a fala e a entrega da galeria, `entrega-galeria-v6`),
 * importa no modo preservar e publica na ordem, da 1 à 8, como o README do curso manda: a vaga de arte
 * `minha-nave` (preenchida pela Aula 3) é importada pelo jogo da Aula 6, e a conferência das vagas
 * do curso lê os blocos PUBLICADOS, então publicar a 6 antes da 3 é recusado. Reimportar preserva os
 * IDs, e as chaves antigas (`retireBlockKeys`) saem do rascunho: quem estava no meio do curso antigo
 * perde as entregas da galeria como requisito.
 *
 * Os vídeos: a importação herda o vídeo do Vimeo de um bloco de vídeo cuja CHAVE se repete
 * (`plannedVideo` em `learning-import.service.ts`). Por isso os vídeos do curso refeito têm chaves
 * novas (`video-v2-<parte>`) e as antigas entram em `retireBlockKeys`. O legado de cada aula leva
 * blocos de vídeo com as chaves antigas (as `video-<parte>` da primeira versão refeita e as
 * `video-*` do curso original) já com um vídeo de verdade, como a produção os deixou, e nenhum
 * desses vídeos pode sobreviver à importação.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import {
  isLearningManifest,
  type LearningManifest,
  manifestoParaDestino,
} from '@sistemazero/core/learning'
import { z } from 'zod'
import { importedLearningId } from '../../src/domain/learning/learning-import'
import { changeDraft, publishDraft, readDraft } from '../draft-authoring-helpers'
import { createPintaModelAuthoringFixture } from '../fixtures/pinta-model-authoring'
import { buildApp, seedSampleCourse } from '../helpers'

const aulaSlug = (n: number) => `aula-${String(n).padStart(2, '0')}`
const ehPinta = (n: number) => n >= 2 && n <= 5

async function manifesto(n: number): Promise<LearningManifest> {
  const document: unknown = await Bun.file(
    resolve(
      import.meta.dir,
      `../../../../docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-${aulaSlug(n)}.manifesto.json`,
    ),
  ).json()
  if (!isLearningManifest(document)) throw new Error(`Manifesto inválido: ${aulaSlug(n)}`)
  return document
}

const PREFIXO_NOVO = 'video-v2-'
/**
 * As chaves de vídeo que a produção pode ter nesta aula: a `video-<parte>` de cada `video-v2-<parte>`
 * do manifesto novo (a primeira versão refeita) e as `video-*` que o manifesto aposenta (as do
 * curso original).
 */
function chavesDeVideoAntigas(novo: LearningManifest): string[] {
  const chaves = novo.blocks
    .map((b) => b.key)
    .filter((key) => key.startsWith(PREFIXO_NOVO))
    .map((key) => `video-${key.slice(PREFIXO_NOVO.length)}`)
  const aposentadas = (novo.retireBlockKeys ?? []).filter((key) => key.startsWith('video-'))
  return [...new Set([...chaves, ...aposentadas])]
}
/** O vídeo do Vimeo que a produção gravou em cada bloco antigo (fora da faixa de `publicar`). */
const vimeoAntigo = (n: number, i: number) => String(900000000 + n * 1000 + i)

/**
 * A aula como o curso antigo a deixou: os vídeos antigos, a fala e a entrega da galeria (as chaves
 * congeladas).
 */
function legado(n: number, novo: LearningManifest): unknown {
  const videos = chavesDeVideoAntigas(novo)
  const projeto = novo.blocks.find((b) => 'content' in b && b.content.kind === 'studio')
  const entrega = ehPinta(n)
    ? { kind: 'pinta', purpose: 'submission', initialAsset: null }
    : {
        kind: 'studio',
        purpose: 'submission',
        initialProject: (projeto as { content: { initialProject: unknown } }).content
          .initialProject,
      }
  return {
    version: 5,
    courseSlug: novo.courseSlug,
    lessonSlug: novo.lessonSlug,
    title: novo.title,
    blocks: [
      ...videos.map((key) => ({
        key,
        plannedVideo: `Título: vídeo antigo ${key}\n\nGravado no curso antigo.`,
      })),
      {
        key: 'fala-entrega',
        content: { kind: 'dialogue', pose: 'speaking', text: 'Hora de enviar pela galeria.' },
      },
      {
        key: 'entrega-galeria-v6',
        content: { ...entrega, gallery: { minItems: 1, maxItems: 1 } },
      },
    ],
    sections: [
      {
        key: 'entrega',
        title: 'Envie pela galeria',
        objective: 'Envie pela galeria.',
        intent: 'delivery',
        blockKeys: [...videos, 'fala-entrega', 'entrega-galeria-v6'],
        workspaceKey: null,
        externalTool: ehPinta(n) ? 'pinta' : 'estudio',
        pendingMedia: [],
        completion: { version: 1, blockIds: ['entrega-galeria-v6'] },
      },
    ],
  }
}

for (const audience of ['kids', 'adult'] as const)
  describe(`O Jogo do Meu Jeito ${audience}: as oito aulas pela importação`, () => {
    test('importa, publica em ordem (a 6 antes da 3 é recusada), reimporta e retira o antigo', async () => {
      const models = createPintaModelAuthoringFixture()
      const env = buildApp({ requireAdmin: true, pintaLessonModelSource: models.source })
      const slug = `o-jogo-do-meu-jeito${audience === 'adult' ? '-adulto' : ''}`
      const course = seedSampleCourse(env.courses, slug, 'published', audience)
      // O seed reserva duas aulas; as outras seis são criadas no mesmo módulo, como no Admin.
      const lessonIds: string[] = [...course.lessonIds]
      for (let i = 2; i < 8; i++) {
        const id = randomUUID()
        env.courses.lessons.push({
          id,
          moduleId: course.moduleId,
          courseId: course.courseId,
          slug: aulaSlug(i + 1),
          title: `Aula ${i + 1}`,
          sortOrder: i,
          estimatedMinutes: 5,
          isPublished: true,
        })
        lessonIds.push(id)
      }
      for (const [i, id] of lessonIds.entries()) {
        const lesson = env.courses.lessons.find((l) => l.id === id)!
        lesson.slug = aulaSlug(i + 1)
        lesson.title = `Aula ${i + 1}`
      }
      const lessonOf = (n: number) => lessonIds[n - 1]!
      const request = (n: number, action: string, body: unknown) =>
        env.app.handle(
          new Request(`http://localhost/members/admin/lessons/${lessonOf(n)}/${action}`, {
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
      async function importar(n: number, document: unknown) {
        if (isLearningManifest(document)) {
          const targetResponse = await request(n, 'import-preview', { document, mode: 'preserve' })
          expect(targetResponse.status).toBe(200)
          const targets = z
            .object({
              sections: z.array(
                z.object({
                  id: z.string(),
                  workspaceBlockId: z.string().nullable(),
                }),
              ),
            })
            .parse(await targetResponse.json())
          for (const block of document.blocks) {
            if (!('content' in block) || block.content.kind !== 'pinta' || block.content.gallery)
              continue
            const workspace = document.sections.find(
              (section) => section.workspaceKey === block.key,
            )
            const sectionId = workspace
              ? importedLearningId(lessonOf(n), 'section', workspace.key)
              : null
            const blockId = targets.sections.find(
              (section) => section.id === sectionId,
            )?.workspaceBlockId
            if (!blockId) throw new Error('A prévia precisa informar o ID preservado da oficina.')
            const attached = await models.publish(
              env.app,
              lessonOf(n),
              { content: block.content, draftOnly: true },
              {},
              blockId,
            )
            expect(attached.status, await attached.clone().text()).toBe(200)
          }
        }
        const preview = await request(n, 'import-preview', { document, mode: 'preserve' })
        const proposal = (await preview.json()) as { fingerprint: string }
        expect(preview.status, `${aulaSlug(n)}: ${JSON.stringify(proposal)}`).toBe(200)
        const applied = await request(n, 'import-learning', {
          document,
          mode: 'preserve',
          expectedFingerprint: proposal.fingerprint,
          operationId: randomUUID(),
        })
        expect(applied.status, `${aulaSlug(n)}: ${await applied.clone().text()}`).toBe(200)
        return readDraft(env.app, lessonOf(n))
      }
      /** Publica simulando os vídeos prontos no Vimeo (nenhum vídeo remoto é tocado). */
      async function publicar(n: number) {
        const lessonId = lessonOf(n)
        const draft = await readDraft(env.app, lessonId)
        for (const [i, video] of draft.document.plannedVideos.entries()) {
          const changed = await changeDraft(env.app, lessonId, {
            type: 'block',
            block: {
              id: video.blockId,
              content: {
                kind: 'video',
                provider: 'vimeo',
                src: `https://vimeo.com/${100000000 + n * 100 + i}`,
              },
            },
          })
          expect(changed.status, await changed.clone().text()).toBe(200)
        }
        expect(
          (await changeDraft(env.app, lessonId, { type: 'planned-videos', plannedVideos: [] }))
            .status,
        ).toBe(200)
        return publishDraft(env.app, lessonId)
      }

      /** Grava nos blocos de vídeo do legado os vídeos do Vimeo, como a produção os deixou. */
      async function gravarVideosAntigos(n: number): Promise<{ id: string; vimeo: string }[]> {
        const lessonId = lessonOf(n)
        const draft = await readDraft(env.app, lessonId)
        const gravados = draft.document.plannedVideos.map((video, i) => ({
          id: video.blockId,
          vimeo: vimeoAntigo(n, i),
        }))
        for (const { id, vimeo } of gravados) {
          const changed = await changeDraft(env.app, lessonId, {
            type: 'block',
            block: {
              id,
              content: { kind: 'video', provider: 'vimeo', src: `https://vimeo.com/${vimeo}` },
            },
          })
          expect(changed.status, await changed.clone().text()).toBe(200)
        }
        expect(
          (await changeDraft(env.app, lessonId, { type: 'planned-videos', plannedVideos: [] }))
            .status,
        ).toBe(200)
        return gravados
      }
      /** Nenhum bloco e nenhum vídeo planejado guarda um vídeo antigo. */
      const semVideoAntigo = (
        n: number,
        draft: Awaited<ReturnType<typeof readDraft>>,
        antigos: { id: string; vimeo: string }[],
      ) => {
        const texto = JSON.stringify(draft.document)
        for (const { id, vimeo } of antigos) {
          // o booleano, não o texto: a falha imprimiria o rascunho inteiro
          expect(texto.includes(vimeo), `${aulaSlug(n)}: o vídeo antigo ${vimeo} sobreviveu`).toBe(
            false,
          )
          expect(
            draft.document.blocks.some((b) => b.id === id),
            `${aulaSlug(n)}: o bloco de vídeo antigo ${id} ficou`,
          ).toBe(false)
        }
      }

      const documentos = new Map<number, LearningManifest>()
      const videosAntigos = new Map<number, { id: string; vimeo: string }[]>()
      const idsDaPrimeira = new Map<number, string[]>()
      for (let n = 1; n <= 8; n++) {
        const authored = await manifesto(n)
        const document = manifestoParaDestino(authored, {
          courseSlug: slug,
          lessonSlug: aulaSlug(n),
        })
        documentos.set(n, document)
        // Os vídeos do curso refeito têm chaves novas, e as antigas saem pelo `retireBlockKeys`.
        const chavesNovas = document.blocks.filter((b) => b.key.startsWith(PREFIXO_NOVO))
        expect(
          chavesNovas.length,
          `${aulaSlug(n)}: vídeos com chave ${PREFIXO_NOVO}`,
        ).toBeGreaterThan(0)
        expect(chavesNovas.every((b) => 'plannedVideo' in b)).toBe(true)
        const chavesAntigas = chavesDeVideoAntigas(document)
        for (const key of chavesAntigas) expect(document.retireBlockKeys).toContain(key)
        expect(document.blocks.some((b) => chavesAntigas.includes(b.key))).toBe(false)
        // O curso antigo: a galeria vira o requisito da aula, e os vídeos já estão no Vimeo.
        await importar(n, legado(n, document))
        const gravados = await gravarVideosAntigos(n)
        expect(gravados).toHaveLength(chavesAntigas.length)
        videosAntigos.set(n, gravados)
        const antigo = await readDraft(env.app, lessonOf(n))
        for (const { vimeo } of gravados)
          expect(JSON.stringify(antigo.document).includes(vimeo), vimeo).toBe(true)
        // Os dois blocos do legado (o seed do curso de exemplo tem blocos sem chave, que ficam).
        const galeria = antigo.document.blocks.find((b) => 'gallery' in b.content)
        const falaAntiga = antigo.document.blocks.find(
          (b) => (b.content as { text?: string }).text === 'Hora de enviar pela galeria.',
        )
        expect(galeria?.content.kind).toBe(ehPinta(n) ? 'pinta' : 'studio')
        expect(falaAntiga).toBeDefined()

        const draft = await importar(n, document)
        // Nenhum vídeo antigo sobrevive: os blocos saíram, e os vídeos novos nascem sem vídeo.
        semVideoAntigo(n, draft, gravados)
        expect(draft.document.plannedVideos.length).toBe(chavesNovas.length)
        expect(draft.document.plannedVideos.every((v) => v.videoId === null)).toBe(true)
        idsDaPrimeira.set(
          n,
          draft.document.blocks.map((b) => b.id),
        )
        // A fala antiga saiu (chave retirada). A entrega mantém o ID do bloco da galeria (as
        // entregas guardadas continuam ligadas a ele), mas virou o bloco novo, sem a galeria: quem
        // estava no meio do curso antigo perde a entrega da galeria como requisito.
        expect(draft.document.blocks.some((b) => b.id === falaAntiga!.id)).toBe(false)
        const entrega = draft.document.blocks.find((b) => b.id === galeria!.id)
        expect(entrega?.content.kind).toBe(galeria!.content.kind)
        expect(draft.document.blocks.some((b) => 'gallery' in b.content)).toBe(false)
        expect(
          draft.document.sections.find((s) => s.intent === 'delivery')?.completion?.blockIds,
        ).toContain(galeria!.id)
        expect(document.retireBlockKeys).toContain('entrega-galeria-v6')
        expect(draft.document.sections.map((s) => s.title)).toEqual(
          document.sections.map((s) => s.title),
        )

        const contents = draft.document.blocks.map((b) => b.content as Record<string, unknown>)
        if (ehPinta(n)) {
          const pinta = contents.filter((c) => c.kind === 'pinta')
          expect(pinta).toHaveLength(1)
          expect(contents.some((c) => c.kind === 'studio')).toBe(false)
          expect(pinta[0]?.chain).toBe(n <= 3 ? 'meu-jeito-nave' : 'meu-jeito-pedra')
          expect(pinta[0]?.artSlot).toEqual(
            n === 3
              ? { name: 'minha-nave', replaces: 'nave-falcao-azul' }
              : n === 5
                ? { name: 'minha-pedra', replaces: 'asteroide-rocha-lunar' }
                : undefined,
          )
        } else {
          const studio = contents.filter((c) => c.kind === 'studio')
          expect(studio).toHaveLength(1)
          expect(contents.some((c) => c.kind === 'pinta')).toBe(false)
          expect(studio[0]?.chain).toBe('o-jogo-do-meu-jeito')
          expect(studio[0]?.artSlots).toEqual(
            n === 6
              ? [{ name: 'minha-nave', mode: 'add' }]
              : n >= 7
                ? [
                    { name: 'minha-nave', mode: 'add' },
                    { name: 'minha-pedra', mode: 'add' },
                  ]
                : undefined,
          )
        }
        // As cenas novas (experiência e previsões) chegam ao rascunho.
        expect(JSON.stringify(draft)).toContain('"scene":"jeito-')
        expect(JSON.stringify(draft)).toContain('"predictionScene":"jeito-')
      }

      // Publicar em ordem. A Aula 6 importa a vaga minha-nave, que só a Aula 3 preenche: com a 3
      // ainda sem publicar, a conferência das vagas do curso recusa.
      for (const n of [1, 2]) {
        const res = await publicar(n)
        expect(res.status, `${aulaSlug(n)}: ${await res.clone().text()}`).toBe(200)
      }
      const cedo = await publicar(6)
      expect(cedo.status).toBe(409)
      const { error } = (await cedo.json()) as { error: { code: string; message: string } }
      expect(error.code).toBe('ART_SLOT_CONFLICT')
      expect(error.message).toContain('minha-nave')
      for (let n = 3; n <= 8; n++) {
        const res = await publicar(n)
        expect(res.status, `${aulaSlug(n)}: ${await res.clone().text()}`).toBe(200)
      }

      // Reimportar preserva os IDs de todos os blocos.
      for (let n = 1; n <= 8; n++) {
        const again = await importar(n, documentos.get(n))
        expect(again.document.blocks.map((b) => b.id)).toEqual(idsDaPrimeira.get(n)!)
        semVideoAntigo(n, again, videosAntigos.get(n)!)
        expect(env.courses.lessons.find((l) => l.id === lessonOf(n))?.slug).toBe(aulaSlug(n))
      }
    }, 30_000)
  })
