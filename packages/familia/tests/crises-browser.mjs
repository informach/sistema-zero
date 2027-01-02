import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

const browser = process.env.CRISIS_BROWSER ?? 'chromium'
const id = '44444444-aaaa-4444-8444-444444444444'
let teen = false,
  current
const defects = []
await runFamiliaComponentBrowser(
  {
    browser,
    entry: 'tests/fixtures/crises.tsx',
    cache: 'familia-mesa',
    artifacts: 'crises-' + browser,
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      if (!url.pathname.endsWith('/tools')) return send({ count: 0, items: [] })
      if (request.method === 'GET')
        return send({
          active: id,
          children: [
            {
              id,
              answers: {
                nome: teen ? { first: 'Nina', pronoun: 'ela' } : { first: 'Theo', pronoun: 'ele' },
                idade: teen ? 14 : 8,
              },
              source: {},
              games: [],
            },
          ],
        })
      const parts = []
      for await (const part of request) parts.push(part)
      const { edit } = JSON.parse(Buffer.concat(parts).toString())
      current.now = Date.now()
      if (edit.op === 'start')
        current.routine = {
          current: edit.assembly,
          deadline: current.now + edit.assembly.minutes * 60000,
          recent: [edit.assembly],
          waits: [],
        }
      if (edit.op === 'finish') current.routine.deadline = current.now
      return send(current)
    },
  },
  async ({ page, origin, artifacts }) => {
    const visit = async (tool, opts = {}) => {
      teen = !!opts.teen
      current = {
        revision: null,
        person: opts.pick ? undefined : teen ? 'u2' : 'm2',
        entries: Array.from({ length: opts.count ?? 0 }, (_, i) => ({
          id: String(i),
          date: new Date(Date.now() - i * 86400000).toISOString().slice(0, 10),
          time: '18:00',
          place: 'em casa',
          body: i < 3 ? ['sono'] : [],
          before: i < 4 ? ['barulho'] : ['parar'],
          after: ['saiu'],
          help: ['quieto'],
          action: ['ouvido'],
          note: '',
          duration: '',
        })),
      }
      await page.goto(
        origin +
          '/cursos/curso-teste/ferramentas/' +
          { hora: 'na-hora-da-crise', diario: 'diario-das-crises', agora: 'agora-e-depois' }[tool] +
          '?tool=' +
          tool,
      )
      await page.locator('.cr section').first().waitFor({ timeout: 15000 })
    }
    const click = async (name) =>
      page.getByRole('button', { name }).first().click({ timeout: 6000 })
    for (const w of [360, 768, 1440, 320, 390, 1024]) {
      const h = w === 360 ? 640 : w >= 1024 ? 900 : w === 768 ? 1024 : 844
      await page.setViewportSize({ width: w, height: h })
      const photo = async (file, critical) => {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            Array.from(document.images)
              .filter((i) => i.closest('.cr'))
              .map((i) => i.decode()),
          )
        })
        await page.waitForTimeout(150)
        const problems = await page.evaluate(medirLargura)
        if (critical) {
          const rect = await page.locator(critical).first().boundingBox()
          if (!rect || rect.y + rect.height > h + 1) problems.push('Fora da tela: ' + critical)
        }
        if (problems.length) defects.push({ file, w, problems })
        if ([360, 768, 1440].includes(w))
          await page.screenshot({
            path: join(artifacts, file + '-' + w + '.png'),
            fullPage: !(await page.locator('dialog[open]').count()),
          })
      }
      await visit('agora', { pick: true })
      await photo('1-02')
      await visit('agora', { pick: true, teen: true })
      await photo('1-03')
      await visit('agora')
      await photo('1-04')
      await click(/A hora de parar/)
      await photo('1-05', '.cr-setup .cr-primary')
      await click(/Mostrar pro Theo/)
      await page.locator('.cr-child').waitFor()
      await photo('1-09', '.cr-child .cr-primary')
      await click('Terminei')
      await page.locator('.cr-next').waitFor({ state: 'detached' })
      await photo('1-11')
      await visit('agora')
      await click(/^O dia/)
      await photo('1-14')
      await visit('agora')
      await click(/Uma espera/)
      await photo('1-19')
      await visit('diario', { count: 2 })
      await photo('2-08')
      await visit('diario', { count: 6 })
      await photo('2-09')
      await click(/Anotar uma crise/)
      for (let i = 1; i <= 4; i++) {
        await photo('2-0' + i)
        if (i < 4) await click('Continuar')
      }
      // Cada largura começa em uma família sem rascunho. Primeiro comprovamos a retomada.
      await page.reload()
      await page.getByText('Passo 4 de 4', { exact: true }).waitFor()
      await page.evaluate(() => {
        const keys = Object.keys(localStorage).filter((key) => key.startsWith('cr-draft:'))
        if (keys.length !== 1) throw Error('Esperava um rascunho do Diário')
        localStorage.removeItem(keys[0])
      })
      await visit('hora')
      await photo('3-07', '.travada')
      await click(/Montar o combinado/)
      await photo('3-01')
      await visit('hora')
      await click(/Tá em crise/)
      await page.locator('.cr-step').waitFor()
      await page.context().setOffline(true)
      try {
        for (const n of [11, 13, 14, 15]) {
          await photo('3-' + n, '.cr-step footer .cr-primary')
          await click(n === 15 ? 'Passou' : 'Próximo')
        }
        await page.getByText(/Passou. Respire/).waitFor()
      } finally {
        await page.context().setOffline(false)
      }
      await photo('3-22')
      writeFileSync(join(artifacts, 'defeitos.json'), JSON.stringify(defects, null, 2))
    }
    assert.deepEqual(defects, [])
  },
)
