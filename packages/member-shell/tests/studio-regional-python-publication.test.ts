import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { isStudioPythonPublication } from '@sistemazero/core/studio'
import { PYTHON_PINTA_REGIONS_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { StudioFreeRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import {
  createStudioRuntimeCatalog,
  createStudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/python-snapshot'
import { PGZERO_EXTENSION } from '../../studio/src/runtime/python/pgzero/contract'
import { pythonEnvironmentFixture } from '../../studio/src/state/fixtures/pythonEnvironment'
import { regionalSceneMaterial } from '../../studio/src/testing/pintaRegionalMaterialFixture'
import { currentPublishedSource, publicationCommand } from '../../studio-runtime/src/publications'
import { memoryArtifactBucket } from '../../studio-runtime/tests/artifact-bucket'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'regional-publication-test-secret-with-32-characters'
const env = await import('../src/lib/env')
const { prepareStudioPublicProject, publishStudioPythonRevision, studioPublicationOwner } =
  await import('../src/server/studio-publication')
const originalFetch = globalThis.fetch
afterEach(() => {
  mock.restore()
  globalThis.fetch = originalFetch
})

for (const kind of ['classic', 'pro'] as const)
  for (const supported of [false, true]) {
    test('publicação regional Python ' + kind + ': catálogo regional ' + supported, async () => {
      const f = await pythonEnvironmentFixture(kind)
      const priorRelease = f.environment.catalog.releases[0]!
      const release = await createStudioRuntimeRelease({
        ...priorRelease.manifest,
        capabilities: [...priorRelease.manifest.capabilities, 'publish'],
        python: {
          ...priorRelease.manifest.python!,
          features: supported ? [PYTHON_PINTA_REGIONS_FEATURE] : [],
        },
      })
      const catalog = await createStudioRuntimeCatalog({
        releases: [release],
        profiles: [
          {
            ...f.environment.catalog.profiles[0]!,
            releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
          },
        ],
      })
      const material = {
        ...(await regionalSceneMaterial()),
        proPath: 'images/vila.png',
        libRevision: 123,
      }
      const raw = {
        ...f.project,
        runtime: {
          profileId: release.profileId,
          releaseId: release.releaseId,
          manifestSha256: release.manifestSha256,
        },
        python: {
          ...f.project.python,
          dependencyLock: {
            ...f.project.python.dependencyLock,
            runtimeManifestSha256: release.manifestSha256,
          },
        },
        installedExtensions: [{ ...PGZERO_EXTENSION, installedAt: 1 }],
        assets: [material],
      }
      const project = await prepareEditableStudioProject(raw)
      if (project?.programmingLanguage !== 'python') throw Error('Python fixture')
      const original = JSON.stringify(project)
      const expected = await preparePythonExecutionSnapshot(project)
      const actor = { userId: crypto.randomUUID(), accountId: crypto.randomUUID() }
      const storage = memoryArtifactBucket()
      let commands = 0,
        authorizations = 0
      spyOn(env, 'getEnv').mockReturnValue({
        ...env.getEnv(),
        STUDIO_PRO_RUNTIME_URL: 'https://runtime.test',
        STUDIO_PRO_RUNTIME_TOKEN: 'regional-test-token',
      })
      const upstream = async (url: RequestInfo | URL, init?: RequestInit) => {
        expect(String(url)).toBe('https://runtime.test/v1/publications')
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer regional-test-token')
        commands++
        return Response.json(
          await publicationCommand(storage.bucket, JSON.parse(String(init?.body))),
        )
      }
      globalThis.fetch = Object.assign(upstream, { preconnect: originalFetch.preconnect })
      const result = await publishStudioPythonRevision({
        project,
        owner: studioPublicationOwner(actor.userId, actor.accountId),
        playId: crypto.randomUUID(),
        requestId: crypto.randomUUID(),
        expectedVersion: 0,
        parentOrigin: 'https://kids.test',
        authorize: async (candidate) => {
          authorizations++
          expect(candidate.revision).toBe(expected.revision)
          return StudioFreeRuntimeDecisionSchema.parse({
            version: 1,
            actor,
            context: { kind: 'free', audience: 'kids', projectId: project.id },
            projectId: project.id,
            revision: candidate.revision,
            subjectSha256: await sha256Hex(canonicalJson(studioRuntimeSubject(project))),
            runtime: project.runtime,
            operation: 'execute',
            capabilities: ['execute', 'publish'],
            grantedExtensionIds: [PGZERO_EXTENSION.id],
            blockIds: [],
            catalog,
            curation: { pythonLevel: 3 },
            releaseStatus: 'active',
            frame: {
              url: 'https://runtime.test/v1/runtimes/' + release.manifestSha256 + '/frame.html',
              allowedOrigins: ['https://runtime.test'],
            },
            issuedAt: Date.now(),
            expiresAt: Date.now() + 29000,
          })
        },
      }).then(
        (value) => value,
        (error: unknown) => error,
      )
      expect(authorizations).toBe(1)
      expect(JSON.stringify(project)).toBe(original)
      if (!supported) {
        expect(result).toMatchObject({ code: 'RUNTIME_PINTA_READER_OUTDATED' })
        expect(commands).toBe(0)
        expect(storage.objects.size).toBe(0)
        return
      }
      if (!isStudioPythonPublication(result)) throw result
      expect(commands).toBe(1)
      const retained = await currentPublishedSource(storage.bucket, result.playId)
      if (!retained) throw Error('Missing immutable source')
      const publicProject = await prepareStudioPublicProject(JSON.parse(retained.source))
      expect(publicProject.assets?.[0]).toMatchObject({
        dataUrl: material.dataUrl,
        regional: material.regional,
        proPath: material.proPath,
      })
      expect(publicProject.assets?.[0]?.libId).toBeUndefined()
      expect(publicProject.assets?.[0]?.libOrigin).toBeUndefined()
      expect(publicProject.assets?.[0]?.libRevision).toBeUndefined()
      expect(await preparePythonExecutionSnapshot(publicProject)).toEqual(expected)
    })
  }
