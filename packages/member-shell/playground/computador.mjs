/**
 * A página solta do computador das atividades, com o CSS de verdade do Kids.
 * `bun playground/computador.mjs [arquivos.json...]`: escreve `.cache/computador/index.html`. Sem
 * arquivos, usa as bibliotecas do Construtor. Aceita também manifesto de aula e de desafio.
 * `--pratica=<digitacao|empreendedorismo>`: as bibliotecas, as aulas e os desafios da matéria, nas sete faixas.
 *
 * `--aulas=<faixa>=<glob dos manifestos>` (pode repetir) monta, em `.cache/aulas`, uma página por
 * atividade do "Faça você" de qualquer curso: é o que o `palavras.mjs` percorre. Com `--inteiras`, uma
 * página por aula, com todas as rodadas, e `<faixa>/dois`: as duas primeiras aulas na mesma parte.
 */
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Glob } from 'bun'

const pacote = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kids = resolve(pacote, '../community-kids')
const deAulas = process.argv
  .filter((a) => a.startsWith('--aulas='))
  .map((a) => a.slice(8).split('='))
const inteiras = process.argv.includes('--inteiras')
const saida = resolve(pacote, deAulas.length ? '.cache/aulas' : '.cache/computador')
await mkdir(saida, { recursive: true })
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const pasta = resolve(pacote, '../../docs/aulas-interativas/construtor/simuladores/bibliotecas')
const pratica = process.argv.find((a) => a.startsWith('--pratica='))?.slice(10)
if (pratica !== undefined) {
  if (!['digitacao', 'empreendedorismo'].includes(pratica)) throw Error('Prática desconhecida')
  // O Glob do Bun não expande chaves aninhadas. Uma busca vazia não pode cair nas
  // missões do Construtor e deixar as rodadas das outras faixas sem conferência.
  const conteudo = resolve(pacote, '../../docs/aulas-interativas')
  const arquivosDaPratica = [
    `*/bibliotecas/${pratica}/{basico,intermediario,avancado}.json`,
    `*/${pratica}/nativo/aula-*.manifesto.json`,
    `*/${pratica}/avaliacoes/*-desafio-final.json`,
  ].flatMap((padrao) => {
    const parte = [...new Glob(padrao).scanSync(conteudo)]
    if (!parte.length) throw Error(`Nenhum arquivo encontrado para ${padrao}`)
    return parte
  })
  pedidos.push(...arquivosDaPratica.sort().map((a) => resolve(conteudo, a)))
}
const arquivos = pedidos.length
  ? pedidos.map((a) => resolve(a))
  : [...new Glob('*.json').scanSync(pasta)].map((a) => resolve(pasta, a))

const missoes = []
for (const arquivo of deAulas.length ? [] : arquivos) {
  const { activities, blocks = [] } = await Bun.file(arquivo).json()
  // As rodadas de uma aula entram soltas, como as da biblioteca.
  const nome = arquivo.replaceAll('\\', '/').split('/').slice(-4).join('-').replace(/\..*$/, '')
  for (const b of blocks)
    for (const [i, { interaction }] of (b.content?.activity?.momentos ?? []).entries())
      if (interaction.config?.mechanic === 'simulador')
        missoes.push({ ...interaction, arquivo: nome, chave: b.key, rodada: i + 1 })
  for (const a of activities ?? [])
    for (const variante of a.content.variants)
      for (const [i, passo] of variante.steps.entries()) {
        const { interaction } = passo.workspace ?? {}
        if (interaction?.config?.mechanic !== 'simulador') continue
        const { prompt, hints, config, solution } = interaction
        missoes.push({
          arquivo: basename(arquivo, '.json'),
          chave: a.key,
          rodada: i + 1,
          prompt,
          hints,
          config,
          solution,
        })
      }
}

/** As aulas que usam o computador: `?aula=computacao/aula-8&parte=3`. */
const cursos = resolve(pacote, '../../docs/aulas-interativas/construtor/simuladores/cursos')
const aulas = []
for (const [faixa, glob] of deAulas)
  for (const arquivo of [
    ...new Glob(glob).scanSync({ cwd: resolve(pacote, '../..'), dot: true }),
  ].sort()) {
    const { title, blocks, sections } = await Bun.file(resolve(pacote, '../..', arquivo)).json()
    const curso = arquivo.replaceAll('\\', '/').replace('.manifesto.json', '').split('/').slice(-3)
    if (inteiras) {
      const b = blocks.find((x) => x.content?.activity?.momentos)
      const parte = sections.findIndex((x) => x.blockKeys.includes(b?.key)) + 1
      if (b)
        aulas.push({
          aula: `${faixa}/${curso.join('/')}`,
          parte,
          faixa,
          title,
          blocks: [b],
          sections,
        })
      continue
    }
    for (const b of blocks)
      for (const [i, momento] of (b.content?.activity?.momentos ?? []).entries()) {
        const parte = sections.findIndex((x) => x.blockKeys.includes(b.key)) + 1
        const so = {
          ...b,
          content: { ...b.content, activity: { ...b.content.activity, momentos: [momento] } },
        }
        const aula = `${faixa}/${curso.join('/')}/${b.key}/${i + 1}`
        aulas.push({ aula, parte, faixa, title, blocks: [so], sections })
      }
  }
