import { verifyStudioPythonDeployment } from '@sistemazero/core/studio/python-runtime-distribution'
import type { StudioPythonSourceBatchRequest } from '@sistemazero/core/studio/python-source-analysis'
import {
  StudioPythonSourceJobStateSchema,
  StudioPythonSourceReferenceSchema,
  studioPythonSourceJobId,
  studioPythonSourceScope,
  verifyStudioPythonSourceOpen,
} from '@sistemazero/core/studio/python-source-service'
import { pythonSourceTestReport } from '../../../core/tests/fixtures/python-source'
import { createPythonDistributionRegistry } from '../../src/python-distributions'
import type { PythonInspectionSandbox } from '../../src/python-inspection'
import { PythonSourceAnalysisJob } from '../../src/python-source-job'
/** Controlled SDK transport; real DO/SQL/lifetime, not native Python qualification. */
export class SourceJobProbe extends PythonSourceAnalysisJob {
  constructor(ctx: DurableObjectState, env: import('../../src/index').Env) {
    super(ctx, env)
    // Diagnostics contain only synthetic test data; no equivalent endpoint/log exists in production.
    for (const [name, method] of Object.entries(this.sourceStore)) {
      Object.defineProperty(this.sourceStore, name, {
        value: (...args: unknown[]) => {
          try {
            return Reflect.apply(method, this.sourceStore, args)
          } catch (error) {
            console.error('SOURCE_SQL_PROOF', name, String(error))
            throw error
          }
        },
      })
    }
  }
  override async open(raw: unknown) {
    const response = await super.open(raw)
    if (response.status !== 503) return response
    let phase = 'request'
    try {
      const open = await verifyStudioPythonSourceOpen(raw)
      phase = 'address'
      const job = await studioPythonSourceJobId(studioPythonSourceScope(open))
      const ns = this.env.PythonSourceAnalysisJobs
      if (!ns || ns.idFromName(job).toString() !== this.ctx.id.toString())
        throw new Error('address mismatch')
      phase = 'configuration'
      if (!this.env.STUDIO_PYTHON_DISTRIBUTIONS_SHA256) throw new Error('configuration missing')
      phase = 'compiler'
      await this.approveCompiler(
        open.batch,
        studioPythonSourceScope(open),
        AbortSignal.timeout(5000),
        () => {},
      )
      phase = 'fence'
      if (ns !== this.env.PythonSourceAnalysisJobs) throw new Error('namespace identity changed')
      phase = 'sql'
      this.sourceStore.read()
      phase = 'alarm'
      await this.ctx.storage.setAlarm(open.expiresAt)
      return {
        status: 503,
        bodyJson: JSON.stringify({
          diagnostic: phase,
          reason: 'preflight passed but admission failed',
        }),
      }
    } catch (error) {
      return { status: 503, bodyJson: JSON.stringify({ diagnostic: phase, reason: String(error) }) }
    }
  }
  private optionsJson = ''
  private releaseExec?: () => void
  private readonly releaseDestroy: (() => void)[] = []
  private seed() {
    return JSON.parse((this.env as unknown as { TEST_SEED: string }).TEST_SEED)
  }
  protected override async approveCompiler(
    ...args: Parameters<PythonSourceAnalysisJob['approveCompiler']>
  ) {
    args[3]()
    const deployment = await verifyStudioPythonDeployment(this.seed().deployment).catch((error) => {
      console.error('SOURCE_APPROVAL_PROOF', String(error))
      throw error
    })
    const registry = await createPythonDistributionRegistry({
      approvedDeployments: [{ release: deployment.release, distribution: deployment.distribution }],
      parentOrigins: ['https://test.example'],
      status: () => 'active',
    })
    args[3]()
    return {
      deployment,
      registry: {
        ...registry,
        serve: async (request: Request) => {
          const suffix = new URL(request.url).pathname.split('/').at(-1)!
          const bytes = this.seed().contents[suffix]
          return new Response(new Uint8Array(bytes))
        },
      },
    }
  }
  protected override createOwnedSandbox(): PythonInspectionSandbox {
    return {
      mkdir: async () => {},
      writeFile: async (_path, body) => {
        if (typeof body === 'string') {
          this.optionsJson = body
          return
        }
        await new Response(body).arrayBuffer()
      },
      exec: async (command) => {
        if (command !== 'node /opt/sz-runtime/python-source-analysis.mjs')
          throw new Error('unexpected command')
        await this.ctx.storage.put('executed', true)
        if (await this.ctx.storage.get('pause'))
          await new Promise<void>((resolve) => {
            this.releaseExec = resolve
          })
        return { success: true, stdout: '', stderr: '' }
      },
      readFile: async () => {
        const batch = JSON.parse(this.optionsJson).sourceBatch as StudioPythonSourceBatchRequest
        return { content: JSON.stringify(pythonSourceTestReport(batch)) }
      },
      destroy: async () => {
        const count = ((await this.ctx.storage.get<number>('destroyed')) ?? 0) + 1
        await this.ctx.storage.put('destroyed', count)
        if (await this.ctx.storage.get('holdCleanup'))
          await new Promise<void>((resolve) => {
            this.releaseDestroy.push(resolve)
          })
        if (await this.ctx.storage.get('failCleanup')) throw new Error('controlled cleanup failure')
      },
    }
  }
  async diagnostics() {
    return JSON.stringify({
      state: this.sourceStore.read(),
      metadata: this.ctx.storage.sql.exec('SELECT count(*) AS n FROM source_metadata').one().n,
      files: this.ctx.storage.sql.exec('SELECT count(*) AS n FROM source_files').one().n,
      alarm: await this.ctx.storage.getAlarm(),
      destroyed: await this.ctx.storage.get('destroyed'),
      executed: await this.ctx.storage.get('executed'),
    })
  }
  async control(raw: unknown) {
    if (!raw || typeof raw !== 'object') throw new Error('invalid control')
    for (const key of ['pause', 'failCleanup', 'holdCleanup'])
      if (key in raw) await this.ctx.storage.put(key, (raw as Record<string, unknown>)[key])
    if ('release' in raw) this.releaseExec?.()
    if ('releaseCleanup' in raw) for (const release of this.releaseDestroy.splice(0)) release()
  }
  reset() {
    this.ctx.abort('EXPECTED_SOURCE_JOB_RESTART')
  }
  runAlarm() {
    return this.alarm()
  }
  update(raw: unknown, changes: unknown) {
    return JSON.stringify(
      this.sourceStore.update(StudioPythonSourceJobStateSchema.parse(raw), changes),
    )
  }
  purge(raw: unknown, now: number) {
    return this.sourceStore.purge(StudioPythonSourceJobStateSchema.parse(raw), now)
  }
}
interface Env {
  PythonSourceAnalysisJobs: DurableObjectNamespace<SourceJobProbe>
}
export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    const stub = env.PythonSourceAnalysisJobs.getByName(url.searchParams.get('job')!)
    try {
      if (url.pathname === '/diagnostics')
        return Response.json(JSON.parse(await stub.diagnostics()))
      if (url.pathname === '/restart') await stub.reset()
      if (url.pathname === '/alarm') {
        await stub.runAlarm()
        return Response.json({ ok: true })
      }
      const raw = (await request.json()) as Record<string, unknown>
      if (url.pathname === '/control') {
        await stub.control(raw)
        return Response.json({ ok: true })
      }
      if (url.pathname === '/update')
        return Response.json({
          state: JSON.parse((await stub.update(raw.state, raw.changes)) ?? 'null'),
        })
      if (url.pathname === '/purge')
        return Response.json({ purged: await stub.purge(raw.state, raw.now as number) })
      const response =
        url.pathname === '/open'
          ? await stub.open(raw)
          : url.pathname === '/upload'
            ? await stub.upload(
                raw.reference,
                raw.sha as string,
                new Uint8Array(raw.bytes as number[]),
              )
            : url.pathname === '/analyze'
              ? await stub.analyze(raw)
              : url.pathname === '/receipt'
                ? await stub.receipt(
                    StudioPythonSourceReferenceSchema.parse(raw.reference),
                    raw.digest as string,
                  )
                : await stub.cancel(raw)
      return new Response(response.bodyJson, { status: response.status })
    } catch (error) {
      return Response.json({ rejected: true, error: String(error) }, { status: 409 })
    }
  },
} satisfies ExportedHandler<Env>
