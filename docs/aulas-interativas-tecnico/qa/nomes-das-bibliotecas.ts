/**
 * Grava em cada manifesto de biblioteca o nome que a criança lê (`library.learner`), a partir de
 * `packages/core/src/activity-library/learner-names.ts`. O nome interno (`title`) fica para a equipe.
 *
 *   bun docs/aulas-interativas-tecnico/qa/nomes-das-bibliotecas.ts            # só confere
 *   bun docs/aulas-interativas-tecnico/qa/nomes-das-bibliotecas.ts --gravar
 *
 * Os geradores em TypeScript já saem com o nome. Os em Python (Matemática e parte de Finanças) não:
 * depois deles, rode este com `--gravar`.
 */

import { join } from 'node:path'
import { Glob } from 'bun'
import {
  type LibraryLearnerPresentation,
  libraryLearnerName,
} from '../../../packages/core/src/activity-library'

const RAIZ = join(import.meta.dir, '../../..')
/** O bloco `library` abre o arquivo; o campo que fecha o bloco é sempre o `curriculumFramework`. */
const BLOCO =
  /("library": \{[\s\S]*?"slug": "([^"]+)"[\s\S]*?\n( +)"curriculumFramework": (?:null|"[^"]*"))(,\s*"learner": (?:null|\{[^}]*\}))?/

const comNome = (nome: LibraryLearnerPresentation, recuo: string) =>
  `,\n${recuo}"learner": {\n${(['title', 'invitation', 'label'] as const)
    .map((campo) => `${recuo}  "${campo}": ${JSON.stringify(nome[campo])}`)
    .join(',\n')}\n${recuo}}`

export interface ManifestoSemNome {
  arquivo: string
  slug: string
  semNome: boolean
}

export const conferirNomes = async (gravar = false): Promise<ManifestoSemNome[]> => {
  const fora: ManifestoSemNome[] = []
  for (const pasta of ['docs/aulas-interativas', 'docs/aulas-interativas-tecnico'])
    for await (const curto of new Glob('**/*.json').scan({ cwd: join(RAIZ, pasta) })) {
      const arquivo = `${pasta}/${curto.replaceAll('\\', '/')}`
      const texto = await Bun.file(join(RAIZ, arquivo)).text()
      if (!/^\s*\{[\s\S]{0,400}?"kind": "library"/.test(texto.slice(0, 600))) continue
      const achado = BLOCO.exec(texto.slice(0, 8000))
      if (!achado) {
        fora.push({ arquivo, slug: '?', semNome: true })
        continue
      }
      const [inteiro, inicio, slug, recuo] = achado as unknown as [string, string, string, string]
      const nome = libraryLearnerName(slug)
      if (!nome) {
        // Biblioteca que não está publicada não precisa de nome para a criança.
        if (!/^missao-saber-(acervo|avaliacoes|pecas)|piloto/.test(slug))
          fora.push({ arquivo, slug, semNome: true })
        continue
      }
      const certo = inicio + comNome(nome, recuo)
      if (inteiro === certo) continue
      fora.push({ arquivo, slug, semNome: false })
      if (gravar)
        await Bun.write(
          join(RAIZ, arquivo),
          texto.replace(inteiro, () => certo),
        )
    }
  return fora
}

if (import.meta.main) {
  const gravar = process.argv.includes('--gravar')
  const fora = await conferirNomes(gravar)
  const semNome = fora.filter((each) => each.semNome)
  for (const each of gravar ? semNome : fora)
    console.log(`${each.arquivo}: ${each.semNome ? `sem nome para "${each.slug}"` : 'nome antigo'}`)
  console.log(gravar ? `${fora.length - semNome.length} gravados` : `${fora.length} fora do lugar`)
  if (semNome.length || (!gravar && fora.length)) process.exit(1)
}
