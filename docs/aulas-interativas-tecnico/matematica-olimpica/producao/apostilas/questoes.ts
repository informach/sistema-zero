/**
 * As questões do "Sua vez" sem o gabarito, para outra pessoa resolver às cegas, e o gabarito à parte.
 *
 *   bun questoes.ts faisca 1-12
 *
 * Grava `.cache/apostilas/<livro>-<de>-<até>-questoes.md` (o que a página ensina, o enunciado e o que o
 * desenho mostra) e `...-gabarito.md`.
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type AulaDoAluno, RAIZ } from './modelo'

const [livro, trecho] = process.argv.slice(2)
const faixa = trecho?.match(/^(\d+)-(\d+)$/)
const de = Number(faixa?.[1])
const ate = Number(faixa?.[2])
if (
  !livro ||
  !/^[a-z][a-z0-9-]*$/.test(livro) ||
  !Number.isSafeInteger(de) ||
  !Number.isSafeInteger(ate) ||
  de < 1 ||
  ate < de
)
  throw new Error('Diga o livro e o trecho: faisca 1-12.')

/** O que se lê no desenho: a descrição e os textos dele, na ordem. */
const lido = (svg?: string) =>
  svg
    ? `\n   Desenho: ${svg.match(/aria-label="([^"]*)"/)?.[1]} Textos: ${[
        ...svg.matchAll(/<text[^>]*>(.*?)<\/text>/gs),
      ]
        .map((m) => m[1]!.replace(/<[^>]*>/g, ''))
        .join(' | ')}`
    : ''

const questoes: string[] = []
const gabarito: string[] = []
for (const f of readdirSync(resolve(import.meta.dir, 'aulas')).sort()) {
  const m = f.match(new RegExp(`^${livro}-(\\d+)-(\\d+)\\.ts$`))
  if (!m) continue
  const { aulas } = (await import(`./aulas/${f}`)) as { aulas: AulaDoAluno[] }
  for (const [i, a] of aulas.entries()) {
    const n = Number(m[1]) + i
    if (n < de || n > ate) continue
    questoes.push(
      `## Aula ${n} · ${a.titulo}\n`,
      `A ideia: ${a.ideia}`,
      ...a.partes.map(
        (p) => `Na página, "${p.t}": ${[...p.antes, ...p.depois].join(' ')}${lido(p.fig)}`,
      ),
      `Engano (${a.engano.quem}): "${a.engano.diz}" ${a.engano.p.join(' ')}${lido(a.engano.fig)}`,
      `Lembre: ${a.lembre}\n`,
      ...a.vez.map((v, j) => `${j + 1}. ${v.p}${lido(v.fig)}`),
      '',
    )
    gabarito.push(`## Aula ${n}`, ...a.vez.map((v, j) => `${j + 1}. ${v.r}`), '')
  }
}
if (!gabarito.length) throw new Error('Nenhuma aula nesse trecho.')
const pasta = resolve(RAIZ, '.cache/apostilas')
mkdirSync(pasta, { recursive: true })
const base = resolve(pasta, `${livro}-${de}-${ate}`)
writeFileSync(`${base}-questoes.md`, questoes.join('\n'))
writeFileSync(`${base}-gabarito.md`, gabarito.join('\n'))
console.log(`${base}-questoes.md`)
