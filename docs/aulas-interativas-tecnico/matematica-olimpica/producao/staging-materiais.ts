/** Mesmos adaptadores de armazenamento do Admin, exclusivamente em staging. */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  r2DigestPrivateObject,
  r2PutObject,
  r2PutObjectPrivate,
} from '../../../../packages/admin/src/server/r2'

if (process.env.RAILWAY_ENVIRONMENT_ID !== 'f634cff6-aafb-4804-8b69-172fad4e946e')
  throw Error('Somente staging')
const request = JSON.parse(readFileSync(process.argv[2]!, 'utf8'))
const prefix = 'cursos/matematica-olimpica/staging/' + request.profile
const folder = resolve(request.folder, 'materiais')
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const files = []
for (const [name, label, notebook] of [
  ['apostila.pdf', 'Apostila ilustrada do curso', true],
  ['apostila.docx', 'Apostila editável do curso', false],
  ['atividades.pdf', 'Atividades: apoio opcional para imprimir', false],
  ['atividades.docx', 'Atividades: apoio opcional editável', false],
] as const) {
  const path = resolve(folder, name)
  if (!existsSync(path)) continue
  const bytes = readFileSync(path)
  const type = name.endsWith('.pdf')
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  const key = prefix + '/' + digest(bytes) + '/' + name
  await r2PutObjectPrivate({ key, body: bytes, contentType: type })
  const stored = await r2DigestPrivateObject(key, bytes.length)
  if (
    !stored ||
    stored.sha256 !== digest(bytes) ||
    stored.bytes !== bytes.length ||
    stored.contentType !== type
  )
    throw Error('Anexo divergente após upload: ' + name)
  files.push({
    label,
    notebook,
    url: 'r2priv:' + key,
    type,
    bytes: bytes.length,
    sha256: digest(bytes),
  })
}
const bytes = readFileSync(resolve(folder, 'apostila-capa.png'))
const cover = await r2PutObject({
  key: prefix + '/' + digest(bytes) + '/capa.png',
  body: bytes,
  contentType: 'image/png',
})
const response = await fetch(cover.url, { method: 'HEAD', signal: AbortSignal.timeout(20000) })
if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
  throw Error('Capa indisponível')
console.log(
  'SZ_MATH_MEDIA=' +
    JSON.stringify({
      files,
      cover: { url: cover.url, sha256: digest(bytes), bytes: bytes.length },
    }),
)
