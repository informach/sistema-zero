/**
 * Personagens flat 2D das atividades. Converte o SVG do acervo no WebP que o Kids e o Admin servem
 * em `/ilustra/`, para a criança encontrar no "Faça você" o mesmo desenho do vídeo.
 *
 *   bun scripts/cursos/estudio/ilustra-das-atividades.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const raiz = resolve(import.meta.dir, '../../..')
const ARTES = [
  // Matemática 6 da Faísca (`a2-passos.tsx`): a Debinha que pula nas pedras do rio.
  {
    svg: 'art/aulas/estudio/faisca-mat-rio-debinha.svg',
    nome: 'debinha-flat-pulando',
    altura: 640,
  },
]

for (const { svg, nome, altura } of ARTES) {
  const webp = await sharp(readFileSync(resolve(raiz, svg)), { density: 144 })
    .trim()
    .resize({ height: altura })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true })
  for (const app of ['community-kids', 'admin'])
    await Bun.write(resolve(raiz, `packages/${app}/public/ilustra/${nome}.webp`), webp.data)
  console.log(nome, webp.info.width, webp.info.height, webp.info.size)
}
