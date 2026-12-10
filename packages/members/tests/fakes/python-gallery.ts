import { expect } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import { StudioPythonInspectionReportSchema } from '@sistemazero/core/studio/python-inspection'
import { createStudioRuntimeCatalog } from '@sistemazero/core/studio/runtime-catalog'
import { PythonProjectCheckerService } from '../../src/application/studio/python-project-checker.service'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { buildApp, grantLifetime, LEARNING_TEST_INTERNAL_TOKEN, seedSampleCourse } from '../helpers'
import { InMemoryCreationsRepository } from './creations-in-memory'
import { galleryPythonSourceFixture, PNG } from './gallery-python-source'
import { controlledPythonValidation } from './python-execution-evidence'

export const GALLERY_TEST_USER = '22222222-2222-2222-2222-222222222222'
// Real Members handler/services, HTTP gzip reader, snapshots, report verifiers and persistence
// ports. The external compiler transport and the storage object contents are controlled.
export async function pythonGalleryFixture(
  kind: 'classic' | 'pro',
  unavailable = false,
  inspectGate?: (count: number, main: string) => Promise<void>,
) {
  const source = await galleryPythonSourceFixture(kind)
  const catalog = await createStudioRuntimeCatalog(source.configuration.catalog)
  const policy = await createStudioRuntimePolicy(
    source.configuration,
    createStudioRuntimeHosts(catalog, [
      { runtime: source.project.runtime, origin: 'https://runtime.test' },
    ]),
  )
  let inspections = 0
  const inspector = new PythonProjectCheckerService({
    runtimeUrl: 'https://runtime.test',
    runtimeToken: 's'.repeat(32),
    policy,
    async validate(input) {
      inspections++
      const snapshot = await verifyStudioPythonExecutionMetadata(input.snapshot)
      const main = new TextDecoder().decode(await input.read('main.py', input.signal))
      if (inspectGate) await inspectGate(inspections, main)
      else expect(main).toBe('while False:\n    pass\n')
      const asset = snapshot.files.find((file) => file.kind === 'asset')
      if (!asset) throw new Error('Missing Pinta asset in compilation revision')
      const expected = Buffer.from(PNG.split(',')[1]!, 'base64')
      expect(asset.sha256).toBe(createHash('sha256').update(expected).digest('hex'))
      expect(await input.read(asset.path, input.signal)).toEqual(new Uint8Array(expected))
      const inspection = StudioPythonInspectionReportSchema.parse({
        version: 1,
        revision: snapshot.revision,
        runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
        pythonVersion: '3.14.2',
        status: 'passed',
        files: snapshot.files
          .filter((file) => file.path.endsWith('.py'))
          .map((file) => ({
            path: file.path,
            sha256: file.sha256,
            status: 'passed',
            diagnostics: [],
            structure: {
              version: 2,
              bindings: {
                version: 2 as const,
                status: 'complete' as const,
                issues: [],
                imports: [],
                scopes: [{ id: 's0', parent: null, kind: 'module' as const, name: 'top', line: 0 }],
                symbols: [],
                calls: [],
              },
              nodesVisited: 1,
              usesLoop: file.path === 'main.py' && main.includes('while'),
              usesConditional: false,
              assignedNames: [],
              definedFunctions: [],
              callTargets: [],
            },
          })),
      })
      return controlledPythonValidation(input, inspection)
    },
  })
  const env = buildApp({
    pythonProjectChecker: inspector,
    galleryStudioSource: unavailable ? undefined : source.service,
  })
  // Quem entrega é a conta adulta (`adult_account`), então o curso é adulto: desde o lote FC1 das
  // trilhas, o curso Kids só abre para um perfil Kids admitido na conta (o dublê antigo da Jornada
  // aceitava a conta, o serviço real já recusava).
  const course = seedSampleCourse(env.courses, 'curso-demo', 'published', 'adult')
  const lessonId = course.lessonIds[0],
    blockId = randomUUID(),
    revision = 'a'.repeat(32)
  env.courses.blocks = env.courses.blocks.filter((block) => block.lessonId !== lessonId)
  env.courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'studio',
    contentRevision: revision,
    sortOrder: 0,
    content: {
      kind: 'studio',
      initialProject: source.project,
      gallery: { minItems: 1, maxItems: 1 },
    },
  })
  env.learningRepository.structures.set(lessonId, {
    revision: randomUUID(),
    sections: [
      {
        ...defaultLessonSection(randomUUID(), 'Minha entrega', [blockId]),
        intent: 'delivery',
        completion: { version: 1, blockIds: [blockId] },
      },
    ],
  })
  grantLifetime(env.entitlements, { userId: GALLERY_TEST_USER, courseRef: course.slug })
  const limits = { maxItemBytes: 100_000_000, maxTotalBytes: 100_000_000, maxItemsPerTool: 100 }
  // A entrega lê o trabalho no espaço de QUEM entrega (1f0585101c): a conta adulta guarda no
  // espaço adulto. O dublê grava ali, nas mesmas linhas do repositório.
  const ownerCreations = new InMemoryCreationsRepository('adult', env.creations.rows)
  const upload = await ownerCreations.reserveUpload({
    userId: GALLERY_TEST_USER,
    accountId: GALLERY_TEST_USER,
    tool: 'studio',
    itemId: source.project.id,
    name: source.project.name,
    kind: 'program',
    itemUpdatedAt: new Date(),
    bytes: 100,
    thumb: null,
    parts: source.item.parts.map((part) => ({ hash: part.hash, bytes: 100 })),
    now: new Date(),
    limits,
    formatVersion: 3,
  })
  if (!upload.ok) throw new Error('Creation reservation failed')
  expect(
    (
      await ownerCreations.commit({
        userId: GALLERY_TEST_USER,
        tool: 'studio',
        itemId: source.project.id,
        revision: upload.revision,
        storageRef: 'original/project.gz',
        uploadedParts: source.item.parts.map((part) => part.hash),
        verifiedPartHashes: source.item.parts.map((part) => part.hash),
        verifiedFormatVersion: 3,
        now: new Date(),
        limits,
      })
    ).ok,
  ).toBe(true)
  const actor = {
    userId: GALLERY_TEST_USER,
    accountId: GALLERY_TEST_USER,
    subjectKind: 'adult_account' as const,
    privileged: false,
  }
  // The private commit receives the authenticated BFF claims of the same owner, never a bare
  // {userId, accountId}. Auth revalidation of this session is qualified by the SQL/Auth probes.
  const deliveryActor = {
    kind: 'adult_account' as const,
    accountId: GALLERY_TEST_USER,
    sessionId: '00000000-0000-4000-8000-0000000051d2',
    sessionExpiresAt: new Date(env.clockRef.now.getTime() + 60_000).toISOString(),
  }
  const input = {
    requestId: randomUUID(),
    revision,
    items: [{ itemId: source.project.id, revision: upload.revision }],
  }
  const plan = await env.gallery.prepare(actor, lessonId, blockId, input)
  if (plan.completed) throw new Error('Unexpected prior delivery')
  const reference = source.bindItem(plan.snapshot.items[0]!)
  const submit = (projectForChecks: unknown = reference) =>
    env.app.handle(
      new Request(
        `http://localhost/members/internal/lessons/${lessonId}/blocks/${blockId}/gallery-commit`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'member-shell',
            'x-internal-token': LEARNING_TEST_INTERNAL_TOKEN,
          },
          body: JSON.stringify({
            actor: deliveryActor,
            input,
            projectForChecks,
            copyGeneration: plan.copyGeneration,
          }),
        },
      ),
    )
  return {
    ...env,
    source,
    actor,
    deliveryActor,
    input,
    lessonId,
    blockId,
    reference,
    plan,
    submit,
    inspected: () => inspections,
    saved: () => env.studioSubmissions.getOne(GALLERY_TEST_USER, blockId),
  }
}
