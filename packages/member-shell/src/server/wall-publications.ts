import type { HubThreadPage } from '../lib/types'

type Check = (id: string, signal: AbortSignal) => Promise<boolean>

/**
 * O Hub decide quais posts o perfil pode ler. O serviço de versões pode ter
 * desligado um link sem remover o post. Só consultamos o estado, sem baixar
 * o jogo, liberar uma jogada ou compartilhar dados de quem está vendo a lista.
 */
export function createWallListing(disabled: Check) {
  const pending = new Map<string, Promise<boolean>>()
  function check(id: string, signal: AbortSignal) {
    const running = pending.get(id)
    if (running) return running
    // Uma falha transitória não retira o cartão. Jogar sempre pede nova autorização.
    const result = disabled(id, signal)
      .catch(() => false)
      .finally(() => pending.delete(id))
    pending.set(id, result)
    return result
  }
  return async function wallListing(page: HubThreadPage): Promise<HubThreadPage> {
    const ids = new Set<string>()
    for (const item of page.items) {
      if (item.isShowcase && !item.pending && item.playId) ids.add(item.playId)
    }
    if (!ids.size) return page
    const off = new Set<string>()
    // Uma janela para a página inteira, inclusive se o serviço de versões cair.
    const signal = AbortSignal.timeout(1500)
    const queue = ids.values()
    async function worker() {
      for (const id of queue) {
        if (signal.aborted) break
        if (await check(id, signal)) off.add(id)
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, ids.size) }, worker))
    if (!off.size) return page
    const items = page.items.filter(
      (item) => !item.isShowcase || item.pending || !item.playId || !off.has(item.playId),
    )
    return {
      ...page,
      items,
      ...(page.challengeTotal === undefined
        ? {}
        : {
            challengeTotal: Math.max(
              items.length,
              page.challengeTotal - (page.items.length - items.length),
            ),
          }),
    }
  }
}
