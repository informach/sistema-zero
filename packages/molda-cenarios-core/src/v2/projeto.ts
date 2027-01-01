import type { DocumentoDeCenario } from './documento'
import { abrirDocumento, type ResolverDeModeloV1 } from './migrar'
import { lerRegras } from './regras-de-jogo'
export function abrirProjeto(texto: string, resolver?: ResolverDeModeloV1) {
  const documento = abrirDocumento(JSON.parse(texto), resolver)
  return { documento, ...lerRegras(documento.marcadores) }
}

export function salvarProjeto(documento: DocumentoDeCenario) {
  return JSON.stringify(abrirDocumento(documento))
}
