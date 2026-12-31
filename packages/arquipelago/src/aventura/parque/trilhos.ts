import * as T from 'three'
import type { Apoio, Montagem } from './montagem'
import { azul, coral, cores, grupo, mar, mel } from './primitivas'
import { apoioLocal } from './referencial'

const { cos, sin } = Math
const V = T.Vector3
export function* montarTrilhos({ parque, volume, pontos, formas }: Montagem) {
  const { caixa, disco, bola, assento, haste } = formas
  // Trilhos e veículos compartilham a mesma curva por comprimento de arco.
  function* trilho(coords: number[][], trem: boolean) {
    const curva = new T.CatmullRomCurve3(
      coords.map((v) => new V(...v)),
      true,
    )
    const n = trem ? 170 : 82
    // O eixo de avanço do modelo é +Z. Trilho, laterais e banco usam o mesmo
    // referencial local, mesmo quando o parque inteiro gira ou muda de altura.
    const base = new T.Matrix4(),
      origem = new V(),
      vertical = new V(0, 1, 0)
    const tangente = new V(),
      banco = new V(),
      orientacao = new T.Quaternion()
    const comprimento = curva.getLength()
    const amostra = (t: number, l = 0): [number, number, number] => {
      const u = (t + 1) % 1,
        v = curva.getPointAt(u),
        d = curva.getTangentAt(u)
      const largura = l / Math.max(1e-6, Math.hypot(d.x, d.z))
      return [v.x + largura * d.z, v.y, v.z - largura * d.x]
    }
    for (let i = 0; i < n; i++) {
      if (i && i % 24 === 0) yield 'trilhos'
      for (const k of [-0.68, 0.68])
        haste(
          parque,
          amostra(i / n, k),
          amostra((i + 1) / n, k),
          trem ? 0.055 : 0.13,
          trem ? mar : coral,
        )
      haste(
        parque,
        amostra(i / n, -0.94),
        amostra(i / n, 0.94),
        trem ? 0.065 : 0.11,
        trem ? 0xa36646 : mel,
      )
      if (!trem) {
        const [x, y, z] = amostra(i / n),
          [u, v, w] = amostra((i + 1) / n)
        if (Math.min(y, v) < 3.4)
          volume(
            (x + u) / 2,
            (z + w) / 2,
            1.88,
            Math.hypot(u - x, w - z) + 0.02,
            Math.max(y, v) + 0.13,
            Math.min(y, v) - 0.13,
            Math.atan2(u - x, w - z),
          )
      }
      if (!trem && i % 4 === 0) {
        const [x, y, z] = amostra(i / n)
        volume(x, z, 0.41, 0.41, y, 0, 0, true)
        volume(x, z, 0.88, 0.88, 0.36, 0, 0, true)
        disco(parque, x, y / 2, z, 0.205, y, azul)
        disco(parque, x, 0.18, z, 0.44, 0.36, mar)
      }
    }
    const carros = Array.from({ length: trem ? 4 : 2 }, (_, i) => {
      const p = grupo(parque),
        c = cores[i]!
      p.name = (trem ? 'trem' : 'montanha') + '-carro-' + i
      caixa(p, 0, 0.36, 0, 1.96, 0.5, 2.78, c)
      for (const k of [-1, 1]) {
        caixa(p, k * 0.91, 0.8, -0.67, 0.17, 0.6, 1.36, c)
        for (const j of [-1, 1])
          haste(p, [k * 0.76, 0.25, j * 0.85], [k * 1.02, 0.25, j * 0.85], 0.31, mar)
      }
      if (trem && i === 0) {
        caixa(p, 0, 1.46, -0.5, 1.87, 2, 1.4, coral)
        caixa(p, 0, 1.78, -0.5, 1.93, 0.8, 1.13, mar)
        caixa(p, 0, 2.58, -0.5, 2.27, 0.25, 1.8, mel)
        disco(p, 0, 1.18, 0.86, 0.38, 1.4, mar, 0.56)
        bola(p, 0, 0.84, 1.4, 0.28, mel)
      } else {
        assento(grupo(p, 0, 0.6, -0.4), azul)
        frente(p, c)
      }
      return p
    })
    // Durante o passeio a cápsula livre está inativa. As paradas usam a
    // mesma parametrização de arco que reposiciona os carros ao sair.
    const lugar = trem ? 1 : 0
    const parametro = (i: number, f: number) =>
      T.MathUtils.euclideanModulo(f + ((lugar - i) * 3.22) / comprimento, 1)
    for (let j = 0; j < carros.length; j++) {
      const t = parametro(j, 0),
        p = curva.getPointAt(t),
        dir = curva.getTangentAt(t)
      const giro = Math.atan2(dir.x, dir.z)
      const parte = (x: number, z: number, w: number, d: number, h: number, b = 0) =>
        volume(
          p.x + x * cos(giro) + z * sin(giro),
          p.z + z * cos(giro) - x * sin(giro),
          w,
          d,
          p.y + h,
          p.y + b,
          giro,
        )
      if (trem && j === 0) {
        parte(0, 0, 2, 2.78, 2.72)
        continue
      }
      parte(0, 0, 1.96, 2.78, 0.61, 0.1)
      parte(0, -0.4, 1.35, 0.75, 1.225, 0.61)
      parte(0, -0.8, 1.35, 0.14, 1.83, 0.61)
      parte(0, 1.27, 1.82, 0.29, 1.31, 0.61)
      for (const k of [-1, 1]) parte(k * 0.91, -0.67, 0.17, 1.36, 1.1, 0.5)
    }
    function frente(p: T.Group, c: number) {
      caixa(p, 0, 0.89, 1.27, 1.82, 0.84, 0.29, c)
      caixa(p, 0, 1.25, 1.15, 1.86, 0.12, 0.12, mar)
    }
    const encaixes = carros.slice(lugar).map((carro) => {
      const p = grupo(carro, 0, 0.8, -0.23)
      p.name = 'encaixe-passageiro'
      return p
    })
    return (f: number, indice = 0): Apoio => {
      const encaixe = encaixes[indice]!
      carros.forEach((o, i) => {
        const t = parametro(i, f)
        curva.getPointAt(t, o.position)
        curva.getTangentAt(t, tangente)
        o.quaternion.setFromRotationMatrix(base.lookAt(tangente, origem, vertical))
      })
      apoioLocal(parque, encaixe, banco, orientacao)
      tangente.set(0, 0, 1).applyQuaternion(orientacao)
      return [banco.x, banco.y, banco.z, Math.atan2(tangente.x, tangente.z), 0, orientacao]
    }
  }
  pontos.montanha = yield* trilho(
    [
      [89, 0.48, 4],
      [95, 0.55, 4],
      [101, 4, 1],
      [100, 10, -9],
      [95, 10.7, -12],
      [85, 1.6, -11],
      [79, 4, -10],
      [77, 5.1, -6],
      [80, 2, 2],
      [85, 0.5, 4],
    ],
    false,
  )
  yield 'montanha'
  pontos.trem = yield* trilho(
    (
      [
        [69, 56],
        [96, 56],
        [105, 52],
        [108, 42],
        [108, -7],
        [103, -16],
        [91, -18],
        [50, -18],
        [39, -13],
        [36, 1],
        [36, 42],
        [41, 53],
        [50, 56],
      ] as const
    ).map(([x, z]) => [x, 0.09, z]),
    true,
  )
}
