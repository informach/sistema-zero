import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const browser = process.env.TRAINING_BROWSER || 'chromium'
const id = '66666666-aaaa-4666-8666-666666666666'
const ficha = (first, idade, pronoun) => ({
  id: first,
  answers: { nome: { first, pronoun }, idade, assunto: [6, 0, 51], exercitar: ['explicar'] },
  source: { exercitar: { origin: 'activity', lessonId: 'b' } },
  games: [],
})
const state = { children: [], skillLessons: ['b'] }
let offline = false
await runFamiliaComponentBrowser(
  {
    browser,
    entry: 'tests/fixtures/criar-jogo.tsx',
    cache: 'familia-mesa',
    artifacts: 'jogo-' + browser,
    sessionId: id,
    async api(req, url, send) {
      if (url.pathname.endsWith('/tools')) {
        if (req.method === 'PUT') {
          if (offline) return send({ error: { code: 'UNAVAILABLE' } }, 503)
          let raw = ''
          for await (const chunk of req) raw += chunk
          const cmd = JSON.parse(raw)
          if (cmd.action === 'select') state.active = cmd.child
          if (cmd.action === 'drop') {
            const child = state.children.find((c) => c.id === cmd.child)
            child.games = child.games.filter((x) => x.id !== cmd.id)
          }
          if (cmd.action === 'save')
            state.children
              .find((c) => c.id === cmd.child)
              .games.unshift({ id: crypto.randomUUID(), game: cmd.game })
        }
        return send(state)
      }
      if (url.pathname.includes('unread')) return send({ count: 0 })
      return send({ count: 0, items: [] })
    },
  },
  async ({ page, origin, artifacts }) => {
    const open = () => page.goto(origin + '/cursos/curso-teste/ferramentas/criar-um-jogo')
    const shoot = async (key, fullPage = true) => {
      await page.evaluate(() => {
        window.scrollTo(0, 0)
        return document.fonts.ready
      })
      await page.screenshot({ path: join(artifacts, key + '.png'), fullPage })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        true,
        key,
      )
    }
    const click = (name) => page.getByRole('button', { name }).first().click()
    const game = page.locator('dialog[open] iframe').contentFrame()
    const frame = () => game.locator('.home').waitFor()
    const leave = () => page.getByRole('button', { name: 'Sair', exact: true }).click()
    if (browser === 'chromium') {
      const path = new URL(
        '../../../docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/',
        import.meta.url,
      )
      const lessons = readdirSync(path).filter((name) => name.endsWith('.manifesto.json'))
      let maps = 0
      for (const name of lessons) {
        const lesson = JSON.parse(readFileSync(new URL(name, path), 'utf8'))
        for (const { content } of lesson.blocks) {
          // Na versão da plataforma o fluxo do mapa roda em dez-atividades-browser.
          // Aqui conferimos o vínculo da aula com os campos usados na ficha do jogo.
          if (
            content?.activity?.type === 'platform' &&
            content.activity.readyId === 'mapa-de-interesses'
          ) {
            maps++
            assert.equal(lessons.length, 10)
            assert.equal(content.required, true)
            assert.deepEqual(content.collects, ['nome', 'idade', 'assunto'])
            continue
          }
          if (content?.activity?.type !== 'html') continue
          await page.goto('about:blank')
          await page.setContent(
            '<!doctype html><meta charset="utf-8"><script>window.learning={save:x=>window.snapshot=x,participated(){},resize(){}}</script>' +
              content.activity.html,
          )
          await page.evaluate(() =>
            window.dispatchEvent(new CustomEvent('learning:restore', { detail: {} })),
          )
          if (content.title === 'Mapa de interesses do meu filho') {
            maps++
            // A edição 4 salva as escolhas na raiz e não alimenta a ficha do jogo.
            if (content.activity.html.includes('save({ ed: 4, ...s })')) {
              assert.equal(lessons.length, 8)
              assert.equal(content.collects, undefined)
              await page.locator('[data-k="uso"]:visible').first().click()
              await page.getByRole('button', { name: 'Continuar' }).click()
              await page.locator('[data-k="tema"]:visible').first().click()
              await page.getByRole('button', { name: 'Continuar' }).click()
              const choice = await page.evaluate(() => window.snapshot)
              assert.equal(choice.ed, 4)
              assert.equal(choice.passo, 2)
              assert.equal(choice.uso, 0)
              assert.equal(choice.tema, 0)
              continue
            }
            assert.equal(lessons.length, 10)
            assert.deepEqual(content.collects, ['assunto'])
            for (const key of ['tema', 'passo', 'uso', 'ver'])
              await page
                .locator('[data-k="' + key + '"]:visible')
                .first()
                .click()
            const snapshot = await page.evaluate(() => window.snapshot)
            assert.equal(snapshot.mapa.passo, 2)
            assert.ok(Number.isInteger(snapshot.mapa.tema))
          } else assert.equal(content.collects?.length ?? 0, 0)
        }
      }
      assert.equal(maps, 1)
      const catalog = JSON.parse(
        readFileSync(
          new URL('../src/components/familia/course-tools/games.json', import.meta.url),
          'utf8',
        ),
      )
      assert.equal(Object.keys(catalog).length, 18)
      const cuts = []
      const topics = ['gato', 'dino', 'bola', 'janelas', 'espaco', 'pecas']
      for (const topic of topics)
        for (const age of [8, 4, 15])
          for (const id of Object.keys(catalog)) {
            await page.setViewportSize({ width: 390, height: 640 })
            const key = 'mesa-' + id + '-' + topic + '-' + age + '-'
            await page.goto(
              origin +
                '/?board=' +
                id +
                '&age=' +
                age +
                '&topic=' +
                topic +
                (age === 15 && topic === 'pecas' ? '&hard' : ''),
            )
            const root = page.frameLocator('iframe').locator('.home')
            await root.waitFor()
            await root.evaluate(async (el) => {
              await document.fonts.ready
              await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
            })
            for (const width of topic === 'pecas' || age === 8 ? [390, 1024, 320] : [390, 1024]) {
              await page.setViewportSize({ width, height: width === 320 ? 560 : 640 })
              const details = await root.evaluate(async (el) => {
                await new Promise((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(resolve)),
                )
                const clipped = [
                  ...el.querySelectorAll('button,.tile,.question,.top,.slot,.track img,.art'),
                ].filter((button) => {
                  const r = button.getBoundingClientRect()
                  return (
                    r.bottom > innerHeight + 1 ||
                    r.right > innerWidth + 1 ||
                    r.left < -1 ||
                    r.top < -1 ||
                    (button.matches('button,.tile') && (r.width < 43 || r.height < 43)) ||
                    (button.matches('.track img') &&
                      (r.right > button.parentElement.getBoundingClientRect().right + 1 ||
                        r.left < button.parentElement.getBoundingClientRect().left - 1))
                  )
                })
                return clipped.map(
                  (x) => x.className + ' ' + JSON.stringify(x.getBoundingClientRect().toJSON()),
                )
              })
              if (details.length) {
                console.error('Tabuleiro cortado', key, width, details[0])
                cuts.push(key + width)
              }
              await page.screenshot({ path: join(artifacts, key + width + '.png') })
            }
          }

      for (const [topic, id] of [
        ['oceano', 'regra'],
        ['oceano', 'secreta'],
        ['espaco', 'caminho'],
        ['gato', 'aviao'],
        ['gato', 'contrario'],
        ['gato', 'quanto'],
        ['gato', 'regra'],
        ['gato', 'secreta'],
        ['bola', 'lista'],
      ]) {
        for (const [width, height] of [
          [390, 700],
          [1013, 720],
          [1440, 860],
        ]) {
          await page.setViewportSize({ width, height })
          await page.goto(
            origin +
              '/?board=' +
              id +
              '&topic=' +
              topic +
              (id === 'caminho' ? '&age=15&hard' : '&age=8'),
          )
          const root = page.frameLocator('iframe').locator('.home')
          await root.waitFor()
          await root.evaluate(async (el) => {
            await document.fonts.ready
            await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
          })
          await page.screenshot({
            path: join(artifacts, ['Final', topic, id, width].join('-') + '.png'),
          })
        }
      }
      for (const [topic, id, print] of [
        ['oceano', 'caminho', 'Mar'],
        ['trem', 'ordem', 'Trem'],
        ['cozinha', 'lista', 'Cozinha'],
        ['skate', 'historia', 'Skate'],
      ]) {
        for (const [width, height] of [
          [1013, 720],
          [390, 740],
        ]) {
          await page.setViewportSize({ width, height })
          await page.goto(
            origin +
              '/?board=' +
              id +
              '&age=8&topic=' +
              topic +
              (['caminho', 'ordem'].includes(id) ? '&play' : '') +
              (id === 'historia' ? '&seed=17' : ''),
          )
          const root = page.frameLocator('iframe').locator('.home')
          await root.waitFor()
          if (id === 'caminho')
            for (const dir of ['baixo', 'baixo', 'direita'])
              await root.getByRole('button', { name: dir, exact: true }).click()
          if (id === 'ordem')
            for (const title of JSON.parse(
              readFileSync(
                new URL('../src/components/familia/course-tools/themes.json', import.meta.url),
                'utf8',
              ),
            )
              .find((t) => t.key === topic)
              .steps.slice(0, 2))
              await root.locator('.steps button').filter({ hasText: title }).first().click()
          await root.evaluate(async (el) => {
            await document.fonts.ready
            await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
          })
          await page.screenshot({
            path: join(artifacts, 'Jt' + print + (width === 390 ? 'C' : '') + '.png'),
          })
        }
      }
      const themes = JSON.parse(
        readFileSync(
          new URL('../src/components/familia/course-tools/themes.json', import.meta.url),
          'utf8',
        ),
      )
      assert.equal(themes.length, 85)
      await page.setViewportSize({ width: 390, height: 740 })
      for (const theme of themes)
        for (const id of ['lista', 'caminho']) {
          await page.goto(origin + '/?board=' + id + '&age=8&topic=' + theme.key)
          const root = page.frameLocator('iframe').locator('.home')
          await root.waitFor()
          const problems = await root.evaluate(async (el) => {
            await document.fonts.ready
            await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
            return [
              ...el.querySelectorAll(
                '.family-host,.jt-back,.question,.item-label,.path-stone,button',
              ),
            ]
              .filter((node) => {
                const r = node.getBoundingClientRect()
                return (
                  !r.width ||
                  !r.height ||
                  r.left < -1 ||
                  r.right > innerWidth + 1 ||
                  r.bottom > innerHeight + 1 ||
                  r.top < -1
                )
              })
              .map((n) => n.className)
          })
          if (problems.length) cuts.push([id, theme.key, ...problems])
          await page.screenshot({
            path: join(artifacts, 'assunto-' + theme.key + '-' + id + '.png'),
          })
        }
      assert.deepEqual(cuts, [], 'Há tabuleiros cortados ou alvos pequenos')
    }
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: width === 390 ? 706 : width === 320 ? 620 : 900 })
      state.children = [ficha('Theo', 8, 'ele')]
      state.active = 'Theo'
      for (const n of [0, 1, 2, 3]) {
        await page.goto(origin + '/cursos/curso-teste?cards=' + n)
        await page.getByRole('heading', { name: 'Transformando o vilão em aliado' }).waitFor()
        const time = await page.evaluate(() => performance.now())
        if (n) await page.getByText('Use a tela a favor do Theo').waitFor()
        console.log(
          browser,
          width,
          'curso',
          n,
          'título e ferramentas em ms',
          Math.round(time),
          Math.round(await page.evaluate(() => performance.now())),
        )
        assert.equal(await page.locator('.sz-tool-cards article').count(), n)
        await shoot('curso-' + n + '-' + width)
      }
      for (const bonus of [
        'closed',
        'direct',
        'mixed',
        'one',
        'two',
        'three',
        'last',
        'none',
        'new',
      ]) {
        if (bonus === 'new') {
          state.children = []
          state.active = undefined
        }
        const n = bonus === 'mixed' || bonus === 'new' ? 3 : 1
        await page.goto(origin + '/cursos/curso-teste?cards=' + n + '&bonus=' + bonus)
        if (['closed', 'new', 'mixed'].includes(bonus)) {
          const locked = page.getByRole('article', { name: /fechada.*aula/ })
          await locked.first().waitFor()
          const remaining = locked.locator('.sz-tool-remaining')
          await remaining.waitFor()
          assert(
            await remaining.evaluate((el) => {
              const text = el.previousElementSibling
              return (
                text &&
                el.getBoundingClientRect().top >= text.getBoundingClientRect().bottom - 2 &&
                getComputedStyle(el).whiteSpace === 'nowrap'
              )
            }),
          )
          assert.equal(await locked.count(), bonus === 'mixed' ? 1 : n)
          const link = locked.getByRole('link')
          assert.equal(await link.count(), 1)
          assert.equal(
            await link.getAttribute('href'),
            '/cursos/transformando-o-vilao-em-aliado/aulas/' +
              (bonus === 'new' ? 'a' : bonus === 'mixed' ? 'g' : 'd'),
          )
          if (bonus !== 'new') await page.getByText('Use a tela a favor do Theo').waitFor()
        } else if (bonus === 'direct') {
          await page.getByText(/ainda não abriu/).waitFor()
          assert.equal(
            await page.getByRole('link', { name: /Continuar o curso/ }).getAttribute('href'),
            '/cursos/curso-teste/aulas/d',
          )
          assert.equal(await page.getByText('Pra quem é o jogo?').count(), 0)
        } else {
          const dialog = page.getByRole('dialog', { name: 'Aula concluída' })
          await dialog.waitFor()
          const gifts = dialog.getByRole('link', { name: /Abrir agora/ })
          assert.equal(
            await gifts.count(),
            bonus === 'none' ? 0 : bonus === 'three' ? 3 : bonus === 'two' ? 2 : 1,
          )
          await dialog
            .getByRole('link', { name: bonus === 'last' ? /Voltar ao curso/ : /Próxima aula/ })
            .waitFor()
          const back = dialog.getByRole('link', { name: 'Voltar ao curso' })
          await back.waitFor()
          assert(
            await back.evaluate((el) => {
              const ref = document.createElement('span')
              ref.style.color = 'var(--link)'
              el.appendChild(ref)
              const ok =
                getComputedStyle(el).color === getComputedStyle(ref).color &&
                getComputedStyle(el).textDecorationLine === 'none'
              ref.remove()
              return ok
            }),
          )
          if (bonus === 'two' && width === 320)
            await page.evaluate(() => {
              document.documentElement.style.fontSize = '24px'
            })
          await page.waitForTimeout(500)
          await dialog
            .locator('img')
            .first()
            .evaluate((img) => img.decode())
          if (bonus === 'two') {
            const stay = dialog.getByText('Ficar nesta aula')
            await stay.scrollIntoViewIfNeeded()
            assert(
              await stay.evaluate((el) => el.getBoundingClientRect().bottom <= window.innerHeight),
            )
            await dialog.evaluate((el) => {
              el.scrollTop = 0
            })
          }
        }
        await shoot('bonus-' + bonus + '-' + width, ['new', 'mixed', 'closed'].includes(bonus))
      }
      state.children = []
      state.active = undefined
      await open()
      await page.getByText('Pra quem é o jogo?', { exact: true }).first().waitFor()
      await shoot('falta-' + width)
      state.children = [ficha('Theo', 8, 'ele'), ficha('Lara', 4, 'ela'), ficha('Bia', 15, 'ela')]
      state.children[1].source = {}
      state.children[1].answers.exercitar = []
      state.active = 'Theo'
      await open()
      await page.getByText('Você marcou na aula 2').waitFor()
      await click('Outro assunto')
      const search = page.getByRole('searchbox', { name: 'Buscar assunto' })
      await search.fill('zzzimpossivel')
      await page.getByText('Não achei esse.', { exact: false }).waitFor()
      await page.getByRole('dialog').getByRole('button', { name: 'Outro assunto' }).waitFor()
      await search.fill('tubarões')
      await page.getByRole('dialog').getByRole('button', { name: 'Fundo do mar' }).waitFor()
      await page.keyboard.press('Escape')
      await click(/^Aviões/)
      await click(/^Memória/)
      await click(/^Lembra de algumas/)
      await page.locator('.gj-ready iframe').contentFrame().locator('.home').waitFor()
      await page.locator('.gj-ready').scrollIntoViewIfNeeded()
      const mini = page.locator('.gj-ready iframe')
      await mini
        .contentFrame()
        .locator('.home img')
        .first()
        .evaluate((el) => el.decode())
      await mini.screenshot({ path: join(artifacts, 'previa-' + width + '.png') })
      await page
        .locator('.gj-ready')
        .screenshot({ path: join(artifacts, 'cartao-' + width + '.png') })
      await shoot('pronto-' + width)
      const start = Date.now()
      await click('Passar pro meu filho')
      await frame()
      console.log(browser, width, 'toque até abrir em ms', Date.now() - start)
      await page.screenshot({ path: join(artifacts, 'jogo-' + width + '.png') })
      await page.evaluate(() => window.history.back())
      await page.locator('dialog.gj-play').waitFor({ state: 'hidden' })
      await click('Continuar de onde parou')
      await frame()
      await leave()
      await page.locator('.gj-saved').first().waitFor()
      await shoot('guardados-' + width)
      await click('Tirar')
      await page.locator('.gj-saved').waitFor({ state: 'hidden' })
      await click('Desfazer')
      await page.locator('.gj-saved').waitFor()
      assert.equal(await page.locator('.gj-saved').count(), 1)
      await click(/Theo, 8/)
      await page.getByRole('dialog').getByRole('button', { name: /Lara/ }).click()
      await page.getByRole('link', { name: 'A aula 2' }).waitFor()
      assert.equal(
        await page.getByRole('link', { name: 'A aula 2' }).getAttribute('href'),
        '/cursos/curso-teste/aulas/b',
      )
      await click('Animais')
      await click(/^Explicar como pensou/)
      await page.locator('.gj-answer').first().click()
      await click('Jogar com ela')
      await frame()
      await game.getByRole('button', { name: 'Dei a pista' }).click()
      await game.getByText('Agora é a vez de Mariana.').waitFor()
      await leave()
      await click(/Lara, 4/)
      await page.getByRole('dialog').getByRole('button', { name: /Bia/ }).click()
      await click('Aviões')
      await click(/^Lidar com o que sente/)
      await page.locator('.gj-answer').last().click()
      offline = true
      await click('Passar pra minha filha')
      await frame()
      await page.locator('dialog[open] .gj-alert').waitFor()
      offline = false
      await page.locator('dialog[open] .gj-alert button').click()
      for (let i = 0; i < 3; i++) {
        await game.getByText('Já contei').click()
        await game.getByText('Continuar', { exact: true }).click()
      }
      await game.getByText('Devolver', { exact: true }).click()
      await page.locator('.gj-after .gj-answer').first().press('Enter')
      await page.locator('.gj-facts').waitFor()
      await shoot('depois-' + width)
      await click('Passar pra ela mudar')
      await frame()
      await game.locator('button.tile').first().click()
      await game.locator('button.tile').last().click()
      await game.getByText('Pronto!', { exact: true }).click()
      await game.getByText('Agora é a vez de Mariana.').waitFor()
      await game.getByText('Já tá comigo', { exact: true }).click()
      await game.getByText('Já contei', { exact: true }).click()
      await game.getByText('Devolver', { exact: true }).click()
      await page.getByText('Você jogou o jogo que a Bia fez', { exact: true }).waitFor()
      assert.equal(await page.locator('.gj-after .gj-answer').count(), 0)
      await page.getByText('Ela exercitou', { exact: true }).waitFor()
      await shoot('autoria-' + width)
    }
  },
)
