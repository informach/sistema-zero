import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Os ticks anteriores ao primeiro comando dependem do tempo de inicialização.
// Do comando em diante cada amostra deve corresponder a um passo consecutivo.
const passos = 44
const tolerancia = 0.0001
function numeros(a, b, campo) {
  assert.ok(Array.isArray(a) && Array.isArray(b), campo)
  assert.equal(a.length, b.length, campo)
  for (const [i, n] of a.entries()) {
    const k = `${campo}[${i}]`
    if (Array.isArray(n)) numeros(n, b[i], k)
    else
      assert.ok(
        Number.isFinite(n) && Number.isFinite(b[i]) && Math.abs(n - b[i]) < tolerancia,
        `${k} divergiu de ${n} para ${b[i]}`,
      )
  }
}
export function comparar(base, candidato) {
  for (const chave of ['faixa', 'motor', 'sementes', 'passo', 'referencia']) {
    assert.ok(base[chave] != null, chave)
    assert.deepEqual(candidato[chave], base[chave], chave)
  }
  const a = base.registros.slice(-passos),
    b = candidato.registros.slice(-passos)
  assert.equal(a.length, passos)
  assert.equal(b.length, passos)
  for (let i = 0; i < passos; i++) {
    const onde = `Passo ${i + 1} · `
    const x = a[i],
      y = b[i]
    for (const trilha of [a, b]) assert.equal(trilha[i].tick - trilha[0].tick, i, `${onde}tick`)
    for (const campo of ['teclas', 'salto', 'apoio']) {
      assert.ok(x[campo] != null, onde + campo)
      assert.deepEqual(y[campo], x[campo], onde + campo)
    }
    for (const campo of ['p', 'v', 'joy', 'contatos']) numeros(x[campo], y[campo], onde + campo)
    numeros([x.yaw], [y.yaw], `${onde}yaw`)
    if (x.modo !== undefined) assert.equal(y.modo, x.modo, `${onde}modo`)
    if (x.formas !== undefined) assert.deepEqual(y.formas, x.formas, `${onde}formas`)
  }
  if (base.progresso !== undefined)
    assert.deepEqual(candidato.progresso, base.progresso, 'progresso')
}
export function compararPastas(base, candidato) {
  const listar = (pasta) =>
    readdirSync(pasta)
      .filter((f) => /^[a-z]+-[01]-[01]\.json$/.test(f))
      .sort()
  const arquivos = listar(base)
  assert.ok(arquivos.length, 'Pasta de referência vazia')
  assert.deepEqual(listar(candidato), arquivos, 'Conjunto de trajetórias')
  for (const faixa of new Set(arquivos.map((f) => f.split('-')[0]))) {
    for (const ilha of [0, 1]) {
      for (const tentativa of [0, 1]) {
        const nome = `${faixa}-${ilha}-${tentativa}.json`
        const ler = (pasta) => JSON.parse(readFileSync(join(pasta, nome), 'utf8'))
        try {
          const a = ler(base),
            b = ler(candidato)
          assert.equal(a.faixa, faixa)
          assert.ok(
            a.registros.slice(-passos).every((r) => r.p[2] < -323 === Boolean(ilha)),
            'Ilha incorreta',
          )
          comparar(a, b)
        } catch (e) {
          throw new Error(`${nome} · ${e.message}`, { cause: e })
        }
      }
    }
  }
  return arquivos.length * passos
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [base, candidato] = process.argv.slice(2)
  assert.ok(base && candidato, 'Informe a pasta de referência e a candidata')
  console.log(compararPastas(base, candidato), 'passos comparados')
}
