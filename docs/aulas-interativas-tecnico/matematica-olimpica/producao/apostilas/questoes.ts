/**
 * As questões do "Sua vez" sem o gabarito, para outra pessoa resolver às cegas, e o gabarito à parte.
 *
 *   bun questoes.ts construtor 1-9
 *
 * Grava `.cache/apostilas/<livro>-<de>-<até>-questoes.md` (o que a página ensina, o enunciado e o que o
 * desenho mostra) e `...-gabarito.md`.
 */
import { readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type AulaDoAluno, RAIZ } from './modelo'

const [livro, trecho] = process.argv.slice(2)
const [de, ate] = (trecho ?? '').split('-').map(Number)
if (!livro || !de || !ate) throw new Error('Diga o livro e o trecho: construtor 1-9.')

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
const base = resolve(RAIZ, `.cache/apostilas/${livro}-${de}-${ate}`)
writeFileSync(`${base}-questoes.md`, questoes.join('\n'))
writeFileSync(`${base}-gabarito.md`, gabarito.join('\n'))
console.log(gabarito.length ? `${base}-questoes.md` : 'nenhuma aula nesse trecho')
