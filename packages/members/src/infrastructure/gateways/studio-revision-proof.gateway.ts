import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { readPublicationExecution } from '@sistemazero/core/multiplayer'
import {
  isStudioClassicPublication,
  isStudioProPublication,
  isStudioPublication,
  isStudioPythonPublication,
} from '@sistemazero/core/studio'
import type { StudioRevisionProofPort } from '../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

interface Options {
  baseUrl: string
  token: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}
export class StudioRevisionProofGateway implements StudioRevisionProofPort {
  private readonly base: string
  constructor(private readonly options: Options) {
    const base = new URL(options.baseUrl)
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      base.pathname !== '/'
    )
      throw new Error('Origem interna da revisão inválida.')
    if (options.token.length < 16) throw new Error('Credencial interna da revisão inválida.')
    this.base = base.origin
  }
  private async publication(input: { publicationId: string; ownerHash: string }) {
    const response = await (this.options.fetchImpl ?? fetch)(`${this.base}/v1/publications`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        authorization: `Bearer ${this.options.token}`,
      },
      body: JSON.stringify({
        operation: 'get',
        playId: input.publicationId,
        owner: input.ownerHash,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(this.options.timeoutMs ?? 4000),
    })
    if (response.status === 404 || response.status === 403) return null
    if (!response.ok) throw new PublicationOwnershipUnresolvedError('source-unavailable')
    const value: unknown = await readJsonBodyWithLimit(response, 64 * 1024)
    if (value === null) return null
    if (!isStudioPublication(value) || value.playId !== input.publicationId)
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    if (value.disabled) return null
    if (
      !(
        isStudioClassicPublication(value) ||
        isStudioPythonPublication(value) ||
        (isStudioProPublication(value) && !('publicationVersion' in value))
      )
    )
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    return value
  }
  async readExecution(input: { publicationId: string; revision: string; ownerHash: string }) {
    const publication = await this.publication(input)
    const revision = publication?.revisions.find((item) => item.id === input.revision)
    if (!revision) return null
    return readPublicationExecution('execution' in revision ? revision.execution : undefined)
  }
  async inspect(input: { publicationId: string; ownerHash: string }) {
    const value = await this.publication(input)
    if (!value) return null
    return {
      publicationId: value.playId,
      activeRevision: value.activeRevision,
      revisions: value.revisions.map((revision) => ({
        publicationId: value.playId,
        revision: revision.id,
        sourceHash: revision.sourceHash,
        artifactHash: revision.artifactHash,
      })),
    }
  }
  async read(input: { publicationId: string; revision: string; ownerHash: string }) {
    const publication = await this.inspect(input)
    return publication?.revisions.find((item) => item.revision === input.revision) ?? null
  }
}