if (inteiras)
  for (const faixa of new Set(deAulas.map(([f]) => f))) {
    const [a, b] = aulas.filter((x) => x.faixa === faixa)
    if (!b) continue
    const [um, dois] = [a.blocks[0], { ...b.blocks[0], key: `${b.blocks[0].key}-2` }]
    const sections = [{ key: 'dois', title: a.title, blockKeys: [um.key, dois.key] }]
    aulas.push({
      aula: `${faixa}/dois`,
      parte: 1,
      faixa,
      title: a.title,
      blocks: [um, dois],
      sections,
    })
  }
for (const arquivo of deAulas.length || pratica
  ? []
  : [...new Glob('*/*.manifesto.json').scanSync(cursos)].sort()) {
  const { title, blocks, sections } = await Bun.file(resolve(cursos, arquivo)).json()
  const aula = arquivo.replaceAll('\\', '/').replace('.manifesto.json', '')
  aulas.push({ aula, faixa: 'construtor', title, blocks, sections })
  if (pedidos.length) continue
  let rodada = 0
  for (const b of blocks)
    for (const { interaction } of b.content?.activity?.momentos ?? []) {
      if (interaction.config.mechanic !== 'simulador') continue
      const { prompt, hints, config, solution } = interaction
      rodada += 1
      missoes.push({ arquivo: 'aula', chave: aula, rodada, prompt, hints, config, solution })
    }
}

const visual = async () => {
  const twPath = Bun.resolveSync('@tailwindcss/postcss', kids)
  const postcss = createRequire(twPath)('postcss')
  const tailwind = (await import(twPath)).default
  const fonte = resolve(kids, 'src/app/globals.css')
  const { css } = await postcss([tailwind({ base: kids })]).process(await Bun.file(fonte).text(), {
    from: fonte,
  })
  await Bun.write(resolve(saida, 'kids.css'), css)
}
/** Os editores moram em outros blocos da aula: aqui viram um módulo vazio, e a página fica leve. */
const semEditores = {
  name: 'sem-editores',
  setup(build) {
    const filter = /^@sistemazero\/(studio(?!\/arte)|pinta|molda|molda-cenarios|pensa)(\/|$)/
    build.onResolve({ filter }, ({ path }) => ({ path, namespace: 'vazio' }))
    build.onLoad({ filter: /.*/, namespace: 'vazio' }, () => ({
      contents: 'const nada = () => null; module.exports = new Proxy({}, { get: () => nada })',
      loader: 'js',
    }))
  },
}
const codigo = async () => {
  const build = await Bun.build({
    entrypoints: [resolve(pacote, 'playground/computador-entry.tsx')],
    target: 'browser',
    outdir: saida,
    minify: true,
    plugins: [semEditores],
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  if (!build.success) throw new AggregateError(build.logs, 'A página da amostra não montou')
}
await Promise.all([process.argv.includes('--so-codigo') ? null : visual(), codigo()])
await Bun.write(
  resolve(saida, 'missoes.js'),
  `window.MISSOES=${JSON.stringify(missoes)};window.AULAS=${JSON.stringify(aulas)}`,
)
await Bun.write(
  resolve(saida, 'index.html'),
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width" /><title>O computador das atividades</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Nunito:wght@700;800;900&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="kids.css" />
<style>html{--font-baloo:"Baloo 2";--font-nunito:Nunito}body{margin:0;font-family:var(--font-nunito),sans-serif}
.pagina-do-pc{display:flex;width:100%}.pagina-do-pc>main{flex:1;min-width:0}
.pagina-do-pc>aside{width:var(--fx-menu);flex:none;background:#0f1a33}
@media (width<64rem){.pagina-do-pc{display:block;padding-block:var(--kids-topo) var(--kids-barra);background:#0f1a33}.pagina-do-pc>aside{display:none}}</style>
<script>window.process={env:{NODE_ENV:"production"}}</script>
</head><body><div id="app" style="display:flex;flex-direction:column;min-height:100dvh"></div>
<script src="missoes.js"></script><script type="module" src="computador-entry.js"></script></body></html>`,
)
console.log(`${missoes.length} rodadas e ${aulas.length} aulas em ${resolve(saida, 'index.html')}`)
