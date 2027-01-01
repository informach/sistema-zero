import { acaoApoios } from './acao-apoios'
import { acaoCuidados } from './acao-cuidados'

type Dependencias = Parameters<typeof acaoCuidados>[0] & Parameters<typeof acaoApoios>[0]
export function comandosDeApoio(dependencias: Dependencias) {
  return { cuidados: acaoCuidados(dependencias), apoios: acaoApoios(dependencias) }
}
