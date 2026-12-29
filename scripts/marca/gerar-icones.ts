/**
 * Marca por área (proposta Família, 03/12/2026): leva os arquivos oficiais de
 * `packages/ui/assets/marca/` para o `public/marca/` do app de cada área e gera os favicons a
 * partir do ícone oficial (SVG → PNG pelo sharp/rsvg).
 *
 *   bun scripts/marca/gerar-icones.ts            (todas as áreas)
 *   bun scripts/marca/gerar-icones.ts escola     (só as áreas citadas)
 *
 * Saída por app: `public/marca/*.svg` (cópias exatas), `public/favicon-16x16.png`,
 * `public/favicon-32x32.png`, `public/apple-touch-icon.png` (180, fundo cheio: o iOS arredonda
 * sozinho e pintaria de preto o canto transparente), `public/android-chrome-{192x192,512x512}.png`
 * e `src/app/favicon.ico` (16, 32 e 48 em PNG dentro do ICO). O app Escola (`packages/escola`)
 * nasceu no lote A1 do Sistema Zero Escola (05/12/2026).
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import {
  BRAND_ICON_BACKGROUND,
  type BrandSystem,
  brandFilesOf,
  brandIconFile,
} from '../../packages/ui/src/lib/system-brand'

const ROOT = join(import.meta.dir, '..', '..')
const CANON = join(ROOT, 'packages', 'ui', 'assets', 'marca')

/** O app de cada área que já existe. */
export const BRAND_APPS: { system: BrandSystem; app: string }[] = [
  { system: 'familia', app: 'familia' },
  { system: 'kids', app: 'community-kids' },
  { system: 'escola', app: 'escola' },
]

async function png(svg: Buffer, size: number, background?: string): Promise<Buffer> {
  // densidade alta: o SVG tem 64 unidades; rasterizar a 72 dpi e ampliar borraria o desenho.
  let image = sharp(svg, { density: Math.max(72, Math.ceil((size / 64) * 72 * 2)) }).resize(
    size,
    size,
  )
  if (background) image = image.flatten({ background })
  return image.png({ compressionLevel: 9 }).toBuffer()
}

/** ICO com as imagens em PNG (aceito por todos os navegadores atuais). */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6 + images.length * 16)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  images.forEach(({ size, data }, index) => {
    const at = 6 + index * 16
    header.writeUInt8(size >= 256 ? 0 : size, at)
    header.writeUInt8(size >= 256 ? 0 : size, at + 1)
    header.writeUInt8(0, at + 2)
    header.writeUInt8(0, at + 3)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(data.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += data.length
  })
  return Buffer.concat([header, ...images.map((image) => image.data)])
}

function write(path: string, data: Buffer) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
  console.log(`  ${path.slice(ROOT.length + 1)}`)
}

/** Gera as áreas pedidas (todas, sem filtro). Área sem app é recusada antes de escrever. */
export async function generate(only: readonly string[] = []): Promise<void> {
  const unknown = only.filter((system) => !BRAND_APPS.some((entry) => entry.system === system))
  if (unknown.length > 0) throw new Error(`Área sem app: ${unknown.join(', ')}`)
  for (const { system, app } of BRAND_APPS) {
    if (only.length > 0 && !only.includes(system)) continue
    const pkg = join(ROOT, 'packages', app)
    console.log(`${system} → packages/${app}`)
    for (const file of brandFilesOf(system)) {
      const target = join(pkg, 'public', 'marca', file)
      mkdirSync(dirname(target), { recursive: true })
      copyFileSync(join(CANON, file), target)
    }
    console.log(`  public/marca/ (${brandFilesOf(system).length} arquivos)`)

    const svg = readFileSync(join(CANON, brandIconFile(system)))
    write(join(pkg, 'public', 'favicon-16x16.png'), await png(svg, 16))
    write(join(pkg, 'public', 'favicon-32x32.png'), await png(svg, 32))
    write(
      join(pkg, 'public', 'apple-touch-icon.png'),
      await png(svg, 180, BRAND_ICON_BACKGROUND[system]),
    )
    write(join(pkg, 'public', 'android-chrome-192x192.png'), await png(svg, 192))
    write(join(pkg, 'public', 'android-chrome-512x512.png'), await png(svg, 512))
    const sizes = [16, 32, 48]
    const images = await Promise.all(
      sizes.map(async (size) => ({ size, data: await png(svg, size) })),
    )
    write(join(pkg, 'src', 'app', 'favicon.ico'), ico(images))
  }
}

if (import.meta.main) await generate(process.argv.slice(2))
