/** Cadastro reexecutável por lote; recibos privados e nenhum segredo no repositório. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { AMBIENTES, noServico } from '../../../../scripts/cursos/lib/railway'

const root = resolve(import.meta.dir, '../../../..')
const common = resolve(root, 'docs/aulas-interativas/educacao-financeira/_producao')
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
if (action === 'probe') {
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
} else {
  throw Error('Use probe, area, courses ou libraries; nenhuma ação publica conteúdo.')
}
