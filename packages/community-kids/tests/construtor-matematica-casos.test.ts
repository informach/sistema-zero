import { expect, test } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseActivityManifestJson } from '@sistemazero/core/activity-manifests'

// A tela dos jogos lê as perguntas do mapa.js; o servidor corrige pelo manifesto. Quando um caso
// muda só de um lado, a criança lê uma pergunta e a correção responde outra.
const mapas = resolve(import.meta.dirname, '../public/mat-construtor')
const manifestos = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/importacao',
)
type Caso = [string, (string | number)[], string, string[], (string | number)[], unknown, string]

async function casosDaTela(arquivo: string) {
  const texto = await readFile(resolve(mapas, arquivo), 'utf8')
  const inicio = texto.search(/^(const|let) data = \[/m)
  const fim = texto.indexOf('\n]', inicio)
  return new Function(`${texto.slice(inicio, fim + 2)}\nreturn data`)() as Caso[]
}
const iguais = (a: (string | number)[], b: (string | number)[]) =>
  expect([...a].map(String).sort()).toEqual([...b].map(String).sort())

for (const [nivel, arquivo] of [
  ['basico', 'mapa.js'],
  ['intermediario', 'intermediario/mapa.js'],
  ['avancado', 'avancado/mapa.js'],
] as const)
  test(`cada caso do ${nivel} pergunta na tela o que o servidor corrige`, async () => {
    const casos = await casosDaTela(arquivo)
    let n = 0
    for (const nome of (await readdir(manifestos)).sort()) {
      if (!nome.startsWith(`matematica-construtor-${nivel}-`)) continue
      const manifesto = parseActivityManifestJson(await readFile(resolve(manifestos, nome), 'utf8'))
      if (manifesto.kind !== 'library') throw Error(nome)
      for (const atividade of manifesto.activities)
        for (const etapa of atividade.content.variants[0]!.steps) {
          if (etapa.workspace.kind !== 'interactive') throw Error(atividade.key)
          const pergunta = etapa.workspace.interaction
          const [enunciado, valores, , , alternativas, , tipo] = casos[n]!
          expect(enunciado).toBe(pergunta.prompt)
          if (nivel !== 'basico') expect(tipo).toBe(pergunta.kind)
          if (pergunta.kind === 'choice')
            iguais(
              alternativas.length ? alternativas : valores,
              pergunta.config.choices.map((c) => c.label),
            )
          if (pergunta.kind === 'ordering')
            expect(alternativas).toEqual(pergunta.config.steps.map((s) => s.label))
          if (pergunta.kind === 'numeric' && valores.length)
            expect(valores).toContain(pergunta.solution.value)
          n++
        }
    }
    expect(n).toBe(casos.length)
  })
