/** Cadastro retomável em staging; usa APIs de autoria e mantém os recibos fora do Git. */

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { AMBIENTES, noServico, variaveis } from '../../../../scripts/cursos/lib/railway'
import { withMaterials } from './apoios'
import { createAdminTransport } from './staging-admin'
import { runUsingAdmin } from './staging-remoto.mjs'

const root = resolve(import.meta.dir, '../../../..')
const cache = resolve(root, '.cache/matematica-staging')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const save = (path: string, value: unknown) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
}
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const catalog = read(resolve(import.meta.dir, 'catalogo-staging.json'))
const actor = read(resolve(cache, 'operador.json'))
if (actor.environmentId !== AMBIENTES.staging) throw Error('Operador de outro ambiente')
const code = readFileSync(resolve(import.meta.dir, 'staging-remoto.mjs'), 'utf8')
const adminTransport = process.argv.includes('--admin')
  ? createAdminTransport(resolve(cache, 'admin-session.private.json'))
  : null
const call = (data: Record<string, unknown>) => {
  const request = {
    environmentId: AMBIENTES.staging,
    actorId: actor.actor.id,
    ownedCourseSlugs: catalog.courses.map((c: any) => c.slug),
    ownedLibrarySlugs: catalog.libraries.map((l: any) => l.slug),
    ownedTrackNames: catalog.tracks.map((t: any) => t.name),
    ...data,
  }
  return adminTransport
    ? runUsingAdmin(request, adminTransport)
    : noServico<any>('staging', 'members', code, request)
}
const receipt = (kind: string, key: string) => resolve(cache, kind, key + '.json')
const importKey = (file: string) => createHash('sha256').update(file).digest('hex').slice(0, 20)
const selected = process.argv.find((x) => x.startsWith('--only='))?.slice(7)
const courses = catalog.courses.filter((c: any) => !selected || c.profile === selected)
const action = process.argv[2]

