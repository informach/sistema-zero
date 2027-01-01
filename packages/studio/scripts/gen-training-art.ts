// Artes originais
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

import sharp from 'sharp'

// A arte oficial tem uma fonte autoral; o JSON só empacota seus bytes para a prévia sem rede.
async function official(pose: 'speaking' | 'celebrating' | 'happy' | 'thinking', mini = false) {
  const source = '../community-kids/public/zappy/' + pose + '.webp'
  const bytes = readFileSync(new URL('../' + source, import.meta.url))
  const packed = mini
    ? await sharp(bytes).resize(192).webp({ quality: 80, effort: 4 }).toBuffer()
    : bytes
  return {
    source,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    dataUrl: 'data:image/webp;base64,' + packed.toString('base64'),
  }
}
// A paleta precisa só da miniatura de fala. A comemoração acompanha o carregamento do jogo.
for (const file of ['art.generated.json', 'visual/celebration.generated.json']) {
  // Cópia em tamanho original para editar. No palco, quatro poses na resolução de exibição.
  const data =
    file === 'art.generated.json'
      ? await official('speaking')
      : {
          speaking: await official('speaking', true),
          happy: await official('happy', true),
          thinking: await official('thinking', true),
          celebrating: await official('celebrating', true),
        }
  const output = new URL('../src/official-extensions/training-game/' + file, import.meta.url)
  const content = JSON.stringify(data, null, 2) + '\n'
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8') !== content)
      throw Error(
        'Arte oficial do treino desatualizada: rode scripts/gen-training-art.ts no pacote studio.',
      )
  } else writeFileSync(output, content)
}
console.log('Quatro poses oficiais do Zappy no jogo e original para o Pinta.')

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
