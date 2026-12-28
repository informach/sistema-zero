import { join } from 'node:path'
import postcss, { type Container } from 'postcss'

/**
 * A moldura dos jogos que não são React: o código das peças, para os iframes, e só as regras do
 * `pecas.css` que elas usam. Quem confere se está em dia é `tests/kids/moldura-gerada.test.ts`.
 */
const kids = join(import.meta.dir, '../src/kids')
export const PASTA_DA_MOLDURA = join(kids, 'moldura/gerada')

async function codigo(): Promise<string> {
  const { success, outputs, logs } = await Bun.build({
    entrypoints: [join(kids, 'moldura/no-jogo.ts')],
    target: 'browser',
    format: 'iife',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const [saida] = outputs
  if (!success || !saida) throw new AggregateError(logs, 'A moldura não empacotou')
  // Um `</script>` dentro do código fecharia a etiqueta que o carrega.
  return (await saida.text()).trim().replaceAll('</script', '<\\/script')
}

const CLASSE = /\.(kz-[\w-]+)/g
const classesDe = (texto: string) => Array.from(texto.matchAll(CLASSE), ([, nome = '']) => nome)

/** O seletor vale se tudo o que ele exige existe na moldura. O que ele recusa (`:not`) não conta. */
function serve(seletor: string, usadas: ReadonlySet<string>): boolean {
  const exige = seletor.replaceAll(/:not\((?:[^()]|\([^()]*\))*\)/g, '')
  const listas = Array.from(
    exige.matchAll(/:(?:is|where)\(((?:[^()]|\([^()]*\))*)\)/g),
    ([, dentro = '']) => dentro,
  )
  const fora = classesDe(exige.replaceAll(/:(?:is|where)\((?:[^()]|\([^()]*\))*\)/g, ''))
  const dentro = listas.map(classesDe).filter((nomes) => nomes.length)
  if (!fora.length && !dentro.length) return false
  return (
    fora.every((nome) => usadas.has(nome)) &&
    dentro.every((nomes) => nomes.some((nome) => usadas.has(nome)))
  )
}

function peneirar(no: Container, usadas: ReadonlySet<string>) {
  no.each((filho) => {
    if (filho.type === 'comment') filho.remove()
    else if (filho.type === 'rule') {
      const ficam = filho.selectors.filter((seletor) => serve(seletor, usadas))
      if (!ficam.length) filho.remove()
      else {
        filho.selectors = ficam
        filho.walkComments((nota) => {
          nota.remove()
        })
      }
    } else if (filho.type === 'atrule' && filho.nodes && !filho.name.endsWith('keyframes')) {
      peneirar(filho, usadas)
      if (!filho.nodes.length) filho.remove()
    }
  })
}

async function regras(js: string): Promise<string> {
  const texto = await Bun.file(join(kids, 'pecas.css')).text()
  const escritas = Array.from(js.matchAll(/kz-[\w-]+/g), ([nome]) => nome)
  // `kz-botao--${papel}`: o código só traz o começo, e valem todas as que começam assim.
  const comecos = escritas.filter((nome) => nome.endsWith('-'))
  const usadas = new Set([
    ...escritas,
    ...classesDe(texto).filter((nome) => comecos.some((comeco) => nome.startsWith(comeco))),
  ])
  const folha = postcss.parse(texto)
  peneirar(folha, usadas)
  const pedidas = new Set<string>()
  folha.walkDecls(/^animation/, ({ value }) => {
    for (const nome of value.split(/[\s,]+/)) pedidas.add(nome)
  })
  folha.walkAtRules(/keyframes$/, (animacao) => {
    if (!pedidas.has(animacao.params)) animacao.remove()
  })
  const regua = postcss.parse(await Bun.file(join(kids, 'regua.css')).text())
  regua.walkComments((nota) => {
    nota.remove()
  })
  // O CSS acompanha cada jogo. Tire o espaço depois dos dois-pontos só nas declarações.
  for (const raiz of [regua, folha])
    raiz.walkDecls((decl) => {
      if (decl.raws.between === ': ') decl.raws.between = ':'
    })
  return `${regua}\n${folha}`
    .replaceAll(/\n\s*/g, '\n')
    .replaceAll(/\n{2,}/g, '\n')
    .trim()
}

export async function montarMoldura(): Promise<Record<'codigo.ts' | 'regras.ts', string>> {
  const js = await codigo()
  const css = await regras(js)
  const arquivo = (nome: string, nota: string, valor: string) =>
    `// Gerado por \`bun run moldura:gen\`. Não editar à mão.\n/** ${nota} */\nexport const ${nome} = ${JSON.stringify(valor)}\n`
  return {
    'codigo.ts': arquivo('CODIGO_DA_MOLDURA', 'Põe `moldura` no jogo do iframe.', js),
    'regras.ts': arquivo('REGRAS_DA_MOLDURA', 'A régua e o CSS das peças da moldura.', css),
  }
}
