/** Chamado por `bun run pecas:amostra --conferir`. Mede as peças ao lado das fichas do design system. */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const UI = join(dirname(fileURLToPath(import.meta.url)), '..')
const RAIZ = join(UI, '../..')
const DS = join(RAIZ, 'docs/propostas/padrao-plataforma-2026-12-24/design-system/project')
const SAIDA = join(UI, '.cache/pecas')
const { chromium } = createRequire(join(RAIZ, 'packages/funnel/package.json'))('playwright')
const so = process.argv.slice(2)
mkdirSync(SAIDA, { recursive: true })

/** Peça do design system → peça do código. O texto do exemplo casa uma com a outra. */
const PARES = [
  ['.bt', '.kz-botao'],
  ['.qd', '.kz-quadrado'],
  ['.ou', '.kz-ouvir'],
  ['.pi', '.kz-selo'],
  ['.abas', '.kz-abas'],
  ['.abas button', '.kz-abas button'],
  ['.campo input', '.kz-campo__caixa'],
  ['.ba', '.kz-balao__caixa'],
  ['.t1', '.kz-titulo'],
  ['.t2', '.kz-secao'],
  ['.t3', '.kz-nome'],
  ['.carta', '.kz-carta'],
  ['.la', '.kz-ladrilho'],
  ['.menu a', '.kz-menu__item'],
  ['.chave', '.kz-chave'],
]

/** Roda no navegador. */
const medir = ([escopo, pares, lado]) => {
  /** Peça só com desenho: vale o nome falado ou o texto de quem a contém. */
  const nomeDoVizinho = (e) =>
    e.getAttribute('aria-label') ||
    (e.closest('button, a') ?? e.parentElement).textContent.trim() ||
    ''
  return [...document.querySelectorAll(`${escopo} [data-band]`)].flatMap((faixa) =>
    pares.flatMap(([ds, codigo], i) =>
      [...faixa.querySelectorAll(lado === 'ds' ? ds : codigo)]
        .filter((e) => e.getClientRects().length && !e.matches('.foco, .apertado'))
        .map((e) => {
          const estilo = getComputedStyle(e)
          return {
            faixa: faixa.dataset.band,
            par: i,
            texto: ((e.textContent || e.value || '').trim() || nomeDoVizinho(e)).slice(0, 40),
            altura: Math.round(e.getBoundingClientRect().height),
            letra: Math.round(Number.parseFloat(estilo.fontSize)),
            canto: Math.round(
              Math.min(
                Number.parseFloat(estilo.borderTopLeftRadius),
                e.getBoundingClientRect().height / 2,
              ),
            ),
            fundo: estilo.backgroundColor,
            cor: estilo.color,
            sombra: estilo.boxShadow,
          }
        }),
    ),
  )
}

const navegador = await chromium.launch()
const contexto = await navegador.newContext({ viewport: { width: 1240, height: 900 } })
const amostra = await contexto.newPage()
await amostra.goto(pathToFileURL(join(SAIDA, 'index.html')).href)
await amostra.evaluate(() => document.fonts.ready)
const ficha = await contexto.newPage()
const bundle = readFileSync(join(DS, 'components/bundle.css'), 'utf8')
const {
  name: _nome,
  version: _versao,
  type: _letras,
  ...grupos
} = JSON.parse(readFileSync(join(DS, 'tokens.json'), 'utf8'))
const tokens = `:root{${Object.values(grupos)
  .flatMap((grupo) => grupo.tokens)
  .map((t) => `--${t.name}:${t.value.replace(/\{([\w-]+)\}/g, 'var(--$1)')}`)
  .join(';')}}`
const nomes = await amostra.$$eval('main > section', (s) => s.map((e) => e.id))
let diferencas = 0
for (const nome of nomes.filter((n) => !so.length || so.includes(n))) {
  await amostra.locator(`#${nome}`).screenshot({ path: join(SAIDA, `${nome}.png`) })
  const arquivo = join(DS, 'components', nome, 'preview.html')
  if (!existsSync(arquivo)) continue
  await ficha.setContent(
    `<!doctype html><html data-theme="jovens"><style>${tokens}</style><style>${bundle}</style><body>${readFileSync(arquivo, 'utf8')}</body></html>`,
    { waitUntil: 'domcontentloaded' },
  )
  await ficha.evaluate(() => document.fonts.ready)
  /* A mesma largura da ficha, para o texto quebrar no mesmo lugar. */
  const largura = await ficha.evaluate(
    () => document.querySelector('.cel .fx')?.getBoundingClientRect().width ?? 520,
  )
  await amostra.evaluate(
    ([id, w]) => {
      for (const e of document.querySelectorAll(`#${id} .exemplos`)) e.style.width = `${w}px`
    },
    [nome, largura],
  )
  const doDs = await ficha.evaluate(medir, ['body', PARES, 'ds'])
  const doCodigo = await amostra.evaluate(medir, [`#${nome}`, PARES, 'codigo'])
  const linhas = new Map()
  let casadas = 0
  for (const a of doDs) {
    const b = doCodigo.find((c) => c.faixa === a.faixa && c.par === a.par && c.texto === a.texto)
    if (!b) continue
    casadas++
    for (const campo of ['altura', 'letra', 'canto', 'fundo', 'cor', 'sombra']) {
      const igual =
        typeof a[campo] === 'number' ? Math.abs(a[campo] - b[campo]) <= 1 : a[campo] === b[campo]
      if (igual) continue
      const chave = `${PARES[a.par][1]} "${a.texto}" ${campo}`
      linhas.set(chave, [...(linhas.get(chave) ?? []), `${a.faixa} ${a[campo]}→${b[campo]}`])
    }
  }
  diferencas += linhas.size
  console.log(`${nome}: ${casadas} peças comparadas, ${linhas.size} diferença(s)`)
  for (const [chave, faixas] of linhas) console.log(`   ${chave}: ${faixas.join(' | ')}`)
}
await navegador.close()
console.log(diferencas ? `${diferencas} diferença(s) do design system` : 'Igual ao design system')
