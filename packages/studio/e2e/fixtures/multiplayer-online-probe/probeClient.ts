import { expect, type Page } from '@playwright/test'
import type { BridgeProbeApi, ProbeChannelSummary } from './bridgeProbe'

/**
 * O lado do teste da sonda `bridgeProbe` (`window.__ensaioPonte`, na página de cima): as mesmas
 * chamadas para o editor (MP-21) e para a bancada do Python (MP-22).
 */
type ProbeWindow = { readonly __ensaioPonte: BridgeProbeApi }

export const probe = {
  channels: (page: Page): Promise<ProbeChannelSummary[]> =>
    page.evaluate(() => (window as unknown as ProbeWindow).__ensaioPonte.channels()),
  cycle: (page: Page, cycle: number) =>
    page.evaluate((value) => {
      ;(window as unknown as ProbeWindow).__ensaioPonte.cycle = value
    }, cycle),
  hold: (page: Page, id: number, x: number | null) =>
    page.evaluate(
      ([channel, direction]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.hold(channel, direction),
      [id, x] as const,
    ),
  inject: (page: Page, id: number, via: 'listener' | 'port', into = id) =>
    page.evaluate(
      ([channel, route, target]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.inject(channel, 1, route, target),
      [id, via, into] as const,
    ),
  replay: (page: Page, id: number) =>
    page.evaluate(
      (channel) => (window as unknown as ProbeWindow).__ensaioPonte.replay(channel),
      id,
    ),
  big: (page: Page, id: number) =>
    page.evaluate((channel) => (window as unknown as ProbeWindow).__ensaioPonte.big(channel), id),
  pendingTimers: (page: Page, from: number, to: number) =>
    page.evaluate(
      ([first, last]) =>
        (window as unknown as ProbeWindow).__ensaioPonte.pendingTimers(first, last),
      [from, to] as const,
    ),
  hostile: (page: Page) =>
    page.evaluate(() => (window as unknown as ProbeWindow).__ensaioPonte.hostile()),
}

/** O canal da execução atual: o único com a escuta do host, mais novo que `after`. */
export async function liveChannel(page: Page, after = -1): Promise<number> {
  let found = -1
  await expect
    .poll(
      async () => {
        const live = (await probe.channels(page)).filter(
          (channel) => !channel.removed && channel.packets > 0,
        )
        found = live.length === 1 && live[0] && live[0].id > after ? live[0].id : -1
        return live.length === 1 && found > after
      },
      { timeout: 30_000 },
    )
    .toBe(true)
  return found
}
