/**
 * Joga cada rodada da Digitação ou da Oficina de Ideias: erra, corrige, acerta e recomeça.
 *
 *   bun playground/computador.mjs --pratica=empreendedorismo   (ou digitacao)
 *   node playground/praticas-jogar.mjs <oficina|digitacao> <LxA> [parte/partes] [bib|aula] [faixas]
 *
 * É pesado: roda no GitHub, pelo `.github/workflows/praticas-no-navegador.yml`.
 */
import { abrir, emLotes } from './computador-navegador.mjs'
import {
  apertar,
  endereco,
  escolher,
  outraEscolha,
  quadro,
  rodadasDa,
  tecla,
} from './praticas-comum.mjs'

const [pratica, medida, fatia = '0/1', lugar = 'bib', so] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
const [parte, partes] = fatia.split('/').map(Number)
const { chrome, base, fechar } = await abrir()
const cx = await chrome.newContext({
  viewport: { width, height },
  locale: 'pt-BR',
  reducedMotion: 'reduce',
})
const todas = await rodadasDa(cx, base, pratica)
const lista = todas
  .filter((m) => !so || so.split(',').includes(m.faixa))
  .filter((_, n) => n % partes === parte)
const ruins = []
const rolagem = {}

const olhar = (pg) =>
  pg.evaluate(() => ({
    resposta: document.querySelector('.kz-balao__caixa')?.getAttribute('data-resposta') ?? null,
    texto: document.querySelector('.kz-balao__texto')?.innerText ?? '',
    linhas: [...document.querySelectorAll('.kz-ofi-combinado li')].map(
      (l) => l.dataset.estado ?? '-',
    ),
    rever: document.querySelectorAll('.kz-ofi [data-rever]').length,
    botoes: [...document.querySelectorAll('button')]
      .filter((b) => !b.closest('.kz-ofi'))
      .map((b) => b.innerText.trim()),
  }))
