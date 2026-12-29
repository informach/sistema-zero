import type { KidsPlatformPreferences } from '@sistemazero/core/kids-platform'

/**
 * O aviso entre as partes da MESMA página quando os apoios de uso mudam (12/12/2026): o menu da
 * página (`PlatformSupports`, community-kids) e o de dentro das ferramentas (`useCreatorToolPreference`)
 * guardam o mesmo perfil, cada um com o seu estado. Quem grava avisa com o retrato confirmado pelo
 * servidor; quem ouve só copia (nunca grava de volta, para não fazer eco).
 */
export const APOIOS_EVENTO = 'sz-apoios'

export function avisarApoios(viewerId: string, platform: KidsPlatformPreferences): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(APOIOS_EVENTO, { detail: { viewerId, platform } }))
}

export function ouvirApoios(
  viewerId: string,
  aoMudar: (platform: KidsPlatformPreferences) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const ouvir = (event: Event) => {
    const detail = (event as CustomEvent<{ viewerId: string; platform: KidsPlatformPreferences }>)
      .detail
    if (detail?.viewerId === viewerId && detail.platform) aoMudar(detail.platform)
  }
  window.addEventListener(APOIOS_EVENTO, ouvir)
  return () => window.removeEventListener(APOIOS_EVENTO, ouvir)
}
