/**
 * Apaga um vídeo do Vimeo (a gravação de um encontro publicada pelo Admin), quando o prazo da
 * gravação termina. Usa o mesmo `VIMEO_ACCESS_TOKEN` do Admin. Vídeo que já não existe (404)
 * conta como apagado: o que importa é que ele não esteja mais lá.
 */
export interface VimeoVideoDeleter {
  deleteVideo(videoId: string): Promise<void>
}

const VIMEO_API = 'https://api.vimeo.com'
const TIMEOUT_MS = 30_000

export function createVimeoVideoDeleter(
  token: string,
  fetchImpl: typeof fetch = fetch,
): VimeoVideoDeleter {
  if (token.trim().length < 16) throw new Error('VIMEO_ACCESS_TOKEN inválido.')
  return {
    async deleteVideo(videoId) {
      if (!/^\d{1,20}$/.test(videoId)) throw new Error('Vídeo do Vimeo inválido.')
      const response = await fetchImpl(`${VIMEO_API}/videos/${videoId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `bearer ${token.trim()}`,
          Accept: 'application/vnd.vimeo.*+json;version=3.4',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (response.status === 204 || response.status === 200 || response.status === 404) return
      throw new Error(`O Vimeo recusou apagar o vídeo (${response.status}).`)
    },
  }
}
