/**
 * Fotografa a Oficina de Ideias em cada faixa, em `.cache/fotos-das-praticas/`.
 *
 *   bun playground/computador.mjs --pratica=empreendedorismo
 *   node playground/praticas-fotos.mjs <bib|aula|pc|pedidos|mesa|programas|licao> <LxA,LxA...> [faixas]
 *
 * `bib`, `aula` e `pc` (o Meu Computador): o começo, o meio, o erro, o acerto e a dica. `pedidos`: cada
 * pedido diferente da faixa, já resolvido. `mesa`: o Meu Computador antes de abrir um programa.
 * `licao`: a página da aula com o cartão e o rodapé, no começo, no fim e com dois blocos na mesma
 * parte. Pede a página das aulas:
 *   bun playground/computador.mjs --inteiras --aulas=<faixa>=<glob dos manifestos> ...
 * É pesado: roda no GitHub, pelo `.github/workflows/praticas-no-navegador.yml`.
 */
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, emLotes } from './computador-navegador.mjs'
import {
  apertar,
  aulasDa,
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
const { chrome, base, fechar } = await abrir(
  lugar === 'licao'
    ? resolve(dirname(fileURLToPath(import.meta.url)), '../.cache/aulas')
    : undefined,
)
const primeira = await chrome.newContext()
const rodadas = lugar === 'licao' ? [] : await rodadasDa(primeira, base, 'oficina')
const aulas = lugar === 'licao' ? await aulasDa(primeira, base) : []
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
    if (lugar === 'licao') {
      const daFaixa = aulas.filter((a) => a.startsWith(`${faixa}/`))
      const dois = daFaixa.find((a) => a.endsWith('/dois'))
      if (!dois) throw Error(`${faixa} sem a parte com dois blocos: monte com --inteiras`)
      return [
        { medida, faixa, estado: 'inicio', aula: daFaixa[0], feitos: 0 },
        { medida, faixa, estado: 'fim', aula: daFaixa[0], feitos: 9 },
        { medida, faixa, estado: 'dois', aula: dois, feitos: 0 },
      ]
    }
    const daFaixa = rodadas.filter((m) => m.faixa === faixa)
    if (lugar === 'pedidos')
      return daFaixa.map((m, i) => ({ medida, faixa, m, estado: `${i}`.padStart(2, '0') }))
    const m = daFaixa.find((x) => !x.cena && x.volta === 1) ?? daFaixa[0]
    // Os outros programas da mesa, na ordem em que aparecem: a janela é a mesma para todos.
    if (lugar === 'programas')
      return [0, 1, 2, 3, 4].map((n) => ({ medida, faixa, m, estado: `${n}` }))
    return (lugar === 'mesa' ? ['mesa'] : ESTADOS).map((estado) => ({ medida, faixa, m, estado }))
  }),
)
const vistos = new Set()
const falhas = []
await emLotes(tarefas, 4, async ({ medida, faixa, m, estado, aula, feitos }) => {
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
    const noPc = ['pc', 'mesa', 'programas'].includes(lugar)
    if (aula) await pg.goto(`${base}?${new URLSearchParams({ aula, feitos })}`)
    else
      await pg.goto(
        endereco(base, m, noPc ? { livre: '', faixa } : lugar === 'aula' ? { modo: 'aula' } : {}),
      )
    if (aula) await pg.waitForSelector('.kz-ofi-mesa', { timeout: 30_000 })
    else if (lugar === 'mesa') await pg.waitForSelector('.kz-janelas', { timeout: 30_000 })
    else if (lugar === 'programas') {
      const programa = pg.locator('.kz-programas button').nth(Number(estado))
      await pg.waitForSelector('.kz-programas button', { timeout: 30_000 })
      if (!(await programa.count()) || /Oficina de Ideias/.test(await programa.innerText())) return
      await programa.click()
      await pg.waitForSelector('.kz-programa', { timeout: 30_000 })
      await pg.waitForTimeout(600)
    } else {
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
    // Na mesa, nenhum programa fica atrás da barra; na janela larga, os botões ficam à vista.
    const escondidos = await pg.evaluate(() => {
      const fundo = document.querySelector('.kz-barra-do-pc')?.getBoundingClientRect().top
      if (fundo === undefined) return []
      const largo = (document.querySelector('.kz-programa')?.clientWidth ?? 0) >= 512
      return [
        ...document.querySelectorAll(
          `.kz-programas:not(.kz-programas--menu) button${largo ? ', .kz-pe-no-programa button' : ''}`,
        ),
      ]
        .filter((b) => b.getBoundingClientRect().bottom > fundo + 1)
        .map((b) => b.innerText.trim())
    })
    if (escondidos.length) falhas.push(`${nome}: atrás da barra: ${escondidos.join(', ')}`)
    // Num computador, o que se toca para começar cabe acima da fileira de botões.
    if (width >= 1280 && estado === 'inicio') {
      const cobertos = await pg.evaluate(() => {
        const pe = document.querySelector('.kz-pe-da-missao, .kz-pe-no-programa')
        if (!pe) return []
        const fundo = pe.getBoundingClientRect().top
        return [...document.querySelectorAll('.kz-ofi button')]
          .filter((b) => b.getBoundingClientRect().bottom > fundo + 1)
          .map((b) => b.getAttribute('aria-label') ?? b.innerText.trim())
      })
      if (cobertos.length) falhas.push(`${nome}: atrás dos botões: ${cobertos.join(', ')}`)
    }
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
      fullPage: width < 600 || estado === 'dois',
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
