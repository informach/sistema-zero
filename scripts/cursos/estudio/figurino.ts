import { join } from 'node:path'
import sharp, { type OverlayOptions } from 'sharp'

// As provas usam os desenhos de produção, sem mudar o tamanho relativo dos atores.
const destino = process.argv[2]
if (!destino) throw new Error('Indique a pasta das provas visuais.')
const atores = [
  ['helena', 'Helena'],
  ['julio', 'Júlio'],
  ['debora', 'Débora'],
  ['andre', 'André'],
  ...['crianca', 'inventor', 'arquiteto', 'visionario'].flatMap((faixa, i) => {
    const grupo = ['Criança', 'Inventor', 'Arquiteto', 'Visionário'][i]
    return [
      [`debinha-${faixa}`, `Debinha · ${grupo}`],
      [`dede-${faixa}`, `Dedé · ${grupo}`],
    ]
  }),
]
const golas: OverlayOptions[] = []
const cinturas: OverlayOptions[] = []
const fundo = '#e4f3fd'
for (const [i, [id, nome]] of atores.entries()) {
  const svg = await Bun.file(join('art/aulas/flat-2d/prototipos', `${id}.svg`)).text()
  const ombro = Number(svg.match(/data-shoulder-y="([\d.]+)"/)?.[1])
  const quadril = Number(
    svg.match(/data-part="coxa-e" transform="translate\([\d.]+ ([\d.]+)\)"/)?.[1],
  )
  if (!ombro || !quadril) throw new Error(`Pivô ausente em ${id}`)
  const base = await sharp(Buffer.from(svg), { density: 144 })
    .flatten({ background: fundo })
    .png()
    .toBuffer()
  if (id === 'helena')
    await sharp(base)
      .extract({ left: 156, top: 0, width: 648, height: 1480 })
      .png()
      .toFile(join(destino, 'helena.png'))
  const left = (i % 4) * 408
  const top = Math.floor(i / 4) * 358
  const label = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="46"><text x="200" y="29" text-anchor="middle" fill="#183852" font-family="Arial" font-size="22" font-weight="bold">${nome}</text></svg>`,
  )
  for (const [folha, y] of [
    [golas, ombro],
    [cinturas, quadril],
  ] as const) {
    const input = await sharp(base)
      .extract({ left: 280, top: Math.round(y * 2 - 151), width: 400, height: 302 })
      .png()
      .toBuffer()
    folha.push({ input, left, top }, { input: label, left, top: top + 302 })
  }
}
for (const [nome, folha] of Object.entries({ golas, cinturas })) {
  await sharp({ create: { width: 1624, height: 1066, channels: 3, background: '#ffffff' } })
    .composite(folha)
    .png()
    .toFile(join(destino, `${nome}.png`))
}
