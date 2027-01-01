// Artes originais
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

// A arte oficial tem uma fonte autoral; o JSON só empacota seus bytes para a prévia sem rede.
function official(pose: 'speaking' | 'celebrating') {
  const source = '../community-kids/public/zappy/' + pose + '.webp'
  const bytes = readFileSync(new URL('../' + source, import.meta.url))
  return {
    source,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    dataUrl: 'data:image/webp;base64,' + bytes.toString('base64'),
  }
}
// A paleta precisa só da miniatura de fala. A comemoração acompanha o carregamento do jogo.
for (const [pose, file] of [
  ['speaking', 'art.generated.json'],
  ['celebrating', 'visual/celebration.generated.json'],
] as const) {
  const output = new URL('../src/official-extensions/training-game/' + file, import.meta.url)
  const content = JSON.stringify(official(pose), null, 2) + '\n'
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8') !== content)
      throw Error(
        'Arte oficial do treino desatualizada: rode scripts/gen-training-art.ts no pacote studio.',
      )
  } else writeFileSync(output, content)
}
console.log('Arte do treino idêntica ao Zappy oficial, sem transformação de imagem.')

const { READY_ART, readyArtValue } = await import('../src/official-extensions/training-game/art')
const index = new URL(
  '../src/official-extensions/training-game/picker.generated.json',
  import.meta.url,
)
const names =
  JSON.stringify(
    READY_ART.map((a) => ({ kind: a.kind, label: a.label, value: readyArtValue(a) })),
    null,
    2,
  ) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(index, 'utf8') !== names)
    throw Error('Atualize as opções da paleta com gen-training-art.ts')
} else writeFileSync(index, names)
