import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pacotesDaTela } from '../src/components/kids/computacao/arquivos'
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
  for (const nivel of niveisDeComputacao) {
    const { moldura, jogo } = pacotesDaTela(nivel)
    await mkdir(dirname(join(destino, jogo)), { recursive: true })
    if (!feitos.has(moldura)) {
      await writeFile(
        join(destino, moldura),
        JSON.stringify(await molduraPublica(nivel, signal, dados, texto)),
      )
      feitos.add(moldura)
    }
    await writeFile(join(destino, jogo), JSON.stringify(await jogoPublico(nivel, dados, texto)))
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await gerarMapas()
