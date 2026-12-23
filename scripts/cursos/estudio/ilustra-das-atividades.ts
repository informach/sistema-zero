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
const ARTES: { svg: string; nome: string; altura: number; rosto?: string }[] = [
  // Matemática 6 da Faísca (`a2-passos.tsx`): a Debinha que pula nas pedras do rio.
  {
    svg: 'art/aulas/estudio/faisca-mat-rio-debinha.svg',
    nome: 'debinha-flat-pulando',
    altura: 640,
  },
  // Computação (`aula-computacao.tsx`) e Educação Financeira (`aula-financas.tsx`) da Faísca.
  { svg: 'art/aulas/flat-2d/prototipos/dede-crianca.svg', nome: 'dede-flat', altura: 640 },
  { svg: 'art/aulas/flat-2d/prototipos/debinha-crianca.svg', nome: 'debinha-flat', altura: 640 },
  // O rosto num círculo, para os lugares pequenos: ali o corpo inteiro fica miúdo demais.
  {
    svg: 'art/aulas/flat-2d/prototipos/dede-crianca.svg',
    nome: 'dede-flat-rosto',
    altura: 256,
    rosto: '#cfe8fb',
  },
  {
    svg: 'art/aulas/flat-2d/prototipos/debinha-crianca.svg',
    nome: 'debinha-flat-rosto',
    altura: 256,
    rosto: '#fde3ea',
  },
]
/** A sombra do chão do acervo: na atividade o desenho aparece pequeno e sobre fundos diferentes. */
const SOMBRA = /<ellipse[^>]*rx="104" ry="9"[^>]*\/>/

function noCirculo(svg: string, fundo: string): string {
  const dentro = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="106 14 268 268" width="268" height="268"><clipPath id="circulo"><circle cx="240" cy="148" r="134"/></clipPath><g clip-path="url(#circulo)"><path d="M106 14h268v268h-268z" fill="${fundo}"/>${dentro}</g></svg>`
}

for (const { svg, nome, altura, rosto } of ARTES) {
  const inteiro = readFileSync(resolve(raiz, svg), 'utf8').replace(SOMBRA, '')
  const desenho = rosto ? noCirculo(inteiro, rosto) : inteiro
  const webp = await sharp(Buffer.from(desenho), { density: 144 })
    .trim()
    .resize({ height: altura })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true })
  for (const app of ['community-kids', 'admin'])
    await Bun.write(resolve(raiz, `packages/${app}/public/ilustra/${nome}.webp`), webp.data)
  console.log(nome, webp.info.width, webp.info.height, webp.info.size)
}
