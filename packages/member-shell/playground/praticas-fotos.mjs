/**
 * Fotografa a Oficina de Ideias em cada faixa, em `.cache/fotos-das-praticas/`.
 *
 *   bun playground/computador.mjs --pratica=empreendedorismo
 *   node playground/praticas-fotos.mjs <bib|aula|pc|pedidos|mesa> <LxA,LxA...> [faixas]
 *
 * `bib`, `aula` e `pc` (o Meu Computador): o começo, o meio, o erro, o acerto e a dica. `pedidos`: cada
 * pedido diferente da faixa, já resolvido. `mesa`: o Meu Computador antes de abrir um programa.
 * É pesado: roda no GitHub, pelo `.github/workflows/praticas-no-navegador.yml`.
 */
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, emLotes } from './computador-navegador.mjs'
import {
  apertar,
  endereco,
  escolher,
  FAIXAS,
  outraEscolha,
  quadro,
  rodadasDa,
} from './praticas-comum.mjs'

const [lugar, medidas, so] = process.argv.slice(2)
const faixas = so ? so.split(',') : FAIXAS
const pasta = resolve(dirname(fileURLToPath(import.meta.url)), '../.cache/fotos-das-praticas')
mkdirSync(pasta, { recursive: true })
const { chrome, base, fechar } = await abrir()
const primeira = await chrome.newContext()
const rodadas = await rodadasDa(primeira, base, 'oficina')
await primeira.close()

const ESTADOS = ['inicio', 'meio', 'erro', 'certa', 'dica']
/** Metade do caminho: a primeira escolha feita, ou o primeiro número já mudado. */
const meioCaminho = (q, certa) => {
  if (q === 'feira') return certa.split(',')[0]
  if (q !== 'limonada' && q !== 'copos') return `${certa.split(',')[0]},`
  const [n, p] = certa.split(',').map(Number)
  return `${n},${p + 1},0`
}
const tarefas = medidas.split(',').flatMap((medida) =>
  faixas.flatMap((faixa) => {
    const daFaixa = rodadas.filter((m) => m.faixa === faixa)
    if (lugar === 'pedidos')
      return daFaixa.map((m, i) => ({ medida, faixa, m, estado: `${i}`.padStart(2, '0') }))
    const m = daFaixa.find((x) => !x.cena && x.volta === 1) ?? daFaixa[0]
    return (lugar === 'mesa' ? ['mesa'] : ESTADOS).map((estado) => ({ medida, faixa, m, estado }))
  }),
)
const vistos = new Set()
const falhas = []
await emLotes(tarefas, 4, async ({ medida, faixa, m, estado }) => {
  const [width, height] = medida.split('x').map(Number)
  const cx = await chrome.newContext({
    viewport: { width, height },
    locale: 'pt-BR',
    reducedMotion: 'reduce',
  })
  const pg = await cx.newPage()
  const nome = `${lugar}-${estado}-${width}-${faixa}`
  pg.on('pageerror', (e) => falhas.push(`${nome}: ${e.message.slice(0, 160)}`))
  try {
    const noPc = lugar === 'pc' || lugar === 'mesa'
    await pg.goto(
      endereco(base, m, noPc ? { livre: '', faixa } : lugar === 'aula' ? { modo: 'aula' } : {}),
    )
    if (lugar === 'mesa') await pg.waitForSelector('.kz-janelas', { timeout: 30_000 })
    else {
      if (noPc) {
        const abrirOficina = pg.getByRole('button', { name: /Oficina de Ideias/ }).first()
        await pg.waitForSelector('.kz-janelas', { timeout: 30_000 })
        if (!(await abrirOficina.count()))
          await pg.getByRole('button', { name: 'Programas' }).first().click()
        await abrirOficina.click()
      }
      await pg.waitForSelector('.kz-ofi-mesa', { timeout: 30_000 })
      const q = await quadro(pg)
      if (lugar === 'pedidos') {
        const chave = await pg.evaluate(() =>
          [
            ...document.querySelectorAll('.kz-ofi h3, .kz-ofi-clima, .kz-ofi-grupo button'),
            document.querySelector('.kz-balao__texto'),
          ]
            .map((e) => e?.textContent)
            .join('|'),
        )
        if (vistos.has(faixa + chave)) return
        vistos.add(faixa + chave)
        await escolher(pg, m.escolha)
        await apertar(pg, 'Conferir')
      } else if (estado === 'dica') await apertar(pg, 'Dica')
      else if (estado === 'meio') await escolher(pg, meioCaminho(q, m.escolha))
      else if (estado !== 'inicio') {
        const valor = estado === 'certa' ? m.escolha : outraEscolha(q, m.escolha)
        if (valor) await escolher(pg, valor)
        await apertar(pg, 'Conferir')
      }
    }
    await pg.evaluate(() => document.fonts.ready)
    await pg.mouse.move(2, 2)
    await pg.waitForTimeout(400)
    const { lado, desce, miolo } = await pg.evaluate(() => ({
      lado: document.documentElement.scrollWidth - innerWidth,
      desce: document.documentElement.scrollHeight - innerHeight,
      miolo: [...document.querySelectorAll('.kz-programa__dentro')].map(
        (e) => e.scrollHeight - e.clientHeight,
      ),
    }))
    if (lado > 0) falhas.push(`${nome}: rola de lado ${lado}`)
    if (desce > 0 || miolo.some((x) => x > 0)) console.log(`${nome} desce ${desce} ${miolo}`)
    await pg.screenshot({
      path: join(pasta, `${nome}.jpg`),
      type: 'jpeg',
      quality: 82,
      fullPage: width < 600,
    })
  } catch (e) {
    falhas.push(`${nome}: ${e.message.split('\n')[0]}`)
  } finally {
    await cx.close()
  }
})
await fechar()
for (const f of falhas) console.log(`::error::${f}`)
if (falhas.length) process.exitCode = 1
