import {readFileSync,writeFileSync} from 'node:fs'
const path='packages/studio/e2e/phaser-scenes.flow.ts'
const text=readFileSync(path,'utf8')
const diagnostic=`
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const trace: object[] = []
    Object.assign(window, { __waterTiming: trace })
    setInterval(() => {
      const game = window.pintaGame
      if (!game?.surface?.context) return
      const bytes = game.surface.context.getImageData(448, 224, 16, 16).data
      let hash = 2166136261
      for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619) >>> 0
      trace.push({ now: performance.now(), hash, visible: document.visibilityState,
        focus: document.hasFocus(), scene: game.player.scene.id, position: game.player.position })
      if (trace.length > 128) trace.shift()
    }, 100)
  })
})
test.afterEach(async ({ page }, info) => {
  const data = await page.evaluate(() =>
    (window as Window & { __waterTiming?: object[] }).__waterTiming ?? [])
  await info.attach('water-timing', { body: JSON.stringify(data), contentType: 'application/json' })
})
`
writeFileSync(path,text+diagnostic)
console.log('Added observation-only timing to the unchanged Phaser reproduction.')
