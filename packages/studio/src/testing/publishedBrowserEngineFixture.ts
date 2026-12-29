import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import publishedBrowser from '../../scripts/fixtures/project-run-context-browser-2026-11-28.json'
import snapshot from '../../scripts/fixtures/project-run-context-browser-engines-2026-11-28.json'

let cached: string | undefined
const digest = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')

/** Bytes históricos autenticados pelo manifesto publicado; nunca recompostos pelo motor atual. */
export function publishedBrowserEngineFixture(): string {
  if (cached === undefined) {
    if (
      snapshot.sourceCommit !== publishedBrowser.sourceCommit ||
      snapshot.encoding !== 'gzip-base64-json' ||
      !/^[0-9a-f]{40}$/.test(snapshot.reconstructionCommit) ||
      digest(publishedBrowser.factorySource) !== publishedBrowser.factorySha256
    )
      throw new Error('A origem da fixture histórica do navegador não confere.')
    const compressed = Buffer.from(snapshot.enginesGzipBase64, 'base64')
    if (compressed.toString('base64') !== snapshot.enginesGzipBase64)
      throw new Error('A fixture histórica do navegador não está em base64 canônico.')
    const decoded: unknown = JSON.parse(gunzipSync(compressed).toString('utf8'))
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded))
      throw new Error('A fixture histórica do navegador não contém os motores.')
    const engine = (decoded as Record<string, unknown>).complete
    const copy = snapshot.copies.complete
    const published = publishedBrowser.copies.some(
      (item) =>
        item.extensionId === 'game-2d' &&
        item.variant === 'completo' &&
        item.canonicalSha256 === copy.canonicalSha256 &&
        item.browserSha256 === copy.browserSha256,
    )
    if (
      !published ||
      typeof engine !== 'string' ||
      digest(engine) !== copy.browserSha256 ||
      copy.browserSha256 !== publishedBrowser.observedCopy.sha256
    )
      throw new Error(
        'Os bytes históricos do motor não conferem com a cópia observada no navegador.',
      )
    cached = engine
  }
  return cached
}
