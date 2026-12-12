/** Publicação retomável de Matemática, exclusivamente no Members real de staging. */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { AMBIENTES, noServico } from '../../../../scripts/cursos/lib/railway'

const root = resolve(import.meta.dir, '../../../..')
const cache = resolve(root, '.cache/matematica-staging')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const save = (path: string, value: unknown) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
}
const catalog = read(resolve(import.meta.dir, 'catalogo-staging.json'))
const operator = read(resolve(cache, 'operador.json'))
if (operator.environmentId !== AMBIENTES.staging) throw Error('Somente staging')
const importKey = (file: string) => createHash('sha256').update(file).digest('hex').slice(0, 20)
const imports = catalog.libraries.flatMap((l: any) =>
  l.files.map((file: string) => read(resolve(cache, 'imports', importKey(file) + '.json'))),
)
const ownedLibraryIds = [...new Set(imports.map((i: any) => i.libraryId))]
const code =
  readFileSync(resolve(import.meta.dir, 'staging-remoto.mjs'), 'utf8').replace(
    'return perform(p, call)',
    'return publishStaging(p, call)',
  ) +
  '\n' +
  readFileSync(resolve(import.meta.dir, 'publicacao-remota.mjs'), 'utf8')
const call = (data: Record<string, unknown>) =>
  noServico<any>('staging', 'members', code, {
    environmentId: AMBIENTES.staging,
    actorId: operator.actor.id,
    ownedLibraryIds,
    ownedLibrarySlugs: catalog.libraries.map((l: any) => l.slug),
    ownedCourseSlugs: catalog.courses.map((c: any) => c.slug),
    ownedTrackNames: catalog.tracks.map((t: any) => t.name),
    ...data,
  })
const action = process.argv[2]
if (action === 'activities') {
  const items = [
    ...new Map(imports.flatMap((i: any) => i.items).map((i: any) => [i.draftId, i])).values(),
  ]
  // IDs por atividade permitem retomar mesmo quando novas avaliações entram no catálogo.
  const pending = items.filter(
    (i: any) => !existsSync(resolve(cache, 'publication/activities', i.draftId + '.json')),
  )
  for (let offset = 0; offset < pending.length; offset += 100) {
    const batch = pending.slice(offset, offset + 100).map((item: any) => {
      const request = resolve(cache, 'publication/requests', item.draftId + '.json')
      if (!existsSync(request))
        save(request, {
          ...item,
          ...read(resolve(cache, 'previews', item.draftId + '.json')),
          reviewRequestId: crypto.randomUUID(),
          publishRequestId: crypto.randomUUID(),
        })
      return read(request)
    })
    const results = await call({ action: 'publish-activities', items: batch })
    for (const result of results)
      save(resolve(cache, 'publication/activities', result.draftId + '.json'), result)
    console.log(
      'Atividades publicadas: ' + Math.min(offset + 100, pending.length) + '/' + pending.length,
    )
  }
} else if (action === 'libraries') {
  const libraries = catalog.libraries.map((l: any) => ({
    id: read(resolve(cache, 'imports', importKey(l.files[0]) + '.json')).libraryId,
    items: l.items,
    requestId: crypto.randomUUID(),
  }))
  save(
    resolve(cache, 'publication/libraries.json'),
    await call({ action: 'publish-libraries', libraries }),
  )
  console.log(libraries.length + ' bibliotecas publicadas.')
} else if (action === 'courses') {
  const courses = catalog.courses.map((c: any) => ({
    ...read(resolve(cache, 'courses', c.slug + '.json')),
    subtitle: c.subtitle,
    description: c.description,
    moduleSummaries: c.modules.map((m: any) => ({ title: m.title, summary: m.summary })),
  }))
  save(
    resolve(cache, 'publication/courses.json'),
    await call({ action: 'publish-courses', courses }),
  )
  console.log(courses.length + ' catálogos de curso publicados; gravações continuam pendentes.')
} else if (action === 'tracks') {
  const courses = new Map(
    catalog.courses.map((c: any) => [c.slug, read(resolve(cache, 'courses', c.slug + '.json')).id]),
  )
  const libraries = new Map(
    catalog.libraries.map((l: any) => [
      l.slug,
      read(resolve(cache, 'imports', importKey(l.files[0]) + '.json')).libraryId,
    ]),
  )
  const tracks = catalog.tracks.map((t: any) => {
    const previous = read(resolve(cache, 'tracks', t.key + '.json'))
    return {
      id: previous.id,
      name: t.name,
      previousItems: previous.items,
      items: t.items.map((i: any) => ({
        kind: i.kind,
        id: (i.kind === 'course' ? courses : libraries).get(i.slug),
        challenge: false,
      })),
    }
  })
  if (tracks.some((t: any) => t.items.some((i: any) => !i.id))) throw Error('Referência ausente')
  const results = await call({ action: 'publish-tracks', tracks })
  save(resolve(cache, 'publication/tracks.json'), results)
  for (const track of results) {
    const item = catalog.tracks.find((t: any) => t.name === track.name)
    save(resolve(cache, 'tracks', item.key + '.json'), track)
  }
  console.log(tracks.length + ' trilhas publicadas.')
} else if (action === 'audit') {
  const receipts = readdirSync(resolve(cache, 'publication/activities')).map((f) =>
    read(resolve(cache, 'publication/activities', f)),
  )
  if (receipts.length !== imports.flatMap((i: any) => i.items).length)
    throw Error('Contagem de revisões publicadas diverge')
  console.log('Recibos de publicação: ' + receipts.length)
} else throw Error('Use activities, libraries, courses, tracks ou audit')
