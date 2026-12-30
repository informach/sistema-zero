import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const bosque = new Set(
  'cabin bunny deer duck fir log mushhouse panda sheep squirrel treehouse zoo mesaBosque lampiao sapo casco remoTemplo comporta cipo arcoSelva bichoPedra elevador tronco'.split(
    ' ',
  ),
)
const faisca = new Set(
  'arch baloes barn boat boat2 bouncy castle castle2 circus coaster ice lighthouse mill park pit seat ship shop train villa rega colmeia horta aerostato rodaVento girassois pipa'.split(
    ' ',
  ),
)

export async function arteDaAventura(destino: string) {
  const grupos: Record<string, Record<string, string>> = {
    comum: {},
    faisca: {},
    bosque: {},
    substituto: {},
  }
  const dados: Record<string, string> = await Bun.file(
    join(import.meta.dir, '../src/aventura/modelos.json'),
  ).json()
  for (const [id, modelo] of Object.entries(dados)) {
    if (id === 'hero') continue
    const { d, v, n } = JSON.parse(gunzipSync(Buffer.from(modelo, 'base64')).toString())
    if (d.length !== 3 || !d.every(Number.isFinite) || !v.length || v.length !== n.length)
      throw Error('Modelo inválido ' + id)
    grupos[faisca.has(id) ? 'faisca' : bosque.has(id) ? 'bosque' : 'comum']![id] = modelo
  }
  // Os nove quadros estáticos do protótipo não entram na distribuição.
  grupos.substituto = {
    reserva: Buffer.from(
      await Bun.file(
        join(import.meta.dir, '../src/aventura/recursos/reserva.glb.gz'),
      ).arrayBuffer(),
    ).toString('base64'),
  }
  const pacotes = []
  for (const [setor, modelos] of Object.entries(grupos)) {
    const dados = JSON.stringify(modelos)
    const hash = createHash('sha256').update(dados).digest()
    const arquivo = 'arquivo-' + hash.toString('hex').slice(0, 16) + '.json'
    await Bun.write(join(destino, arquivo), dados)
    pacotes.push({
      arquivo,
      setor,
      dependeDe: setor === 'comum' ? [] : ['comum'],
      bytes: Buffer.byteLength(dados),
      integridade: 'sha256-' + hash.toString('base64'),
      ids: Object.keys(modelos),
    })
  }
  const worker = await Bun.build({
    entrypoints: [join(import.meta.dir, '../src/aventura/recursos/decodificador.worker.ts')],
    target: 'browser',
    format: 'esm',
    minify: true,
    outdir: destino,
    naming: 'parte-[hash].js',
  })
  if (!worker.success) throw new AggregateError(worker.logs)
  return { versao: 1, pacotes, worker: worker.outputs[0]!.path.split('/').at(-1) }
}
