import { createHash } from 'node:crypto'
import { basename, join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import fontesDosCenarios from '../src/aventura/cenarios/fontes.json'
import integridadeDosCenarios from '../src/aventura/cenarios/integridade.json'
import origensRecanto from '../src/aventura/recanto/origens.json'

import {
  type ManifestoDaAventura,
  type Pacote,
  pacotesDaIlha,
  type Setor,
} from '../src/aventura/recursos/manifesto'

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

export async function arteDaAventura() {
  const arquivos = new Map<string, Blob>()
  const grupos: Record<Setor, Record<string, string>> = {
    comum: {},
    faisca: {},
    bosque: {},
    substituto: {},
  }
  const dados: Record<string, string> = await Bun.file(
    join(import.meta.dir, '../src/aventura/modelos.json'),
  ).json()
  const recanto: Record<string, string> = await Bun.file(
    join(import.meta.dir, '../src/aventura/recanto/arte.json'),
  ).json()
  const origem = origensRecanto.modelos as Record<string, { modeloSha256: string }>
  if (Object.keys(origem).length !== Object.keys(recanto).length)
    throw Error('Inventário dos modelos do Recanto incompleto')
  for (const [id, modelo] of Object.entries(recanto)) {
    if (
      id in dados ||
      createHash('sha256').update(modelo).digest('hex') !== origem[id]?.modeloSha256
    )
      throw Error('Modelo do Recanto sem origem: ' + id)
    grupos.faisca[id] = modelo
  }
  for (const [id, modelo] of Object.entries(dados)) {
    if (id === 'hero' || id === 'reserva') throw Error('Avatar fora do acervo de cenário')
    const { d, v, n } = JSON.parse(gunzipSync(Buffer.from(modelo, 'base64')).toString())
    if (d.length !== 3 || !d.every(Number.isFinite) || !v.length || v.length !== n.length)
      throw Error('Modelo inválido ' + id)
    grupos[faisca.has(id) ? 'faisca' : bosque.has(id) ? 'bosque' : 'comum']![id] = modelo
  }
  const arteDosCenarios: Record<string, string> = await Bun.file(
    join(import.meta.dir, '../src/aventura/cenarios/arte.json'),
  ).json()
  const integridade: Readonly<Record<string, string>> = integridadeDosCenarios
  if (Object.keys(arteDosCenarios).length !== Object.keys(fontesDosCenarios.modelos).length)
    throw Error('Inventário dos cenários incompleto')
  for (const [nome, origem] of Object.entries(fontesDosCenarios.modelos)) {
    const id = 'cenario_' + nome
    const modelo = arteDosCenarios[id]
    if (!modelo || createHash('sha256').update(modelo).digest('hex') !== integridade[id])
      throw Error('Modelo de cenário sem origem: ' + id)
    grupos[origem.setor as Exclude<Setor, 'substituto'>][id] = modelo
  }
  grupos.substituto = {
    reserva: Buffer.from(
      await Bun.file(
        join(import.meta.dir, '../src/aventura/recursos/reserva.glb.gz'),
      ).arrayBuffer(),
    ).toString('base64'),
  }
  const pacotes: Pacote[] = []
  for (const setor of Object.keys(grupos) as Setor[]) {
    const modelos = grupos[setor]
    const dados = JSON.stringify(modelos)
    const hash = createHash('sha256').update(dados).digest()
    const arquivo = 'arquivo-' + hash.toString('hex').slice(0, 16) + '.json'
    arquivos.set(arquivo, new Blob([dados], { type: 'application/json' }))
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
    naming: 'parte-[hash].js',
  })
  if (!worker.success) throw new AggregateError(worker.logs)
  const codigo = worker.outputs[0]!
  const nome = basename(codigo.path)
  arquivos.set(nome, new Blob([codigo], { type: 'text/javascript' }))
  const manifesto: ManifestoDaAventura = { versao: 1, pacotes, worker: nome }
  pacotesDaIlha(manifesto, 0)
  return { arquivos, define: { ARQUIPELAGO_ARTE: JSON.stringify(manifesto) } }
}
