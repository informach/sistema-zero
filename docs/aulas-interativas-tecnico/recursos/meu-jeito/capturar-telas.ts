/**
 * Os prints do Pinta para o Passo a passo de "O Jogo do Meu Jeito" (29/11/2026).
 *
 * Sobe uma página com o bloco de Pinta REAL do member-shell (`telas-pagina.tsx`: o
 * `PintaBlockView`, com o Pinta da aula, a cópia do Kids e o CSS do app) e, para cada aula de Pinta,
 * o bloco `desenho` do PRÓPRIO manifesto da aula (as ferramentas liberadas, a grade, a paleta e a
 * animação), trocando só o desenho inicial pelo desenho de exemplo da aula (`desenhos.ts`). O
 * Chromium abre cada aula, expande o Pinta e recorta a tela, os botões e os painéis.
 *
 *   SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/recursos/meu-jeito/capturar-telas.ts
 *
 * Saem em `telas/` os recortes (o dobro da resolução da tela de 1280 × 800) e `telas/marcas.json`,
 * com a caixa de cada controle marcado em porcentagem do recorte. O gerador desenha as marcas
 * numeradas a partir dessas caixas; o texto das legendas fica em `caderno-conteudo.json`.
 * `--servir` só sobe a página (porta `MEU_JEITO_TELAS_PORT`, padrão 5231), para olhar à mão.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { COPY } from '../../../../packages/pinta/src/core/copy'
import { ANIMACAO_PEDRA } from '../../qa/meu-jeito-arte'
import { naveDeExemplo, pedraDeExemplo } from './desenhos'

const root = resolve(import.meta.dir, '../../../..')
const kids = resolve(root, 'packages/community-kids')
const out = resolve(import.meta.dir, 'telas')
const pasta = resolve(root, 'docs/aulas-interativas/construtor/o-jogo-do-meu-jeito')

/** O bloco `desenho` do manifesto da aula, com o desenho de exemplo no lugar do inicial. */
function blocoDaAula(aula: string): unknown {
  const m = JSON.parse(
    readFileSync(resolve(pasta, `meu-jeito-aula-${aula}.manifesto.json`), 'utf8'),
  )
  const bloco = m.blocks.find((b: { key: string }) => b.key === 'desenho')?.content
  if (!bloco) throw new Error(`A aula ${aula} não tem bloco de Pinta`)
  const exemplo = {
    '02': () => naveDeExemplo(2),
    '03': () => naveDeExemplo(3),
    '04': () => pedraDeExemplo(4),
    '05': () => pedraDeExemplo(5),
  }[aula]
  if (!exemplo) throw new Error(`Aula sem desenho de exemplo: ${aula}`)
  // Sem a cadeia: a página não tem aula anterior, e o desenho de exemplo já é o que ela traria.
  const { chain: _cadeia, ...resto } = bloco
  return { ...resto, initialAsset: exemplo() }
}

// ── A página: o CSS do Kids e o bundle do bloco de Pinta ─────────────────────────────────────
// Os imports da página são os do app Kids (o member-shell, o React), resolvidos a partir dele.
const doKids = {
  name: 'imports-do-kids',
  setup(build: Bun.PluginBuilder) {
    build.onResolve({ filter: /^(@sistemazero\/|react)/ }, (args) =>
      args.importer.startsWith(import.meta.dir)
        ? { path: Bun.resolveSync(args.path, kids) }
        : undefined,
    )
  },
}
const tailwindPath = Bun.resolveSync('@tailwindcss/postcss', kids)
const tailwind = (await import(tailwindPath)).default as () => unknown
const postcss = createRequire(tailwindPath)('postcss')
const cssPath = resolve(kids, 'src/app/globals.css')
const estilos = await postcss([tailwind()]).process(readFileSync(cssPath, 'utf8'), {
  from: cssPath,
})
const bundle = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'telas-pagina.tsx')],
  target: 'browser',
  plugins: [doKids],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
})
if (!bundle.success) throw new Error(bundle.logs.join('\n'))
const js = bundle.outputs.find((o) => o.path.endsWith('.js'))
const css = bundle.outputs.find((o) => o.path.endsWith('.css'))
if (!js) throw new Error('Bundle da página ausente')

