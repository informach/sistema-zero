import { readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { ManifestoDoClienteSchema } from '@sistemazero/arquipelago-contracts'

// Soma os bytes de JavaScript antes da compressão HTTP. Imports dinâmicos
// só entram pelo ponto de partida explícito de cada experiência.
const pasta = resolve(process.argv[2] ?? 'dist/cliente')
const manifesto = ManifestoDoClienteSchema.parse(
  JSON.parse(readFileSync(resolve(pasta, 'manifesto.json'), 'utf8')),
)
const fontes = new Map<string, string[]>()
for (const mapa of readdirSync(pasta).filter((n) => n.endsWith('.js.map'))) {
  const { sources }: { sources: string[] } = JSON.parse(readFileSync(resolve(pasta, mapa), 'utf8'))
  fontes.set(resolve(pasta, mapa.slice(0, -4)), sources)
}
function localizar(fim: RegExp) {
  for (const [nome, sources] of fontes) if (sources.some((s) => fim.test(s))) return nome
  throw Error('Módulo ausente no mapa de fontes ' + fim)
}
const scan = new Bun.Transpiler({ loader: 'js' })
function medir(...raizes: string[]) {
  const vistos = new Set<string>()
  let bytes = 0
  function visitar(p: string) {
    if (vistos.has(p)) return
    vistos.add(p)
    const js = readFileSync(p, 'utf8')
    bytes += Buffer.byteLength(js)
    for (const { path, kind } of scan.scanImports(js))
      if (path.startsWith('.') && kind === 'import-statement') visitar(resolve(dirname(p), path))
  }
  for (const raiz of raizes) visitar(raiz)
  return { vistos, bytes }
}
const entrada = resolve(pasta, manifesto.entrada)
const ilhas = localizar(/\/aventura\/ilhas\.[jt]s$/)
const classico = localizar(/\/classico\.tsx$/)
const inspecao = localizar(/\/aventura\/inspecao\.[jt]s$/)
const catalogo = localizar(/\/morada\/catalog\.generated\.ts$/)
const inicial = medir(entrada),
  aventura = medir(entrada, ilhas)
if (
  inicial.vistos.has(ilhas) ||
  aventura.vistos.has(catalogo) ||
  aventura.vistos.has(classico) ||
  aventura.vistos.has(inspecao)
)
  throw Error('O pacote inicial antecipou uma carga sob demanda')
console.log(
  JSON.stringify({
    versao: manifesto.versao,
    entrada: inicial.bytes,
    aventura: aventura.bytes,
    classico: medir(entrada, classico).bytes,
    inspecao: medir(entrada, ilhas, inspecao).bytes - aventura.bytes,
  }),
)
