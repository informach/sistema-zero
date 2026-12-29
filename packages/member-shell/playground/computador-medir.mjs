/**
 * Abre todas as rodadas da página solta, programa por programa, e procura o que o olho deixa
 * passar: tela mais larga que o aparelho, texto cortado, alvo com menos de 44 px e erro de
 * execução. `node playground/computador-medir.mjs [largura]x[altura] [passo do exemplo]`.
 */
import { abrir, emLotes } from './computador-navegador.mjs'

const [medida = '390x844', quanto = 'tudo'] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
const { chrome, base, fechar } = await abrir()
const contexto = await chrome.newContext({ viewport: { width, height }, locale: 'pt-BR' })
const inicio = await contexto.newPage()
await inicio.goto(base)
const missoes = await inicio.evaluate(() =>
  window.MISSOES.map(({ arquivo, chave, rodada, config }) => ({
    arquivo,
    chave,
    rodada,
    faixa: config.band,
    apps: config.apps,
  })),
)
await inicio.close()

const medir = () => {
  const achados = []
  const nome = (e) =>
    (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40) || e.className
  const sobra = document.documentElement.scrollWidth - innerWidth
  if (sobra > 0) achados.push(`a tela passa ${sobra}px`)
  const pc = document.querySelector('.kz-missao-do-pc, .kz-jogo')
  for (const e of pc.querySelectorAll('button, input, textarea, select, a')) {
    const r = e.getBoundingClientRect()
    if (!r.width || !r.height || e.closest('[inert], [hidden]')) continue
    if (e.closest('.kz-malha-do-pc, .kz-quadradinhos, .sr-only')) continue
    if (r.height < 43.5 || r.width < 43.5)
      achados.push(`alvo ${Math.round(r.width)}x${Math.round(r.height)}: ${nome(e)}`)
  }
  for (const e of pc.querySelectorAll('*')) {
    // O texto só para o leitor de tela mede 1 px de propósito.
    if (e.closest('[hidden], svg, .sr-only, .kz-so-leitor') || e.clientWidth < 3) continue
    const estilo = getComputedStyle(e)
    const corta = /hidden|clip/
    if (corta.test(estilo.overflowX) && e.scrollWidth > e.clientWidth + 1)
      achados.push(`cortado de lado: ${nome(e)}`)
    if (corta.test(estilo.overflowY) && e.scrollHeight > e.clientHeight + 1)
      achados.push(`cortado embaixo: ${e.className} ${nome(e)}`)
    if (e.children.length || !e.textContent?.trim() || e.tagName === 'OPTION') continue
    const r = e.getBoundingClientRect()
    const janela = e.closest('.kz-programa')?.getBoundingClientRect()
    if (janela && (r.right > janela.right + 1 || r.left < janela.left - 1))
      achados.push(`fora da janela: ${nome(e)}`)
  }
  return achados
}

const falhas = new Map()
const anotar = (o, onde) => falhas.set(o, [...(falhas.get(o) ?? []), onde])
// A mesa livre não aparece quando a missão abre um programa diretamente.
// O ícone e a legenda precisam manter o eixo da coluna mesmo com nomes de larguras diferentes.
for (const { arquivo, chave, rodada, faixa } of new Map(
  missoes.map((m) => [m.faixa, m]),
).values()) {
  const p = await contexto.newPage()
  await p.goto(`${base}?${new URLSearchParams({ m: arquivo, a: chave, r: rodada, livre: '1' })}`)
  await p.waitForSelector('.kz-programas')
  await p.evaluate(() => document.fonts.ready)
  const fora = await p.locator('.kz-programas > li').evaluateAll((itens) => {
    function centro(elemento) {
      const r = elemento.getBoundingClientRect()
      return r.left + r.width / 2
    }
    return itens
      .filter((item) =>
        [...item.querySelectorAll('.kz-ladrilho, b')].some(
          (alvo) => Math.abs(centro(item) - centro(alvo)) > 1,
        ),
      )
      .map((item) => item.textContent)
  })
  for (const nome of fora) anotar(`atalho desalinhado: ${nome}`, faixa)
  await p.close()
}
let telas = 0
await emLotes(missoes, 6, async ({ arquivo, chave, rodada, apps }) => {
  const p = await contexto.newPage()
  const onde = `${arquivo} ${chave} r${rodada}`
  p.on('pageerror', (e) => anotar(`erro: ${e.message}`, onde))
  await p.goto(`${base}?${new URLSearchParams({ m: arquivo, a: chave, r: rodada, n: quanto })}`)
  await p.waitForSelector('.kz-computador, .kz-jogo')
  await p.evaluate(() => document.fonts.ready)
  for (const [i, app] of apps.entries()) {
    const aberto = await p.locator('.kz-programa:not([hidden])').count()
    // A missão de um programa só já abre com ele; as outras abrem pela mesa ou pelo menu.
    if (i || !aberto) {
      if (aberto) await p.locator('.kz-barra-do-pc button').first().click()
      await p
        .locator('.kz-programas button')
        .nth(i)
        .click({ timeout: 2000 })
        .catch((e) => anotar(`não abriu ${app}: ${e.message.split('\n')[0]}`, onde))
      await p.waitForTimeout(60)
    }
    telas++
    for (const achado of await p.evaluate(medir)) anotar(`${app}: ${achado}`, onde)
  }
  await p.close()
})
await fechar()
console.log(`${medida}: ${telas} telas de ${missoes.length} rodadas, ${falhas.size} achados`)
for (const [o, onde] of [...falhas].slice(0, 60))
  console.log(`- ${o} (${onde.length}x, ${onde[0]})`)
