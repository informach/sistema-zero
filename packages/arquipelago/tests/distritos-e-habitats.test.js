import { expect, test } from 'bun:test'
import { gunzipSync } from 'node:zlib'
import { furniture } from '../src/aventura/construcao/catalogo'
import { validacaoDoLote } from '../src/aventura/construcao/validar'
import { intercepta } from '../src/aventura/fisica/fauna'
import { indiceDeFormas } from '../src/aventura/fisica/indice'
import { navegacao } from '../src/aventura/fisica/navegacao'
import { bosque, moradores } from '../src/aventura/ilhas/bosque'
import { faisca } from '../src/aventura/ilhas/faisca'
import { sites } from '../src/aventura/ilhas/geografia'
import { acaoLocal, encaminhar } from '../src/aventura/interface/acoes'
import { extensoes } from '../src/aventura/interface/catalogo'
import { locaisDosBichos } from '../src/aventura/jornada'
import * as A from '../src/aventura/motor'

test('cada passada da montagem pertence a um distrito e cada bicho ao destino da foto', () => {
  for (const [i, lista] of [faisca, bosque].entries()) {
    const ids = new Set()
    for (const [j, desenhar] of lista) {
      expect(sites[i][j]).toBeDefined()
      expect(ids.has(desenhar)).toBe(false)
      ids.add(desenhar)
    }
  }
  expect(moradores.length).toBe(locaisDosBichos.length)
  for (const [k, [, x, z]] of moradores.entries()) {
    const [, a, b] = sites[1][locaisDosBichos[k]]
    expect(Math.hypot(x - a, z - b)).toBeLessThan(10)
  }
})

const forma = (x, z) => ({
  x,
  z,
  ang: 0,
  w: 0.1,
  d: 4,
  base: 0,
  height: 1,
  circular: false,
  hit: { isValid: () => true, isEnabled: () => true },
})
test('o observador ignora edições distantes e invalida a origem e o destino de cada deslocamento', () => {
  const i = indiceDeFormas()
  const vizinhos = i.observar(0, 0, 8)
  const remoto = i.observar(0, -700, 8)
  const a = vizinhos(),
    b = remoto()
  const f = forma(0, 0)
  i.inserir(f)
  expect(vizinhos()).not.toBe(a)
  expect(remoto()).toBe(b)
  const anterior = vizinhos()
  f.z = -700
  i.inserir(f)
  expect(vizinhos()).not.toBe(anterior)
  expect(vizinhos()).toEqual([])
  expect(remoto()).toEqual([f])
  i.remover(f)
  expect(remoto()).toEqual([])
})

for (const [name] of moradores) {
  test('a rota de ' + name + ' respeita cercas, remoções e apoios fora da altura', () => {
    const n = navegacao({ agua: () => ({}), land: () => 0, dry: () => true })
    const o = { name, position: { x: -0.8, y: 0, z: 0 }, visible: true }
    const atualizar = n.habitat({ position: { x: 10, y: 0, z: -700 }, children: [o] })
    atualizar()
    const f = forma(10, -700)
    n.atualizarLote(1, [f])
    o.position.x = 0.8
    atualizar()
    expect(o.position.x).toBeLessThan(0)
    f.hit.isEnabled = () => false
    o.position.x = 0.8
    atualizar()
    expect(o.position.x).toBe(0.8)
    f.hit.isEnabled = () => true
    f.base = 3
    o.position.x = -0.8
    atualizar()
    expect(o.position.x).toBe(-0.8)
    f.base = 0
    n.atualizarLote(1, [])
    f.hit.isValid = () => {
      throw Error('forma obsoleta')
    }
    o.position.x = 0.8
    atualizar()
    expect(o.position.x).toBe(0.8)
  })
}

test('os botões de cada experiência são únicos, preservam seus argumentos e recusam IDs inválidos', () => {
  const ids = Object.values(extensoes).flat()
  expect(new Set(ids).size).toBe(ids.length)
  const c = { ilha: 0, distritos: sites, animais: 6, pistas: 4 }
  for (const id of ids) {
    const recebidos = []
    encaminhar(acaoLocal(id, '0', c), (...args) => recebidos.push(args))
    expect(recebidos).toEqual([[id, '0']])
  }
  for (const id of ['__proto__', 'constructor', 'oficinna', ''])
    expect(acaoLocal(id, undefined, c)).toBeUndefined()
})

test('os dois projetos de moradia protegem portas e quinas nos quatro giros de todos os móveis', async () => {
  const dados = await Bun.file(new URL('../src/aventura/modelos.json', import.meta.url)).json()
  const files = {}
  for (const nome of Object.keys(furniture)) {
    files[nome] = JSON.parse(gunzipSync(Buffer.from(dados[nome], 'base64')).toString())
  }
  const { boxOf, conflict, accessible } = validacaoDoLote(files)
  const area = { x0: -16, x1: 16, z0: -16, z1: 12 }
  const base = { ...A.LOTE_DA_CASA_GRANDE, ocupadas: [], area }
  for (const lote of [base, { ...A.loteDaCabana('bosque', area), limites: base.limites }]) {
    const obra = structuredClone(base.obraInicial)
    if (lote !== base) obra.paredes = structuredClone(base.paredesTravadas)
    const design = { obra, decor: [] }
    const plan = A.planta(design.obra, lote)
    expect(accessible(design, plan)).toBe(true)
    const portas = design.obra.aberturas.filter((a) => a.tipo === 'porta')
    expect(portas.length).toBeGreaterThan(0)
    for (const nome of Object.keys(furniture))
      for (let giro = 0; giro < 4; giro++) {
        const entrada = [nome, 0, 0, giro]
        const b = boxOf(entrada)
        expect(b.w > 0 && b.d > 0).toBe(true)
        const v = { ...forma(0, 0), ...b, ang: 0 }
        expect(intercepta(v, b.w / 2 - 0.01, b.d / 2 - 0.01, 0)).toBe(true)
        expect(intercepta(v, b.w / 2 + 0.01, b.d / 2 + 0.01, 0)).toBe(false)
        for (const a of portas) {
          const x = a.x + (a.eixo === 'x' ? 1.5 : 0),
            z = a.z + (a.eixo === 'z' ? 1.5 : 0)
          expect(conflict([nome, x, z, giro], design, plan)).toBeTruthy()
        }
      }
  }
})
