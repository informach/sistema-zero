/**
 * Faz, só com toques, o que a Helena manda em “Agora é a sua vez!” e guarda o projeto de cada parte.
 * Quem confere os objetivos é o `conferir-passos-cena-viva.ts`, que chama este arquivo.
 *
 * As partes seguem na mesma mesa, como na aula. O bloco vai sozinho para o lugar; só se arrasta o
 * que a fala manda levar com o dedo: a segunda peça de um Repetir, que o toque põe do lado de fora.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { PASSOS as PASSOS_DO_EXPLORADOR } from './passos-explorador.mjs'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const base = process.env.PLAYGROUND ?? 'http://127.0.0.1:5193'
const [pasta, ...so] = process.argv.slice(2)
const FAIXA = process.env.FAIXA ?? 'faisca'
/** O passo em que cada aula do curso começa (vem de `conferir-passos-cena-viva.ts`). */
const AULAS = JSON.parse(process.env.AULAS)
const MESA = '.blocklyWorkspace .blocklyBlockCanvas'

const gaveta = (nome, bloco) => ['gaveta', nome, bloco]
const bandeira = ['bandeira']
/** Cada parte: a lista de toques, na ordem da fala. */
const PASSOS_DA_FAISCA = {
  'oi-gato': [
    [['fantasma'], gaveta('Mover', /Andar/), bandeira],
    [gaveta('Mover', /Pular/), bandeira],
    [['campo', 'sz_cv_andar', 0, 1, 'duas'], bandeira],
  ],
  'toca-que-eu-pulo': [
    [gaveta('Quando', /tocar/i), gaveta('Mover', /Pular/), bandeira],
    [gaveta('Som', /Som/), bandeira],
    [gaveta('Jeito', /./), bandeira],
  ],
  'o-caminho-da-estrela': [
    [
      ['fantasma'],
      gaveta('Mover', /Andar/),
      bandeira,
      ['campo', 'sz_cv_andar', 0, 1, 'duas'],
      bandeira,
    ],
    [gaveta('Mover', /Andar/), ['campo', 'sz_cv_andar', 1, 0, 'cima'], bandeira],
    [bandeira, gaveta('Quando', /Encostar/i), gaveta('Som', /Som/), bandeira],
    [['bloco', 'sz_cv_som'], gaveta('Jeito', /Carinha/), bandeira],
  ],
  'de-novo-de-novo': [
    [['fantasma'], gaveta('Repetir e decidir', /Repetir/), gaveta('Mover', /Pular/), bandeira],
    [['campo', 'sz_cv_repetir', 0, 0, 'sempre'], bandeira],
    // A segunda aula começa por quem deixou o sapo pulando sem parar.
    [
      ['parar'],
      ['campo', 'sz_cv_repetir', 0, 0, 'três'],
      gaveta('Som', /Tocar/),
      bandeira,
      ['espera', 3000],
    ],
    [['levar', 'sz_cv_nota', 'sz_cv_pular'], bandeira],
  ],
  'acende-e-apaga': [
    [['fantasma'], gaveta('Jeito', /acend/i), ['campo', 'sz_cv_luz', 0, 0, 'apaga'], bandeira],
    [gaveta('Quando', /tocar/i), gaveta('Jeito', /acend/i), bandeira],
    [['personagem', 'gato'], gaveta('Quando', /acender/i), gaveta('Mover', /Pular/), bandeira],
    [['bloco', 'sz_cv_pular'], gaveta('Jeito', /Carinha/), bandeira],
  ],
  'pega-tres-estrelas': [
    [['fantasma'], gaveta('Repetir e decidir', /Repetir/), gaveta('Mover', /Andar/), bandeira],
    [
      gaveta('Mover', /Pular/),
      ['levar', 'sz_cv_pular', 'sz_cv_andar'],
      ['campo', 'sz_cv_repetir', 0, 0, 'três'],
      bandeira,
      ['espera', 2500],
    ],
    [
      ['personagem', 'estrela'],
      gaveta('Quando', /Encost/),
      gaveta('Mover', /Andar/),
      bandeira,
      ['espera', 3000],
    ],
    [['bloco', 'sz_cv_andar', 1], gaveta('Cena', /estrela/i), bandeira, ['espera', 3000]],
    [['bloco', 'sz_cv_estrela'], gaveta('Som', /Som/), bandeira, ['espera', 3000]],
    [
      ['personagem', 'gato'],
      gaveta('Quando', /Juntar/),
      gaveta('Cena', /Fim/),
      bandeira,
      ['campo', 'sz_frame_cv_juntar', 0, 1, 'três'],
      bandeira,
      ['espera', 4000],
    ],
    [['cenario', 'praia'], bandeira],
  ],
  'meu-jogo-na-mesa-3d': [
    [
      ['fantasma'],
      gaveta('Mover', /Andar/),
      bandeira,
      ['campo', 'sz_cv_andar', 0, 1, 'duas'],
      bandeira,
    ],
    [gaveta('Quando', /Encost/), gaveta('Cena', /estrela/i), gaveta('Som', /Som/), bandeira],
    [gaveta('Quando', /tocar/i), gaveta('Mover', /Pular/), bandeira],
    [bandeira],
  ],
}

