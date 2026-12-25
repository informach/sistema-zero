import assert from 'node:assert/strict'
import { join } from 'node:path'

const argumento = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
/** As três telas de sempre: computador, tablet e celular. */
const DE_SEMPRE = [
  { width: 1280, height: 900, nome: '1280' },
  { width: 768, height: 900, nome: '768' },
  { width: 390, height: 844, nome: '390' },
]
/** `--medida=900x640,820x1180` troca as telas: o aparelho deitado é estreito e baixo. */
const MEDIDAS =
  argumento('medida')
    ?.split(',')
    .map((nome) => {
      const [width, height] = nome.split('x').map(Number)
      return { width, height, nome }
    }) ?? DE_SEMPRE
/** Um ou vários, separados por vírgula; sem o argumento, todos servem. */
const serve = (nome) => {
  const pedidos = argumento(nome)?.split(',')
  return (valor) => !pedidos || pedidos.includes(valor)
}

/**
 * `--faixa=faisca` roda só uma faixa, `--so=clube` só uma tela, `--nome=ClubeNova` só uma foto (os três
 * aceitam uma lista com vírgulas), e `--fotos` guarda tudo.
 */
export const pedido = {
  fotos: process.argv.includes('--fotos'),
  faixa: serve('faixa'),
  tela: serve('so'),
  nome: serve('nome'),
}

export const botao = (p, name) => p.getByRole('button', { name, exact: true })
export const tocar = (nome) => (p) => botao(p, nome).first().click()
export const esperar = (texto) => (p) =>
  p.getByText(texto).filter({ visible: true }).first().waitFor()
export const depois =
  (...passos) =>
  async (p) => {
    for (const passo of passos) await passo(p)
  }

function medir() {
  // Com uma janela aberta, só ela conta: a página de trás está coberta.
  const janelas = [...document.querySelectorAll('[role="dialog"], dialog[open]')]
  const caixa = janelas.at(-1) ?? document.querySelector('[data-tela]')
  const visivel = (el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && !el.closest('.sr-only, [aria-hidden="true"]')
  }
  const nomeDe = (el) =>
    `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent).slice(0, 40)}`
  const passa = [...caixa.querySelectorAll('*')]
    .filter(visivel)
    .find((el) => !el.closest('svg') && el.getBoundingClientRect().right > innerWidth + 1)
  return {
    sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    passa: passa ? nomeDe(passa) : null,
    quebradas: [...document.images]
      // Sem endereço ainda: a miniatura que só carrega quando a pessoa rola até ela.
      .filter((i) => i.src && i.complete && i.naturalWidth === 0)
      .map((i) => i.src),
    pequenos: [...caixa.querySelectorAll('button, a')]
      .filter(visivel)
      // O título que abre o cartão inteiro: o `::after` dele cobre o cartão.
      .filter((el) => getComputedStyle(el, '::after').position !== 'absolute')
      .filter((el) => el.getBoundingClientRect().height < 43.5)
      .map(nomeDe),
    amarelos: [
      ...caixa.querySelectorAll('.kz-botao--seguir, .fx-botao:not(.fx-botao--branco)'),
    ].filter((el) => visivel(el) && getComputedStyle(el).backgroundColor === 'rgb(255, 191, 46)')
      .length,
  }
}

/** Imagem existe, nada passa da largura, todo botão tem 44 px e há no máximo um amarelo. */
async function conferir(page) {
  const medida = await page.evaluate(medir)
  assert.ok(medida.sobra <= 0, `passa ${medida.sobra}px da largura`)
  assert.equal(medida.passa, null, 'um elemento passa da largura')
  assert.deepEqual(medida.quebradas, [], 'imagem quebrada')
  assert.deepEqual(medida.pequenos, [], 'botão com menos de 44 px')
  assert.ok(medida.amarelos <= 1, `${medida.amarelos} botões amarelos`)
}

/**
 * Abre cada roteiro `[faixa, tela, cena, nome da foto, toques]` nas três larguras e confere. Só no
 * fim diz tudo o que falhou, para uma rodada mostrar a lista inteira.
 */
export async function percorrerTelas({ page, origin, artifacts }, roteiros) {
  const falhas = []
  page.setDefaultTimeout(8000)
  for (const [faixa, tela, cena, nome, toques] of roteiros) {
    if (!pedido.faixa(faixa) || !pedido.tela(tela) || !pedido.nome(nome)) continue
    for (const { nome: medida, ...tamanho } of MEDIDAS) {
      try {
        await page.setViewportSize(tamanho)
        await page.goto(`${origin}/?faixa=${faixa}&tela=${tela}&cena=${cena}`)
        await page.locator('[data-tela] :is(h1, h2)').first().waitFor({ state: 'attached' })
        if (toques) await toques(page)
        await page.waitForTimeout(250)
        await conferir(page)
      } catch (error) {
        falhas.push(
          `${faixa}/${nome}/${medida}: ${String(error?.message ?? error)
            .split('\n')
            .slice(0, 6)
            .join(' ')}`,
        )
      }
      if (pedido.fotos)
        await page.screenshot({
          fullPage: true,
          path: join(artifacts, `${faixa}-${nome}-${medida}.png`),
        })
    }
  }
  assert.deepEqual(falhas, [])
}
