/** Publicação explicitamente autorizada para staging. Registra o ator real, sem criar revisores. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { AMBIENTES, noServico } from '../../../../scripts/cursos/lib/railway'

const root = resolve(import.meta.dir, '../../../..')
const cache = resolve(root, '.cache/olitef')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const save = (path: string, value: unknown) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
}
const operator = read(resolve(cache, 'operador.json'))
if (operator.environmentId !== AMBIENTES.staging) throw Error('Somente staging')
const catalog = read(resolve(import.meta.dir, 'catalogo-nativo.json'))
const code = readFileSync(resolve(import.meta.dir, 'cadastro-remoto.mjs'), 'utf8')
const call = (data: Record<string, unknown>) =>
  noServico('staging', 'members', code, {
    environmentId: AMBIENTES.staging,
    actorId: operator.actor.id,
    ...data,
  })
const action = process.argv[2]
if (action === 'language') {
  const tracks = catalog.tracks.map((track: any) => {
    const current = read(resolve(cache, 'tracks', track.key + '.json'))[0]
    return { id: current.id, expectedTitle: current.name, title: track.title }
  })
  const courses = catalog.courses.map((course: any) => {
    const current = read(resolve(cache, 'courses', course.slug + '.json'))[0]
    const original = read(
      resolve(cache, 'tracks', 'educacao-financeira-' + course.profile + '.json'),
    )[0]
    return { id: current.id, slug: course.slug, expectedTitle: original.name, title: course.title }
  })
  save(
    resolve(cache, 'publication/language.json'),
    await call({ action: 'update-language', courses, tracks }),
  )
  console.log('Nomes dos nove cursos e nove trilhas conferidos, com os estados preservados.')
} else if (action === 'activities') {
  const imports = readdirSync(resolve(cache, 'imports'))
    .sort()
    .flatMap((file) => read(resolve(cache, 'imports', file)).items)
  const previews = new Map(
    readdirSync(resolve(cache, 'previews'))
      .flatMap((file) => read(resolve(cache, 'previews', file)))
      .map((item: any) => [item.draftId, item]),
  )
  for (let start = 0; start < imports.length; start += 20) {
    const receipt = resolve(cache, 'publication/activities', start + '.json')
    if (existsSync(receipt)) continue
    const request = resolve(cache, 'publication/requests', start + '.json')
    if (!existsSync(request))
      save(
        request,
        imports.slice(start, start + 20).map((item: any) => ({
          ...item,
          ...(previews.get(item.draftId) as object),
          reviewRequestId: crypto.randomUUID(),
          publishRequestId: crypto.randomUUID(),
        })),
      )
    save(receipt, await call({ action: 'publish-activities', items: read(request) }))
    console.log(
      'Atividades publicadas: ' + Math.min(start + 20, imports.length) + '/' + imports.length,
    )
  }
} else if (action === 'libraries') {
  const libraries = catalog.libraries.map((library: any) => {
    const receipt = read(resolve(cache, 'imports', basename(library.files[0]) + '.json'))
    const ids: string[] = []
    if (library.slug === 'educacao-financeira-faisca-basico') {
      const manifest = read(resolve(root, library.files[0]))
      const keys = new Set(manifest.activities.map((a: { key: string }) => a.key))
      for (const item of receipt.items) {
        if (!keys.delete(item.key)) throw Error('Chave inesperada no recibo da Faísca')
        ids.push(item.activityId)
      }
      if (keys.size || ids.length !== 9 || new Set(ids).size !== 9) {
        throw Error('Recibo incompleto ou duplicado na Faísca')
      }
    }
    return {
      id: receipt.libraryId,
      slug: library.slug,
      activities: library.activities,
      ids,
      requestId: crypto.randomUUID(),
    }
  })
  save(
    resolve(cache, 'publication/libraries.json'),
    await call({ action: 'publish-libraries', libraries }),
  )
  console.log('34 bibliotecas publicadas.')
} else if (action === 'courses') {
  const courses = catalog.courses.map(
    (course: any) => read(resolve(cache, 'courses', course.slug + '.json'))[0],
  )
  save(
    resolve(cache, 'publication/courses.json'),
    await call({ action: 'publish-courses', courses }),
  )
  console.log('Publicação dos nove cursos conferida.')
} else if (action === 'tracks') {
  const tracks = readdirSync(resolve(cache, 'tracks')).flatMap((file) =>
    read(resolve(cache, 'tracks', file)),
  )
  save(resolve(cache, 'publication/tracks.json'), await call({ action: 'publish-tracks', tracks }))
  console.log('Publicação das trilhas conferida; impedimentos reais constam no recibo.')
} else throw Error('Use activities, libraries, courses, tracks ou language')
