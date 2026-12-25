/**
 * Fotos do tabuleiro de cada rodada, para o caderno da família (Faísca e Explorador).
 * Precisa da bancada das bibliotecas no ar (`packages/community-kids/qa/bibliotecas/LEIA-ME.md`).
 *
 *   BANCADA=http://127.0.0.1:5311 node fotos.mjs faisca/matematica/basico 1-13
 *   BANCADA=http://127.0.0.1:5311 node fotos.mjs faisca/matematica/basico 4.3 7.3
 *
 * Saem em `.cache/caderno-da-familia/<faixa>/<nivel>-<jogo>-<rodada>.png` e não vão para o repositório.
 */
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../..')
const { entrar } = await import(
  new URL(`file:///${raiz.replaceAll('\\', '/')}/packages/community-kids/qa/bibliotecas/jogar.mjs`)
)
const [biblioteca, ...pedidos] = process.argv.slice(2)
/** `1-13` são os jogos 1 a 13 inteiros; `4.3` é só a 3ª rodada do jogo 4. */
const lista = pedidos.flatMap((p) => {
  if (p.includes('.')) return [p.split('.').map(Number)]
  const [de, ate = de] = p.split('-').map(Number)
  return Array.from({ length: ate - de + 1 }, (_, i) => [1, 2, 3].map((r) => [de + i, r])).flat()
})
const [faixa, , nivel] = biblioteca.split('/')
const pasta = resolve(raiz, '.cache/caderno-da-familia', faixa)
mkdirSync(pasta, { recursive: true })
const s = await entrar({ largura: 1280, altura: 800, pasta })
let feitas = 0
for (const [jogo, rodada] of lista) {
  try {
    const j = await s.jogo(biblioteca, jogo, rodada)
    await j.pausa(450)
    await j.page.waitForFunction(() => [...document.images].every((i) => i.complete))
    const quadro = await j.page.evaluateHandle(() => {
      const e = [...document.querySelectorAll('div')].find((d) => {
        const c = d.getBoundingClientRect()
        return (
          c.width > 900 &&
          c.height > 250 &&
          c.height < 640 &&
          getComputedStyle(d).backgroundColor === 'rgb(255, 255, 255)'
        )
      })
      if (!e) return null
      e.style.borderRadius = '0'
      e.style.boxShadow = 'none'
      e.style.border = '0'
      // No papel não se toca: saem o Ouvir, o Testar e a etiqueta do cartão, que só encolheriam o desenho.
      for (const x of e.querySelectorAll('button, span, p, strong')) {
        const texto = x.textContent.trim()
        if (/^(Ouvir|Testar( no brinquedo)?|Cartão de desafio)$/.test(texto))
          x.style.display = 'none'
      }
      return e
    })
    const elemento = quadro.asElement()
    if (!elemento) throw Error('quadro não encontrado')
    await elemento.screenshot({ path: resolve(pasta, `${nivel}-${jogo}-${rodada}.png`) })
    feitas++
  } catch (e) {
    console.log('FALHOU', biblioteca, jogo, rodada, String(e).slice(0, 160))
  }
}
console.log(biblioteca, feitas, 'de', lista.length, 'fotos')
await s.sair()
