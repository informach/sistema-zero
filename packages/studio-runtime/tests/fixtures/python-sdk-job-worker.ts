import { verifyStudioPythonDeployment } from '@sistemazero/core/studio/python-runtime-distribution'
import {
  StudioPythonSdkReferenceSchema,
  StudioPythonSdkStateSchema,
  verifyStudioPythonSdkRequest,
} from '@sistemazero/core/studio/python-sdk-service'
import { z } from 'zod'
import { pythonSdkTestObservation } from '../../../core/tests/fixtures/python-sdk'
import runtimeWorker, { type Env } from '../../src/index'
import { createPythonDistributionRegistry } from '../../src/python-distributions'
import type { PythonInspectionSandbox } from '../../src/python-inspection'
import { PythonSdkCurationJob } from '../../src/python-sdk-job'

/** Real workerd/SQLite/lifetime. Controlled SDK I/O; not native Python evidence. */
export class SdkJobProbe extends PythonSdkCurationJob {
  private optionsJson = ''
  private releaseExec?: () => void
  private readonly releaseDestroy: (() => void)[] = []
  private seed() {
    return z
      .object({ deployment: z.unknown(), contents: z.unknown() })
      .parse(JSON.parse(z.object({ TEST_SEED: z.string() }).parse(this.env).TEST_SEED))
  }
  protected override async approveRuntime(
    ...args: Parameters<PythonSdkCurationJob['approveRuntime']>
  ) {
    args[2]()
    if (await this.ctx.storage.get('denyAdmission')) throw new Error('controlled SDK revocation')
    const seed = this.seed()
    const deployment = await verifyStudioPythonDeployment(seed.deployment)
    const contents = z.record(z.string(), z.array(z.number().int())).parse(seed.contents)
    const registry = await createPythonDistributionRegistry({
      approvedDeployments: [{ release: deployment.release, distribution: deployment.distribution }],
      parentOrigins: ['https://test.example'],
      status: () => 'active',
    })
    args[2]()
    return {
      deployment,
      registry: {
        ...registry,
        serve: async (request: Request) => {
          const file = new URL(request.url).pathname.split('/').at(-1)
          if (!file || !contents[file]) throw new Error('unknown fixture SDK file')
          return new Response(new Uint8Array(contents[file]))
        },
      },
    }
  }
  protected override createOwnedSandbox(): PythonInspectionSandbox {
    return {
      mkdir: async () => {},
      writeFile: async (_path, body) => {
        if (typeof body === 'string') this.optionsJson = body
        else await new Response(body).arrayBuffer()
      },
      exec: async (command) => {
        if (command !== 'node /opt/sz-runtime/python-sdk-curation.mjs')
          throw new Error('unexpected SDK-only command')
        await this.ctx.storage.put('executed', true)
        if (await this.ctx.storage.get('pause'))
          await new Promise<void>((resolve) => {
            this.releaseExec = resolve
          })
        return { success: true, stdout: '', stderr: '' }
      },
      readFile: async () => {
        const raw = z
          .object({
            request: z.unknown(),
            payload: z.object({ snapshot: z.object({ projectId: z.string() }) }),
          })
          .parse(JSON.parse(this.optionsJson))
        return {
          content: JSON.stringify(
            await pythonSdkTestObservation(
              await verifyStudioPythonSdkRequest(raw.request),
              raw.payload.snapshot.projectId,
            ),
          ),
        }
      },
      destroy: async () => {
        await this.ctx.storage.put(
          'destroyed',
          ((await this.ctx.storage.get<number>('destroyed')) ?? 0) + 1,
        )
        if (await this.ctx.storage.get('holdCleanup'))
          await new Promise<void>((resolve) => {
            this.releaseDestroy.push(resolve)
          })
        if (await this.ctx.storage.get('failCleanup'))
          throw new Error('controlled SDK cleanup failure')
      },
    }
  }
  async diagnostics() {
    return JSON.stringify({
      state: this.sdkStore.read(),
      metadata: this.ctx.storage.sql.exec('SELECT count(*) AS n FROM sdk_metadata').one().n,
      alarm: await this.ctx.storage.getAlarm(),
      executed: await this.ctx.storage.get('executed'),
      destroyed: await this.ctx.storage.get('destroyed'),
    })
  }
  async control(input: unknown) {
    const raw = z
      .strictObject({
        pause: z.boolean().optional(),
        failCleanup: z.boolean().optional(),
        holdCleanup: z.boolean().optional(),
        denyAdmission: z.boolean().optional(),
        release: z.boolean().optional(),
        releaseCleanup: z.boolean().optional(),
      })
      .parse(input)
    for (const key of ['pause', 'failCleanup', 'holdCleanup', 'denyAdmission'] as const)
      if (key in raw) await this.ctx.storage.put(key, raw[key])
    if (raw.release) this.releaseExec?.()
    if (raw.releaseCleanup) for (const resolve of this.releaseDestroy.splice(0)) resolve()
  }
  reset() {
    this.ctx.abort('EXPECTED_SDK_JOB_RESTART')
  }
  runAlarm() {
    return this.alarm()
  }
  update(raw: unknown, patch: unknown) {
    return JSON.stringify(this.sdkStore.update(StudioPythonSdkStateSchema.parse(raw), patch))
  }
  purge(raw: unknown, now: number) {
    return this.sdkStore.purge(StudioPythonSdkStateSchema.parse(raw), now)
  }
}
interface FixtureEnv extends Env {
  PythonSdkCurationJobs: DurableObjectNamespace<SdkJobProbe>
}
export default {
  async fetch(request: Request, env: FixtureEnv, context: ExecutionContext) {
    const url = new URL(request.url)
    if (url.pathname === '/unauthorized') {
      return runtimeWorker.fetch(
        new Request('https://runtime.test/v1/python/sdk-curations', {
          method: 'POST',
          body: request.body,
        }),
        env,
        context,
      )
    }
    const name = url.searchParams.get('job')
    if (!name) return Response.json({ error: 'missing job' }, { status: 400 })
    const stub = env.PythonSdkCurationJobs.getByName(name)
    try {
      if (url.pathname === '/diagnostics')
        return Response.json(JSON.parse(await stub.diagnostics()))
      if (url.pathname === '/restart') await stub.reset()
      if (url.pathname === '/alarm') {
        await stub.runAlarm()
        return Response.json({ ok: true })
      }
      const raw: unknown = await request.json()
      if (url.pathname === '/control') {
        await stub.control(raw)
        return Response.json({ ok: true })
      }
      if (url.pathname === '/update') {
        const body = z.object({ state: z.unknown(), patch: z.unknown() }).parse(raw)
        return Response.json({
          state: JSON.parse((await stub.update(body.state, body.patch)) ?? 'null'),
        })
      }
      if (url.pathname === '/purge') {
        const body = z.object({ state: z.unknown(), now: z.number() }).parse(raw)
        return Response.json({ purged: await stub.purge(body.state, body.now) })
      }
      const query =
        url.pathname === '/receipt'
          ? z.object({ reference: StudioPythonSdkReferenceSchema, digest: z.string() }).parse(raw)
          : undefined
      const response =
        url.pathname === '/open'
          ? await stub.open(raw)
          : url.pathname === '/curate'
            ? await stub.curate(raw)
            : query
              ? await stub.receipt(query.reference, query.digest)
              : await stub.cancel(raw)
      return new Response(response.bodyJson, { status: response.status })
    } catch (error) {
      return Response.json({ rejected: true, error: String(error) }, { status: 409 })
    }
  },
} satisfies ExportedHandler<FixtureEnv>
