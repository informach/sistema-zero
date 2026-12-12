/** Usa os mesmos adaptadores de armazenamento do editor; nenhuma mídia de vídeo fictícia. */

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  r2DigestPrivateObject,
  r2PutObject,
  r2PutObjectPrivate,
} from '../../../../packages/admin/src/server/r2'

const request = JSON.parse(readFileSync(process.argv[2]!, 'utf8'))
if (process.env.RAILWAY_ENVIRONMENT_ID !== 'f634cff6-aafb-4804-8b69-172fad4e946e')
  throw Error('Somente staging')
const folder = resolve(request.folder)
const book = readFileSync(resolve(folder, '../apostila.pdf'))
const cover = readFileSync(resolve(folder, 'capa-do-curso.png'))
const hash = (b: Uint8Array) => createHash('sha256').update(b).digest('hex')
const prefix = 'cursos/educacao-financeira/staging/' + request.profile
const bookKey = prefix + '/' + hash(book) + '.pdf'
await r2PutObjectPrivate({ key: bookKey, body: book, contentType: 'application/pdf' })
const stored = await r2DigestPrivateObject(bookKey, book.length)
if (
  !stored ||
  stored.sha256 !== hash(book) ||
  stored.bytes !== book.length ||
  stored.contentType !== 'application/pdf'
)
  throw Error('PDF privado divergente depois do envio')
const coverResult = await r2PutObject({
  key: prefix + '/' + hash(cover) + '.png',
  body: cover,
  contentType: 'image/png',
})
const response = await fetch(coverResult.url, {
  method: 'HEAD',
  signal: AbortSignal.timeout(20000),
})
if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
  throw Error('Capa indisponível')
console.log(
  'SZ_FINANCE_MEDIA=' +
    JSON.stringify({
      book: {
        url: 'r2priv:' + bookKey,
        sha256: hash(book),
        bytes: book.length,
        readBackVerified: true,
      },
      cover: { url: coverResult.url, sha256: hash(cover), bytes: cover.length },
    }),
)
