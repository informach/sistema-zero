/** As missões que o Admin oferece para levar a uma aula, um arquivo por faixa, uma missão por linha. */
import { resolve } from 'node:path'
import { type bibliotecasDa, RAIZ } from './bibliotecas'
import type { Faixa, Interacao } from './missao'

const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
const MATERIAS = ['computacao', 'matematica', 'financas'] as const

export interface MissaoDoAdmin {
  materia: (typeof MATERIAS)[number]
  /** `aula`: a missão já está em uma aula, e `parada` diz qual. */
  nivel: (typeof NIVEIS)[number] | 'aula'
  parada: string
  interaction: Interacao
}

export const materiaDe = (n: number) => MATERIAS[n] ?? 'computacao'

export function missoesDoAdmin(
  faixa: Faixa,
  lotes: ReturnType<typeof bibliotecasDa>,
  dasAulas: readonly MissaoDoAdmin[],
  salvar: (caminho: string, dado: unknown) => void,
) {
  const lista: MissaoDoAdmin[] = [...dasAulas]
  lotes.forEach((lote, i) => {
    for (const atividade of lote.activities)
      for (const { workspace } of atividade.content.variants[0]?.steps ?? [])
        lista.push({
          materia: materiaDe(Math.floor(i / 3)),
          nivel: NIVEIS[i % 3] ?? 'basico',
          parada: atividade.content.title.replace(/^Laboratório \d+ · /, ''),
          interaction: workspace.interaction,
        })
  })
  salvar(
    resolve(RAIZ, `packages/admin/src/lib/missoes-do-computador/${faixa}.json`),
    `[\n${lista.map((m) => JSON.stringify(m)).join(',\n')}\n]\n`,
  )
}
