import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const docs = fileURLToPath(new URL('../../docs/', import.meta.url))
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const

/** Os índices e o que serve a várias faixas de uma vez (a biblioteca de peças). */
export const MATERIAL_COMUM = resolve(docs, 'aulas-interativas-tecnico/manifestos-bibliotecas')

/** A pasta da Missão Saber dentro das bibliotecas de uma faixa. */
export const missaoSaberDaFaixa = (faixa: string) =>
  resolve(docs, 'aulas-interativas', faixa, 'bibliotecas/missao-saber')

/**
 * Onde fica no disco um arquivo da Missão Saber. O caminho dos índices (`bibliotecas/…`,
 * `avaliacoes-reservadas/…`, `atividades/…`) não muda: o que tem a faixa no nome mora em
 * `docs/aulas-interativas/<faixa>/bibliotecas/missao-saber/`; o resto fica em `base`.
 */
export function destinoDaMissaoSaber(base: string, path: string): string {
  const [, pasta, nome] =
    /^(bibliotecas|avaliacoes-reservadas|atividades)\/([^/]+\.json)$/.exec(path) ?? []
  const faixa = FAIXAS.find((id) =>
    new RegExp(`^missao-saber-(?:(?:acervo|laboratorios|avaliacoes)-)?${id}[-.]`).test(nome ?? ''),
  )
  if (!faixa || !pasta || !nome) return resolve(base, path)
  return pasta === 'bibliotecas'
    ? resolve(missaoSaberDaFaixa(faixa), nome)
    : resolve(missaoSaberDaFaixa(faixa), pasta, nome)
}

/** Os manifestos que existem numa pasta dos índices, juntando os que moram em cada faixa. */
export async function manifestosDaMissaoSaber(
  colecao: 'acervo' | 'laboratorios' | 'avaliacoes',
): Promise<string[]> {
  const pasta = colecao === 'avaliacoes' ? 'avaliacoes-reservadas' : 'bibliotecas'
  const nomes: string[] = []
  for (const faixa of FAIXAS) {
    const dir =
      colecao === 'avaliacoes'
        ? resolve(missaoSaberDaFaixa(faixa), pasta)
        : missaoSaberDaFaixa(faixa)
    const arquivos = await readdir(dir).catch((cause: NodeJS.ErrnoException) => {
      if (cause.code === 'ENOENT') return []
      throw cause
    })
    nomes.push(
      ...arquivos.filter((n) => n.startsWith(`missao-saber-${colecao}-`) && n.endsWith('.json')),
    )
  }
  return nomes.sort().map((nome) => `${pasta}/${nome}`)
}