/** Texto cortado ou para fora, alvo pequeno e página que rola de lado. */
const medir = async (pg, peca, faixa) => {
  const { achados, desce } = await pg.evaluate((peca) => {
    const raiz = document.querySelector(peca)
    const limite = raiz.getBoundingClientRect()
    const achados = new Set()
    for (const e of raiz.querySelectorAll('b,span,small,dt,dd,h3,p,output,li')) {
      const texto = e.innerText?.trim().slice(0, 30)
      if (!texto || e.closest('.sr-only, .kz-so-leitor')) continue
      // O texto que fica só para o leitor de tela não aparece, e por isso não corta.
      if (getComputedStyle(e).clipPath === 'inset(50%)') continue
      const r = e.getBoundingClientRect()
      if (e.scrollWidth - e.clientWidth > 2 && getComputedStyle(e).display !== 'inline')
        achados.add(`corta "${texto}"`)
      if (r.width && (r.right > limite.right + 3 || r.left < limite.left - 3))
        achados.add(`fora "${texto}"`)
    }
    // No teclado compacto as letras não mudam de fileira ao reduzir a janela.
    for (const fila of raiz.querySelectorAll('.kz-dig-fileira')) {
      const teclas = [...fila.children].filter((tecla) => tecla.offsetWidth)
      const gap = Number.parseFloat(getComputedStyle(fila).columnGap)
      const minimo = 24 * teclas.length + gap * (teclas.length - 1)
      if (
        raiz.dataset.faixa !== 'faisca' &&
        fila.clientWidth >= Math.ceil(minimo) &&
        new Set(teclas.map((l) => l.offsetTop)).size > 1
      )
        achados.add('fileira de teclas quebrada')
    }
    for (const b of raiz.querySelectorAll('button')) {
      const r = b.getBoundingClientRect()
      const compacta = b.matches('.kz-dig-tecla') && limite.width < 752
      if (r.width && (r.width < (compacta ? 23.5 : 43.5) || r.height < 43.5))
        achados.add(`alvo ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    const { scrollWidth, scrollHeight } = document.documentElement
    if (scrollWidth > innerWidth) achados.add(`rola de lado ${scrollWidth - innerWidth}`)
    return { achados: [...achados].slice(0, 4), desce: scrollHeight - innerHeight }
  }, peca)
  rolagem[faixa] = Math.max(rolagem[faixa] ?? 0, desce)
  return achados
}
const chegou = (pg, tipo) =>
  pg
    .waitForFunction(
      (tipo) => document.querySelector('.kz-balao__caixa')?.getAttribute('data-resposta') === tipo,
      tipo,
      { timeout: 6000 },
    )
    .then(
      () => true,
      () => false,
    )

async function oficina(pg, m, erro) {
  await pg.waitForSelector('.kz-ofi-mesa', { timeout: 30_000 })
  const conferir = async (tipo) => {
    if (!(await apertar(pg, 'Conferir'))) erro('sem Conferir ligado')
    if (!(await chegou(pg, tipo)))
      erro(`esperava ${tipo} e veio ${(await olhar(pg)).resposta ?? 'nada'}`)
  }
  const naTela = async (onde) => {
    for (const x of await medir(pg, '.kz-ofi', m.faixa)) erro(`${onde}: ${x}`)
  }
  await naTela('início')
  const inicio = await olhar(pg)
  if (inicio.resposta) erro('abriu respondida')
  if (!inicio.texto || /undefined|NaN/.test(inicio.texto)) erro(`pedido "${inicio.texto}"`)
  const errada = outraEscolha(await quadro(pg), m.escolha)
  if (errada) await escolher(pg, errada)
  await conferir('quase')
  const quase = await olhar(pg)
  if (m.faixa !== 'faisca' && !quase.rever && !quase.linhas.includes('rever'))
    erro('não mostra o que rever')
  if (!quase.botoes.includes('Tentar de novo')) erro('sem Tentar de novo')
  await naTela('erro')
  await escolher(pg, m.escolha)
  const meio = await olhar(pg)
  if (meio.resposta || meio.linhas.includes('rever')) erro('a resposta ficou depois de mexer')
  await naTela('meio')
  await conferir('certa')
  const certa = await olhar(pg)
  if (certa.linhas.includes('rever')) erro('certa com linha a rever')
  if (certa.botoes.includes('Conferir')) erro('Conferir continua depois de acertar')
  await naTela('certa')
  if (!(await apertar(pg, 'Fazer de novo'))) erro('sem Fazer de novo')
  await pg.waitForTimeout(80)
  const outra = await olhar(pg)
  if (outra.resposta || outra.texto !== inicio.texto) erro('Fazer de novo não voltou ao pedido')
  await escolher(pg, m.escolha)
  await conferir('certa')
}
async function digitacao(pg, m, erro) {
  await pg.waitForSelector('.kz-dig-letra', { timeout: 30_000 })
  const feitas = () => pg.locator('.kz-dig-letra[data-estado="feita"]').count()
  const letras = await pg.evaluate(() =>
    [...document.querySelectorAll('.kz-dig-letra')].map((l) => l.textContent || ' '),
  )
  await tecla(pg, /^[qáàãâ]$/i.test(letras[0]) ? 'z' : 'q')
  if (!(await chegou(pg, 'quase'))) erro('a tecla trocada não foi avisada')
  if (await feitas()) erro('a tecla trocada andou')
  for (const [i, letra] of letras.entries()) {
    // Depois da troca inicial, só o desafio final ainda precisa da Dica.
    // Acertar apaga a pista anterior, inclusive quando a letra se repete.
    const guia = await pg.evaluate(() => {
      const maos = [...document.querySelectorAll('.kz-dig-mao')]
      const som = document.querySelector('.kz-dig-sons').getBoundingClientRect()
      const visiveis =
        maos.length === 2 &&
        maos.every((mao) => {
          const r = mao.getBoundingClientRect()
          return (
            r.width > 0 &&
            r.height > 0 &&
            (r.right <= som.left ||
              r.left >= som.right ||
              r.top >= som.bottom ||
              r.bottom <= som.top)
          )
        })
      const acesas = [...document.querySelectorAll('.kz-dig-tecla[data-da-vez]')]
      const marcas = [...document.querySelectorAll('.kz-dig-mao [data-dedo-ativo]')]
      const cores = acesas.map((tecla) => tecla.style.getPropertyValue('--dedo').trim()).sort()
      const dedos = marcas.map((marca) => marca.getAttribute('fill')).sort()
      return { visiveis, acendeu: acesas.length > 0, combinam: cores.join() === dedos.join() }
    })
    if (!guia.visiveis || !guia.combinam) erro(`mãos ou indicação do dedo na tecla ${letra}`)
    if (
      guia.acendeu !== ((m.nivel === 1 && m.faixa !== 'visionario') || (i === 0 && m.nivel !== 4))
    )
      erro(`pista fora de hora na posição ${i} do nível ${m.nivel}`)
    await tecla(pg, m.faixa === 'faisca' ? letra.toLowerCase() : letra)
  }
  if (!(await chegou(pg, 'certa'))) erro('não passou')
  if ((await feitas()) !== letras.length) erro('faltou letra')
  const { botoes } = await olhar(pg)
  if (botoes.includes('Conferir')) erro('tem Conferir')
  if (lugar === 'bib') {
    await pg.locator('[data-avanco-digitacao]:focus').waitFor({ timeout: 3000 })
  }
  for (const x of await medir(pg, '.kz-dig', m.faixa)) erro(`fim: ${x}`)
  if (!(await apertar(pg, 'Fazer de novo'))) return erro('sem Fazer de novo')
  await pg.waitForFunction(
    () =>
      document.querySelector('.kz-dig-letra') &&
      !document.querySelector('.kz-dig-letra[data-estado="feita"]') &&
      !document.querySelector('.kz-balao__caixa[data-resposta="certa"]'),
    undefined,
    { timeout: 3000 },
  )
}

const jogar = pratica === 'oficina' ? oficina : digitacao
const livres = []
const usos = new WeakMap()
let feitas = 0
const comeco = Date.now()
await emLotes(lista, 4, async (m) => {
  const pg = livres.pop() ?? (await cx.newPage())
  const erros = new Set()
  pg.removeAllListeners('pageerror')
  pg.on('pageerror', (e) => erros.add(e.message.slice(0, 160)))
  try {
    await pg.goto(endereco(base, m, lugar === 'aula' ? { modo: 'aula' } : {}))
    await jogar(pg, m, (texto) => erros.add(texto))
  } catch (e) {
    erros.add(e.message.split('\n')[0].slice(0, 160))
  }
  if (erros.size) ruins.push(`${m.faixa} ${m.a}/${m.r} [${m.escolha}]: ${[...erros].join(' / ')}`)
  // Um processo de renderização avariado não deve contaminar o restante do lote.
  const total = (usos.get(pg) ?? 0) + 1
  usos.set(pg, total)
  if (erros.size || pg.isClosed() || total >= 12) await pg.close().catch(() => {})
  else livres.push(pg)
  if (++feitas % 25 === 0) console.log(`${feitas} de ${lista.length}`)
})
await fechar()
const segundos = Math.round((Date.now() - comeco) / 1000)
console.log(
  `${pratica} ${medida} ${lugar} ${fatia}: ${lista.length - ruins.length} de ${lista.length} certas em ${segundos} s; a página desce ${JSON.stringify(rolagem)}`,
)
for (const r of ruins) console.log(`::error::${r}`)
if (!lista.length || ruins.length) process.exitCode = 1
