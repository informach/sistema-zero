import assert from 'node:assert/strict'
import { join } from 'node:path'

/**
 * Passa por cada tela nas três larguras e confere o que vale para todas: nada passa da largura, as
 * imagens existem, os botões têm 44 px e há no máximo um botão amarelo. Com uma janela aberta, só ela
 * conta: a página de trás está coberta. `roteiros`: `{ nome, endereco, toques, larguras }`, com a
 * largura em número ou `'900x640'` quando a altura importa. Cada tela abre numa página só dela,
 * fechada no fim: a memória do navegador não acumula. `aoMesmoTempo`: quantas telas por vez, cada
 * fila com o seu próprio navegador guardado; `preparar` arruma cada um.
 */
export async function conferirTelas(
  { novaPagina, origin, artifacts },
  {
    roteiros,
    fotos = false,
    larguras: deTodas = [1440, 768, 390],
    pausa = 250,
    aoMesmoTempo = 1,
    preparar,
  },
) {
  const falhas = []
  const fila = [...roteiros]
  const conferir = async (
    contexto,
    { nome, endereco, toques, amarelos = 1, larguras = deTodas },
  ) => {
    const page = await contexto.newPage()
    page.setDefaultTimeout(8000)
    for (const largura of larguras) {
      try {
        const [width, height = largura < 500 ? 844 : 900] = String(largura).split('x').map(Number)
        await page.setViewportSize({ width, height })
        await page.goto(`${origin}/?${endereco}`)
        await page.locator('[data-tela] :is(h1, h2, .kz-editor)').first().waitFor()
        if (toques) await toques(page)
        await page.waitForTimeout(pausa)
        const medida = await page.evaluate(medir)
        assert.ok(medida.sobra <= 0, `passa ${medida.sobra}px da largura`)
        assert.equal(medida.passa, null, 'um elemento passa da largura')
        assert.equal(medida.tituloCoberto, false, 'o botão de fechar cobre o título da janela')
        assert.deepEqual(medida.quebradas, [], 'imagem quebrada')
        assert.deepEqual(medida.pequenos, [], 'botão com menos de 44 px')
        assert.ok(medida.amarelos <= amarelos, `${medida.amarelos} botões amarelos`)
      } catch (error) {
        const dito = String(error?.message ?? error)
          .split('\n')
          .slice(0, 6)
          .join(' ')
        falhas.push(`${nome}/${largura}: ${dito}`)
      }
      if (fotos)
        await page.screenshot({
          path: join(artifacts, `${nome}-${largura}.png`),
          fullPage: (await page.locator('[role="dialog"], dialog[open]').count()) === 0,
        })
    }
    await page.close()
  }
  const seguir = async () => {
    const contexto = (await novaPagina()).context()
    await preparar?.(contexto)
    for (let tela = fila.shift(); tela; tela = fila.shift()) await conferir(contexto, tela)
  }
  await Promise.all(Array.from({ length: aoMesmoTempo }, seguir))
  assert.deepEqual(falhas, [])
}

/** Roda dentro da página. */
function medir() {
  const janelas = [...document.querySelectorAll('[role="dialog"], dialog[open]')]
  const caixa = janelas.at(-1) ?? document.querySelector('[data-tela]')
  const visivel = (el) => {
    // Em cartões, o cabeçalho da tabela continua disponível para leitores de tela.
    // A largura intrínseca de um th não pinta fora do recorte de 1 × 1.
    const cabecalho = el.closest('thead')
    if (cabecalho) {
      const caixa = cabecalho.getBoundingClientRect()
      if (
        caixa.width <= 1 &&
        caixa.height <= 1 &&
        getComputedStyle(cabecalho).clipPath === 'inset(50%)'
      )
        return false
    }
    const r = el.getBoundingClientRect()
    return (
      r.width > 0 && r.height > 0 && !el.closest('.sr-only, .kz-so-leitor, [aria-hidden="true"]')
    )
  }
  const nomeDe = (el) =>
    `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent).slice(0, 40)}`
  // A fila que rola para o lado e a mesa de uma ferramenta guardam coisas fora da vista de propósito.
  const guardado = (el) => {
    for (let pai = el.parentElement; pai && pai !== caixa; pai = pai.parentElement) {
      const rola = getComputedStyle(pai).overflowX
      if (
        (/auto|scroll/.test(rola) || (rola !== 'visible' && pai.closest('.kz-ferramenta__mesa'))) &&
        pai.getBoundingClientRect().left >= -1 &&
        pai.getBoundingClientRect().right <= innerWidth + 1
      )
        return true
    }
    return false
  }
  const passa = [...caixa.querySelectorAll('*')].filter(visivel).find((el) => {
    if (el.closest('svg')) return false
    const { left, right } = el.getBoundingClientRect()
    return (left < -1 || right > innerWidth + 1) && !guardado(el)
  })
  const fechar = caixa.querySelector('.kz-janela__fechar')?.getBoundingClientRect()
  const titulo = caixa.querySelector('.kz-janela__titulo > .kz-secao')?.getBoundingClientRect()
  // A bolinha de cor é menor que o dedo, e o toque dela cresce por fora (`::after`).
  const alvo = (el) =>
    Math.max(
      el.getBoundingClientRect().height,
      Number.parseFloat(getComputedStyle(el, '::after').height) || 0,
    )
  return {
    tituloCoberto: Boolean(
      fechar &&
        titulo &&
        fechar.left < titulo.right &&
        fechar.right > titulo.left &&
        fechar.top < titulo.bottom &&
        fechar.bottom > titulo.top,
    ),
    sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    passa: passa ? nomeDe(passa) : null,
    quebradas: [...document.images]
      .filter((i) => i.complete && i.naturalWidth === 0)
      .map((i) => i.src),
    pequenos: [...caixa.querySelectorAll('button, a, select')]
      .filter(visivel)
      // Num quadro com zoom, o cartão tem o tamanho que a criança deu a ele.
      .filter((el) => !el.closest('[data-node-id]'))
      .filter((el) => alvo(el) < 43.5)
      .map(nomeDe),
    amarelos: [...caixa.querySelectorAll('.kz-botao--seguir')].filter(visivel).length,
  }
}
