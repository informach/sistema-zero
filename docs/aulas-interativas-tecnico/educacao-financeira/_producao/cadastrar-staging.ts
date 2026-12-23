/** Cadastro reexecutável por lote; recibos privados e nenhum segredo no repositório. */

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { AMBIENTES, noServico, variaveis } from '../../../../scripts/cursos/lib/railway'

const root = resolve(import.meta.dir, '../../../..')
const common = resolve(root, 'docs/aulas-interativas-tecnico/educacao-financeira/_producao')
const cache = resolve(root, '.cache/olitef')
mkdirSync(cache, { recursive: true })
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const save = (p: string, x: unknown) => {
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, JSON.stringify(x, null, 2))
}
const actor = read(resolve(cache, 'operador.json'))
if (actor.environmentId !== AMBIENTES.staging) throw Error('Recibo de operador de outro ambiente')
const code = readFileSync(resolve(common, 'cadastro-remoto.mjs'), 'utf8')
const call = (data: Record<string, unknown>) =>
  noServico<unknown>('staging', 'members', code, {
    environmentId: AMBIENTES.staging,
    actorId: actor.actor.id,
    ...data,
  })
const catalog = read(resolve(common, 'catalogo-nativo.json'))
const action = process.argv[2]
if (action === 'audit') {
  const courses = catalog.courses.map(
    (c: any) => read(resolve(cache, 'courses', c.slug + '.json'))[0],
  )
  save(resolve(cache, 'audit.json'), await call({ action, courses }))
  console.log('Auditoria real dos cursos salva.')
} else if (action === 'probe') {
  save(resolve(cache, 'probe.json'), await call({ action }))
  console.log('Inventário privado salvo.')
} else if (action === 'area') {
  save(
    resolve(cache, 'area.json'),
    await call({
      action,
      area: {
        slug: 'educacao-financeira',
        name: 'Educação financeira',
        fromBand: 'faisca',
        toBand: 'realizador',
        audience: 'learners',
      },
    }),
  )
  console.log('Área conferida.')
} else if (action === 'courses') {
  for (const c of catalog.courses) {
    const receipt = resolve(cache, 'courses', c.slug + '.json')
    if (existsSync(receipt)) continue
    const result = await call({
      action,
      areaSlug: 'educacao-financeira',
      courses: [{ ...c, documents: c.lessons.map((p: string) => read(resolve(root, p))) }],
    })
    save(receipt, result)
    console.log('Curso conferido: ' + c.slug)
  }
} else if (action === 'libraries') {
  for (const library of catalog.libraries)
    for (const file of library.files) {
      const receipt = resolve(cache, 'imports', file.split('/').pop() + '.json')
      if (existsSync(receipt)) continue
      const result = await call({
        action: 'library',
        file,
        manifest: read(resolve(root, file)),
        operationId: crypto.randomUUID(),
      })
      save(receipt, result)
      console.log('Biblioteca/lote cadastrado: ' + file.split('/').pop())
    }
} else if (action === 'previews') {
  const all = readdirSync(resolve(cache, 'imports'))
    .filter((x) => x.endsWith('.json'))
    .flatMap((x) => read(resolve(cache, 'imports', x)).items)
  for (let i = 0; i < all.length; i += 30) {
    const receipt = resolve(cache, 'previews', String(i) + '.json')
    if (existsSync(receipt)) continue
    save(receipt, await call({ action, items: all.slice(i, i + 30) }))
    console.log('Prévias conferidas: ' + Math.min(i + 30, all.length) + '/' + all.length)
  }
} else if (action === 'tracks') {
  const courseMap = new Map(
    catalog.courses.map((c: any) => [
      c.slug,
      read(resolve(cache, 'courses', c.slug + '.json'))[0].id,
    ]),
  )
  const libraryMap = new Map(
    catalog.libraries.map((l: any) => [
      l.slug,
      read(resolve(cache, 'imports', l.files[0].split('/').pop() + '.json')).libraryId,
    ]),
  )
  for (const t of catalog.tracks) {
    const receipt = resolve(cache, 'tracks', t.key + '.json')
    if (existsSync(receipt)) continue
    const track = {
      name: t.title,
      objective:
        'Aprender os fundamentos em vídeo, praticar com dificuldade progressiva e revisar as decisões.',
      audience: t.audience,
      ageBand: t.ageBand,
      areaSlug: t.ageBand ? 'educacao-financeira' : null,
      goals: [
        'Compreender antes de responder.',
        'Relacionar dados, regras e decisões.',
        'Rever os pontos que ainda precisam de apoio.',
      ],
      items: t.items.map((x: any) => ({
        kind: x.kind,
        id: (x.kind === 'course' ? courseMap : libraryMap).get(x.slug),
        challenge: false,
      })),
    }
    save(receipt, await call({ action, tracks: [track] }))
    console.log('Trilha cadastrada: ' + t.key)
  }
} else if (['materials', 'upload-media', 'refresh-materials'].includes(action)) {
  const env = variaveis('staging', 'admin')
  for (const c of catalog.courses) {
    // A capa flat 2D acompanha os vídeos. O pacote de apostila é das demais faixas.
    if (c.slug === 'educacao-financeira-faisca') continue
    const request = resolve(cache, 'media-request.json')
    save(request, { profile: c.profile, folder: resolve(root, c.folder) })
    const result = spawnSync(
      process.execPath,
      ['--conditions=react-server', resolve(common, 'materiais-no-admin.ts'), request],
      {
        cwd: root,
        env: { ...process.env, ...env },
        encoding: 'utf8',
        windowsHide: true,
        timeout: 120000,
        maxBuffer: 1000000,
      },
    )
    const line = result.stdout?.split(/\r?\n/).find((x) => x.startsWith('SZ_FINANCE_MEDIA='))
    if (result.status !== 0 || !line)
      throw Error('Upload falhou: ' + c.slug + ' ' + result.stderr?.slice(-700))
    const media = JSON.parse(line.slice('SZ_FINANCE_MEDIA='.length))
    save(resolve(cache, 'media', c.slug + '.json'), media)
    if (action === 'upload-media') {
      console.log('Mídia enviada e bytes conferidos: ' + c.slug)
      continue
    }
    const receipt = read(resolve(cache, 'courses', c.slug + '.json'))[0]
    save(
      resolve(cache, 'materials', c.slug + '.json'),
      await call({ action, courseId: receipt.id, slug: c.slug, ...media }),
    )
    console.log('Consulta e capa anexadas: ' + c.slug)
  }
} else {
  throw Error(
    'Use probe, area, courses, libraries, previews, tracks, materials, upload-media ou audit; nenhuma ação publica conteúdo.',
  )
}
