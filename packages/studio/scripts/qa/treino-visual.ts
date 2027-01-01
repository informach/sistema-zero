import { mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { chromium, expect } from '@playwright/test'
import sharp from 'sharp'
import { generateProjectFiles } from '../../src/generators/project'
import { FONTE } from '../../src/official-extensions/gameUiFonts/baloo2'
import { GAME_UI_FONTS } from '../../src/official-extensions/gameUiFonts/catalog'
import { trainingGameExamples } from '../../src/official-extensions/training-game/examples'
import { trainingGameRuntime } from '../../src/official-extensions/training-game/runtime'
import { illustrations } from '../../src/official-extensions/training-game/visual/illustrations.mjs'

const dir = 'fotos-treino'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1013, height: 720 }, offline: true })
const session = await page.context().newCDPSession(page)
await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
const errors: string[] = []
page.on('pageerror', (err) => errors.push(err.message))
const times: Record<string, number> = {}
const rules: Record<string, string> = {
  tocar:
    'g.perguntar("São 3 cardumes com 4 peixes em cada um. Quantos peixes tem?");g.certa(12);g.mostrar("grupos",3,4)',
  sequencia: 'g.sequencia(2,2)',
  ordenar: 'g.ordenarNumeros(4,1,25)',
  caixas:
    'g.separar(4,"mochila grande,mala pequena,mochila pequena,mala grande");g.caixa("A",g.itemTem("grande"));g.resto("B")',
  reta: 'g.certa(7)',
  montar:
    'g.perguntar("A melancia custa 8. Põe as moedas na bandeja.");g.certa(8);g.pecasParaMontar("1,2,5,10")',
  caminho:
    'g.malha(3,5);g.roboInicio(1,1);g.tesouro(3,4);g.parede(1,4);g.parede(2,1);g.parede(2,2)',
  vf: 'g.certa(42);g.mostrar("numero","6 × 7","")',
  digitar: 'g.mostrar("numero","7 × 6","");g.certa(42);g.perguntar("Quanto dá 7 vezes 6?")',
  historia:
    'g.cena("1","Você é a Nina. Treinou muito e perdeu a corrida. Que raiva!");g.escolha("Jogar o tênis longe","2","repensar");g.escolha("Contar pra alguém","3","boa");g.cena("2","O tênis voou longe, e a raiva continuou.");g.cena("3","Você contou tudo. A raiva foi ficando menor.");g.escolha("Pensar no próximo treino","fim","boa")',
}
const people: Record<string, string> = {
  caixas: 'aviao',
  historia: 'gata',
  montar: 'coruja',
  vf: 'gata',
  sequencia: 'gata',
  ordenar: 'coruja',
}
const scenes: Record<string, string> = {
  tocar: 'mar',
  sequencia: 'fazenda',
  ordenar: 'floresta',
  reta: 'colina',
  vf: 'teatro',
  digitar: 'oficina',
  caixas: 'aeroporto',
  caminho: 'espaco',
  historia: 'pista',
}
async function openGame(
  type: string,
  rule = rules[type],
  full = false,
  farm = false,
  zappy = false,
  narrator?: string,
) {
  await page.goto('about:blank')
  await page.setContent(
    `<!doctype html><html lang="pt-BR"><style>@font-face{font-family:"Baloo 2"; font-weight:400 800;src:url(data:font/woff2;base64,${FONTE.base64})}</style><body></body></html>`,
  )
  await page.addScriptTag({
    content: `window.speechSynthesis.speak=u=>{document.documentElement.dataset.spoken=u.text};Math.random=()=>${type === 'vf' ? 0.25 : 0.999};window.SZGameUIFont={family:'"Baloo 2",sans-serif'};performance.mark('engine');${trainingGameRuntime}
SZTreino.runProject(function(){var g=SZTreino;g.jogo({visual:function(){g.cenario('pronta:${farm ? 'fazenda' : scenes[type] || 'feira'}');g.objeto('pronta:${narrator === 'dino' ? 'ovo' : type === 'tocar' ? 'peixe' : 'maca'}');g.personagem('pronta:${narrator || (zappy ? 'zappy' : farm ? 'gata' : people[type] || 'robo')}')},regra:function(){${rule}},rodadas:function(){g.responder('${type}',${full ? 8 : 4});g.rodadas(${zappy ? 1 : type === 'historia' ? 2 : farm || ['caixas', 'caminho'].includes(type) ? 3 : 5})}})})`,
  })
  times[type] = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return performance.measure('paint', 'engine').duration
  })
  await expect(page.locator('.szt')).toBeVisible()
  await expect(page.locator('.szt-warn')).toHaveCount(0)
}
async function photo(key: string) {
  await page.screenshot({ path: dir + '/' + key + '.png' })
}
try {
  for (const type of Object.keys(rules)) {
    await openGame(type)
    await photo(type)
  }
  const measured = { ...times }
  const pieces: Record<string, (number | string)[]> = {
    grupos: [3, 4],
    quadroDez: [7, 10],
    reta: [3, 8],
    contas: [24, 3],
    baseDez: [134, 0],
    dinheiro: [17, 0],
    relogio: [8, 30],
    fracao: [3, 8],
    balanca: [12, ''],
    malha: [4, 5],
    plano: [3, 2],
    formas: [5, 3],
    grafico: ['A:3,B:5,C:2,D:4', 0],
    roleta: ['vermelho,amarelo,azul,verde,roxo,laranja', 0],
    binario: [13, 4],
    numero: ['7 × 8', ''],
  }
  for (const [name, [a, b]] of Object.entries(pieces)) {
    await openGame(
      'tocar',
      `g.perguntar("Observe as peças.");g.mostrar("${name}",${JSON.stringify(a)},${JSON.stringify(b)});g.certa(12)`,
    )
    await photo('peca-' + name)
  }
  const touch = await page.evaluate(async () => {
    const t = performance.now()
    document.querySelector<HTMLButtonElement>('.szt-answers button')?.click()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return performance.now() - t
  })
  await session.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  page.setDefaultTimeout(4200)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = async (name: string) => button(name).click()
  // O terceiro recorte, sem texto, isola a tinta das letras da borda do balão.
  const inkChecks: Record<string, number> = {}
  async function compareTip(key: string) {
    const msg = page.getByRole('status')
    await expect(msg.locator('.jt-tail')).toBeVisible()
    await page.addStyleTag({
      content: '.szt *{animation-play-state:paused!important;transition:none!important}',
    })
    await photo('Bico-' + key)
    const clip = async (style: string) =>
      sharp(await msg.screenshot({ style }))
        .removeAlpha()
        .raw()
        .toBuffer()
    const hide = '.jt-tail{visibility:hidden!important}'
    const normal = await clip('')
    const clean = await clip(hide)
    const empty = await clip(hide + ' .jt-talk{-webkit-text-fill-color:transparent!important}')
    expect(normal.length).toBe(clean.length)
    expect(empty.length).toBe(clean.length)
    let ink = 0,
      lost = 0
    for (let i = 0; i < clean.length; i += 3) {
      if (empty[i] - clean[i] < 3) continue
      ink++
      if (normal[i] > clean[i] + 1) lost++
    }
    inkChecks[key] = lost
    expect(ink, key + ' sem texto visível').toBeGreaterThan(100)
    if (lost) errors.push(key + ' perdeu tinta em ' + lost + ' pixels')
  }
  async function checkShelves(label: string) {
    const problems = await page.locator('.jt-shelves .jt-tag').evaluateAll((tags) => {
      const issues: string[] = []
      for (const tag of tags) {
        const rect = tag.getBoundingClientRect()
        const text = document.createRange()
        text.selectNodeContents(tag)
        const item = tag.parentElement!
        if (
          parseFloat(getComputedStyle(tag).fontSize) < 15 ||
          tag.scrollHeight > tag.clientHeight + 1 ||
          tag.scrollWidth > tag.clientWidth + 1 ||
          Array.from(text.getClientRects()).some(
            (t) =>
              t.bottom > rect.bottom - 1 ||
              t.top < rect.top + 1 ||
              t.left < rect.left ||
              t.right > rect.right,
          )
        )
          issues.push('texto cortado ' + tag.textContent)
        for (const art of document.querySelectorAll('.jt-shelves .jt-art')) {
          const r = art.getBoundingClientRect()
          if (
            !item.contains(art) &&
            r.bottom > rect.top &&
            r.top < rect.bottom + 2 &&
            r.left < rect.right &&
            r.right > rect.left
          )
            issues.push('sobreposição ' + tag.textContent)
        }
      }
      return issues
    })
    await expect(page.locator('.jt-shelves .jt-tag')).toHaveCount(4)
    if (problems.length) errors.push(label + ' ' + problems.join(', '))
  }
  async function shot(key: string) {
    await page.mouse.move(1, 1)
    await page.waitForTimeout(495)
    await photo(key)
    const clipped = await page.locator('.szt button').evaluateAll((nodes) =>
      nodes
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1 ||
            r.width < 43 ||
            r.height < 43 ||
            r.top < -1
          )
        })
        .map((b) => b.getAttribute('aria-label') || b.textContent),
    )
    if (clipped.length) errors.push(key + ': ' + clipped.join(','))
  }
  const measurements: Record<string, number> = {}
  for (const width of [1013, 390, 320]) {
    const mobile = width < 700
    await page.setViewportSize({ width, height: width === 320 ? 640 : mobile ? 740 : 720 })
    const suffix = width === 320 ? '320' : mobile ? 'C' : ''
    for (const [face, companion] of [
      ['medo', 'pronta:gata'],
      ['duvida', 'ninguem'],
      ['festa', 'pronta:coruja'],
    ] as const) {
      await openGame(
        'historia',
        'g.cena("1","O que há no caminho?",' +
          JSON.stringify({ cara: face, junto: companion }) +
          ');g.escolha("Olhar de novo","fim","boa")',
        false,
        false,
        false,
        'robo',
      )
      await photo('Cena-' + face + '-' + width)
    }
    for (const narrator of ['robo', 'gata', 'coruja', 'zappy']) {
      for (const type of Object.keys(rules)) {
        await openGame(type, rules[type], false, false, false, narrator)
        const key = 'Quem-' + narrator + '-' + type + '-' + width
        const issue = await page.evaluate(
          ({ type, narrator }) => {
            const robot = document.querySelector('.szt-host [data-actor]')
            const host = document.querySelector(
              type === 'caminho' && narrator !== 'robo' ? '.jt-portrait' : '.szt-host',
            )
            if (!host?.querySelector('svg,img')) return 'sem personagem'
            const h = host.querySelector('[data-actor]') || host
            const a = h.getBoundingClientRect()
            if (!a.width || !a.height) return 'sem tamanho'
            const targets =
              type === 'caixas'
                ? [...document.querySelectorAll('.jt-item')]
                : type === 'caminho' && narrator !== 'robo' && robot
                  ? [robot]
                  : []
            for (const t of targets) {
              const b = t.getBoundingClientRect()
              if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
                return 'sobreposição'
            }
            if (
              ['robo', 'gata', 'coruja'].includes(narrator) &&
              host.querySelectorAll('path,ellipse,circle,rect').length < 6
            )
              return 'arte antiga'
            return ''
          },
          { type, narrator },
        )
        if (issue) errors.push(key + ': ' + issue)
        await photo(key)
      }
    }
    await openGame(
      'montar',
      'g.perguntar("Junte R$ 3,75");g.certa(3.75);g.pecasParaMontar("0.5,0.25,1,2")',
      false,
      true,
    )
    await expect(page.locator('.jt-price')).toHaveText('R$ 3,75')
    await expect(page.locator('.jt-denomination').first()).toHaveText('+0,50')
    await photo('Moeda-Fazenda-' + width)
    async function checkActor(type: string, state: number) {
      const key = [type, width, ['', 'início', 'erro', 'acerto'][state]].join('-')
      const gap = await page.getByRole('status').evaluate((el) => {
        const host = document.querySelector('.szt-host')!
        const characters = Array.from(host.querySelectorAll('[data-actor]'))
        if (!characters.length) characters.push(host)
        const a = el.getBoundingClientRect()
        return Math.min(
          ...characters.map((actor) => {
            const b = actor.getBoundingClientRect()
            if (!a.width || !a.height || !b.width || !b.height) return -10000
            return Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)
          }),
        )
      })
      measurements[key] = gap
      if (gap <= 0) errors.push(key + ' encostou no personagem (' + gap + 'px)')
    }
    const questions: Record<string, string> = {
      tocar:
        'No fundo do mar, três grupos de peixes passaram pelas pedras. Se há quatro peixes em cada grupo, quantos peixes passaram por ali?',
      montar:
        'Você foi à feira comprar o lanche da tarde. O suco custa R$ 3 e o pão, R$ 5. Põe o total na bandeja para pagar os dois juntos.',
      sequencia:
        'O trem está quase pronto para partir! Descubra o segredo dos números nos vagões. Que número completa o último vagão?',
      ordenar:
        'A coruja quer subir a escada. Coloque os números nos degraus, começando pelo menor de todos e terminando com o maior.',
    }
    if (!mobile) {
      let index = 0
      for (const list of [
        'banana,maçã,laranja,uva,morango,melancia,abacaxi,pera',
        'vaca,porco,galinha,pato,ovelha,coelho,sapo,macaco',
        'pão,leite,queijo,bolo,pizza,sorvete,cenoura,milho',
      ]) {
        await openGame(
          'caixas',
          'g.separar(8,"' + list + '");g.caixa("A",g.itemTem("e"));g.resto("B")',
          false,
          true,
        )
        await expect(page.locator('.jt-item svg')).toHaveCount(8)
        await shot('Grupo' + ++index)
      }
    }
    await openGame('tocar', rules.tocar, false, false, true)
    await tap('12')
    await expect(button('Jogar de novo')).toBeVisible({ timeout: 5500 })
    await shot('Zappy' + suffix)
    await expect(page.locator('.jt-champion image')).toHaveCount(1)
    const fruit = 'vaca,banana,pato,morango,porco' + (mobile ? ',uva' : '')
    await openGame(
      'caixas',
      'g.perguntar("Bicho num cesto, fruta no outro. Me ajuda?");g.separar(6,"' +
        fruit +
        '");g.caixa("A",g.itemTem("p")||g.itemTem("vaca"));g.resto("B")',
      false,
      true,
    )
    await shot('JtSepara' + suffix)
    await expect(page.getByRole('status')).toContainText('cesto')
    expect(await page.evaluate(() => document.documentElement.dataset.spoken)).toContain('cesto')
    expect(await page.locator('.jt-item svg').count()).toBe(mobile ? 6 : 5)
    await openGame('caixas', rules.caixas, false, true)
    await expect(page.getByRole('status')).toContainText('cesto')
    expect(await page.evaluate(() => document.documentElement.dataset.spoken)).toContain('cesto')
    await shot('Cestos' + suffix)
    await checkShelves('Cestos' + suffix)
    for (const type of ['tocar', 'sequencia', 'ordenar', 'reta', 'vf', 'digitar', 'montar']) {
      try {
        await openGame(
          type,
          questions[type]
            ? rules[type] + ';g.perguntar(' + JSON.stringify(questions[type]) + ')'
            : rules[type],
        )
        await checkActor(type, 1)
        await photo('Abertura-' + type + suffix)
        if (type === 'montar') await expect(page.locator('.jt-price b')).toHaveText('?')
        if (type === 'ordenar') await page.locator('.szt-answers button').first().click()
        if (type === 'montar') {
          await tap('Pôr uma peça de 5')
          await tap('Pôr uma peça de 2')
        }
        if (type === 'reta') await tap('7')
        if (type === 'digitar') await page.keyboard.type('42')
        await shot('Jogo-' + type + suffix)
        if (type === 'reta') await openGame(type)
        const option = async (right: boolean) => {
          if (type === 'tocar' || type === 'sequencia') await tap(right ? '12' : '13')
          if (type === 'reta') await tap(right ? '7' : '8')
          if (type === 'vf') await tap(right ? 'Verdadeiro' : 'Falso')
          if (type === 'digitar') {
            if (!right) await page.keyboard.press('Backspace')
            else await page.keyboard.type('42')
            await tap('Conferir')
          }
          if (type === 'montar') {
            if (right) await tap('Pôr uma peça de 5')
            else await tap('Tirar a última')
            for (let k = 0; k < (right ? 3 : 1); k++) await tap('Pôr uma peça de 1')
            await tap('Conferir')
          }
          if (type === 'ordenar') {
            const list = await page.locator('.szt-answers button').allTextContents()
            list.sort((a, b) => Number(a) - Number(b))
            for (const value of right ? list : list.reverse()) await tap(value)
            await tap('Conferir')
          }
        }
        await option(false)
        await expect(page.locator('.jt-wrong')).toHaveCount(1)
        await shot('Tentar-' + type + suffix)
        await checkActor(type, 2)
        if (type === 'montar') await expect(page.locator('.jt-price b')).toHaveText('?')
        await option(true)
        await expect(page.locator('.jt-right')).toHaveCount(1)
        if (type === 'reta') await page.waitForTimeout(800)
        await shot('Acerto-' + type + suffix)
        await checkActor(type, 3)
        if (type === 'montar') await expect(page.locator('.jt-price b')).toHaveText('R$ 8,00')
        const maximum: Record<string, string> = {
          sequencia: 'g.padrao("azul,verde,rosa,amarelo")',
          ordenar: 'g.ordenarNumeros(8,1,40)',
          reta: 'g.certa(-1.1)',
          vf: 'g.perguntar("Quando a gente junta seis grupos com sete em cada um, encontramos o mesmo resultado que sete grupos com seis?");g.certa(true)',
        }
        await openGame(type, maximum[type] || rules[type], true)
        if (type === 'montar') for (let n = 0; n < 12; n++) await tap('Pôr uma peça de 1')
        if (type === 'digitar') await page.keyboard.type('12345678901234567890123456789012')
        await shot('Cheio-' + type + suffix)
      } catch (e) {
        errors.push(type + suffix + String(e))
      }
    }
    for (const count of [1, 2, 3]) {
      try {
        const items = ['peteca', 'pano', 'tecido', 'sacola', 'pipoca', 'tomate', 'peruca', 'chapéu']
        await openGame(
          'caixas',
          'g.separar(8,"' +
            items.join(',') +
            '");g.caixa("A",g.itemTem("e"));' +
            (count === 3 ? 'g.caixa("C",g.itemTem("o"));' : '') +
            'g.resto("' +
            (count === 1 ? 'A' : 'B') +
            '")',
        )
        for (const item of items) {
          await tap('Item ' + item)
          await tap('Caixa A')
        }
        await shot('Lotado' + count + suffix)
        const cells = await page.locator('.jt-parcel').evaluateAll((cells) =>
          cells.map((el) => {
            const r = el.getBoundingClientRect(),
              t = el.querySelector('.jt-tag')!,
              b = t.getBoundingClientRect()
            return {
              x: b.left + b.width / 2,
              y: b.top + b.height / 2,
              font: getComputedStyle(t).fontSize,
              cut:
                t.scrollWidth > t.clientWidth + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 1,
            }
          }),
        )
        expect(cells).toHaveLength(8)
        expect(new Set(cells.map((c) => c.font)).size).toBe(1)
        expect(cells.some((c) => c.cut)).toBe(false)
        await tap('Conferir')
        if (count === 1) {
          await expect(page.getByRole('status')).toContainText('Isso!')
          continue
        }
        const starts = await page.locator('.jt-lines g[data-index]').evaluateAll((nodes) =>
          nodes.map((g) => {
            const path = g.querySelector('path')!
            const p = path.getPointAtLength(0),
              end = path.getPointAtLength(path.getTotalLength())
            return {
              idx: Number(g.getAttribute('data-index')),
              x: p.x,
              y: p.y,
              endX: end.x,
              endY: end.y,
            }
          }),
        )
        expect(starts.length).toBe(items.filter((x) => !x.includes('e')).length)
        await shot('Rastro' + count + suffix)
        // Teste de pintura inclusive no texto que ficou na caixa. As linhas normalmente ignoram toques.
        const onTop = await page.locator('.jt-lines').evaluate((lines) => {
          const labels = Array.from(
            document.querySelectorAll<HTMLElement>('.jt-parcel .jt-tag,.jt-item .jt-tag'),
          )
          const probe = document.createElement('style')
          probe.textContent = '.jt-lines,.jt-lines *,.jt-tag{pointer-events:auto!important}'
          document.head.appendChild(probe)
          try {
            return labels.every((label) => {
              const r = label.getBoundingClientRect()
              const layers = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
              const line = layers.findIndex((n) => lines === n || lines.contains(n))
              return line >= 0 && layers.indexOf(label) >= 0 && layers.indexOf(label) < line
            })
          } finally {
            probe.remove()
          }
        })
        expect(onTop).toBe(true)
        for (const s of starts) {
          expect(s.x).toBeCloseTo(cells[s.idx].x, 1)
          expect(s.y).toBeCloseTo(cells[s.idx].y, 1)
          const tag = await page
            .locator('.jt-item[data-index="' + s.idx + '"] .jt-tag')
            .boundingBox()
          expect(s.endX).toBeCloseTo(tag!.x + tag!.width / 2, 1)
          expect(s.endY).toBeCloseTo(tag!.y + tag!.height / 2, 1)
        }
      } catch (e) {
        errors.push('lotado ' + count + suffix + String(e))
      }
    }
    for (const type of ['caixas', 'caminho', 'historia']) {
      try {
        await openGame(type)
        const host = await page.locator('.szt-host').elementHandle(),
          bg = await page.locator('.jt-back svg').elementHandle()
        const key = type === 'caixas' ? 'Caixas' : type === 'historia' ? 'Nina' : 'Robo'
        const take = async (n: number) => {
          await shot(
            'Jt' + key + (width === 320 ? '320-' + n : mobile ? 'C' + (n === 1 ? '' : n) : n),
          )
          if (n !== 3 || type !== 'historia') await checkActor(type, Math.min(n, 3))
        }
        if (type === 'caixas') {
          await take(1)
          const put = async (item: string, dest: string) => {
            await tap('Item ' + item)
            await tap('Caixa ' + dest)
          }
          await put('mala grande', 'A')
          await put('mochila pequena', 'B')
          await put('mala pequena', 'A')
          await put('mochila grande', 'B')
          await tap('Conferir')
          await expect(page.getByRole('status')).toContainText('Duas voltaram')
          await take(2)
          await put('mala pequena', 'B')
          await button('Item mochila grande').dragTo(button('Caixa A'))
          await tap('Conferir')
          await expect(page.getByRole('status')).toContainText('Grande de um lado')
          await take(3)
        } else if (type === 'caminho') {
          const right = () => tap('Andar para a direita'),
            down = () => tap('Andar para baixo')
          await right()
          await right()
          await right()
          await take(1)
          await tap('Andar')
          await expect(page.getByRole('status')).toContainText('pedra')
          await take(2)
          await expect(page.locator('.jt-strip .jt-hit')).toHaveAccessibleName(
            'Seta 3 de 3, para a direita, foi aqui que ele bateu.',
          )
          await expect(page.locator('.jt-map')).toHaveAccessibleName(/linha 1 coluna 1/, {
            timeout: 3500,
          })
          await expect(page.locator('.jt-strip button:not(.jt-empty)')).toHaveCount(3)
          await down()
          await expect(page.locator('.jt-strip button:not(.jt-empty)')).toHaveCount(3)
          await photo('Conserto-' + width)
          await down()
          await right()
          await tap('Andar')
          await expect(page.getByRole('status')).toContainText('Cheguei')
          await take(3)
        } else {
          await take(1)
          await tap('Jogar o tênis longe')
          await expect(page.getByRole('status')).toContainText('voou longe')
          await take(2)
          await tap('Contar pra alguém')
          await expect(page.getByRole('status')).toContainText('E agora?')
          await expect(page.locator('.szt-pill').first()).toContainText('Rodada 2 de 2')
          await expect(button('Pensar no próximo treino')).toBeEnabled()
          await take(3)
          const pose = await page.locator('.szt-host').getAttribute('data-pose')
          await tap('Pensar no próximo treino')
          await expect(page.getByRole('status')).toContainText('Boa escolha!')
          await expect(page.getByRole('status')).toContainText('foi ficando menor')
          expect(await page.locator('.szt-host').getAttribute('data-pose')).toBe(pose)
          await expect(button('Pensar no próximo treino')).toHaveCSS('border-top-style', 'solid')
          await take(4)
          await expect(button('Jogar de novo')).toBeVisible({ timeout: 5500 })
          await shot('Fim' + suffix)
          await expect(page.locator('.jt-rain')).toHaveCSS('opacity', '1', { timeout: 600 })
          await tap('Jogar de novo')
          await expect(page.getByRole('status')).toContainText('Que raiva!')
          continue
        }
        expect(await host?.evaluate((n) => n.isConnected)).toBe(true)
        expect(await bg?.evaluate((n) => n.isConnected)).toBe(true)
      } catch (e) {
        errors.push(type + ' ' + mobile + ': ' + String(e))
        await photo('falha-' + type + mobile)
      }
    }
  }
  for (const [width, height] of [
    [320, 640],
    [390, 640],
    [560, 700],
    [1024, 768],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    for (const type of Object.keys(rules)) {
      await openGame(type)
      if (type === 'caminho') for (let i = 0; i < 3; i++) await tap('Andar para a direita')
      await shot('quadro-' + width + '-' + type)
    }
  }
  await page.setViewportSize({ width: 390, height: 740 })
  await openGame('historia')
  const nina = await page.locator('.szt-host svg').boundingBox()
  expect(nina?.height).toBeGreaterThan(700)
  await expect(page.locator('.szm-story')).toHaveCSS('text-align', 'left')
  await openGame('caixas')
  await tap('Item mochila grande')
  await tap('Caixa A')
  await expect(button('Item mochila grande')).toHaveCount(0)
  await button('Item mala pequena').dragTo(page.locator('.szt-icon').first())
  await expect(button('Item mala pequena')).toBeVisible()
  // Usa o motor real. Intercepta somente a saída para a voz do sistema operacional.
  for (const [width, height] of [
    [1013, 720],
    [390, 740],
    [320, 640],
    [1440, 900],
  ] as const) {
    const label = String(width)
    await page.setViewportSize({ width, height })
    try {
      const spoken = () => page.evaluate(() => document.documentElement.dataset.spoken)
      if (width === 390 || width === 1440) {
        const books =
          'A turma levou 3 caixas com 4 livros em cada uma e depois ganhou mais 2 livros da professora. Quantos livros a turma tem agora?'
        for (const type of width === 390 ? ['digitar', 'reta', 'vf'] : ['tocar', 'montar']) {
          const text =
            type === 'montar'
              ? 'Você foi à feira comprar o lanche da tarde. O suco custa R$ 3 e o pão, R$ 5. Põe o total na bandeja para pagar os dois juntos.'
              : books
          await openGame(
            type,
            'g.perguntar(' +
              JSON.stringify(text) +
              ');g.certa(' +
              (type === 'montar' ? 8 : 14) +
              ')',
          )
          await compareTip(type + label)
        }
      }
      const bike = 'A bicicleta custa R$ 1.500 e o capacete, R$ 250. Quanto dá tudo?'
      await openGame('digitar', 'g.perguntar(' + JSON.stringify(bike) + ');g.certa(1750)')
      const status = page.getByRole('status')
      expect(await status.textContent()).toBe(bike.replaceAll('R$ ', 'R$\u00a0'))
      expect(await spoken()).toBe(bike)
      await tap('Ouvir a pergunta de novo')
      expect(await spoken()).toBe(bike)
      const onSameLine = await status.evaluate((el) => {
        const text = el.firstChild!
        return Array.from((text.textContent ?? '').matchAll(/R\$\u00a0[\d.]+/g), (m) => {
          const range = document.createRange()
          range.setStart(text, m.index!)
          range.setEnd(text, m.index! + m[0].length)
          return range.getClientRects().length
        })
      })
      expect(onSameLine).toEqual([1, 1])
      await shot('Bicicleta-' + label)
      await page.keyboard.type('1740')
      await tap('Conferir')
      expect(await status.textContent()).toContain('R$\u00a01.500')
      expect(await spoken()).toContain(bike)
      await shot('BicicletaErro-' + label)
      for (const cash of [true, false]) {
        const values = cash ? ['0,50', '0,25'] : ['0,5', '0,25']
        const text = cash ? 'Junte R$ 0,75 na bandeja.' : 'Junte as peças até formar 0,75.'
        await openGame(
          'montar',
          'g.perguntar(' +
            JSON.stringify(text) +
            ');g.certa(0.75);g.pecasParaMontar("0.5,0.25,1,2")',
          false,
          !cash,
        )
        for (const value of values) {
          const coin = button('Pôr uma peça de ' + value)
          await expect(coin.locator('.jt-denomination')).toHaveText('+' + value)
          await coin.click()
        }
        expect(await page.locator('.jt-coin text').allTextContents()).toEqual(values)
        await shot((cash ? 'Centavos-' : 'Decimais-') + label)
        await tap('Conferir')
        await expect(page.locator('.jt-right')).toHaveCount(1)
        if (cash) {
          expect(await status.textContent()).toContain('R$\u00a00,75')
          expect(await spoken()).toContain('R$ 0,75')
          expect(await page.locator('.jt-price b').textContent()).toBe('R$\u00a00,75')
        }
      }
      const groups =
        'A turma juntou seis sacolas com sete figurinhas em cada uma. Se ninguém tirou nenhuma figurinha, quantas figurinhas a turma tem ao todo?'
      for (const type of ['vf', 'digitar', 'reta']) {
        const long =
          type === 'reta'
            ? 'A turma juntou seis sacolas com a mesma quantidade de figurinhas em cada uma. São 42 ao todo. Quantas figurinhas há em cada sacola?'
            : groups
        await openGame(type, rules[type] + ';g.perguntar(' + JSON.stringify(long) + ')')
        if (type === 'vf') await tap('Falso')
        if (type === 'digitar') {
          await page.keyboard.type('32')
          await tap('Conferir')
        }
        if (type === 'reta') await tap('10')
        await shot('Longa-' + type + label)
        const msg = page.getByRole('status')
        await expect(msg).toContainText(long)
        if (type === 'vf') {
          expect(await msg.textContent()).toContain('A resposta é 42? Quase. Tente outra vez.')
          expect(await spoken()).toBe(await msg.textContent())
        }
        const overlaps = await msg.evaluate((el) => {
          const a = el.getBoundingClientRect()
          const collisions = Array.from(
            document.querySelectorAll('.szt-host,.szt-ans,.jt-screen,.szt-stage:not([hidden])'),
          )
            .filter((item) => {
              const b = item.getBoundingClientRect()
              return (
                b.width &&
                b.height &&
                b.left < a.right &&
                b.top < a.bottom &&
                a.left < b.right &&
                a.top < b.bottom
              )
            })
            .map((item) => item.className)
          const range = document.createRange()
          range.selectNodeContents(el.firstChild!)
          if (
            range.getBoundingClientRect().bottom > a.bottom ||
            el.scrollWidth > el.clientWidth + 1
          )
            collisions.push('texto fora do balão')
          return collisions
        })
        expect(overlaps, type + label).toEqual([])
      }
      await openGame('reta', 'g.certa(-1.1)')
      const robot = page.locator('.szt-host')
      const pos = () =>
        robot.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.bottom }
        })
      await photo('Inicio-' + label)
      const before = await pos()
      const wrong = button('−0,9'),
        target = await wrong.boundingBox()
      await wrong.click()
      const seek = async (t: number) =>
        robot.evaluate((el, time) => {
          const a = el
            .getAnimations()
            .find((m) => m instanceof CSSAnimation && m.animationName === 'jt-undo')
          if (!a) throw Error('Sem caminhada de volta')
          a.pause()
          a.currentTime = time
        }, t)
      if (width < 700) {
        // Entre as duas fileiras o personagem precisa passar à frente da estrada.
        await seek(396)
        await photo('Curva-' + label)
        const front = await robot.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const above = (n: Element) => Number(getComputedStyle(n).zIndex)
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            above(el.closest('.szt-q')!) > above(document.querySelector('.jt-play')!)
          )
        })
        expect(front, 'curva sem cortes').toBe(true)
      }
      await seek(925)
      const middle = await pos()
      await photo('Ida-' + label)
      await seek(1850)
      const end = await pos()
      await photo('Volta-' + label)
      expect(Math.hypot(middle.x - before.x, middle.y - before.y)).toBeGreaterThan(55)
      expect(Math.abs(middle.x - (target!.x + target!.width / 2))).toBeLessThan(4)
      expect(Math.hypot(end.x - before.x, end.y - before.y)).toBeLessThan(2)
      await tap('−1,1')
      await expect(page.getByRole('status')).toContainText('−1,1')
      await page.waitForTimeout(1200)
      await photo('Pulos-' + label)
      await openGame('vf', 'g.certa(0.7)', false, false, true)
      await tap('Falso')
      expect(await spoken()).toContain('A resposta é 0,7?')
      await shot('Voz-' + label)
      await tap('Verdadeiro')
      await expect(button('Jogar de novo')).toBeVisible()
      expect(await page.locator('.jt-award p').textContent()).toBe('1 depois de tentar de novo.')
      await shot('FimTentativa-' + label)
      await tap('Jogar de novo')
      await tap('Verdadeiro')
      await expect(button('Jogar de novo')).toBeVisible()
      expect(await page.locator('.jt-award p').textContent()).toBe('1 de primeira.')
      await shot('FimDireto-' + label)
      await openGame(
        'montar',
        'g.perguntar("Junte R$ 3,50 na bandeja.");g.certa(3.5);g.pecasParaMontar("0.5,1,2,5")',
      )
      expect(await spoken()).toContain('R$ 3,50')
      await expect(page.locator('.jt-price b')).toHaveText('R$ 3,50')
      for (const coin of ['0,50', '1', '2']) await tap('Pôr uma peça de ' + coin)
      await expect(page.locator('.jt-coin').first()).toHaveText('0,50')
      await shot('Preco-' + label)
      await tap('Conferir')
      expect(await spoken()).toContain('R$ 3,50')
      await openGame('sequencia', 'g.padrao("1,2,3,4")', true)
      await shot('Vagoes-' + label)
      await openGame(
        'tocar',
        'g.sortear("a",7,7);g.sortear("b",10,10);g.perguntar(g.juntar("R$ 1.500, R$ 1.250,00 e 1.000. Qual é o maior número, ",g.conta("a","/","b")," ou ",-1.9,"?"));g.certa(0.7)',
      )
      const expected = 'R$ 1.500, R$ 1.250,00 e 1.000. Qual é o maior número, 0,7 ou −1,9?'
      expect(await spoken()).toBe(expected)
      await expect(page.getByRole('status')).toHaveText(expected)
      await expect(button('0,7')).toBeVisible()
      await shot('Milhar-' + label)
      await openGame(
        'tocar',
        'g.perguntar("Qual foi o maior valor?");g.mostrar("grafico","A:3,B:5,C:2",0);g.certa(5)',
      )
      const sizes = await page
        .locator('.szp-bars+div span')
        .evaluateAll((nodes) => nodes.map((n) => parseFloat(getComputedStyle(n).fontSize)))
      expect(sizes).toHaveLength(3)
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(15)
      const labelsInside = await page.locator('.szp-bars+div span').evaluateAll((nodes) =>
        nodes.every((el) => {
          const panel = el.closest('.szt-stage')!.getBoundingClientRect()
          const r = el.getBoundingClientRect()
          return r.bottom < panel.bottom - 3 && r.left >= panel.left && r.right <= panel.right
        }),
      )
      expect(labelsInside, 'legendas inteiras no painel').toBe(true)
      await shot('Grafico-' + label)
      for (const spec of ['"balanca",12,"?"', '"plano",5,8', '"dinheiro",37,0']) {
        await openGame('tocar', 'g.certa(12);g.mostrar(' + spec + ')')
        if (spec.includes('plano')) {
          const inside = await page.locator('.szp-plane').evaluate((plane) => {
            const panel = plane.parentElement!.getBoundingClientRect()
            return (
              Array.from(plane.querySelectorAll('b')).every((t) => {
                const box = t.getBoundingClientRect()
                return (
                  box.left > panel.left &&
                  box.bottom < panel.bottom &&
                  box.top > panel.top &&
                  box.right < panel.right
                )
              }) && getComputedStyle(plane).outlineStyle === 'none'
            )
          })
          expect(inside, 'eixos do plano').toBe(true)
        }
        await shot('Painel-' + spec.split('"')[1] + label)
      }
    } catch (e) {
      errors.push('regressão ' + label + String(e))
      await photo('Falha-' + label)
    }
  }
  if (Object.keys(measurements).length !== 90) errors.push('Faltou medir um dos 90 estados')
  if (Object.keys(inkChecks).length !== 5) errors.push('Comparação do bico incompleta')
  await session.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await page.setViewportSize({ width: 1013, height: 720 })
  const allScenes = Object.keys(illustrations.LUGAR)
  expect(allScenes).toHaveLength(30)
  for (const type of Object.keys(rules)) {
    const saved = scenes[type]
    for (const scene of allScenes) {
      scenes[type] = scene
      if (scene === 'dinos' && type === 'tocar') {
        await openGame(
          type,
          'g.perguntar("São 2 ninhos com 3 ovos em cada um. Quantos ovos tem?");g.certa(6);g.mostrar("grupos",2,3)',
          false,
          false,
          false,
          'dino',
        )
        await photo('JtOvos')
      } else await openGame(type)
      await photo('cenario-' + scene + '-' + type)
    }
    if (saved) scenes[type] = saved
    else delete scenes[type]
  }

  const matrix: Record<string, [number, number, number, number, unknown[]]> = {}
  for (const [width, height] of [
    [390, 700],
    [1013, 720],
    [1440, 860],
  ]) {
    await page.setViewportSize({ width, height })
    for (const type of ['digitar', 'reta', 'sequencia', 'montar', 'vf', 'tocar']) {
      for (const [name, args] of Object.entries(pieces)) {
        const extra =
          type === 'sequencia' ? rules.sequencia : type === 'montar' ? rules.montar : 'g.certa(12)'
        await openGame(
          type,
          extra +
            ';g.perguntar("Observe as peças.");g.mostrar(' +
            [name, ...args].map((x) => JSON.stringify(x)).join(',') +
            ')',
        )
        const key = ['Desenho', type, name, width].join('-')
        await photo(key)
        matrix[key] = await page
          .locator('.szt-stage')
          .evaluate((el): [number, number, number, number, unknown[]] => {
            const r = el.getBoundingClientRect(),
              bad: unknown[] = []
            for (const child of el.querySelectorAll('*')) {
              const b = child.getBoundingClientRect()
              if (
                child.matches(
                  '.szp-num,.szp-card b,.szp-clock b,.szp-plane b,.szp-pan b,.szp-coin,.szp-note,.szp-number,.szp-bars+div span',
                )
              ) {
                const zoom = Number.parseFloat(getComputedStyle(el.firstElementChild!).zoom) || 1
                const printed = zoom * Number.parseFloat(getComputedStyle(child).fontSize)
                if (printed < 14.99) bad.push(['número pequeno', printed])
              }
              if (
                b.width <= 1 ||
                b.height <= 1 ||
                (child.closest('svg') !== null && child.nodeName !== 'svg')
              )
                continue
              if (
                b.left < r.left - 1 ||
                b.right > r.right + 1 ||
                b.top < r.top - 1 ||
                b.bottom > r.bottom + 1
              )
                bad.push([
                  child.nodeName,
                  child.getAttribute('class'),
                  Math.round(b.width),
                  Math.round(b.height),
                ])
            }
            return [
              el.clientWidth,
              el.clientHeight,
              el.scrollWidth,
              el.scrollHeight,
              bad.slice(0, 3),
            ]
          })
      }
    }
  }
  await writeFile(dir + '/matriz.json', JSON.stringify(matrix))
  const metrics = {
    inkChecks,
    measurements,
    bytes: Buffer.byteLength(trainingGameRuntime),
    gzip: gzipSync(trainingGameRuntime).length,
    ms4x: measured,
    touch,
    errors,
  }
  console.log(metrics)
  await writeFile(dir + '/medidas.json', JSON.stringify(metrics, null, 2))
  await page.setViewportSize({ width: 1013, height: 720 })
  for (const [index, example] of trainingGameExamples.entries()) {
    await page.goto('about:blank')
    await page.setContent(
      '<!doctype html><style>@font-face{font-family:"Baloo 2";font-weight:400 800;src:url(data:font/woff2;base64,' +
        FONTE.base64 +
        ')}</style><body></body>',
    )
    await page.addScriptTag({
      content:
        'Math.random=()=>.41;window.SZGameUIFont={family:' +
        JSON.stringify(GAME_UI_FONTS.baloo2.family) +
        '};' +
        trainingGameRuntime,
    })
    await page.addScriptTag({
      content: generateProjectFiles({ ir: example.ir, projectName: example.name })['script.js'],
    })
    await expect(page.locator('.szt')).toBeVisible()
    await page.evaluate(async () => {
      await document.fonts.ready
    })

    for (const [width, height] of [
      [390, 700],
      [1440, 860],
      [1013, 720],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      await photo('exemplo-' + index + '-' + width)
    }
    await photo('exemplo-' + index)
  }

  for (const [width, height] of [
    [390, 700],
    [1013, 720],
    [1440, 860],
  ]) {
    await page.setViewportSize({ width, height })
    await openGame('tocar', 'g.lembrarLista("Sol,Lua,Mar");g.esconderDepois(1)')
    await expect(button('Sol')).toBeVisible()
    await button('Sol').press('Enter')
    await photo('Pratica-lista-' + width)
    await openGame('tocar', 'g.espalhar("Lua");g.parecido("Sol");g.quantosAchar(4)')
    for (let n = 0; n < 2; n++) await button('Lua').first().click()
    await expect(page.getByText('2 de 4', { exact: true })).toBeVisible()
    await photo('Pratica-busca-' + width)
    await openGame('tocar', 'g.valeTocar("Barco");g.deixarPassar("Pedra")')
    await expect(button('Agora!')).toBeEnabled()
    await openGame('tocar', 'g.alvoDoSalto(7);g.forcaDoSalto(4)')
    await tap('Tentar')
    await page.getByRole('slider').press('ArrowRight')
    await tap('Tentar')
    await expect(page.locator('.jt-run i')).toHaveCount(2)
    await photo('Pratica-marcas-' + width)
    await openGame('tocar', 'g.segredoDaDupla("Bola");g.opcoesDaDupla("Copo,Chave,Sol")')
    await tap('Já dei a pista')
    await expect(page.getByText('Bola', { exact: true })).toHaveCount(0)
    await photo('Pratica-vez-' + width)
    await tap('Já tá comigo')
    await expect(button('Bola')).toBeEnabled()
    await photo('Pratica-dupla-' + width)
  }
  // Do celular pequeno ao computador, a palavra diminui ou o cartão muda de linha. Ela nunca parte.
  const broken: string[] = []
  const words = {
    trem: ['sequencia', 'g.padrao("borboleta, dinossauro, borboleta")'],
    resposta: ['tocar', 'g.certa("helicóptero")'],
    buscaCurta: ['tocar', 'g.espalhar("borboleta");g.parecido("dinossauro");g.quantosAchar(4)'],
    buscaCheia: ['tocar', 'g.espalhar("borboleta");g.parecido("dinossauro");g.quantosAchar(8)'],
  } as const
  for (const [width, height] of [
    [320, 560],
    [390, 740],
    [768, 900],
    [1013, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    for (const [name, [type, rule]] of Object.entries(words)) {
      await openGame(type, rule)
      const split = await page.evaluate(() => {
        const found: string[] = []
        for (const box of document.querySelectorAll(
          '.szm-train .jt-tag,.szt-answers .jt-tag,.szt-answers .jt-word,.jt-cards>*',
        )) {
          const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
          while (walk.nextNode()) {
            const text = walk.currentNode as Text
            for (const word of text.data.matchAll(/\S+/g)) {
              const range = document.createRange()
              range.setStart(text, word.index)
              range.setEnd(text, word.index + word[0].length)
              const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
              if (lines.size > 1) found.push(word[0])
            }
          }
        }
        return found
      })
      if (split.length) broken.push(`${name} ${width}: ${split.join(', ')}`)
      await photo(`Palavra-${name}-${width}`)
    }
  }
  expect(broken).toEqual([])
  const cuts = Object.entries(matrix).filter(
    ([, [w, h, sw, sh, bad]]) => !w || !h || sw > w + 1 || sh > h + 1 || bad.length,
  )
  expect(metrics.gzip).toBeLessThanOrEqual(42_432 + 90_000)
  expect(Object.keys(matrix)).toHaveLength(288)
  expect(cuts).toEqual([])
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
