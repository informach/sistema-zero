/** Prova isolada, com os mesmos rigs e o avaliador de quadros usado no MP4. */
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { art, read, work } from './kit'
import { montar } from './montar'
import { catalog, prepare, recipe } from './receita'
import { render } from './render'

const actors = JSON.parse(read(join(art, 'prototipos.json')))
  .assets.map((a: any) => a.id)
  .filter((a: string) => a !== 'zappy') as string[]
const base = catalog().find((e) => e.papel === 'pais')!
const tests = [
  'repouso',
  'palma',
  'maos-ao-alto',
  'aceno',
  'apresentar',
  'apontar-d',
  'apontar-e',
  'comemorar',
  'escuta',
]
const output = join(work, 'gestos-revisao')
mkdirSync(output, { recursive: true })
for (let start = 0; start < actors.length; start += 3) {
  const elenco = actors.slice(start, start + 3)
  const out = join(output, elenco[0]!)
  mkdirSync(out, { recursive: true })
  const e = {
    ...base,
    c: { ...base.c, elenco, locutor: elenco[0], duracaoEstimadaS: 12, clipe: 'prova-gestos' },
    texto: 'Vamos conferir os gestos de todos os personagens.',
  }
  const spec = recipe.parse({
    versao: 1,
    cenario: 'ceu',
    atores: elenco.map((id, i) => ({ id, x: 320 + 640 * i, y: 70, escala: 1.2 })),
    pecas: [{ id: 'referencia', arte: 'estrela', x: 16, y: 12, escala: 0.2 }],
    situacoes: [{ acao: 'Conferir o gesto', ilustracao: 'referencia' }],
    gestos: elenco.flatMap((ator) =>
      tests.map((pose, i) => ({
        ator,
        pose: pose.startsWith('apontar') ? 'apresentar' : pose,
        em: i + 1,
        segundos: 0.55,
      })),
    ),
  })
  // Os dois lados usam o mesmo alvo em relação ao ombro, longe da cabeça.

  for (const [i, g] of spec.gestos.entries()) {
    const pose = tests[i % tests.length]!
    if (!pose.startsWith('apontar')) continue
    g.pose = pose
    const index = elenco.indexOf(g.ator)
    const pos = 320 + 640 * index
    const id = 'alvo-' + i
    spec.pecas.push({ ...spec.pecas[0]!, id, x: pos + (pose.endsWith('d') ? 292 : -314), y: 270 })
    g.alvo = id
  }
  const plan = prepare(e, spec, out, true)
  await montar(e.key, plan)
  const frames = [
    30,
    60,
    ...Array.from({ length: 25 }, (_, i) => 83 + i),
    120,
    150,
    180,
    210,
    240,
    270,
  ]
  await render(e.key, false, out, false, undefined, frames)
  const files = (f: number) => join(out, 'quadro-' + f + '.png')
  for (const [i, id] of elenco.entries()) {
    const thumbs = async (fs: number[], w: number, h: number) =>
      Promise.all(
        fs.map(async (f, j) => ({
          input: await sharp(readFileSync(files(f)))
            .extract({ left: i * 640, top: 60, width: 640, height: 600 })
            .resize(w, h)
            .png()
            .toBuffer(),
          left: j * w,
          top: 0,
        })),
      )
    for (const [name, ns] of [
      ['poses', [30, 60, 90, 120, 150, 180, 210, 240, 270]],
      ['subida', [84, 86, 88, 90, 94, 102, 104, 105]],
    ] as const)
      await sharp({
        create: { width: ns.length * 320, height: 300, channels: 4, background: '#fff' },
      })
        .composite(await thumbs([...ns], 320, 300))
        .png()
        .toFile(join(output, id + '-' + name + '.png'))
  }
}
for (const mode of ['poses', 'subida']) {
  const cols = mode === 'poses' ? 9 : 8
  const rows = await Promise.all(
    actors.map(async (id, i) => ({
      input: await sharp(join(output, id + '-' + mode + '.png'))
        .resize(cols * 160, 150)
        .png()
        .toBuffer(),
      top: i * 150,
      left: 0,
    })),
  )
  await sharp({
    create: { width: cols * 160, height: actors.length * 150, channels: 4, background: '#fff' },
  })
    .composite(rows)
    .png()
    .toFile(join(output, mode + '.png'))
}
