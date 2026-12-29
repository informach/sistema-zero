/** Prova das expressões: uma linha por personagem, uma coluna por rosto. Rode com bun scripts/cursos/estudio/rostos.ts [pasta]. */
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { rostos } from './expressoes'
import { work } from './kit'
import { montar } from './montar'
import { catalog, prepare, recipe } from './receita'
import { render } from './render'

const elenco = process.argv[3]?.split(',') ?? ['helena', 'dede-crianca', 'debinha-crianca']
const poses = Object.keys(rostos)
const out = process.argv[2] ?? join(work, 'rostos-revisao')
mkdirSync(out, { recursive: true })
const base = catalog()[0]!
const e = {
  ...base,
  c: {
    ...base.c,
    elenco: ['julio', ...elenco],
    locutor: 'julio',
    duracaoEstimadaS: 16,
    clipe: 'prova-rostos',
    eventos: [],
  },
  texto: 'Oi.',
}
const spec = recipe.parse({
  versao: 1,
  cenario: 'ceu',
  // Quem fala fica atrás: a boca dele é a da fala.
  atores: [
    { id: 'julio', x: 320, y: 300, escala: 0.5 },
    ...elenco.map((id, i) => ({ id, x: 320 + 640 * i, y: 70, escala: 2 })),
  ],
  pecas: [{ id: 'referencia', arte: 'estrela', x: 16, y: 12, escala: 0.2 }],
  situacoes: [{ acao: 'Conferir o rosto', ilustracao: 'referencia' }],
  gestos: elenco.flatMap((ator) =>
    poses.map((pose, i) => ({ ator, pose, em: 2 + 1.4 * i, segundos: 1 })),
  ),
})
await montar(e.key, prepare(e, spec, out, true))
const frames = [48, ...poses.map((_, i) => Math.round((4 + 1.4 * i) * 30))]
await render(e.key, false, out, false, undefined, frames)
const lado = 300
const partes = await Promise.all(
  elenco.flatMap((_, i) =>
    frames.map(async (f, j) => ({
      input: await sharp(readFileSync(join(out, `quadro-${f}.png`)))
        .extract({ left: i * 640 + 110, top: 90, width: 420, height: 480 })
        .resize(lado, lado, { fit: 'contain', background: '#fff' })
        .png()
        .toBuffer(),
      left: j * lado,
      top: i * lado,
    })),
  ),
)
await sharp({
  create: {
    width: frames.length * lado,
    height: elenco.length * lado,
    channels: 4,
    background: '#fff',
  },
})
  .composite(partes)
  .png()
  .toFile(join(out, 'rostos.png'))
console.log('repouso', ...poses, '→', join(out, 'rostos.png'))
