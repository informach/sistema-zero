import type {
  HostingRights,
  HostingRightsRequest,
} from '@sistemazero/core/multiplayer/hosting-rights'

/**
 * MP-47/48 (28/12/2026): o direito de abrir salas de um autor, como o Members o resolve (prazo,
 * fonte e carências), para as telas de quem cuida. O serviço de salas não calcula direito: pergunta.
 * Indisponível ou resposta fora do contrato LANÇA `HostingRightsUnavailable` (a tela mostra sem
 * prazo, nunca inventa).
 */
export interface HostingRightsReader {
  rightsOf(subject: HostingRightsRequest): Promise<HostingRights>
}

export class HostingRightsUnavailable extends Error {
  constructor(readonly detail: string) {
    super(`Direito de abrir salas indisponível: ${detail}`)
    this.name = 'HostingRightsUnavailable'
  }
}
