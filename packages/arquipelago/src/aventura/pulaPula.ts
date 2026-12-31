import * as T from 'three'

// Seis saltos em doze segundos. Em contato, a sola e o centro da malha
// compartilham a mesma altura. No voo, gravidade constante e lona livre.
const nivel = 1.07,
  g = 9.81
const suave = (t: number) => t * t * (3 - 2 * t)
export function saltoNaLona(f: number) {
  const ciclo = Math.min(5.999999999, Math.max(0, f) * 6),
    n = Math.floor(ciclo),
    t = (ciclo - n) * 2
  const contato = [0.36, 0.29, 0.24, 0.19, 0.24, 0.29][n]!
  const pouso = n === 5 ? 1.65 : 2 - contato
  const duracao = pouso - contato,
    v = (g * duracao) / 2
  const profundidade = 0.43
  if (t >= contato && t < pouso) {
    const a = t - contato
    return {
      lona: nivel,
      pe: nivel + 0.5 * g * a * (duracao - a),
      pose: a < duracao * 0.58 ? 'pulo_no_ar' : 'cair',
      contato: false,
    }
  }
  const sai = t < contato
  const inicio = n === 0 ? 0.18 : 0,
    fim = n === 5 ? 1.82 : 2
  let carga: number
  if (sai && t < inicio) carga = suave(t / inicio)
  else if (!sai && t > fim) carga = 1 - suave((t - fim) / (2 - fim))
  else {
    const janela = sai ? contato - inicio : fim - pouso
    const u = sai ? (t - inicio) / janela : (fim - t) / janela
    // Igualar a derivada à velocidade vertical da parábola evita um tranco na troca de fase.
    carga = 1 - u ** ((v * janela) / profundidade)
  }
  const y = nivel - profundidade * carga
  return { lona: y, pe: y, pose: sai ? 'pulo_inicio' : 'pulo_fim', contato: true }
}
export function montarLona(parque: T.Object3D) {
  const segmentos = 48,
    aneis = 12,
    vertices: number[] = [],
    triangulos: number[] = [],
    pesos: number[] = [],
    cores: number[] = []
  const cor = new T.Color()
  for (let j = 0; j <= aneis; j++) {
    const r = (3.64 * j) / aneis
    cor.set(j === aneis || j === 9 ? 0x75bcff : 0x185df6)
    for (let i = 0; i < segmentos; i++) {
      const a = (i * Math.PI * 2) / segmentos
      vertices.push(r * Math.sin(a), 0, r * Math.cos(a))
      pesos.push(1 - suave(Math.min(1, Math.max(0, (r - 0.66) / 2.98))))
      cores.push(cor.r, cor.g, cor.b)
      if (!j) continue
      const x = j * segmentos + i,
        y = j * segmentos + ((i + 1) % segmentos)
      triangulos.push(x - segmentos, x, y)
      if (j > 1) triangulos.push(x - segmentos, y, y - segmentos)
    }
  }
  const forma = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage)
  forma.setAttribute('position', pos)
  forma.setAttribute('color', new T.Float32BufferAttribute(cores, 3))
  forma.setIndex(triangulos)
  forma.boundingSphere = new T.Sphere(new T.Vector3(), 3.7)
  const m = new T.Mesh(forma, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  m.name = 'lona-elastica'
  m.receiveShadow = true
  m.position.set(49, nivel, 41)
  parque.add(m)
  const sombra = new T.Mesh(
    new T.CircleGeometry(0.48, 24).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x061d6a, transparent: true, depthWrite: false }),
  )
  parque.add(sombra)
  let anterior: number | undefined
  return (f: number): [number, number, number, number] => {
    const estado = saltoNaLona(f)
    if (anterior !== estado.lona) {
      anterior = estado.lona
      for (let i = 0; i < pos.count; i++) pos.setY(i, (estado.lona - nivel) * pesos[i]!)
      pos.needsUpdate = true
      forma.computeVertexNormals()
    }
    sombra.visible = f > 0 && f < 1
    sombra.position.set(49, estado.lona + 0.008, 41)
    sombra.material.opacity = 0.34 / (1 + estado.pe - estado.lona)
    return [49, estado.pe, 41, 0]
  }
}
