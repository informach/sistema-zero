/**
 * Gera o que os 42 jogos do conteúdo do 4º e do 5º ano (paradas 26 a 39 dos três níveis) precisam
 * fora do core, a partir do catálogo em `packages/core/src/activity-games/catalog-construtor-ano*`:
 *
 * - a última parte de importação de cada nível (`importacao/matematica-construtor-<nivel>-NN.json`);
 * - as identidades delas em `composicao.json`;
 * - `ids-jogos-do-ano.generated.json` do Kids: a identidade de cada atividade, para o mapa reconhecer a biblioteca.
 *   A importação calcula a identidade pela chave (`stableUuid`, em
 *   `activity-manifests.repository.ts`), então ela é a mesma na staging e na produção.
 *
 * As partes anteriores (os 25 jogos do quadro) não são tocadas. `--check` só confere.
 * Rodar da raiz: `bun docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/gerar-jogos-do-ano.ts`.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { NivelDoConstrutor } from '../../../../../packages/core/src/activity-games/construtor-biblioteca'
import { atividadesDoAnoDoConstrutor } from '../../../../../packages/core/src/activity-games/manifests-construtor-ano'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests/schemas'

const check = process.argv.includes('--check')
const aqui = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url))
const biome = aqui('../../../../../node_modules/@biomejs/biome/bin/biome')
function formatar(path: string, valor: unknown) {
  const saida = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(valor, null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (saida.exitCode !== 0) throw new Error(new TextDecoder().decode(saida.stderr))
  return new TextDecoder().decode(saida.stdout)
}
function idEstavel(valor: string) {
  const digest = createHash('sha256').update(`activity-manifest-v1:${valor}`).digest('hex')
  const variante = ((Number.parseInt(digest.charAt(16), 16) & 3) | 8).toString(16)
  return `${digest.slice(0, 8)}-${digest.slice(8, 12)}-5${digest.slice(13, 16)}-${variante}${digest.slice(17, 20)}-${digest.slice(20, 32)}`
}

type Biblioteca = {
  sourceNamespace: string
  key: string
  contentVersion: number
  library: Record<string, unknown>
}
type Entrada = {
  id: string
  existentes: number
  novas: number
  experienciasNovas: number
  versaoDoConteudo?: number
  atividades: { namespace: string; key: string }[]
  arquivos: string[]
}
const PARTE: Readonly<Record<NivelDoConstrutor, number>> = {
  basico: 5,
  intermediario: 6,
  avancado: 4,
}
const nomeDaParte = (id: string, n: number) => `${id}-${String(n).padStart(2, '0')}.json`

const composicaoEm = aqui('composicao.json')
const composicao = JSON.parse(await readFile(composicaoEm, 'utf8')) as Entrada[]
const identidades: Record<string, string[]> = {}
const arquivos = new Map<string, string>()
for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
  const id = `matematica-construtor-${nivel}`
  const { activities: _, ...cabecalho } = JSON.parse(
    await readFile(aqui(`importacao/${nomeDaParte(id, 1)}`), 'utf8'),
  ) as Biblioteca & { activities: unknown }
  const atividades = atividadesDoAnoDoConstrutor(nivel)
  const nome = nomeDaParte(id, PARTE[nivel])
  const destino = aqui(`importacao/${nome}`)
  arquivos.set(
    destino,
    formatar(destino, ActivityManifestSchema.parse({ ...cabecalho, activities: atividades })),
  )
  const biblioteca = idEstavel(`library:${cabecalho.sourceNamespace}:${cabecalho.key}`)
  identidades[nivel] = atividades.map((a) =>
    idEstavel(`activity:${biblioteca}:${a.sourceNamespace}:${a.key}`),
  )
  const entrada = composicao.find((each) => each.id === id)
  if (!entrada) throw new Error(`A composição não tem ${id}.`)
  const novas = new Set(atividades.map((a) => a.key))
  const antes = entrada.atividades.filter((a) => !novas.has(a.key))
  Object.assign(entrada, {
    novas: antes.length - entrada.existentes - entrada.experienciasNovas + atividades.length,
    atividades: [
      ...antes,
      ...atividades.map((a) => ({ namespace: a.sourceNamespace, key: a.key })),
    ],
    arquivos: Array.from({ length: PARTE[nivel] }, (_, i) => nomeDaParte(id, i + 1)),
    // Daqui em diante o acervo é escrito à mão e por este gerador: os scripts antigos não o refazem.
    versaoDoConteudo: cabecalho.contentVersion,
  })
}
arquivos.set(composicaoEm, formatar(composicaoEm, composicao))
const noKids = aqui(
  '../../../../../packages/community-kids/src/components/kids/construtor/matematica/ids-jogos-do-ano.generated.json',
)
arquivos.set(noKids, formatar(noKids, identidades))

const fora: string[] = []
for (const [destino, texto] of arquivos) {
  if ((await readFile(destino, 'utf8').catch(() => null)) === texto) continue
  fora.push(destino)
  if (!check) await writeFile(destino, texto)
}
if (check && fora.length)
  throw new Error(`Fora do catálogo dos jogos (rode sem --check):\n${fora.join('\n')}`)
console.log(
  check
    ? 'As partes, a composição e as identidades correspondem ao catálogo dos jogos.'
    : `Escritos: ${fora.length ? fora.join('\n') : 'nada mudou'}`,
)
