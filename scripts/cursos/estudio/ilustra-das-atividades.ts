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
const ARTES: {
  svg: string
  nome: string
  altura: number
  rosto?: string
  costas?: true
  capa?: true
  busto?: true
}[] = [
  // Educação Financeira 5. Os cartões usam o mesmo prédio e a mesma caixa do vídeo.
  { svg: 'art/aulas/estudio/faisca-fin-feira.svg', nome: 'fin-feira', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-estrela.svg', nome: 'fin-estrela', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-solzinho.svg', nome: 'fin-solzinho', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-chuvinha.svg', nome: 'fin-chuvinha', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-governo.svg', nome: 'fin-governo', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-guardar.svg', nome: 'fin-guardar', altura: 300 },
  { svg: 'art/aulas/estudio/faisca-fin-vazia.svg', nome: 'fin-vazia', altura: 250 },
  // Educação Financeira 2 da Faísca. O jogo reusa o desenho e o gol da animação.
  { svg: 'art/aulas/estudio/faisca-fin-casa.svg', nome: 'fin-casa', altura: 360 },
  { svg: 'art/aulas/estudio/faisca-fin-gol.svg', nome: 'fin-gol', altura: 360 },
  // Educação Financeira 3 da Faísca. As barracas e a trilha são vetores (`aula-financas-arte.ts`).
  { svg: 'art/aulas/estudio/faisca-lapis.svg', nome: 'fin-lapis', altura: 320 },
  { svg: 'art/aulas/estudio/faisca-ficha.svg', nome: 'fin-ficha', altura: 160 },
  { svg: 'art/aulas/estudio/faisca-fin-bola.svg', nome: 'fin-bola', altura: 256 },
  // Educação Financeira 4 da Faísca. As caixas são vetores (`aula-financas-caixas-arte.ts`).
  { svg: 'art/aulas/estudio/faisca-picole.svg', nome: 'fin-picole', altura: 256 },
  { svg: 'art/aulas/estudio/faisca-suco.svg', nome: 'fin-suco', altura: 256 },
  // Matemática 6 da Faísca (`a2-passos.tsx`): a Debinha que pula nas pedras do rio.
  {
    svg: 'art/aulas/estudio/faisca-mat-rio-debinha.svg',
    nome: 'debinha-flat-pulando',
    altura: 640,
  },
  // Computação (`aula-computacao.tsx`) e Educação Financeira (`aula-financas.tsx`) da Faísca.
  { svg: 'art/aulas/flat-2d/prototipos/dede-crianca.svg', nome: 'dede-flat', altura: 640 },
  { svg: 'art/aulas/flat-2d/prototipos/debinha-crianca.svg', nome: 'debinha-flat', altura: 640 },
  // Matemática 6 do Explorador (`x2-direita.tsx`): a direita DELE quando ele está de costas.
  {
    svg: 'art/aulas/flat-2d/prototipos/dede-crianca.svg',
    nome: 'dede-flat-costas',
    altura: 640,
    costas: true,
  },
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
  {
    svg: 'art/aulas/flat-2d/prototipos/helena.svg',
    nome: 'helena-flat-rosto',
    altura: 256,
    rosto: '#fdebc8',
  },
  {
    svg: 'art/aulas/flat-2d/prototipos/julio.svg',
    nome: 'julio-flat-rosto',
    altura: 256,
    rosto: '#dbe6f3',
  },
  // Jogo da chuva (Faísca e Explorador): a mesma Debinha, protegida pela capa.
  {
    svg: 'art/aulas/flat-2d/prototipos/debinha-crianca.svg',
    nome: 'debinha-flat-capa',
    altura: 256,
    rosto: '#fde3ea',
    capa: true,
  },
  // Só a cabeça e os ombros, sem fundo: as pessoas das cenas de Computação da Faísca (só no Kids).
  ...['debinha-crianca', 'dede-crianca', 'helena'].map((nome) => ({
    svg: `art/aulas/flat-2d/prototipos/${nome}.svg`,
    nome: `${nome.replace('-crianca', '')}-flat-busto`,
    altura: 220,
    busto: true as const,
  })),
]
/** A sombra do chão do acervo: na atividade o desenho aparece pequeno e sobre fundos diferentes. */
const SOMBRA = /<ellipse[^>]*rx="104" ry="9"[^>]*\/>/

function noCirculo(svg: string, fundo: string): string {
  const dentro = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="106 14 268 268" width="268" height="268"><clipPath id="circulo"><circle cx="240" cy="148" r="134"/></clipPath><g clip-path="url(#circulo)"><path d="M106 14h268v268h-268z" fill="${fundo}"/>${dentro}</g></svg>`
}

/** O mesmo recorte do círculo, sem o círculo. */
function soOBusto(svg: string): string {
  const dentro = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="106 14 268 268" width="268" height="268"><clipPath id="busto"><path d="M106 14h268v262q-4 6-16 6H122q-12 0-16-6Z"/></clipPath><g clip-path="url(#busto)">${dentro}</g></svg>`
}

/** O capuz e a capa amarela em volta do rosto, com os pingos dos dois lados. */
function deCapa(rosto: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="268" height="268" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 118 22 84Q4 62 20 32Q34 4 60 4T100 32Q116 62 98 84L112 118Z" fill="#ffcf3f"/><path d="M60 4Q86 4 100 32Q116 62 98 84L112 118H60Z" fill="#f2b526"/>${rosto.replace('<svg ', '<svg x="22" y="16" ').replace('width="268" height="268"', 'width="76" height="76"')}<path d="M60 96V118" stroke="#c98a0c" stroke-width="4"/><path d="M12 10 7 22M113 12l-5 12M5 48 2 57M118 62l-3 10" stroke="#38a3f5" stroke-width="5"/></svg>`
}

/**
 * O Dedé de costas, com as partes do acervo: saem a estrela da camiseta e o cadarço, a gola
 * vira a de trás e a cabeça fica só com as orelhas, a nuca e o cabelo.
 */
function deCostas(svg: string): string {
  const cabeca = svg.indexOf('<g data-part="cabeca"')
  const gola = /<g transform="translate\(240 267\.0\)">.*?<\/g>/
  const estrela = /<polygon points="240\.0,312\.0[^>]*\/>/
  if (cabeca < 0 || !gola.test(svg) || !estrela.test(svg))
    throw new Error('O desenho do Dedé mudou: confira as partes que saem de costas.')
  const corpo = svg
    .slice(0, cabeca)
    .replace(estrela, '')
    .replace(/<path d="M-10-3H10M-11 4H11M-12 11H12"[^>]*\/>/g, '')
    .replace(
      gola,
      '<path d="M208 247Q240 238 272 247L276 268H204Z" fill="#213c61"/><path d="M214 243Q240 234 266 243L268 251Q240 242 212 251Z" fill="#35557e"/>',
    )
  return `${corpo}<g transform="translate(240 147)"><ellipse cx="-76" cy="10" rx="12" ry="20" fill="#edb38b"/><ellipse cx="76" cy="10" rx="12" ry="20" fill="#edb38b"/><path d="M-70 10C-68 58-34 84 0 84C34 84 68 58 70 10Z" fill="#d69872"/><path d="M-79-12C-92-40-88-76-72-94C-65-109-44-114-31-111C-21-128 1-120 12-113C31-125 57-116 67-103C88-103 101-81 91-63C96-42 84-24 79-9C80 26 66 54 47 66L38 60L28 71L15 64L2 73L-11 64L-24 71L-35 60L-47 65C-66 52-80 26-79-12Z" fill="#1f1814"/><path d="M-52-72C-60-44-58-8-46 22M-20-88C-26-54-24-10-16 30M16-90C22-56 22-12 16 30M50-76C60-46 58-8 47 24" fill="none" stroke="#4a382e" stroke-width="3" stroke-linecap="round"/></g></g></svg>`
}

for (const { svg, nome, altura, rosto, costas, capa, busto } of ARTES) {
  const inteiro = readFileSync(resolve(raiz, svg), 'utf8').replace(SOMBRA, '')
  const circulo = rosto ? noCirculo(inteiro, rosto) : null
  const desenho = circulo
    ? capa
      ? deCapa(circulo)
      : circulo
    : costas
      ? deCostas(inteiro)
      : busto
        ? soOBusto(inteiro)
        : inteiro
  const webp = await sharp(Buffer.from(desenho), { density: 144 })
    .trim()
    .resize({ height: altura })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true })
  // A Família abre as bibliotecas para o responsável ver: ali só entram os rostos dos jogos.
  const apps = busto
    ? ['community-kids']
    : ['community-kids', 'admin', ...(rosto ? ['familia'] : [])]
  for (const app of apps)
    await Bun.write(resolve(raiz, `packages/${app}/public/ilustra/${nome}.webp`), webp.data)
  console.log(nome, webp.info.width, webp.info.height, webp.info.size)
}
