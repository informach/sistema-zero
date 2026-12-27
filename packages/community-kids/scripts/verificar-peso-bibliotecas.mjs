// bun packages/community-kids/scripts/verificar-peso-bibliotecas.mjs
// Mede as dependências iniciais, inclusive blocos compartilhados, sem somar as
// importações sob demanda. O tamanho transferido deve ser medido no Next publicado.
import { basename, resolve } from 'node:path'

const rotas = [
  '[libraryId]/library-activities.tsx',
  'atividade/[activityId]/activity-sheet.tsx',
  'tentativa/[attemptId]/attempt-player.tsx',
  '../../../components/kids/jogos/demonstracao.tsx',
  '../../../components/kids/computacao/mapa.tsx',
  '../../../components/kids/construtor/matematica/mapa.tsx',
  '../../../components/kids/bibliotecas/mapa-da-vila.tsx',
  '../../../components/kids/bibliotecas/mapa-das-financas.tsx',
]
const acervo =
  /(?:activity-games\/(?:[^/]*-cenas|vila-(?:intermediario|avancado))|construtor-financeira\/[^/]+|construtor\/matematica\/(?!ids-)[^/]+)\.json$/
for (const rota of rotas) {
  const entrada = resolve(import.meta.dir, '../src/app/(app)/bibliotecas', rota)
  const { metafile } = await Bun.build({
    entrypoints: [entrada],
    target: 'browser',
    splitting: true,
    minify: true,
    metafile: true,
    external: ['react', 'react-dom', 'next/*', 'server-only'],
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const arquivos = new Map(
    Object.entries(metafile.outputs).map(([nome, bloco]) => [basename(nome), bloco]),
  )
  const inicial = Array.from(arquivos.values()).find(
    (bloco) => bloco.entryPoint && resolve(bloco.entryPoint) === entrada,
  )
  if (!inicial) throw Error(`Entrada ausente: ${rota}`)
  const lidos = new Set()
  const indevidos = new Set()
  function medir(bloco) {
    if (lidos.has(bloco)) return 0
    lidos.add(bloco)
    let total = 0
    for (const [nome, uso] of Object.entries(bloco.inputs)) {
      total += uso.bytesInOutput
      // A validação da partida usa o registro de laboratórios. Mapas e
      // fichas comuns só precisam dos esquemas pequenos do catálogo.
      if (
        /\/(?:vila\/art|explorador\/[^/]+-vila)\.json$/.test(nome) ||
        acervo.test(nome) ||
        (!rota.startsWith('tentativa/') && nome.includes('/activity-labs/'))
      )
        indevidos.add(nome)
    }
    for (const ref of bloco.imports) {
      if (ref.external || ref.kind === 'dynamic-import') continue
      const seguinte = arquivos.get(basename(ref.path))
      if (!seguinte) throw Error(`Bloco ausente: ${ref.path}`)
      total += medir(seguinte)
    }
    return total
  }
  const bytes = medir(inicial)
  console.log(rota, bytes, 'bytes antes da compressão')
  if (indevidos.size) throw Error(`Acervos completos na entrada: ${[...indevidos].join(', ')}`)
}
