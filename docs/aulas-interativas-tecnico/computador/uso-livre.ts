/** Extrai só o material público das missões. A ferramenta não recebe gabaritos nem passos. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FAIXAS, RAIZ } from './bibliotecas'
import type { Faixa } from './missao'
import { type AppDoComputador, apps, type SimConfig, simConfig } from './nucleo'

export const destinoLivre = join(
  RAIZ,
  'packages/member-shell/src/components/simulador/ambientes.json',
)
export function ambiente(faixa: Faixa) {
  const arquivo = join(RAIZ, 'packages/admin/src/lib/missoes-do-computador', `${faixa}.json`)
  const missoes: { interaction: { config: unknown } }[] = JSON.parse(readFileSync(arquivo, 'utf8'))
  const todas = missoes.map((m) => simConfig.parse(m.interaction.config))
  const exemplos = todas.filter((c) => c.id.startsWith('lab-'))
  const modelos = (teste: (c: SimConfig) => unknown) => exemplos.find(teste)
  const busca =
    modelos((c) => c.pages.length && !c.fields.some((f) => f.inside)) ??
    modelos((c) => c.pages.length)
  const arquivos =
    modelos((c) => c.files.some((f) => f.versions)) ??
    modelos((c) => c.files.some((f) => f.kind === 'som') && c.files.length > 2) ??
    modelos((c) => c.files.length)
  const desenho = modelos((c) => c.draw)?.draw
  const pequena = faixa === 'faisca' || faixa === 'explorador'
  const programas = apps.filter(
    (a) => a === 'Digitação' || a === 'Oficina de Ideias' || todas.some((c) => c.apps.includes(a)),
  )
  const paineis: Partial<Record<AppDoComputador, Pick<SimConfig, 'fields' | 'panel'>>> = {}
  for (const a of programas) {
    const p = modelos(
      (c) => c.apps[0] === a && c.panel && !['pix', 'tabela'].includes(c.panel.tipo),
    )
    if (p) paineis[a] = { panel: p.panel, fields: p.fields.filter((f) => f.inside) }
  }
  return {
    base: simConfig.parse({
      mechanic: 'simulador',
      version: 1,
      id: 'meu-computador',
      band: faixa,
      title: 'Meu Computador',
      goal: pequena ? 'Toque numa figura para começar.' : 'Escolha um programa para começar.',
      help: 'Use Programas para trocar de ferramenta.',
      apps: programas,
      model: 'desktop',
      files: arquivos?.files ?? [],
      pages: busca?.pages ?? [],
      words: busca?.words,
      fields: [],
      data: [],
      labels: [],
      draw: desenho && { colors: desenho.colors, size: desenho.size },
      mail: modelos((c) => c.mail)?.mail,
      ...(pequena
        ? {
            names: modelos((c) => c.names)?.names,
            write: modelos((c) => c.write?.blocks)?.write,
            slides: modelos((c) => c.slides)?.slides,
          }
        : {}),
      panel: modelos((c) => c.panel?.tipo === 'tabela' && !c.fields.some((f) => f.inside))?.panel,
    }),
    paineis,
  }
}
export const ambientes = () => Object.fromEntries(FAIXAS.map((f) => [f, ambiente(f)]))
if (import.meta.main) await Bun.write(destinoLivre, `${JSON.stringify(ambientes(), null, 2)}\n`)
