// As fotos vêm do artefato da prova visual do GitHub. Sem navegador local.
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const dir = process.argv[2]
if (!dir) throw Error('Informe a pasta de fotos de treino-visual.ts')
const images: string[] = []
const count = readdirSync(dir).filter((name) => /^exemplo-\d+\.png$/.test(name)).length
if (!count) throw Error('A pasta precisa conter as capturas dos exemplos.')
for (let i = 0; i < count; i++) {
  const data = await sharp(join(dir, 'exemplo-' + i + '.png'))
    .resize({ width: 460, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer()
  images.push('data:image/webp;base64,' + data.toString('base64'))
}
writeFileSync(
  new URL('../src/official-extensions/training-game/covers.generated.json', import.meta.url),
  JSON.stringify(images, null, 2) + '\n',
)
