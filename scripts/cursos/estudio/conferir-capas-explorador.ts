/** Execute na raiz com bun scripts/cursos/estudio/conferir-capas-explorador.ts */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import planos from './capas-explorador.json'
import selos from './selos-explorador.json'

const raiz = 'docs/aulas-interativas/explorador'
const unicas = new Set<string>()
const ler = (f: string) => readFileSync(f, 'utf8')
const galeria = ler(join(raiz, 'capas.html'))
const numero = (n: number) => String(n).padStart(2, '0')
async function conferir(imagem: string, w: number, h: number, svg: string, titulo?: string) {
  const bytes = readFileSync(imagem)
  const meta = await sharp(bytes).metadata()
  assert.equal(meta.width, w, imagem)
  assert.equal(meta.height, h, imagem)
  const sha = createHash('sha256').update(bytes).digest('hex')
  assert(!unicas.has(sha), `Imagem repetida em ${imagem}`)
  unicas.add(sha)
  const vetor = ler(svg)
  const textos = [...vetor.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)].map((m) =>
    m[1]!.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'),
  )
  assert.deepEqual(textos, titulo ? [titulo] : [], imagem)
  if (titulo) assert.match(vetor, /<text[^>]*\by="785"/, svg)
  assert.doesNotMatch(vetor, /<(?:image|script|foreignObject)\b/i, svg)
}
type Manifesto = {
  courseSlug: string
  blocks: { key: string; plannedVideo?: string }[]
  sections: { blockKeys: string[]; title: string }[]
}
let aulas = 0,
  partes = 0
for (const c of planos) {
  const jogo = c.pasta === 'criacao-de-jogos'
  const sub = jogo ? c.slug : ''
  const base = join(raiz, c.pasta)
  const dir = join(base, 'capas', sub)
  const mat = c.pasta === 'matematica-olimpica'
  const origem = join(base, jogo ? sub : mat ? 'aulas' : 'nativo')
  const lista = readdirSync(origem).filter((f) => /\.manifesto\.json$/.test(f))
  assert(lista.length > 0, c.slug)
  assert(galeria.includes(`${dir.slice(raiz.length + 1).replaceAll('\\', '/')}/index.html`), dir)
  assert(
    selos.some((s) => s.slug === c.slug),
    c.slug,
  )
  const indice = ler(join(dir, 'index.html'))
  await conferir(join(dir, 'capa-do-curso.jpg'), 1920, 1152, join(dir, 'svg/capa-do-curso.svg'))
  const nomes = []
  for (let a = 1; a <= lista.length; a++) {
    const arquivo = lista.find((f) =>
      mat ? f.startsWith(`${numero(a)}-`) : f === `aula-${a}.manifesto.json`,
    )
    assert(arquivo, `${origem} ${a}`)
    const m: Manifesto = JSON.parse(ler(join(origem, arquivo)))
    assert.equal(m.courseSlug, c.slug)
    const videos = m.blocks.filter((b) => !!b.plannedVideo)
    const secoes = m.sections.filter((s) => videos.some((v) => s.blockKeys.includes(v.key)))
    assert.equal(secoes.length, videos.length, c.slug)
    for (const [i, s] of secoes.entries()) {
      const nome = `aula-${numero(a)}-parte-${numero(i + 1)}`
      const item = c.partes.find((b) => b.aula === a && b.parte === i + 1)
      assert.equal(item?.titulo, s.title, `${dir}/${nome}`)
      nomes.push(`${nome}.png`)
      assert(
        indice.includes(`href="${nome}.png"`) && indice.includes(`href="svg/${nome}.svg"`),
        nome,
      )
      await conferir(join(dir, `${nome}.png`), 1920, 1080, join(dir, 'svg', `${nome}.svg`), s.title)
    }
  }
  assert.deepEqual(
    readdirSync(dir)
      .filter((f) => f.endsWith('.png'))
      .sort(),
    nomes.sort(),
  )
  assert.equal(nomes.length, c.partes.length)
  aulas += lista.length
  partes += nomes.length
}
for (const s of selos) {
  const f = join(raiz, 'selos', s.slug)
  assert(galeria.includes(`selos/${s.slug}.png`))
  await conferir(`${f}.png`, 640, 640, `${f}.svg`)
}
console.log({ cursos: planos.length, aulas, partes, selos: selos.length, imagens: unicas.size })
