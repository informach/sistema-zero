import { acaoAgua } from './acao-agua'
import { acaoDesembarque } from './acao-desembarque'
import { acaoExploracao } from './acao-exploracao'

type Dependencias = Parameters<typeof acaoExploracao>[0] &
  Parameters<typeof acaoAgua>[0] &
  Parameters<typeof acaoDesembarque>[0]
export function comandosDeViagem(dependencias: Dependencias) {
  return {
    exploracao: acaoExploracao(dependencias),
    agua: acaoAgua(dependencias),
    desembarque: acaoDesembarque(dependencias),
  }
}
