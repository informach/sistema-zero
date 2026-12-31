// Inventário conservador. Modelos fora dos lotes (personagens, missões e
// passeios) ainda precisam de verificação própria antes de retirar um pacote.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function inventario({ referencia, carga }, ler) {
  const catalogo = new Map()
  const pacotes = []
  for (const { arquivo, integridade, setor } of carga.tempos) {
    assert.match(arquivo, /^arquivo-[0-9a-f]{16}\.json$/)
    const bytes = ler(arquivo)
    assert.equal(
      'sha256-' + createHash('sha256').update(bytes).digest('base64'),
      integridade,
      'Acervo diferente do replay',
    )
    const modelos = JSON.parse(bytes)
    const pacote = {
      setor,
      bytes: bytes.length,
      modelos: Object.keys(modelos).length,
      instancias: [0, 0],
      cruzadas: {},
    }
    pacotes.push(pacote)
    for (const id of Object.keys(modelos)) {
      assert.ok(!catalogo.has(id), 'Modelo duplicado no acervo')
      catalogo.set(id, pacote)
    }
  }
  for (const [chave, ilha] of referencia.itens) {
    const id = chave.slice(0, chave.lastIndexOf(':'))
    const pacote = catalogo.get(id)
    assert.ok(pacote && (ilha === 0 || ilha === 1), 'Instância sem pacote ou ilha: ' + chave)
    pacote.instancias[ilha]++
    if (pacote.setor === (ilha === 0 ? 'bosque' : 'faisca')) {
      pacote.cruzadas[id] = (pacote.cruzadas[id] ?? 0) + 1
    }
  }
  return {
    instancias: referencia.itens.length,
    volumesEstaticos: referencia.formas.length,
    pacotes,
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dist, replay] = process.argv.slice(2)
  assert.ok(dist && replay, 'Informe o diretório do cliente e um arquivo de ROTA=repetir')
  const resultado = inventario(JSON.parse(readFileSync(replay, 'utf8')), (arquivo) =>
    readFileSync(join(dist, arquivo)),
  )
  console.log(JSON.stringify(resultado, null, 2))
}
