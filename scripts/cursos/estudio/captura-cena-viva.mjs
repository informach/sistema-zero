/**
 * Lê o Estúdio da Cena Viva aberto no navegador e guarda cada peça da tela como desenho: a base, as
 * gavetas, os blocos, os menus e o palco. Quem vira SVG do acervo é o `arte_cena_viva.py`.
 *
 *   cd packages/studio && bun run dev -- --port 5193 --host 127.0.0.1 --strictPort
 *   node scripts/cursos/estudio/captura-cena-viva.mjs .cache/estudio-aulas/cena-viva.json
 *
 * Nada aqui é imitação: posições, cores, contornos e ícones são os que o editor desenhou. Mudou o
 * editor, rode de novo.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { desenhar } from './desenho-da-tela.mjs'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const base = process.env.PLAYGROUND ?? 'http://127.0.0.1:5193'
// Com nomes de curso no fim, refaz só esses e mantém os outros como estavam.
const [saida, ...so] = process.argv.slice(2)

const AULAS = [
  {
    slug: 'oi-gato',
    gavetas: ['Quando', 'Mover'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_andar', 0, 'setas'],
    ],
  },
  {
    slug: 'toca-que-eu-pulo',
    gavetas: ['Quando', 'Mover', 'Jeito', 'Som'],
    menus: [
      ['sz_cv_som', 0, 'sons'],
      ['sz_cv_cara', 0, 'carinhas'],
    ],
  },
  {
    slug: 'o-caminho-da-estrela',
    gavetas: ['Mover', 'Quando', 'Som', 'Jeito'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_andar', 0, 'setas'],
    ],
  },
  {
    slug: 'de-novo-de-novo',
    gavetas: ['Mover', 'Som', 'Repetir e decidir'],
    menus: [['sz_cv_repetir', 0, 'vezes']],
    // O Repetir muda de número e cresce com o que está dentro: [nome, vezes, blocos de dentro, bloco de fora].
    variacoes: [
      ['vazio', '2', [], null],
      ['dois', '2', ['sz_cv_pular'], null],
      ['tres', '3', ['sz_cv_pular'], 'sz_cv_nota'],
      ['sempre', 'sempre', ['sz_cv_pular'], null],
      ['cheio', '3', ['sz_cv_pular', 'sz_cv_nota'], null],
    ],
  },
  {
    slug: 'acende-e-apaga',
    gavetas: ['Quando', 'Mover', 'Jeito'],
    menus: [
      ['sz_cv_luz', 0, 'luz'],
      ['sz_cv_cara', 0, 'caras'],
    ],
  },
  {
    slug: 'pega-tres-estrelas',
    gavetas: ['Quando', 'Mover', 'Som', 'Repetir e decidir', 'Cena'],
    menus: [['sz_frame_cv_juntar', 1, 'juntar']],
  },
  {
    slug: 'meu-jogo-na-mesa-3d',
    gavetas: ['Quando', 'Mover', 'Jeito', 'Som', 'Cena'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_som', 0, 'sons'],
    ],
  },
]
const MESA = '.blocklyWorkspace .blocklyBlockCanvas'
const FORA_DA_BASE = [
  '.blocklyBlockCanvas',
  '.blocklyBubbleCanvas',
  '.blocklyFlyout',
  '.blocklyScrollbarHorizontal',
  '.blocklyScrollbarVertical',
  '.blocklyMainWorkspaceScrollbar',
  '.blocklyWidgetDiv',
  '.blocklyDropDownDiv',
  '.blocklyTooltipDiv',
  'iframe',
]

const navegador = await chromium.launch()
async function capturar({ slug, gavetas, menus, variacoes = [] }) {
  const p = await navegador.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  const abrir = async () => {
    await p.goto(`${base}/aula?faixa=faisca&aula=${slug}/aula-1`, { timeout: 60000 })
    await p.getByRole('treeitem').first().waitFor({ timeout: 60000 })
    await p.waitForTimeout(1800)
  }
  const ler = (o) => p.evaluate(desenhar, o)
  const quadroDoJogo = () =>
    p.frames().find((f) => f !== p.mainFrame() && f.url() !== 'about:blank') ?? p.frames().at(-1)
  /** Com o jogo parado, nenhum bloco fica aceso. */
  const parar = async () => {
    await quadroDoJogo().locator('button').nth(1).click()
    await p.waitForTimeout(500)
  }
  const pecas = {}
  await abrir()
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
  pecas['selo-rodando'] = await ler({ seletor: '.sz-pro-pill' })
  await parar()
  pecas['selo-parado'] = await ler({ seletor: '.sz-pro-pill' })
  pecas.base = await ler({
    seletor: 'body',
    fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
  })
  pecas.fantasma = await ler({ seletor: '.sz-cv-fantasma', fora: ['.sz-cv-fantasma__mao'] })
  if (slug === 'acende-e-apaga') {
    await p.getByRole('button', { name: 'gato', exact: true }).tap()
    await p.waitForTimeout(450)
    pecas['base-gato'] = await ler({
      seletor: 'body',
      fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
    })
    await p.getByRole('treeitem', { name: 'Quando', exact: true }).tap()
    await p.waitForTimeout(450)
    const indice = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((el) => el.getBoundingClientRect().width > 0))
    pecas['gaveta-gato'] = await ler({ seletor: '.blocklyFlyout', indice })
    await p.touchscreen.tap(560, 740)
    await p.touchscreen.tap(757, 603)
    await p.waitForTimeout(450)
  }
  if (slug === 'pega-tres-estrelas') {
    const estado = async (nome) => {
      await p.waitForTimeout(450)
      pecas['base-' + nome] = await ler({
        seletor: 'body',
        fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
      })
    }
    await p.getByRole('button', { name: 'estrela', exact: true }).tap()
    await estado('estrela')
    await p.getByRole('treeitem', { name: 'Quando', exact: true }).tap()
    await p.waitForTimeout(450)
    const indice = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((el) => el.getBoundingClientRect().width > 0))
    pecas['gaveta-estrela'] = await ler({ seletor: '.blocklyFlyout', indice })
    await p.touchscreen.tap(560, 740)
    await p.getByRole('button', { name: 'gato', exact: true }).tap()
    await p.touchscreen.tap(1098, 600)
    await estado('praia')
    await p.touchscreen.tap(1165, 600)
    await p.waitForTimeout(450)
  }
  const quadro = quadroDoJogo()
  const moldura = await p.locator('iframe').first().boundingBox()
  pecas.palco = await quadro.evaluate(desenhar, { seletor: 'body' })
  if (pecas.palco) Object.assign(pecas.palco, { dx: moldura.x, dy: moldura.y })
  for (const g of gavetas) {
    await p.getByRole('treeitem', { name: g, exact: true }).tap()
    await p.waitForTimeout(450)
    const botao = await p
      .locator('.blocklyToolboxSelected .sz-cv-gaveta, .sz-cv-gaveta.blocklyToolboxSelected')
      .first()
      .boundingBox()
    pecas[`escolhida-${g}`] = { x: botao.x, y: botao.y, w: botao.width, h: botao.height, d: [] }
    const aberta = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((e) => e.getBoundingClientRect().width > 0))
    pecas[`gaveta-${g}`] = await ler({ seletor: '.blocklyFlyout', indice: aberta })
    await p.touchscreen.tap(560, 740)
    await p.waitForTimeout(250)
  }
  // A segunda leitura abre o mesmo manifesto com o jogo já montado: de lá saem os blocos e os menus.
  const pasta = resolve('docs/aulas-interativas/faisca/criacao-de-jogos', slug)
  const manifesto = JSON.parse(readFileSync(resolve(pasta, 'aula-1.manifesto.json'), 'utf8'))
  manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject = JSON.parse(
    readFileSync(resolve(pasta, `${slug}.szproject.json`), 'utf8'),
  )
  await p.route(`**/${slug}/aula-1.manifesto.json*`, (rota) =>
    rota.fulfill({
      contentType: 'text/javascript',
      body: `export default ${JSON.stringify(manifesto)}`,
    }),
  )
  await abrir()
  await parar()
  const blocos = await p
    .locator(`${MESA} .blocklyDraggable`)
    .evaluateAll((l) =>
      l.map((e, i) => [
        i,
        [...e.classList].find((c) => c.startsWith('sz_')),
        e.closest('.blocklyFlyout') ? 1 : 0,
      ]),
    )
  let vez = 0
  for (const [i, tipo, gaveta] of blocos) {
    if (gaveta) continue
    // Cada bloco sozinho: os encaixados embaixo e dentro são outros blocos.
    pecas[`bloco-${String(vez++).padStart(2, '0')}-${tipo}`] = await p.evaluate(
      ({ fonte, seletor, i }) => {
        const el = document.querySelectorAll(seletor)[i]
        el.setAttribute('data-captura', '')
        const o = new Function(`return (${fonte})`)()({
          seletor: '[data-captura]',
          fora: ['[data-captura] .blocklyDraggable'],
        })
        el.removeAttribute('data-captura')
        return o
      },
      { fonte: desenhar.toString(), seletor: `${MESA} .blocklyDraggable`, i },
    )
  }
  if (slug === 'pega-tres-estrelas') {
    // Na terceira aula, o Juntar entra ao lado dos dois grupos já montados.
    const grupo = manifesto.blocks
      .find((b) => b.key === 'projeto')
      .content.initialProject.blocksState.blocks.blocks.find((b) => b.type === 'sz_frame_cv_juntar')
    Object.assign(grupo, { x: 252, y: 65 })
    grupo.fields.N = '1'
    await abrir()
    await parar()
    const alvo = p.locator(MESA + ' g.sz_frame_cv_juntar').first()
    await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
    pecas['variacao-um-juntar'] = await ler({
      seletor: '[data-captura]',
      fora: ['[data-captura] .blocklyDraggable'],
    })
  }
  if (slug === 'meu-jogo-na-mesa-3d') {
    // O Andar sai da gaveta com uma casa, e na mesa 3D a seta dele é inclinada.
    const projeto = manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject
    const andar = projeto.blocksState.blocks.blocks
      .flatMap((b) => [b, b.next?.block])
      .find((b) => b?.type === 'sz_cv_andar')
    const casas = andar.fields.CASAS
    andar.fields.CASAS = '1'
    await abrir()
    await parar()
    const alvo = p.locator(`${MESA} g.sz_cv_andar`).first()
    await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
    pecas['variacao-um-andar'] = await ler({
      seletor: '[data-captura]',
      fora: ['[data-captura] .blocklyDraggable'],
    })
    andar.fields.CASAS = casas
    await abrir()
    await parar()
  }
  for (const [tipo, campo, nome] of menus) {
    // O bloco de baixo mora dentro do de cima: vale só o campo que é do próprio bloco.
    const bloco = p.locator(`${MESA} g.${tipo}`).first()
    const campos = bloco.locator('.blocklyDropdownField')
    const doBloco = await campos.evaluateAll(
      (l, t) =>
        l.flatMap((e, i) => (e.closest('.blocklyDraggable')?.classList.contains(t) ? [i] : [])),
      tipo,
    )
    await campos.nth(doBloco[campo]).tap()
    await p.waitForTimeout(450)
    pecas[`menu-${nome}`] = await ler({ seletor: '.blocklyDropDownDiv' })
    await p.keyboard.press('Escape')
    await p.waitForTimeout(250)
  }
  const projeto = manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject
  for (const [nome, vezes, dentro, fora] of variacoes) {
    const fila = (tipos) =>
      tipos.reduceRight(
        (next, type) => ({
          block: {
            type,
            ...(type === 'sz_cv_nota' && { fields: { NOTA: 'do' } }),
            ...(next && { next }),
          },
        }),
        undefined,
      )
    const comecar = projeto.blocksState.blocks.blocks[0]
    comecar.next = {
      block: {
        type: 'sz_cv_repetir',
        fields: { VEZES: vezes },
        ...(dentro.length && { inputs: { FAZER: fila(dentro) } }),
        ...(fora && { next: fila([fora]) }),
      },
    }
    await abrir()
    await parar()
    const tipos = ['sz_cv_repetir', ...(nome === 'dois' ? ['sz_cv_pular'] : []), 'sz_cv_nota']
    for (const tipo of tipos) {
      const alvo = p.locator(`${MESA} g.${tipo}`).first()
      if (!(await alvo.count())) continue
      await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
      pecas[`variacao-${nome}-${tipo}`] = await ler({
        seletor: '[data-captura]',
        fora: ['[data-captura] .blocklyDraggable'],
      })
      await alvo.evaluate((el) => el.removeAttribute('data-captura'))
    }
  }
  await p.close()
  return [slug, pecas]
}
const tudo = so.length ? JSON.parse(readFileSync(saida, 'utf8')) : {}
const fila = AULAS.filter((a) => !so.length || so.includes(a.slug))
for (let i = 0; i < fila.length; i += 4)
  for (const [slug, pecas] of await Promise.all(fila.slice(i, i + 4).map(capturar)))
    tudo[slug] = pecas
await navegador.close()
mkdirSync(dirname(resolve(saida)), { recursive: true })
writeFileSync(saida, JSON.stringify(tudo))
for (const [slug, pecas] of Object.entries(tudo))
  console.log(
    slug,
    Object.entries(pecas)
      .map(([n, v]) => `${n}:${v ? v.d.length : 'nada'}`)
      .join(' '),
  )
