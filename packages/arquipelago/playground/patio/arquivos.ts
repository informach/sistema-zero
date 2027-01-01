import { resolve } from 'node:path'
import { analisar } from '@sistemazero/arquipelago-contracts/patio/busca'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'

const pasta = process.env.PATIO_QA_DIR
const modelos = [
  'plataforma_friso_7x7',
  'muro_friso_7m',
  'bloco_01_pacote',
  'placa_pressao',
  'cerca_bambu_3_5m',
]
const estilos = [
  '../ui/src/styles/palettes/community.css',
  '../ui/src/kids/regua.css',
  '../ui/src/kids/pecas.css',
  'playground/patio/tela.css',
]
const fontes = ['baloo-2', 'nunito']
export async function arquivoPatio(nome: string) {
  if (nome === 'tela.css') {
    const css = await Promise.all(
      estilos.map((s) => Bun.file(resolve(import.meta.dir, '../..', s)).text()),
    )
    return new Response(css.join('\n'), { headers: { 'Content-Type': 'text/css' } })
  }
  for (const f of fontes)
    if (nome === `${f}.woff2`) {
      const peso = f === 'nunito' ? 900 : 800
      return new Response(
        Bun.file(
          resolve(
            import.meta.dir,
            '../../node_modules/@fontsource',
            f,
            'files',
            `${f}-latin-${peso}-normal.woff2`,
          ),
        ),
      )
    }
  if (nome === 'reserva')
    return new Response(
      Buffer.from(
        await Bun.file(
          resolve(import.meta.dir, '../../src/aventura/recursos/reserva.glb.gz'),
        ).arrayBuffer(),
      ).toString('base64'),
    )
  if (pasta && modelos.some((m) => nome === `${m}.glb`)) {
    const file = Bun.file(resolve(pasta, nome))
    if (await file.exists()) return new Response(file)
  }
  return new Response(null, { status: 404 })
}

export function compilarPatio() {
  const salas = patio.salas.filter((r) => r.nivel === 4 || r.nivel === 8)
  return JSON.stringify(Object.fromEntries(salas.map((r) => [r.nivel, [...analisar(r).custos]])))
}
