import type { ExportacaoFormato } from '@sistemazero/core/creations/exportacoes'
import { sessionFetch } from './session-fetch'

/**
 * Avisa a conta que a criança baixou a imagem de um desenho do Pinta (o selo "Imagem" do Meu acervo
 * do Construtor). Best-effort: sem rede ou com recusa, o download já aconteceu e nada muda na tela.
 */
export function recordPintaImageExport(
  asset: { id: string; name: string },
  formato: ExportacaoFormato,
  fetcher: typeof sessionFetch = sessionFetch,
): void {
  void fetcher('/api/pinta/exportacoes', {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ferramenta: 'pinta', itemId: asset.id, formato }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined)
}
