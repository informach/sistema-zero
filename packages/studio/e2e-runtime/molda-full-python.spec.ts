import { expect, test } from '@playwright/test'
import type {} from '../../../experiments/studio-python-runtime/providerHost'

for (const kind of ['classic', 'pro'] as const) {
  test(`Python ${kind}: mesma cena compilada no navegador executa, mantém autoria e libera texturas`, async ({
    page,
  }) => {
    await page.goto('/provider')
    await page.waitForFunction(() => !!globalThis.providerProbe)
    await page.evaluate(
      (kind) => globalThis.providerProbe.prepare('game', `lg06-molda-full-${kind}`),
      kind,
    )
    await page.evaluate(() => globalThis.providerProbe.run('game'))
    const stdout = () =>
      page.evaluate(() =>
        globalThis.providerProbe
          .read('game')
          .events.flatMap((event) => (event.type === 'console' ? [event.text] : []))
          .join(''),
      )
    await expect.poll(stdout, { timeout: 120_000 }).toContain(`FULL_SCENE_READY ${kind}`)
    await page.locator('iframe').evaluate((frame) => {
      if (!(frame instanceof HTMLIFrameElement)) throw Error('Expected the runtime iframe')
      frame.focus()
      frame.contentWindow?.focus()
    })
    await page.keyboard.press('n')
    await expect.poll(stdout, { timeout: 30_000 }).toContain(`FULL_SCENE_OK ${kind}`)
    const state = await page.evaluate(() => globalThis.providerProbe.read('game'))
    expect(state.events.filter((event) => event.type === 'failed')).toEqual([])
    await page.evaluate(() => globalThis.providerProbe.dispose('game'))
  })
}
