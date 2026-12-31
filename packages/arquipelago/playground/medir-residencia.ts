// bun playground/medir-residencia.ts <cliente compilado> <replay com registrarCena>
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { montarGeometrias } from '../src/aventura/recursos/acervo'
import { decodificar } from '../src/aventura/recursos/decodificar'
import { inventario } from './auditar-regioes.mjs'
import { residencia } from './residencia'

const [dist, arquivo] = process.argv.slice(2)
assert(dist && arquivo, 'Informe o cliente compilado e o replay')
const captura = JSON.parse(readFileSync(arquivo, 'utf8'))
const ler = (nome: string) => readFileSync(join(dist, nome))
inventario(captura, ler)
assert(captura.dependencias, 'Falta o manifesto de dependências da cena')
const fontes: Record<string, string> = {}
const manifesto: Record<string, unknown> = {}
let total = 0,
  geometrias = 0
const regioes = ['faisca', 'bosque']
const formatos = []
for (const { setor, arquivo } of captura.carga.tempos) {
  const json = ler(arquivo)
  const dados: Record<string, string> = JSON.parse(json.toString())
  if (setor === 'substituto') {
    manifesto.reserva = { setor, residencia: 'temporario', usos: ['avatar-reserva'] }
    continue
  }
  const blocos: Buffer[] = []
  const indice: [string, number][] = []
  for (const [id, dado] of Object.entries(dados)) {
    const uso = captura.dependencias[id]
    assert(uso)
    const bloco = Buffer.from(dado, 'base64')
    blocos.push(bloco)
    indice.push([id, bloco.length])
    const m = await decodificar(id, dado)
    const bytes =
      m.rgb.byteLength +
      m.indices.byteLength +
      m.quadros.reduce((s, q) => s + q.pos.byteLength + q.normal.byteLength, 0)
    total += bytes
    geometrias += m.quadros.length
    manifesto[id] = {
      setor,
      ...uso,
      bytes,
      quadros: m.quadros.length,
      triangulos: m.indices.length / 3,
    }
    if (regioes.includes(uso.residencia)) {
      assert.deepEqual(uso.usos, [uso.residencia])
      fontes[id] = dado
    }
  }
  // Índice precedido por tamanho, seguido pelos mesmos blocos gzip sem base64.
  const tabela = Buffer.from(JSON.stringify(indice))
  const tamanho = Buffer.alloc(4)
  tamanho.writeUInt32LE(tabela.length)
  const bin = Buffer.concat([tamanho, tabela, ...blocos])
  const extrair = () => {
    let pos = 4 + bin.readUInt32LE()
    const lista: [string, number][] = JSON.parse(bin.subarray(4, pos).toString())
    const saida: Record<string, Buffer> = {}
    for (const [id, n] of lista) {
      saida[id] = bin.subarray(pos, pos + n)
      pos += n
    }
    assert.equal(pos, bin.length)
    return saida
  }
  const original = () =>
    Object.fromEntries(
      Object.entries(JSON.parse(json.toString()) as Record<string, string>).map(([k, v]) => [
        k,
        Buffer.from(v, 'base64'),
      ]),
    )
  assert.deepEqual(extrair(), original())
  function medir(fn: typeof extrair) {
    const inicio = performance.now()
    for (const bytes of Object.values(fn())) JSON.parse(gunzipSync(bytes).toString())
    return performance.now() - inicio
  }
  const tempos = Array.from({ length: 5 }, (_, i) =>
    i % 2 ? [medir(original), medir(extrair)] : [medir(extrair), medir(original)].reverse(),
  )
  formatos.push({
    setor,
    json: json.length,
    binario: bin.length,
    jsonGzip: gzipSync(json).length,
    binarioGzip: gzipSync(bin).length,
    msJsonBinario: tempos,
  })
}
const viagens = []
for (const ilha of regioes) {
  const ids = Object.keys(fontes).filter((id) => captura.dependencias[id].residencia === ilha)
  const deposito = residencia<ReturnType<typeof montarGeometrias>>(
    async (sinal, instalar) => {
      for (const id of ids) {
        sinal.throwIfAborted()
        instalar(montarGeometrias(await decodificar(id, fontes[id]!)))
      }
    },
    (m) => {
      for (const g of m.frames) g.dispose()
    },
  )
  const retornos = []
  for (let i = 0; i < 6; i++) {
    const inicio = performance.now()
    const r = deposito.reservar()
    if (i % 2) await r.pronta
    const antes = performance.now()
    const recursos = await r.entrar()
    const entrada = performance.now()
    assert.equal(recursos.length, ids.length)
    const residente = deposito.reservar()
    await residente.entrar()
    retornos.push({
      aproximacao: !!(i % 2),
      prepararMs: entrada - inicio,
      esperaMs: entrada - antes,
      residenteMs: performance.now() - entrada,
    })
    r.sair()
    residente.sair()
    assert.equal(deposito.estado(), 'ausente')
  }
  viagens.push({ ilha, ids, retornos })
}
console.log(JSON.stringify({ total, geometrias, manifesto, formatos, viagens }, null, 2))