if (action === 'probe' || action === 'area') {
  const result = await call({ action })
  save(receipt('operations', action), result)
  console.log(
    JSON.stringify(
      action === 'area'
        ? result
        : {
            serviceSha: result.serviceSha,
            courses: result.courses.items.length,
            tracks: result.matrix.tracks.filter((t: any) =>
              catalog.tracks.some((x: any) => x.name === t.name && x.ageBand === t.ageBand),
            ).length,
          },
    ),
  )
} else if (action === 'courses' || action === 'final-lessons') {
  const finaisApenas = action === 'final-lessons'
  const final = '/simulado-final-formacao.manifesto.json'
  for (const course of courses) {
    if (finaisApenas && !['pais', 'professores'].includes(course.profile)) continue
    const path = receipt('courses', course.slug)
    if (!existsSync(path)) {
      if (finaisApenas) throw Error('Falta o recibo do curso existente: ' + course.slug)
      save(path, await call({ action: 'course', course }))
    }
    const registered = read(path)
    const all = course.modules.flatMap((m: any) => m.lessons)
    for (const [index, module] of course.modules.entries()) {
      const regulares = module.lessons.filter((file: string) => !file.endsWith(final))
      const batches: { key: string; files: string[] }[] = []
      if (!finaisApenas)
        for (let offset = 0; offset < regulares.length; offset += 5)
          batches.push({ key: String(offset), files: regulares.slice(offset, offset + 5) })
      for (const file of module.lessons.filter((file: string) => file.endsWith(final)))
        batches.push({ key: 'simulado-final', files: [file] })
      for (const { key, files } of batches) {
        const documents = files.map((file) =>
          withMaterials(read(resolve(root, file)), file === all[0]),
        )
        const batchPath = receipt('lessons', course.slug + '-' + index + '-' + key)
        const inputHash = hash(documents)
        if (existsSync(batchPath)) {
          if (read(batchPath).inputHash !== inputHash)
            throw Error('Lote já cadastrado diverge da fonte; conferir antes de atualizar')
          continue
        }
        const result = await call({
          action: key === 'simulado-final' ? 'final-lessons' : 'lessons',
          courseId: registered.id,
          moduleId: registered.modules[index].id,
          documents,
        })
        save(batchPath, { inputHash, files, items: result })
        console.log(
          'Aulas cadastradas: ' + course.profile + ' / ' + module.title + ' / ' + result.length,
        )
      }
    }
    console.log((finaisApenas ? 'Simulado cadastrado: ' : 'Curso cadastrado: ') + course.slug)
  }
} else if (action === 'libraries') {
  const failures = []
  for (const library of catalog.libraries.filter((l: any) => !selected || l.profile === selected)) {
    for (const file of library.files) {
      const manifest = read(resolve(root, file))
      const inputHash = hash(manifest)
      const path = receipt('imports', importKey(file))
      if (existsSync(path)) {
        if (read(path).inputHash !== inputHash)
          throw Error('Manifesto remoto diverge da fonte cadastrada')
        continue
      }
      const operationPath = receipt('operation-ids', importKey(file))
      if (!existsSync(operationPath)) save(operationPath, { operationId: crypto.randomUUID() })
      try {
        const result = await call({
          action: 'library',
          manifest,
          operationId: read(operationPath).operationId,
        })
        save(path, { file, inputHash, ...result })
        console.log('Biblioteca/lote cadastrado: ' + file.split('/').pop())
      } catch (error) {
        failures.push({ file, error: String(error) })
        console.log('Lote pendente: ' + file.split('/').pop() + ' / ' + String(error).slice(0, 300))
      }
    }
  }
  save(receipt('operations', 'libraries-errors' + (selected ? '-' + selected : '')), failures)
  if (failures.length) process.exitCode = 1
} else if (action === 'tracks' || action === 'previews') {
  const imports = catalog.libraries
    .filter((l: any) => action !== 'previews' || !selected || l.profile === selected)
    .flatMap((l: any) => l.files)
    .map((file: string) => {
      const path = receipt('imports', importKey(file))
      if (!existsSync(path)) {
        if (action === 'previews') return null
        throw Error('Importação pendente: ' + file)
      }
      return read(path)
    })
    .filter(Boolean)
  const ids = [...new Set(imports.map((r: any) => r.libraryId))]
  if (action === 'previews') {
    const items = [
      ...new Map(imports.flatMap((r: any) => r.items).map((i: any) => [i.draftId, i])).values(),
    ]
    for (let offset = 0; offset < items.length; offset += 25) {
      const batch = items
        .slice(offset, offset + 25)
        .filter((item: any) => !existsSync(receipt('previews', item.draftId)))
      if (batch.length === 0) continue
      const requested = batch.map((item: any) => {
        const path = receipt('preview-requests', item.draftId)
        if (!existsSync(path)) save(path, { requestId: crypto.randomUUID() })
        return { ...item, requestId: read(path).requestId }
      })
      const result = await call({ action, items: requested, ownedLibraryIds: ids })
      for (const item of result) save(receipt('previews', item.draftId), item)
      console.log('Prévias: ' + Math.min(offset + 25, items.length) + '/' + items.length)
    }
  } else {
    const courseMap = new Map(
      catalog.courses.map((c: any) => [c.slug, read(receipt('courses', c.slug)).id]),
    )
    const libraryMap = new Map(
      catalog.libraries.map((l: any) => [
        l.slug,
        read(receipt('imports', importKey(l.files[0]))).libraryId,
      ]),
    )
    for (const track of catalog.tracks.filter(
      (t: any) => !selected || t.key === selected || t.ageBand === selected,
    )) {
      const path = receipt('tracks', track.key)
      if (existsSync(path)) continue
      const body = {
        name: track.name,
        objective:
          'Compreender os conceitos, praticar com dificuldade progressiva e conferir a transferência em novos problemas.',
        audience: track.audience,
        ageBand: track.ageBand,
        areaSlug: track.areaSlug,
        goals: [
          'Compreender e representar as relações matemáticas.',
          'Resolver, conferir e explicar com apoios adequados ao perfil.',
          'Retomar os conceitos necessários a partir das evidências.',
        ],
        items: track.items.map((i: any) => ({
          kind: i.kind,
          id: (i.kind === 'course' ? courseMap : libraryMap).get(i.slug),
          challenge: false,
        })),
      }
      if (body.items.some((i: any) => !i.id)) throw Error('Referência remota ausente')
      save(path, await call({ action: 'track', track: body }))
      console.log('Trilha cadastrada: ' + track.name)
    }
  }
} else if (action === 'materials') {
  const env = variaveis('staging', 'admin')
  for (const course of courses) {
    // A capa flat 2D acompanha os vídeos. A apostila da Faísca e a do Explorador são para a área
    // dos pais e nunca vão na aula.
    if (course.profile === 'faisca' || course.profile === 'explorador') continue
    const registered = read(receipt('courses', course.slug))
    const path = receipt('materials', course.slug)
    if (existsSync(path)) continue
    const request = receipt('operations', 'material-request')
    save(request, { profile: course.profile, folder: resolve(root, course.folder) })
    const child = spawnSync(
      process.execPath,
      ['--conditions=react-server', resolve(import.meta.dir, 'staging-materiais.ts'), request],
      {
        cwd: root,
        env: { ...process.env, ...env },
        encoding: 'utf8',
        windowsHide: true,
        timeout: 180000,
        maxBuffer: 1000000,
      },
    )
    const line = child.stdout?.split(/\r?\n/).find((s) => s.startsWith('SZ_MATH_MEDIA='))
    if (child.status !== 0 || !line)
      throw Error('Upload de material falhou: ' + course.slug + ' ' + child.stderr?.slice(-700))
    const media = JSON.parse(line.slice('SZ_MATH_MEDIA='.length))
    save(path, await call({ action, courseId: registered.id, slug: course.slug, ...media }))
    console.log('Capa e apoios anexados: ' + course.slug)
  }
} else if (action === 'native-audit') {
  const ids = catalog.libraries.map(
    (l: any) => read(receipt('imports', importKey(l.files[0]))).libraryId,
  )
  save(receipt('operations', 'native-audit'), await call({ action, libraryIds: [...new Set(ids)] }))
  console.log('Versões atuais das bibliotecas conferidas.')
} else if (action === 'audit') {
  save(
    receipt('operations', 'audit'),
    await call({
      action,
      courses: courses.map((c: any) => read(receipt('courses', c.slug))),
      libraryIds: catalog.libraries.map(
        (l: any) => read(receipt('imports', importKey(l.files[0]))).libraryId,
      ),
    }),
  )
  console.log('Auditoria real salva.')
} else
  throw Error(
    'Use probe, area, courses, final-lessons, libraries, previews, tracks, materials ou audit. Nenhuma ação publica conteúdo.',
  )
