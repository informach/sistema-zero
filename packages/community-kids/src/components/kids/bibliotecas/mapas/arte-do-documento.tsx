import { nivelDeComputacao } from '../../computacao/catalogo'
import type { DesenhoDaEtapa } from '../etapa-com-mapa'
import { ArteDaEtapa } from './arte-da-etapa'

/** Só para o HTML privado inicial, sem consultar a biblioteca uma segunda vez. */
export function ArteDoDocumento({ desenho }: { desenho?: DesenhoDaEtapa }) {
  if (desenho?.materia !== 'computacao') return null
  const { faixa, nivel } = desenho
  const tela = nivelDeComputacao(faixa, nivel)
  return tela ? <ArteDaEtapa faixa={faixa} nivel={nivel} tela={tela} /> : null
}
