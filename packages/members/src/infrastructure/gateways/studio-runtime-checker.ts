import { createHash } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { EXECUTION_OBSERVED_MAX, isProjectCheckResponse } from '@sistemazero/core/learning'
import type { Logger } from '@sistemazero/core/logging'
import {
  createCheckScope,
  isProCheckProject,
  prepareClassicCheckDocument,
  prepareClassicExecutionIdentity,
  proCheckBinaries,
  proCheckSourceFiles,
} from '@sistemazero/studio/server-check'
import {
  ProjectCheckBusyError,
  ProjectCheckRejectedError,
  ProjectCheckUnavailableError,
} from '../../domain/learning/learning.errors'
import type {
  ProjectExecutionChecker,
  ProjectExecutionCheckInput,
  ProjectExecutionCheckOutput,
  ProjectExecutionWarmInput,
} from '../../domain/ports/project-execution-checker.port'
import { stableJson } from '../../domain/shared/stable-json'

export interface StudioRuntimeCheckerOptions {
  /** Base do `studio-runtime` (o Worker da Cloudflare). */
  runtimeUrl: string
  runtimeToken: string
  /** O teste inteiro (compilar + rodar cada objetivo). */
  timeoutMs?: number
  /** Quanto tempo um resultado vale para o MESMO projeto com as MESMAS regras. */
  cacheTtlMs?: number
  cacheMax?: number
  /** Um aquecimento por criança dentro desta janela (o contêiner dorme depois de 5 min parado). */
  warmIntervalMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
  now?: () => number
  logger?: Logger
}

interface CacheEntry {
  at: number
  value: ProjectExecutionCheckOutput
}

/**
 * O adaptador do executor (etapa 3 dos objetivos, 18/10/2026). Monta o pedido com o
 * `@sistemazero/studio/server-check` (documento de prévia no clássico, árvore e materiais no Pro),
 * chama `POST /v1/check` e devolve o resultado por objetivo.
 *
 * - Sem mudança no projeto nem nas regras, o resultado é REAPROVEITADO (cache por impressão) e
 *   dois pedidos iguais ao mesmo tempo dividem uma ida ao executor.
 * - Executor fora do ar, lento ou com resposta estranha: `ProjectCheckUnavailableError`. Nunca
 *   aprova por falha.
 */
