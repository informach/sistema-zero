import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { arquivosDoPacote } from '../src/components/kids/computacao/arquivos'
import { niveisDeComputacao } from '../src/components/kids/computacao/catalogo'
import { jogoPublico, molduraPublica } from '../src/components/kids/computacao/recursos-publicos'

// Só arquivos locais do acervo público. Sem servidor, cookies, histórico ou credenciais.
const raiz = fileURLToPath(new URL('../public/', import.meta.url))
function arquivo(endereco: string) {
  const [caminho] = endereco.split('?')
  if (!caminho?.startsWith('/') || caminho.includes('..')) throw Error('Caminho de mapa inválido')
  return join(raiz, caminho)
}
const texto = (endereco: string) => readFile(arquivo(endereco), 'utf8')
async function dados(endereco: string) {
  const tipo = endereco.endsWith('.webp')
    ? 'image/webp'
    : endereco.endsWith('.woff2')
      ? 'font/woff2'
      : null
  if (!tipo) throw Error('Formato de arte inesperado: ' + endereco)
  return 'data:' + tipo + ';base64,' + (await readFile(arquivo(endereco), 'base64'))
}

export async function gerarMapas(destino = raiz) {
  const feitos = new Set<string>()
  const { signal } = new AbortController()
  let imagensComuns: string | undefined
  for (const nivel of niveisDeComputacao) {
    const caminhos = arquivosDoPacote(nivel)
    const legado = arquivosDoPacote(nivel, true)
    const jogo = await jogoPublico(nivel, dados, texto)
    const mudou = caminhos.jogo !== legado.jogo
    await mkdir(dirname(join(destino, caminhos.jogo)), { recursive: true })
    // A aba anterior ainda lê v1. A nova edição da Faísca transmite os cinco
    // retratos uma vez por faixa, sem outro pedido nem recursos de outra idade.
    if (mudou) {
      await mkdir(dirname(join(destino, legado.jogo)), { recursive: true })
      await writeFile(join(destino, legado.jogo), JSON.stringify(jogo))
      const imagens = JSON.stringify(jogo.images)
      imagensComuns ??= imagens
      if (imagens !== imagensComuns) throw Error('As imagens dos níveis da Faísca divergiram.')
    }
    if (!feitos.has(caminhos.moldura)) {
      const comum = await molduraPublica(nivel, signal, dados, texto)
      if (mudou) await writeFile(join(destino, legado.moldura), JSON.stringify(comum))
      await writeFile(
        join(destino, caminhos.moldura),
        JSON.stringify(mudou ? { ...comum, retratos: jogo.images } : comum),
      )
      feitos.add(caminhos.moldura)
    }
    await writeFile(
      join(destino, caminhos.jogo),
      JSON.stringify(mudou ? { ...jogo, images: [] } : jogo),
    )
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await gerarMapas()
