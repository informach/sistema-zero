/**
 * Procura palavra partida no meio ("Processa / r") em cada atividade das aulas.
 *
 *   bun playground/computador.mjs --aulas=construtor='docs/aulas-interativas/construtor/nativo/*.manifesto.json'
 *   node playground/palavras.mjs [largura]x[altura] [toques por atividade] [filtro]
 *
 * Com o filtro `missoes`, percorre as rodadas das bibliotecas (`bun playground/computador.mjs` antes),
 * cada uma no começo, no meio e no fim do caminho certo.
 *
 * Abre cada atividade, toca nos botões dela um a um e, depois de cada toque, mede as palavras: a que
 * ocupa duas linhas está partida. O hífen da própria palavra e a barra são quebras permitidas.
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, emLotes } from './computador-navegador.mjs'

const [medida = '1280x800', toques = '14', filtro = ''] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
const deMissoes = filtro === 'missoes'
const pasta = resolve(
  dirname(fileURLToPath(import.meta.url)),
  deMissoes ? '../.cache/computador' : '../.cache/aulas',
)
const { chrome, base, fechar } = await abrir(pasta)
const contexto = await chrome.newContext({
  viewport: { width, height },
  locale: 'pt-BR',
  reducedMotion: 'reduce',
})
const inicio = await contexto.newPage()
await inicio.goto(base)
const aulas = await inicio.evaluate(
  ([deMissoes, filtro]) =>
    deMissoes
      ? window.MISSOES.filter((m) => m.arquivo !== 'aula').flatMap((m) =>
          [0, Math.ceil(m.solution.example.length / 2), 'tudo'].map(
            (n) => `m=${m.arquivo}&a=${m.chave}&r=${m.rodada}&n=${n}`,
          ),
        )
      : window.AULAS.filter((a) => a.aula.includes(filtro)).map(
          (a) => `${new URLSearchParams({ aula: a.aula })}`,
        ),
  [deMissoes, filtro],
)
await inicio.close()

/** Roda na página: toca, espera a tela assentar e devolve as palavras partidas, com onde estão. */
const percorrer = async (toques) => {
  const achados = {}
  const quadro = document.querySelector('.sz-faisca-faca, .kz-jogo, main') ?? document.body
  const medir = () => {
    const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const trecho = document.createRange()
    for (let no = andar.nextNode(); no; no = andar.nextNode()) {
      const dono = no.parentElement
      if (!dono || dono.closest('.sr-only, .kz-so-leitor, script, style, [hidden], [inert]'))
        continue
      // O nome que só o leitor de tela lê mora numa caixa de 1 px ou recortada: ali a palavra quebra sem ninguém ver.
      let caixa = dono
      while (caixa && caixa.clientWidth !== 1 && getComputedStyle(caixa).clipPath !== 'inset(50%)')
        caixa = caixa.parentElement
      if (caixa) continue
      for (const { 0: palavra, index } of no.data.matchAll(/[^\s\-/]+/g)) {
        if (palavra.length < 2) continue
        trecho.setStart(no, index)
        trecho.setEnd(no, index + palavra.length)
        const linhas = [...trecho.getClientRects()].filter((c) => c.width > 0.5)
        const altos = [...new Set(linhas.map((c) => Math.round(c.top / 4)))]
        if (altos.length < 2 || linhas.at(-1).top - linhas[0].top < 6) continue
        const alvo = dono.closest('[class]')
        const onde = `${alvo?.tagName.toLowerCase()}.${[...(alvo?.classList ?? [])].slice(0, 3).join('.')}`
        achados[`${palavra} em ${onde}`] ??= Math.round(dono.getBoundingClientRect().width)
      }
    }
    const caixa = quadro.getBoundingClientRect()
    for (const b of quadro.querySelectorAll('button')) {
      const { left, right, width } = b.getBoundingClientRect()
      if (width > 1 && (right > caixa.right + 1 || left < caixa.left - 1))
        achados[`o botão "${b.getAttribute('aria-label') || b.textContent}" sai do cartão`] ??=
          Math.round(width)
    }
    const sobra = document.documentElement.scrollWidth - innerWidth
    if (sobra > 0) {
      const quem = [...document.querySelectorAll('main *')].find(
        (e) => e.getBoundingClientRect().right > innerWidth + 1,
      )
      achados[
        `a tela passa depois de ${[...vistos].at(-1)}: ${quem?.className?.baseVal ?? quem?.className}`
      ] ??= sobra
    }
  }
  // Dois quadros pintados: o que sai de cima de tudo (`popover`) só volta ao lugar no quadro seguinte.
  const quadroPintado = () => new Promise((ok) => requestAnimationFrame(() => ok()))
  const assentar = async () => {
    await quadroPintado()
    await quadroPintado()
  }
  const vistos = new Set()
  // O jogo encolhe para caber no cartão logo depois de abrir.
  await new Promise((ok) => setTimeout(ok, 250))
  medir()
  for (let n = 0; n < toques; n++) {
    const botao = [...quadro.querySelectorAll('button:not([disabled])')].find((b) => {
      const nome = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
      return (
        b.getBoundingClientRect().width &&
        !vistos.has(nome) &&
        !/^(Ouvir|Anterior|Próxima|Concluir|Sair|Tela cheia|Recomeçar)/.test(nome)
      )
    })
    if (!botao) break
    vistos.add((botao.getAttribute('aria-label') ?? botao.textContent ?? '').trim())
    botao.click()
    await assentar()
    medir()
  }
  return achados
}

const falhas = new Map()
let telas = 0
await emLotes(aulas, 4, async (aula) => {
  const p = await contexto.newPage()
  p.on('pageerror', (e) => falhas.set(`erro: ${e.message.slice(0, 120)}`, [aula]))
  await p.goto(`${base}?${aula}`)
  await p.waitForSelector(deMissoes ? '.kz-computador, .kz-jogo' : 'main button:visible')
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(150)
  telas++
  const achados = await p
    .evaluate(percorrer, Number(toques))
    .catch((e) => ({ [`parou: ${e.message.slice(0, 90)}`]: 0 }))
  for (const [oque, largura] of Object.entries(achados))
    falhas.set(oque, [...(falhas.get(oque) ?? []), `${decodeURIComponent(aula)} (${largura}px)`])
  await p.close()
})
await fechar()
console.log(`${medida}: ${telas} atividades, ${falhas.size} palavras partidas`)
for (const [oque, onde] of [...falhas].sort())
  console.log(`- ${oque} (${onde.length}x, ${onde[0]})`)

if (falhas.size) process.exitCode = 1
