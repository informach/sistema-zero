import { describe, expect, test } from 'bun:test'

/** A trilha simétrica (15/12/2026): diagonais retas e um arco cúbico entre nós do mesmo lado. */
const {
  amplitudeDoCaminho,
  curvaDoCaminho,
  distanciaAteOMeioDoArco,
  ladoDaEtapa,
  trechosDoCaminho,
} = await import('../src/components/kids/faisca/faisca-trilha')

type Ponto = { x: number; y: number }

function pontosDa(largura: number, passo: number, quantos: number, topo = passo / 2): Ponto[] {
  const amplitude = amplitudeDoCaminho(largura)
  return Array.from({ length: quantos }, (_, index) => ({
    x: largura / 2 + ladoDaEtapa(index) * amplitude,
    y: topo + index * passo,
  }))
}

function naCubica(t: { de: Ponto; c1: Ponto; c2: Ponto; ate: Ponto }, s: number): Ponto {
  const u = 1 - s
  return {
    x: u ** 3 * t.de.x + 3 * u * u * s * t.c1.x + 3 * u * s * s * t.c2.x + s ** 3 * t.ate.x,
    y: u ** 3 * t.de.y + 3 * u * u * s * t.c1.y + 3 * u * s * s * t.c2.y + s ** 3 * t.ate.y,
  }
}

const perto = (a: number, b: number, margem = 1e-9) => Math.abs(a - b) <= margem

describe('curvaDoCaminho: a amostra de 472 px', () => {
  const largura = 472
  const centro = largura / 2
  const amplitude = amplitudeDoCaminho(largura)
  const pontos = pontosDa(largura, 260, 4, 198)

  test('os centros das etapas', () => {
    expect(amplitude).toBeCloseTo(103.84, 10)
    const esperado = [
      [339.84, 198],
      [132.16, 458],
      [132.16, 718],
      [339.84, 978],
    ]
    pontos.forEach((p, i) => {
      expect(p.x).toBeCloseTo(esperado[i]?.[0] ?? Number.NaN, 10)
      expect(p.y).toBe(esperado[i]?.[1] ?? Number.NaN)
    })
  })

  test('reta, um arco e reta; o extremo do arco em (66.08, 588)', () => {
    const trechos = trechosDoCaminho(pontos, centro, amplitude)
    expect(trechos.map((t) => t.arco)).toEqual([false, true, false])
    const arco = trechos[1]
    if (!arco) throw new Error('sem arco')
    const meio = naCubica(arco, 0.5)
    expect(meio.x).toBeCloseTo(66.08, 9)
    expect(meio.y).toBeCloseTo(588, 9)
    // O ponto mais de fora: ninguém no arco passa de x = 66.08.
    for (let s = 0; s <= 1; s += 1 / 512)
      expect(naCubica(arco, s).x).toBeGreaterThanOrEqual(meio.x - 1e-9)
  })

  test('a diagonal 3→4 é o reflexo exato da 1→2 na horizontal y = 588', () => {
    const [ida, , volta] = trechosDoCaminho(pontos, centro, amplitude)
    if (!ida || !volta) throw new Error('sem diagonais')
    const reflexo = (p: Ponto) => ({ x: p.x, y: 2 * 588 - p.y })
    // Refletida, a 1→2 vira a 4→3: o mesmo segmento percorrido ao contrário.
    for (const [a, b] of [
      [reflexo(ida.de), volta.ate],
      [reflexo(ida.c1), volta.c2],
      [reflexo(ida.c2), volta.c1],
      [reflexo(ida.ate), volta.de],
    ] as const) {
      expect(a.x).toBeCloseTo(b.x, 9)
      expect(a.y).toBeCloseTo(b.y, 9)
    }
  })

  test('o caminho SVG: M e três cúbicas', () => {
    const d = curvaDoCaminho(pontos, centro, amplitude)
    expect(d.startsWith(`M${pontos[0]?.x} 198 C`)).toBe(true)
    expect(d.match(/C/g)?.length).toBe(3)
  })

  test('a distância até o meio do arco segue o caminho', () => {
    const [ida, arco] = trechosDoCaminho(pontos, centro, amplitude)
    if (!ida || !arco) throw new Error('sem trechos')
    let meioArco = 0
    let antes = arco.de
    for (let i = 1; i <= 20000; i++) {
      const agora = naCubica(arco, (0.5 * i) / 20000)
      meioArco += Math.hypot(agora.x - antes.x, agora.y - antes.y)
      antes = agora
    }
    const esperado = Math.hypot(207.68, 260) + meioArco
    expect(distanciaAteOMeioDoArco(pontos, centro, amplitude)).toBeCloseTo(esperado, 2)
  })
})

