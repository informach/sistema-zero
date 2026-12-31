import { acaoDescobertas } from './acao-descobertas'
import { acaoJornada } from './acao-jornada'
import { acaoMissao } from './acao-missao'
import { acaoProjetos } from './acao-projetos'

type Dependencias = Parameters<typeof acaoProjetos>[0] &
  Parameters<typeof acaoJornada>[0] &
  Parameters<typeof acaoDescobertas>[0] &
  Parameters<typeof acaoMissao>[0]
export function comandosDeJogo(dependencias: Dependencias) {
  return {
    projetos: acaoProjetos(dependencias),
    jornada: acaoJornada(dependencias),
    descobertas: acaoDescobertas(dependencias),
    missao: acaoMissao(dependencias),
  }
}