export function createStudioRuntimeChecker(
  opts: StudioRuntimeCheckerOptions,
): ProjectExecutionChecker {
  const doFetch = opts.fetchImpl ?? fetch
  const base = opts.runtimeUrl.trim().replace(/\/$/, '')
  const timeoutMs = opts.timeoutMs ?? 150_000
  const ttl = opts.cacheTtlMs ?? 10 * 60_000
  const max = opts.cacheMax ?? 200
  const now = opts.now ?? Date.now
  const cache = new Map<string, CacheEntry>()
  const inFlight = new Map<string, Promise<ProjectExecutionCheckOutput>>()
  const warmInterval = opts.warmIntervalMs ?? 3 * 60_000
  const warmedAt = new Map<string, number>()
  // O nome do contêiner no executor: o aquecimento e a verificação precisam do MESMO.
  const executionIdOf = (requester: string) =>
    `check-${createHash('sha256').update(requester).digest('hex').slice(0, 40)}`

  async function run(input: ProjectExecutionCheckInput): Promise<ProjectExecutionCheckOutput> {
    const scope = createCheckScope()
    const executionId = executionIdOf(input.requester)
    let body: Record<string, unknown>
    if (input.kind === 'pro') {
      if (!isProCheckProject(input.project) || !input.templateId)
        throw new ValidationError('Este projeto não é do tipo desta parte.')
      let binaries: Record<string, { base64: string; sha256: string }>
      try {
        binaries = await proCheckBinaries(input.project)
      } catch {
        throw new ValidationError('Os materiais do projeto são inválidos.')
      }
      body = {
        mode: 'pro',
        executionId,
        scope,
        templateId: input.templateId,
        files: proCheckSourceFiles(input.project),
        ...(Object.keys(binaries).length ? { binaries } : {}),
        objectives: input.objectives,
        screenshots: input.screenshots === true,
      }
    } else {
      let document: string
      try {
        document = await prepareClassicCheckDocument(input.project, scope)
      } catch {
        throw new ValidationError('Não consegui abrir este projeto para testar.')
      }
      body = {
        mode: 'classic',
        executionId,
        scope,
        document,
        objectives: input.objectives,
        screenshots: input.screenshots === true,
      }
    }
    let response: Response
    try {
      response = await doFetch(`${base}/v1/check`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${opts.runtimeToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      opts.logger?.warn('studio-runtime check unreachable', { error: String(error) })
      throw new ProjectCheckUnavailableError()
    }
    const raw: unknown = await readJsonBodyWithLimit(response, 6_000_000).catch(() => null)
    const result = isProjectCheckResponse(raw) ? raw : null
    if (response.status === 429) throw new ProjectCheckBusyError()
    // Recusa do executor é de AUTORIA (ou de tamanho): a criança lê "não consegui testar", a
    // equipe lê o motivo. Nunca é guardada (só o sucesso entra no cache).
    if (response.status === 400 && result && !result.ok)
      throw new ProjectCheckRejectedError(result.message || 'O projeto não pode ser testado.')
    if (response.status === 413)
      throw new ProjectCheckRejectedError('O projeto ficou grande demais para o teste.')
    if (!response.ok || !result?.ok || result.results.length !== input.objectives.length) {
      opts.logger?.warn('studio-runtime check failed', { status: response.status })
      throw new ProjectCheckUnavailableError()
    }
    const byId = new Map(result.results.map((item) => [item.id, item]))
    return {
      results: input.objectives.map((objective) => {
        const item = byId.get(objective.id)
        // Exact cardinality plus unique canonical IDs forbids missing/extra verdicts.
        if (!item) throw new ProjectCheckUnavailableError()
        return {
          id: objective.id,
          passed: item.passed,
          ...(item.detail !== undefined ? { detail: item.detail.slice(0, 1000) } : {}),
          // O que o jogo mostrou (coluna "Aconteceu" do Construtor); executor antigo não manda.
          ...(item.observado !== undefined
            ? { observado: item.observado.slice(0, EXECUTION_OBSERVED_MAX) }
            : {}),
        }
      }),
      ...(result.screenshots ? { screenshots: result.screenshots } : {}),
    }
  }

  function warm(input: ProjectExecutionWarmInput): void {
    const executionId = executionIdOf(input.requester)
    const key = `${executionId}:${input.threeD ? '3d' : '2d'}`
    const last = warmedAt.get(key)
    if (last !== undefined && now() - last < warmInterval) return
    warmedAt.delete(key)
    warmedAt.set(key, now())
    while (warmedAt.size > max) {
      const oldest = warmedAt.keys().next().value
      if (oldest === undefined) break
      warmedAt.delete(oldest)
    }
    const started = now()
    void doFetch(`${base}/v1/check/warm`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${opts.runtimeToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ executionId, threeD: input.threeD }),
      redirect: 'error',
      signal: AbortSignal.timeout(60_000),
    })
      .then(async (response) => {
        await response.body?.cancel().catch(() => undefined)
        if (!response.ok) {
          // Falhou: a próxima abertura tenta de novo.
          warmedAt.delete(key)
          opts.logger?.warn('studio-runtime check warm failed', { status: response.status })
          return
        }
        opts.logger?.info('studio-runtime check warm', {
          threeD: input.threeD,
          ms: now() - started,
        })
      })
      .catch((error) => {
        warmedAt.delete(key)
        opts.logger?.warn('studio-runtime check warm unreachable', { error: String(error) })
      })
  }

  return {
    warm,
    async check(input) {
      // A captura é só da equipe e pesa até 3 MB: esse pedido vai sempre ao executor e não entra no
      // cache, que guarda só os resultados da verificação da criança.
      if (input.screenshots) return run(input)
      let identity: unknown = input.project
      let capturedInput = input
      if (input.kind === 'classic') {
        try {
          // Validate and capture before the lookup. Saved-at and Blockly layout
          // do not change the executable, while code, resources and rules do.
          const prepared = await prepareClassicExecutionIdentity(input.project)
          capturedInput = { ...input, project: prepared.project }
          identity = { requester: input.requester, executable: prepared.fingerprint }
        } catch {
          throw new ValidationError('Não consegui abrir este projeto para testar.')
        }
      }
      const key = createHash('sha256')
        .update(
          stableJson({
            kind: input.kind,
            templateId: input.templateId ?? null,
            objectives: input.objectives,
            project: identity,
          }),
        )
        .digest('hex')
      const cached = cache.get(key)
      if (cached && now() - cached.at < ttl) return cached.value
      const pending = inFlight.get(key)
      if (pending) return pending
      const task = run(capturedInput)
        .then((value) => {
          cache.delete(key)
          cache.set(key, { at: now(), value })
          while (cache.size > max) {
            const oldest = cache.keys().next().value
            if (oldest === undefined) break
            cache.delete(oldest)
          }
          return value
        })
        .finally(() => inFlight.delete(key))
      inFlight.set(key, task)
      return task
    },
  }
}