describe('curvaDoCaminho: larguras e passos', () => {
  for (const largura of [320, 472, 640])
    for (const passo of [228, 260])
      test(`${largura} px, passo ${passo}, 8 etapas`, () => {
        const centro = largura / 2
        const amplitude = amplitudeDoCaminho(largura)
        const pontos = pontosDa(largura, passo, 8)
        const trechos = trechosDoCaminho(pontos, centro, amplitude)
        // Direita, esquerda, esquerda, direita, direita…: arco nas voltas 1→2, 3→4 e 5→6.
        expect(trechos.map((t) => t.arco)).toEqual([false, true, false, true, false, true, false])
        const margem = centro - amplitude
        const f = Math.min(0.45, margem / (3 * amplitude))

        for (const trecho of trechos) {
          if (!trecho.arco) {
            // Reta: as duas alças na própria reta, a f do começo e do fim.
            const dx = trecho.ate.x - trecho.de.x
            const dy = trecho.ate.y - trecho.de.y
            expect(perto(trecho.c1.x, trecho.de.x + f * dx)).toBe(true)
            expect(perto(trecho.c1.y, trecho.de.y + f * dy)).toBe(true)
            expect(perto(trecho.c2.x, trecho.ate.x - f * dx)).toBe(true)
            expect(perto(trecho.c2.y, trecho.ate.y - f * dy)).toBe(true)
            continue
          }
          // Arco para fora (esquerda na volta à esquerda, direita na volta à direita).
          const fora = Math.sign(trecho.de.x - centro)
          expect(trecho.c1.x).toBe(trecho.c2.x)
          expect(perto(trecho.c1.x, trecho.de.x + fora * 2 * amplitude * f)).toBe(true)
          // O extremo na metade da altura, sem "S": x anda só para fora até o meio e só volta depois.
          const meio = naCubica(trecho, 0.5)
          expect(perto(meio.y, (trecho.de.y + trecho.ate.y) / 2)).toBe(true)
          let antes = trecho.de.x
          for (let s = 1; s <= 256; s++) {
            const x = naCubica(trecho, s / 256).x
            const passoX = (x - antes) * fora
            if (s <= 128) expect(passoX).toBeGreaterThanOrEqual(-1e-9)
            else expect(passoX).toBeLessThanOrEqual(1e-9)
            antes = x
          }
          if (f < 0.45) expect(perto(Math.abs(meio.x - trecho.de.x), margem / 2)).toBe(true)
        }

        // Em cada união, as alças de chegada e de saída: na mesma reta, opostas e do mesmo tamanho.
        for (let i = 1; i < trechos.length; i++) {
          const chega = trechos[i - 1]
          const sai = trechos[i]
          if (!chega || !sai) throw new Error('trecho faltando')
          const no = sai.de
          const a = { x: chega.c2.x - no.x, y: chega.c2.y - no.y }
          const b = { x: sai.c1.x - no.x, y: sai.c1.y - no.y }
          expect(perto(a.x, -b.x, 1e-9)).toBe(true)
          expect(perto(a.y, -b.y, 1e-9)).toBe(true)
          expect(Math.hypot(a.x, a.y)).toBeGreaterThan(0)
        }

        // Cada volta é o espelho da anterior: a 3→4 é a 1→2 refletida na vertical do centro.
        const [, primeiro, , segundo] = trechos
        if (!primeiro || !segundo) throw new Error('sem arcos')
        const deslocado = (p: Ponto) => ({ x: 2 * centro - p.x, y: p.y + 2 * passo })
        for (const [a, b] of [
          [deslocado(primeiro.de), segundo.de],
          [deslocado(primeiro.c1), segundo.c1],
          [deslocado(primeiro.c2), segundo.c2],
          [deslocado(primeiro.ate), segundo.ate],
        ] as const) {
          expect(perto(a.x, b.x, 1e-9)).toBe(true)
          expect(perto(a.y, b.y, 1e-9)).toBe(true)
        }
      })
})

describe('curvaDoCaminho: os casos de canto', () => {
  test('nenhuma etapa: caminho vazio e sem deslocamento', () => {
    expect(curvaDoCaminho([], 236, 103.84)).toBe('')
    expect(distanciaAteOMeioDoArco([], 236, 103.84)).toBe(0)
  })

  test('uma etapa: só o ponto de partida', () => {
    expect(curvaDoCaminho([{ x: 339.84, y: 198 }], 236, 103.84)).toBe('M339.84 198')
    expect(distanciaAteOMeioDoArco([{ x: 339.84, y: 198 }], 236, 103.84)).toBe(0)
  })

  test('duas etapas: uma reta, sem arco', () => {
    const pontos = pontosDa(472, 260, 2)
    expect(trechosDoCaminho(pontos, 236, amplitudeDoCaminho(472)).map((t) => t.arco)).toEqual([
      false,
    ])
    expect(distanciaAteOMeioDoArco(pontos, 236, amplitudeDoCaminho(472))).toBe(0)
  })

  test('amplitude zero: uma linha vertical', () => {
    const pontos = [0, 1, 2, 3].map((i) => ({ x: 236, y: 130 + i * 260 }))
    for (const t of trechosDoCaminho(pontos, 236, 0)) {
      expect(t.arco).toBe(false)
      expect([t.de.x, t.c1.x, t.c2.x, t.ate.x]).toEqual([236, 236, 236, 236])
    }
    expect(curvaDoCaminho(pontos, 236, 0)).not.toContain('NaN')
  })
})
