import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseActivityManifestJson } from '../../../../packages/core/src/activity-manifests'

const raiz = resolve(import.meta.dir, '../../../..')
const niveis = { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado' }
const saida = Object.fromEntries(
  ['responsaveis', 'professores'].map((perfil) => {
    const pasta = perfil === 'responsaveis' ? 'pais' : 'professores'
    const slug = 'educacao-financeira-realizador-' + perfil
    const bibliotecas = Object.entries(niveis).map(([nivel, nome]) => {
      const id = slug + '-' + nivel
      const path = resolve(
        raiz,
        'docs/aulas-interativas',
        pasta,
        'bibliotecas/educacao-financeira/importacao',
        id + '-parte-01.biblioteca.json',
      )
      const m = parseActivityManifestJson(readFileSync(path, 'utf8'))
      assert(m.kind === 'library' && m.library.slug === id)
      const casos = m.activities.map(({ key, content }) => {
        const variant = content.variants.find(
          (v) => v.audience === (perfil === 'responsaveis' ? 'home' : 'professional'),
        )
        assert(variant?.steps.length === 1)
        const w = variant.steps[0]!.workspace
        assert(w.kind === 'interactive' && w.interaction.kind === 'justification')
        const { solution, prompt } = w.interaction
        assert(solution.rubric.length > 0 && solution.sampleResponse && solution.explanation)
        return {
          id: key,
          titulo: content.title,
          pergunta: prompt,
          criterios: solution.rubric,
          exemplo: solution.sampleResponse,
          comentario: solution.explanation,
        }
      })
      assert.equal(new Set(casos.map((c) => c.id)).size, 12)
      return { id, nome, casos }
    })
    return [slug, bibliotecas]
  }),
)
const arquivo = resolve(raiz, 'packages/member-shell/src/server/casos-financeiros.json')
const texto = JSON.stringify(saida, null, 2) + '\n'
if (process.argv.includes('--check')) assert.equal(readFileSync(arquivo, 'utf8'), texto)
else writeFileSync(arquivo, texto)