const servidor = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.env.MEU_JEITO_TELAS_PORT ?? 5231),
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/pagina.js') return new Response(js)
    if (url.pathname === '/app.css')
      return new Response(estilos.css, { headers: { 'Content-Type': 'text/css' } })
    if (url.pathname === '/pagina.css')
      return new Response(css ?? '', { headers: { 'Content-Type': 'text/css' } })
    if (url.pathname === '/bloco.json')
      return Response.json(blocoDaAula(url.searchParams.get('aula') ?? '02'))
    if (url.pathname.startsWith('/api/')) return Response.json({})
    if (url.pathname !== '/') return new Response('Not found', { status: 404 })
    return new Response(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/pagina.css"></head><body><div id="root"></div><script type="module" src="/pagina.js"></script></body></html>',
      { headers: { 'Content-Type': 'text/html' } },
    )
  },
})
const base = `http://127.0.0.1:${servidor.port}`
if (process.argv.includes('--servir')) {
  console.log(`Página dos prints em ${base}/?aula=02`)
} else {
  await capturar()
  servidor.stop(true)
}

type Caixa = { x: number; y: number; width: number; height: number }
type Alvo = Caixa | Locator
type Locator = import('@playwright/test').Locator
type Page = import('@playwright/test').Page

async function capturar() {
  mkdirSync(out, { recursive: true })
  const { chromium } = createRequire(resolve(root, 'packages/studio/package.json'))(
    '@playwright/test',
  ) as typeof import('@playwright/test')
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.SZ_CHECK_CHROMIUM ?? chromium.executablePath(),
  })
  /** Cada recorte: a área (px da tela) e as caixas dos controles marcados nele. */
  const marcas: Record<
    string,
    { largura: number; altura: number; caixas: Record<string, unknown> }
  > = {}
  async function caixaDe(alvo: Alvo): Promise<Caixa> {
    const b = 'boundingBox' in alvo ? await alvo.boundingBox() : alvo
    if (!b) throw new Error('Controle sem caixa')
    return b
  }
  async function recorte(
    page: Page,
    arquivo: string,
    area: Caixa,
    alvos: Record<string, Alvo> = {},
  ) {
    const tipo = arquivo.endsWith('.jpg') ? 'jpeg' : 'png'
    await page.screenshot({
      path: resolve(out, arquivo),
      clip: area,
      type: tipo,
      ...(tipo === 'jpeg' ? { quality: 90 } : {}),
    })
    const caixas: Record<string, unknown> = {}
    const pct = (v: number, total: number) => Math.round((v / total) * 1000) / 10
    for (const [nome, alvo] of Object.entries(alvos)) {
      const b = await caixaDe(alvo)
      caixas[nome] = {
        x: pct(b.x - area.x + b.width / 2, area.width),
        y: pct(b.y - area.y + b.height / 2, area.height),
        w: pct(b.width, area.width),
        h: pct(b.height, area.height),
      }
    }
    marcas[arquivo] = { largura: area.width, altura: area.height, caixas }
  }
  /** A área de um controle, com folga. */
  const emVolta = async (alvo: Alvo, folga = 3): Promise<Caixa> => {
    const b = await caixaDe(alvo)
    return {
      x: b.x - folga,
      y: b.y - folga,
      width: b.width + 2 * folga,
      height: b.height + 2 * folga,
    }
  }
  const uniao = async (...alvos: Alvo[]): Promise<Caixa> => {
    const cs = await Promise.all(alvos.map(caixaDe))
    const x = Math.min(...cs.map((c) => c.x))
    const y = Math.min(...cs.map((c) => c.y))
    return {
      x,
      y,
      width: Math.max(...cs.map((c) => c.x + c.width)) - x,
      height: Math.max(...cs.map((c) => c.y + c.height)) - y,
    }
  }

  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  })
  const erros: string[] = []
  page.on('pageerror', (e) => erros.push(e.message))
  const botao = (nome: string | RegExp) =>
    page.getByRole('button', { name: nome, exact: typeof nome === 'string' }).first()
  /** Os botões da caixa e dos painéis, recortados um a um (o card da ferramenta). */
  const botoes = async (lista: [arquivo: string, alvo: Alvo][]) => {
    for (const [arquivo, alvo] of lista) await recorte(page, arquivo, await emVolta(alvo, 2))
  }
  async function abrir(aula: string, expandir = true) {
    await page.goto(`${base}/?aula=${aula}`)
    await botao('Expandir').waitFor({ timeout: 60_000 })
    await page.waitForTimeout(800)
    const entendi = botao('Entendi!')
    if (await entendi.count()) await entendi.click()
    if (!expandir) return
    await botao('Expandir').click()
    await page.getByRole('img', { name: 'Área de desenho' }).waitFor()
    await page.waitForTimeout(1200)
  }
  const palco = () => page.getByRole('img', { name: 'Área de desenho' }).first()
  /** Um ponto do quadro, em unidades do desenho (o quadro de `lado`). */
  const noQuadro = async (lado: number, x: number, y: number): Promise<[number, number]> => {
    const q = await caixaDe(palco())
    return [q.x + (x / lado) * q.width, q.y + (y / lado) * q.height]
  }
  /** A cena do cabeçalho: o quadro com o desenho, no meio da área de desenho. */
  const cena = async (arquivo: string) => {
    const q = await caixaDe(palco())
    const [w, h] = [Math.max(q.width + 150, 420), Math.max(q.height + 20, 270)]
    await recorte(page, arquivo, {
      x: q.x + q.width / 2 - w / 2,
      y: q.y + q.height / 2 - h / 2,
      width: w,
      height: h,
    })
  }
  /** A faixa Spritesheet de uma animação: do nome até o último botão, na altura dos quadros. */
  const faixaDa = async (animacao: string) => botao(`${animacao}: quadro 1`)
  const areaDaFaixa = async (animacao: string): Promise<Caixa> => {
    const q1 = await caixaDe(await faixaDa(animacao))
    const fim = await caixaDe(botao(`Apagar animação: ${animacao}`))
    return { x: 26, y: q1.y - 14, width: fim.x + fim.width + 14 - 26, height: q1.height + 28 }
  }
  /** O nome de um painel (Prévia, Camadas): só a palavra, sem a faixa inteira do painel. */
  const rotulo = async (alvo: Alvo): Promise<Caixa> => {
    const b = await caixaDe(alvo)
    const largura = await page.evaluate(
      ([x, y]) => {
        const el = document.elementFromPoint(x as number, y as number)
        const r = document.createRange()
        if (el?.firstChild) r.selectNodeContents(el)
        return r.getBoundingClientRect().width
      },
      [b.x + 4, b.y + b.height / 2],
    )
    return { x: b.x - 6, y: b.y - 6, width: Math.max(largura, 40) + 12, height: b.height + 12 }
  }
  const tela = { x: 0, y: 0, width: 1280, height: 766 }
  const enviar = botao('Enviar meu desenho')

  try {
    // ── Aula 2: o Pinta em pixel, a nave sem fogo ──
    await abrir('02', false)
    await recorte(page, 'botao-expandir.png', await emVolta(botao('Expandir')))
    await botao('Expandir').click()
    await palco().waitFor()
    await page.waitForTimeout(1200)
    const ferramentasPixel = [
      'Lápis',
      'Borracha',
      'Balde de tinta',
      'Linha',
      'Retângulo',
      'Conta-gotas',
      'Espelho lado a lado',
    ].map((n) => botao(n))
    await recorte(page, 'pinta-pixel.jpg', tela, {
      reduzir: botao('Reduzir'),
      ferramentas: await uniao(...ferramentasPixel),
      cores: await uniao(botao('Apagar (transparente)'), botao('Cor 9')),
      quadros: await uniao(botao('voando: quadro 1'), botao('voando: quadro 2')),
      enviar,
      desfazer: botao('Desfazer'),
    })
    await cena('cena-nave.jpg')
    await botoes([
      ['botao-lapis.png', botao('Lápis')],
      ['botao-borracha.png', botao('Borracha')],
      ['botao-balde.png', botao('Balde de tinta')],
      ['botao-linha.png', botao('Linha')],
      ['botao-retangulo.png', botao('Retângulo')],
      ['botao-conta-gotas.png', botao('Conta-gotas')],
      ['botao-espelho.png', botao('Espelho lado a lado')],
      ['botao-selecionar-e-mover.png', botao(COPY.tools.select)],
      ['botao-reduzir.png', botao('Reduzir')],
      ['botao-enviar-meu-desenho.png', enviar],
    ])

    // ── Aula 3: os dois quadros, a Prévia e a Velocidade ──
    await abrir('03')
    await cena('cena-nave-fogo.jpg')
    const faixa = await faixaDa('voando')
    await recorte(page, 'pinta-quadros.jpg', await areaDaFaixa('voando'), {
      quadro1: faixa,
      quadro2: botao('voando: quadro 2'),
      duplicar: botao('Duplicar quadro'),
      apagar: botao('Apagar quadro'),
      fantasma: botao('Fantasma do quadro anterior'),
    })
    const previa = await uniao(
      await emVolta(page.getByText('Prévia', { exact: true }).first(), 14),
      await emVolta(botao('Configurações da animação'), 14),
      await emVolta(botao('Reproduzir'), 14),
    )
    await recorte(
      page,
      'pinta-previa.jpg',
      { ...previa, x: 997, width: 270 },
      {
        reproduzir: botao('Reproduzir'),
        configuracoes: botao('Configurações da animação'),
      },
    )
    await botoes([
      ['botao-apagar-quadro.png', botao('Apagar quadro')],
      ['botao-duplicar-quadro.png', botao('Duplicar quadro')],
      ['botao-fantasma.png', botao('Fantasma do quadro anterior')],
      ['botao-reproduzir.png', botao('Reproduzir')],
      ['botao-configuracoes.png', botao('Configurações da animação')],
      ['botao-previa.png', await rotulo(page.getByText('Prévia', { exact: true }).first())],
    ])
    await botao('Configurações da animação').click()
    const janela = page.getByRole('dialog').first()
    await janela.waitFor()
    await page.waitForTimeout(500)
    await recorte(page, 'pinta-velocidade.jpg', await emVolta(janela, 6), {
      velocidade: await uniao(
        page.getByText('Velocidade', { exact: true }).first(),
        page.getByRole('slider').first(),
      ),
    })
    await recorte(
      page,
      'botao-velocidade.png',
      await emVolta(
        await uniao(
          page.getByText('Velocidade', { exact: true }).first(),
          page.getByRole('slider').first(),
        ),
        6,
      ),
    )
    await page.keyboard.press('Escape')

    // ── Aula 4: o Pinta em vetor, a pedra ──
    await abrir('04')
    const ferramentasVetor = await uniao(botao('Selecionar'), botao('Ajustar'))
    const cor = await uniao(
      page.locator('button[title="Preenchimento"]').first(),
      page.locator('button[title="Contorno"]').first(),
    )
    await recorte(page, 'pinta-vetor.jpg', tela, {
      reduzir: botao('Reduzir'),
      ferramentas: ferramentasVetor,
      cor,
      cores: await uniao(
        botao('Preenchimento: Sem cor'),
        botao('Preenchimento: laranja'),
        botao('Preenchimento: preto'),
      ),
      enviar,
      desfazer: botao('Desfazer'),
    })
    await cena('cena-pedra.jpg')
    await botoes([
      ['botao-selecionar.png', botao('Selecionar')],
      ['botao-editar-pontos.png', botao('Editar os pontos')],
      ['botao-caneta.png', botao(/^Caneta/)],
      ['botao-circulo.png', botao('Círculo')],
      ['botao-poligono.png', botao('Polígono')],
      ['botao-ajustar.png', botao('Ajustar')],
      ['botao-sem-cor.png', botao('Preenchimento: Sem cor')],
    ])
    await recorte(page, 'botao-preenchimento-contorno.png', await emVolta(cor, 4))
    // Os dois quadradinhos se sobrepõem e ficam deslocados da caixa do botão: cada um sai sozinho,
    // com o outro escondido só durante o recorte.
    const sozinho = async (arquivo: string, titulo: string, outro: string) => {
      const esconder = (t: string, v: string) =>
        page.evaluate(
          ([t, v]) => {
            const b = document.querySelector<HTMLElement>(`button[title="${t}"]`)
            if (b) b.style.visibility = v as string
          },
          [t, v],
        )
      await esconder(outro, 'hidden')
      // O quadradinho é o primeiro filho do botão, deslocado dentro dele.
      const chip = page.locator(`button[title="${titulo}"] > span`).first()
      await recorte(page, arquivo, await emVolta(chip, 6))
      await esconder(outro, '')
    }
    await sozinho('botao-preenchimento.png', 'Preenchimento', 'Contorno')
    await sozinho('botao-contorno.png', 'Contorno', 'Preenchimento')
    // Editar os pontos: a pedra escolhida e um ponto com a barra de cima.
    await botao('Editar os pontos').click()
    await page.mouse.click(...(await noQuadro(64, 36, 50)))
    await page.waitForTimeout(400)
    await page.mouse.click(...(await noQuadro(64, 54, 34)))
    await page.waitForTimeout(500)
    const suave = botao(COPY.vector.nodeSmooth)
    const ponto = await noQuadro(64, 54, 34)
    await recorte(
      page,
      'pinta-pontos.jpg',
      { x: 13, y: 110, width: 977, height: 450 },
      {
        suave,
        ponto: { x: ponto[0] - 8, y: ponto[1] - 8, width: 16, height: 16 },
      },
    )
    await recorte(page, 'botao-ponto-suave.png', await emVolta(suave, 2))

    // ── Aula 5: a chama atrás da pedra, no painel Camadas ──
    await abrir('05')
    await cena('cena-pedra-chama.jpg')
    await botao('Mostrar Camadas').click()
    await page.waitForTimeout(400)
    await page.mouse.click(...(await noQuadro(64, 32, 12)))
    await page.waitForTimeout(600)
    const lista = page.locator('button[aria-label^="Selecionar: "]')
    const chama = lista.nth((await lista.count()) - 1)
    await chama.scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    await recorte(page, 'pinta-camadas.jpg', tela, {
      fundo: botao('Levar bem para o fundo'),
      frente: botao('Uma camada para a frente'),
      camadas: page.getByText('Camadas', { exact: true }).first(),
      chama,
    })
    await botoes([
      ['botao-levar-fundo.png', botao('Levar bem para o fundo')],
      ['botao-uma-camada-frente.png', botao('Uma camada para a frente')],
      ['botao-camadas.png', await rotulo(page.getByText('Camadas', { exact: true }).first())],
    ])
    await recorte(page, 'pinta-quadros-pedra.jpg', await areaDaFaixa(ANIMACAO_PEDRA), {
      quadro1: await faixaDa(ANIMACAO_PEDRA),
      quadro2: botao(`${ANIMACAO_PEDRA}: quadro 2`),
      duplicar: botao('Duplicar quadro'),
      apagar: botao('Apagar quadro'),
      fantasma: botao('Fantasma do quadro anterior'),
    })
    // A Prévia do vetor fica num painel que abre.
    await botao('Mostrar Prévia').click()
    await page.waitForTimeout(500)
    const reproduzir = botao('Reproduzir')
    const previaVetor = await uniao(
      await emVolta(page.getByText('Prévia', { exact: true }).first(), 14),
      await emVolta(reproduzir, 14),
    )
    await recorte(
      page,
      'pinta-previa-vetor.jpg',
      { ...previaVetor, x: 997, width: 270 },
      { reproduzir },
    )
    writeFileSync(resolve(out, 'marcas.json'), `${JSON.stringify(marcas, null, 2)}\n`)
    if (erros.length) throw new Error(erros.join('\n'))
    console.log(`${Object.keys(marcas).length} recortes em ${out}`)
  } finally {
    await browser.close()
  }
}