const PASSOS = FAIXA === 'explorador' ? PASSOS_DO_EXPLORADOR : PASSOS_DA_FAISCA
const navegador = await chromium.launch()
async function percorrer(slug) {
  const p = await navegador.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  p.setDefaultTimeout(6000)
  const jogo = () =>
    p.frames().find((f) => f !== p.mainFrame() && f.url() !== 'about:blank') ?? p.frames().at(-1)
  const espera = (ms = 450) => p.waitForTimeout(ms)
  /** Onde está cada grupo solto na mesa, na medida da própria mesa (rolar a tela não muda). */
  const grupos = () =>
    p.locator(`${MESA} > g.blocklyDraggable`).evaluateAll((l) =>
      Object.fromEntries(
        l
          .filter((g) => !g.closest('.blocklyFlyout'))
          .map((g) => {
            const { e: x, f: y } = g.transform.baseVal.consolidate().matrix
            const tipo = [...g.classList].find((c) => c.startsWith('sz_'))
            const caixa = g.getBoundingClientRect()
            return [g.dataset.id, { tipo, x, y, caixa: caixa.toJSON() }]
          }),
      ),
    )
  const casa = async (coluna, linha) => {
    const { x, y, width, height } = await jogo().locator('canvas').first().boundingBox()
    return { x: x + (width * (coluna + 0.5)) / 6, y: y + (height * (linha + 0.5)) / 4 }
  }
  const fazer = {
    fantasma: () => p.locator('.sz-cv-fantasma').first().tap({ force: true }),
    bandeira: async () => {
      await jogo().locator('button').nth(0).tap()
      await espera(1500)
    },
    espera: (ms) => espera(ms),
    parar: () => jogo().locator('button').nth(1).tap(),
    comeco: () =>
      jogo()
        .getByRole('button', { name: /começo/i })
        .tap(),
    gaveta: async (nome, bloco) => {
      await p.getByRole('treeitem', { name: nome, exact: true }).tap()
      await espera()
      const naGaveta = p.locator('.blocklyFlyout g.blocklyDraggable:visible')
      const nomes = (await naGaveta.allTextContents()).join(' | ')
      const alvo = naGaveta.filter({ hasText: bloco }).first()
      if (!(await alvo.count())) throw Error(`gaveta ${nome} sem ${bloco}: ${nomes}`)
      const antes = await grupos()
      await alvo.tap({ position: { x: 36, y: 32 } })
      await espera(700)
      // O bloco novo encaixa, e quem já estava na mesa não sai do lugar, a não ser para abrir espaço embaixo.
      const depois = await grupos()
      const lista = Object.values(depois)
      for (const [i, { tipo, caixa: a }] of lista.entries())
        for (const { tipo: outro, caixa: b } of lista.slice(i + 1))
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2
          )
            throw Error(`um grupo cobre o outro na mesa: ${tipo} e ${outro}`)
      for (const [id, { tipo, x, y }] of Object.entries(antes)) {
        const g = depois[id]
        if (g && (Math.abs(g.x - x) > 1 || g.y < y - 1))
          throw Error(
            `${tipo} escorregou de ${[x, y].map(Math.round)} para ${[g.x, g.y].map(Math.round)}`,
          )
      }
    },
    bloco: (tipo, qual = 0) =>
      p
        .locator(`${MESA} g.${tipo}`)
        .nth(qual)
        .tap({ position: { x: 36, y: 32 } }),
    campo: async (tipo, qual, campo, opcao) => {
      const blocos = p.locator(`${MESA} g.${tipo}:not(.blocklyFlyout *)`)
      const alvo = blocos.nth(qual).locator(':scope > .blocklyDropdownField').nth(campo)
      // Com muitos programas, o bloco pode estar fora da mesa: a criança arrasta até achar.
      const mesa = await p.locator('svg.blocklySvg').first().boundingBox()
      const { x, y, height } = await alvo.boundingBox()
      const [dx, dy] = [
        x < mesa.x + 100 ? x - mesa.x - 160 : 0,
        y < mesa.y + 8 || y + height > mesa.y + mesa.height ? y - mesa.y - mesa.height / 2 : 0,
      ]
      if (dx || dy) {
        await p.mouse.move(mesa.x + mesa.width / 2, mesa.y + mesa.height / 2)
        await p.mouse.wheel(dx, dy)
        await espera()
      }
      await alvo.tap()
      await espera()
      const itens = p.locator(
        '.blocklyDropDownDiv [role="option"], .blocklyDropDownDiv .blocklyMenuItem',
      )
      const nomes = await itens.evaluateAll((l) =>
        l.map(
          (e) =>
            `${e.textContent} ${e.getAttribute('aria-label') ?? ''} ${e.querySelector('img')?.alt ?? ''}`,
        ),
      )
      const i = nomes.findIndex((n) =>
        opcao instanceof RegExp ? opcao.test(n.trim()) : n.toLowerCase().includes(opcao),
      )
      if (i < 0) throw Error(`menu de ${tipo} sem ${opcao}: ${nomes.join(' | ')}`)
      await itens.nth(i).tap()
    },
    /** Leva um bloco com o dedo e solta embaixo de outro. */
    levar: async (tipo, destino, qual = 0, qualDestino = 0) => {
      const de = await p.locator(`${MESA} g.${tipo} > path.blocklyPath`).nth(qual).boundingBox()
      const ate = await p
        .locator(`${MESA} g.${destino} > path.blocklyPath`)
        .nth(qualDestino)
        .boundingBox()
      const dedo = await p.context().newCDPSession(p)
      const toque = (type, x, y) =>
        dedo.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        })
      const [x, y] = [de.x + 30, de.y + 34]
      const [fx, fy] = [ate.x + 34, ate.y + ate.height + 34]
      await toque('touchStart', x, y)
      // Sai do lugar antes de chegar, como um dedo de verdade: direto demais, ele volta para onde estava.
      const rota = [
        [x, y],
        [x + 120, y + 60],
        [fx + 60, fy + 10],
        [fx, fy],
      ]
      for (let k = 1; k < rota.length; k++)
        for (let i = 1; i <= 10; i++) {
          const [de0, para] = [rota[k - 1], rota[k]]
          await toque(
            'touchMove',
            de0[0] + ((para[0] - de0[0]) * i) / 10,
            de0[1] + ((para[1] - de0[1]) * i) / 10,
          )
          await espera(25)
        }
      await toque('touchEnd')
    },
    /** Um toque numa casa do palco 2D (coluna e linha a partir do zero). */
    tocar: async (coluna, linha) => {
      const { x, y } = await casa(coluna, linha)
      await p.touchscreen.tap(x, y)
      await espera(1500)
    },
    /** Leva um personagem de uma casa para outra, no palco. */
    arrastar: async (deColuna, deLinha, coluna, linha) => {
      const [de, ate] = [await casa(deColuna, deLinha), await casa(coluna, linha)]
      await p.mouse.move(de.x, de.y)
      await p.mouse.down()
      await p.mouse.move((de.x + ate.x) / 2, (de.y + ate.y) / 2, { steps: 6 })
      await p.mouse.move(ate.x, ate.y, { steps: 6 })
      await p.mouse.up()
      await espera(900)
    },
    /** O mesmo gesto entre dois pontos da tela: na mesa 3D, as casas são inclinadas. */
    estrela3d: async () => {
      const { x, y, width, height } = await jogo().locator('canvas').first().boundingBox()
      await fazer.dedo(x + width * 0.573, y + height * 0.63, x + width * 0.5, y + height * 0.775)
    },
    dedo: async (x, y, ateX, ateY) => {
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move((x + ateX) / 2, (y + ateY) / 2, { steps: 6 })
      await p.mouse.move(ateX, ateY, { steps: 6 })
      await p.mouse.up()
      await espera(900)
    },
    personagem: (name) => p.getByRole('button', { name, exact: true }).first().tap(),
    cenario: (name) => p.getByRole('button', { name, exact: true }).tap(),
  }
  const partes = []
  try {
    async function abrir(n) {
      await p.goto(`${base}/aula?faixa=${FAIXA}&aula=${slug}/aula-${n}`, { timeout: 60000 })
      await p.getByRole('treeitem').first().waitFor({ timeout: 20000 })
      await espera(1800)
    }
    await abrir(1)
    for (const [i, toques] of PASSOS[slug].entries()) {
      // Conferir também a entrada independente, sem histórico da aula anterior.
      const aula = AULAS[slug].indexOf(i) + 1
      if (aula > 1) await abrir(aula)
      for (const [acao, ...dados] of toques) {
        try {
          await fazer[acao](...dados)
        } catch (e) {
          throw Error(
            `parte ${i + 2}, ${acao} ${dados.join(' ')}: ${String(e.message).split('\n')[0]}`,
          )
        }
        await espera()
      }
      await p.screenshot({ path: `${pasta}/${slug}-p${i + 2}.png` })
      partes.push(await p.evaluate(() => window.__aula.projeto()))
    }
  } catch (e) {
    await p.screenshot({ path: `${pasta}/${slug}-erro.png` })
    return [slug, { partes, erro: e.message }]
  } finally {
    await p.close()
  }
  return [slug, { partes }]
}
mkdirSync(pasta, { recursive: true })
const fila = Object.keys(PASSOS).filter((s) => !so.length || so.includes(s))
const tudo = {}
for (let i = 0; i < fila.length; i += 4)
  Object.assign(tudo, Object.fromEntries(await Promise.all(fila.slice(i, i + 4).map(percorrer))))
await navegador.close()
writeFileSync(`${pasta}/passos.json`, JSON.stringify(tudo))
