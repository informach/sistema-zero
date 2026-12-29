/**
 * O jogo de verdade nas mãos de um script. Ver `LEIA-ME.md`.
 *
 *   import { entrar } from '<raiz>/packages/community-kids/qa/bibliotecas/jogar.mjs'
 *   const s = await entrar({ largura: 1280, altura: 800, pasta: 'C:/.../fotos' })
 *   const j = await s.jogo('construtor/financeira/basico', 3, 2)   // jogo 3, rodada 2
 *   await j.foto('antes'); console.log(await j.texto())
 *   await j.tela.getByRole('button', { name: 'Conferir' }).click()
 *   await s.sair()
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const kids = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const { chromium } = createRequire(resolve(kids, '../studio/package.json'))('playwright-core')
export const ORIGEM = process.env.BANCADA ?? 'http://127.0.0.1:5311'

function LER(modo) {
  const raizes = []
  const juntar = (raiz) => {
    raizes.push(raiz)
    for (const e of raiz.querySelectorAll('*')) if (e.shadowRoot) juntar(e.shadowRoot)
  }
  juntar(document.querySelector('dialog[open]') ?? document.body)
  if (modo === 'texto')
    return raizes
      .flatMap((raiz) =>
        raiz instanceof ShadowRoot
          ? [...raiz.children]
              .filter((e) => !/^(STYLE|SCRIPT)$/.test(e.tagName))
              .map((e) => e.innerText)
          : [raiz.innerText],
      )
      .join('\n')
      .replace(/\n{2,}/g, '\n')
  return raizes.flatMap((raiz) =>
    [...raiz.querySelectorAll('button,[role=button],input,select,textarea,a[href],[tabindex="0"]')]
      .filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden')
      .map((b) => {
        const c = b.getBoundingClientRect()
        const nome = (b.getAttribute('aria-label') ?? (b.innerText || b.tagName)).trim()
        return `${nome.replace(/\s+/g, ' ').slice(0, 90)} [${Math.round(c.width)}x${Math.round(c.height)}]${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' (desligado)' : ''}`
      }),
  )
}

export async function entrar({
  largura = 1280,
  altura = 800,
  pasta = '.',
  movimento = false,
} = {}) {
  mkdirSync(pasta, { recursive: true })
  const ws = readFileSync(resolve(kids, '../../.cache/bancada-bibliotecas/navegador.txt'), 'utf8')
  const navegador = await chromium.connect(ws)
  const contexto = await navegador.newContext({
    viewport: { width: largura, height: altura },
    reducedMotion: movimento ? 'no-preference' : 'reduce',
  })
  await contexto.addCookies([{ name: 'sz_qa', value: crypto.randomUUID(), url: ORIGEM }])
  const page = await contexto.newPage()
  page.setDefaultTimeout(10000)
  page.setDefaultNavigationTimeout(30000)
  const erros = []
  page.on('pageerror', (e) => erros.push(String(e.message ?? e).slice(0, 200)))
  /** Matemática do Construtor em diante e Computação moram num iframe; o resto, na página. */
  async function pronto() {
    await page.waitForFunction(
      () => {
        const quadro = document.querySelector('iframe')
        if (quadro) return getComputedStyle(quadro).visibility === 'visible'
        // Vila e Finanças: uma janela em tela cheia, com o quadro isolado (shadow DOM) dentro.
        const janela = document.querySelector('dialog[open]')
        const isolado = [...(janela?.querySelectorAll('*') ?? [])].find((e) => e.shadowRoot)
        if (janela) return (isolado?.shadowRoot.textContent ?? janela.innerText).trim().length > 40
        const texto = document.querySelector('main')?.innerText ?? ''
        return texto.trim().length > 20 && !/^(Abrindo|Preparando)/.test(texto.trim())
      },
      undefined,
      { timeout: 30000 },
    )
    await page.waitForTimeout(350)
    const quadro = await page.$('iframe')
    return quadro ? await quadro.contentFrame() : page
  }
  const lado = (tela) => ({
    page,
    tela,
    erros,
    foto: (nome, opcoes = {}) => page.screenshot({ path: join(pasta, `${nome}.png`), ...opcoes }),
    /** O que está escrito na tela agora, sem estilos nem o que está escondido. */
    texto: () => tela.evaluate(LER, 'texto'),
    /** Tudo o que dá para tocar: nome, tamanho e se está desligado. */
    botoes: () => tela.evaluate(LER, 'botoes'),
    pausa: (ms) => page.waitForTimeout(ms),
  })
  return {
    page,
    contexto,
    erros,
    lista: async () => (await fetch(`${ORIGEM}/qa/bibliotecas`)).json(),
    /** O mapa da biblioteca. */
    async mapa(biblioteca, { jogo } = {}) {
      const todas = await (await fetch(`${ORIGEM}/qa/bibliotecas`)).json()
      const b = todas.find((each) => each.nome === biblioteca)
      if (!b) throw Error(`Biblioteca desconhecida: ${biblioteca}`)
      await page.goto(
        `${ORIGEM}/bibliotecas/${b.libraryId}?faixa=${b.faixa}${jogo ? `&jogo=${jogo}` : ''}`,
      )
      return lado(await pronto())
    },
    /** Uma atividade aberta na rodada pedida (as anteriores já ficam feitas). */
    async jogo(biblioteca, jogo, rodada = 1) {
      const alvo = await (
        await contexto.request.get(
          `${ORIGEM}/qa/abrir?bib=${biblioteca}&jogo=${jogo}&rodada=${rodada}`,
        )
      ).json()
      if (alvo.error) throw Error(alvo.error)
      // Computação: a rodada abre pelo mapa, que lê as rodadas já feitas.
      if (/\/computacao\/(basico|intermediario|avancado)$/.test(biblioteca)) {
        await page.goto(ORIGEM + alvo.mapa)
        const tela = await pronto()
        return { ...lado(tela), title: alvo.title }
      }
      await page.goto(ORIGEM + alvo.href)
      return { ...lado(await pronto()), title: alvo.title }
    },
    async sair() {
      await contexto.close()
      await navegador.close()
    },
  }
}
