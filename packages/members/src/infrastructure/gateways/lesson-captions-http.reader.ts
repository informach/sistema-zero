import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { vttToTranscriptParagraphs } from '@sistemazero/core/learning/lesson-transcripts'
import type { LessonCaptionsReader } from '../../domain/ports/lesson-captions-reader.port'

/** O mesmo teto da legenda que a base do Zappy aceita (480 KB). */
export const LESSON_CAPTION_MAX_BYTES = 480 * 1024
const DEFAULT_TIMEOUT_MS = 8_000
const DEFAULT_CACHE_MS = 10 * 60 * 1000
/** Falha guardada por pouco tempo: um vídeo com a legenda fora do ar não martela o R2. */
const FAILURE_CACHE_MS = 60 * 1000
const DEFAULT_CACHE_ENTRIES = 200

type Resolve = (hostname: string) => Promise<string[]>

const defaultResolve: Resolve = async (hostname) =>
  (await lookup(hostname, { all: true, verbatim: true })).map((entry) => entry.address)

/** Endereço que não pode ser buscado do servidor: rede local, loopback, link-local e afins. */
export function isPrivateAddress(address: string): boolean {
  const version = isIP(address)
  if (version === 4) {
    const [a = 0, b = 0] = address.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    )
  }
  if (version === 6) {
    const lower = address.toLowerCase()
    if (lower === '::' || lower === '::1') return true
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower)
    if (mapped?.[1]) return isPrivateAddress(mapped[1])
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(lower)
  }
  return true
}

/**
 * A régua do endereço da legenda: só `https`, porta padrão, sem usuário e senha, nome de domínio
 * público (nunca IP solto, `localhost`, `.internal`, `.local` nem nome de uma palavra só).
 */
export function captionUrlAllowed(raw: string): URL | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  if (url.port && url.port !== '443') return null
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!host.includes('.') || isIP(host.replace(/^\[|\]$/g, ''))) return null
  if (/(^|\.)(localhost|internal|local|lan|home|intranet|corp)$/.test(host)) return null
  return url
}

async function readCapped(response: Response, max: number): Promise<string | null> {
  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > max) return null
  if (!response.body) return null
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > max) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

/**
 * Busca a legenda pública do vídeo (Mesa da família, lote 4) com as defesas de um pedido que sai
 * do servidor: a régua do endereço, o nome resolvido fora da rede local, sem seguir redirecionamento,
 * com prazo e teto de tamanho. O texto limpo fica guardado em memória por 10 minutos (a legenda do
 * R2 só muda quando a equipe sincroniza de novo), até 200 vídeos.
 */
export class HttpLessonCaptionsReader implements LessonCaptionsReader {
  private readonly cache = new Map<string, { at: number; value: string[] | null }>()

  constructor(
    private readonly deps: {
      fetch?: typeof fetch
      resolve?: Resolve
      clock?: () => Date
      timeoutMs?: number
      cacheMs?: number
      cacheEntries?: number
    } = {},
  ) {}

  async paragraphs(raw: string): Promise<string[] | null> {
    const url = captionUrlAllowed(raw)
    if (!url) return null
    const key = url.toString()
    const now = (this.deps.clock ?? (() => new Date()))().getTime()
    const cached = this.cache.get(key)
    if (cached) {
      const ttl = cached.value ? (this.deps.cacheMs ?? DEFAULT_CACHE_MS) : FAILURE_CACHE_MS
      if (now - cached.at < ttl) return cached.value
      this.cache.delete(key)
    }
    const value = await this.fetchParagraphs(url)
    this.remember(key, { at: now, value })
    return value
  }

  private remember(key: string, entry: { at: number; value: string[] | null }) {
    const max = this.deps.cacheEntries ?? DEFAULT_CACHE_ENTRIES
    this.cache.delete(key)
    this.cache.set(key, entry)
    while (this.cache.size > max) {
      const oldest = this.cache.keys().next().value
      if (oldest === undefined) break
      this.cache.delete(oldest)
    }
  }

  private async fetchParagraphs(url: URL): Promise<string[] | null> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.deps.timeoutMs ?? DEFAULT_TIMEOUT_MS)
    try {
      const addresses = await (this.deps.resolve ?? defaultResolve)(url.hostname)
      if (!addresses.length || addresses.some(isPrivateAddress)) return null
      const response = await (this.deps.fetch ?? fetch)(url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { accept: 'text/vtt, text/plain;q=0.9' },
      })
      if (response.status !== 200) {
        await response.body?.cancel().catch(() => undefined)
        return null
      }
      const text = await readCapped(response, LESSON_CAPTION_MAX_BYTES)
      if (text === null) return null
      const paragraphs = vttToTranscriptParagraphs(text)
      return paragraphs.length ? paragraphs : null
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }
}
