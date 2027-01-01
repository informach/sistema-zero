import type { Peca } from '@sistemazero/arquipelago-contracts/patio/planta'
import * as T from 'three'
import { montarGeometrias } from '../recursos/acervo'
import { type Malha, preparar } from '../recursos/decodificar'
import dados from './arte.json'
import { x as mx, z as mz, pe, pouso, topo } from './mirante'
import { altura, centro, type Recintos, u } from './recintos'
import { alto, fundo, largura, piso, trilha } from './terreno'
import { visibilidade } from './visibilidade'

export async function carregar(signal: AbortSignal) {
  const modelos = new Map<string, Malha>()
  await preparar(dados, 2, (m) => modelos.set(m.id, m), signal)
  return modelos
}
// Manter a plataforma completa no mirante. No piso só as faces que chegam
// à superfície do terreno podem contribuir para a imagem.
export function ladrilho(plataforma: T.BufferGeometry) {
  const g = plataforma.clone()
  const y = g.getAttribute('position')
  const indices = g.index!.array
  const faces: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!,
      b = indices[i + 1]!,
      c = indices[i + 2]!
    if (Math.max(y.getY(a), y.getY(b), y.getY(c)) * 0.45 >= 0.2) faces.push(a, b, c)
  }
  return g.setIndex(faces)
}
export function* desenharPatio(
  scene: T.Scene,
  rec: Recintos,
  modelos: Map<string, Malha>,
  land: (x: number, z: number) => number,
  css: CSSStyleDeclaration,
) {
  const arte = new T.Group()
  scene.add(arte)
  const geos = new Map<string, T.BufferGeometry>()
  for (const [id, m] of modelos) {
    const g = montarGeometrias(m).frames[0]!
    g.translate(0, -m.d[1]! / 2, 0).scale(1 / m.d[0]!, 1 / m.d[1]!, 1 / m.d[2]!)
    geos.set(id, g)
  }
  const pisoFriso = ladrilho(geos.get('plataforma_friso_7x7')!)
  yield 'patio-malhas'
  const cor = (k: string) => css.getPropertyValue('--kz-' + k).trim()
  const tintas = { s: cor('amarelo'), a: cor('azul'), b: cor('roxo') }
  const noite = cor('noite')
  const pedra = new T.MeshLambertMaterial({ vertexColors: true })
  const liso = new T.MeshLambertMaterial()
  const mostrar = visibilidade(arte)
  type Item = { m: T.Matrix4; cor?: string; limite?: T.Box3 }
  const lotes = new Map<T.BufferGeometry, Map<number, Item[]>>()
  const cubo = new T.BoxGeometry()
  const areia = '#f9e6bf'
  const ouro = cor('amarelo-degrau')
  const cilindro = new T.CylinderGeometry(0.5, 0.5, 1, 24)
  function fixar(
    id: keyof typeof dados | T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    vertical = false,
    tinta?: string,
    recorte = false,
    giro = 0,
  ) {
    const geo = typeof id === 'string' ? geos.get(id)! : id
    const m = new T.Matrix4()
      .makeRotationY(vertical ? Math.PI / 2 : 0)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    if (giro)
      m.makeRotationZ(giro)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z)
    const limite = recorte
      ? new T.Box3().setFromCenterAndSize(
          new T.Vector3(x, y, z),
          new T.Vector3(vertical ? d : w, h, vertical ? w : d),
        )
      : undefined
    const setores = lotes.get(geo) ?? new Map<number, Item[]>()
    const setor =
      id === 'muro_friso_7m' || id === pisoFriso ? (x < -86 ? 1 : 2) + (z < -154 ? 0 : 2) : 0
    const lote = setores.get(setor) ?? []
    lote.push({ m, cor: tinta, limite })
    setores.set(setor, lote)
    lotes.set(geo, setores)
  }
  for (let i = 1; i < trilha.length; i++) {
    const [a, b] = trilha[i - 1]!,
      [c, d] = trilha[i]!
    for (let j = 0; j < 13; j++) {
      const t = j / 13,
        x = a + (c - a) * t,
        z = b + (d - b) * t
      fixar(
        cilindro,
        x,
        land(x, z) - 0.079,
        z,
        1.35,
        0.2,
        1.12,
        false,
        j % 3 === 0 ? tintas.s : '#f9e6bf',
      )
    }
    if (i < 3)
      for (const lado of [-1, 1]) {
        const x = c + lado * 2.1
        fixar('pilar_glifo_curto', x, land(x, d) + 0.65, d, 0.72, 1.3, 0.72)
      }
  }
  fixar(
    'entrada_arco',
    rec.entrada.x,
    piso + 2.6,
    rec.entrada.z,
    6.1,
    5.2,
    2.4,
    false,
    undefined,
    true,
  )
  function simbolo(n: number) {
    const partes: T.Shape[] = []
    const forma = new T.Shape()
    if (n === 9) {
      forma.absarc(0, 0, 0.49, 0, Math.PI * 2, false)
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        const raio = new T.Shape()
        for (const [r, t] of [
          [0.64, -0.14],
          [1, -0.1],
          [1, 0.1],
          [0.64, 0.14],
        ] as const) {
          const x = Math.sin(a + t) * r,
            y = Math.cos(a + t) * r
          if (t === -0.14) raio.moveTo(x, y)
          else raio.lineTo(x, y)
        }
        partes.push(raio)
      }
    } else
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n
        if (j === 0) forma.moveTo(0, 1)
        else forma.lineTo(Math.sin(a), Math.cos(a))
      }
    return new T.ShapeGeometry([forma, ...partes]).rotateX(-Math.PI / 2)
  }
  const marcas = { s: simbolo(9), a: simbolo(4), b: simbolo(3) }
  const sinal = (k: Peca) => (k === 's' ? noite : '#ffffff')
  function placa(x: number, z: number, k: Peca, alvo = false) {
    fixar('placa_pressao', x, piso + 0.026, z, 1.74, 0.1, 1.74, false, alvo ? noite : tintas[k])
    fixar(cilindro, x, piso + 0.089, z, 1.32, 0.025, 1.32, false, alvo ? noite : tintas[k])
    if (k === 's' && !alvo) fixar(cilindro, x, piso + 0.11, z, 0.49, 0.02, 0.49, false, noite)
    else fixar(marcas[k], x, piso + 0.11, z, 0.52, 1, 0.52, false, alvo ? tintas[k] : sinal(k))
  }
  const { mirante } = rec
  fixar('escadaria_pedra_3m', mx, piso + 1.4, pe - 3, 3.7, 3.2, 6)
  fixar('plataforma_friso_7x7', mx, piso + 1.5, mz, 7, 3, 7)
  for (const [x, z, w, d] of mirante.cercas)
    fixar('cerca_bambu_3_5m', x, topo + 0.675, z, Math.max(w, d), 1.35, 0.2, w < d)
  for (const { x, z, h } of mirante.lados)
    fixar('muro_friso_7m', x, piso + h / 2, z, 1, h, 0.28, true, undefined, true)
  fixar('pilar_glifo_curto', mx, topo + 0.625, mz, 1, 1.25, 1)
  fixar(cilindro, mx, topo + 1.27, mz, 2.1, 0.12, 2.1, false, ouro)
  fixar(cilindro, mx, topo + 1.34, mz, 1.96, 0.06, 1.96, false, noite)
  fixar(cilindro, mx, topo + 1.4, mz, 0.86, 0.09, 0.86, false, tintas.s)
  const raios = new T.InstancedMesh(cubo, new T.MeshBasicMaterial(), 9)
  for (let i = 0; i < 9; i++) {
    const t = (2 * Math.PI * i) / 9
    raios.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(t)
        .scale(new T.Vector3(0.16, 0.09, 0.37))
        .setPosition(mx + 0.69 * Math.sin(t), topo + 1.41, mz + 0.69 * Math.cos(t)),
    )
  }
  const aceso = new T.Color(tintas.s),
    apagado = new T.Color(ouro)
  raios.setColorAt(0, apagado)
  let anteriores = -1
  const trancas = new T.Group()
  arte.add(raios, trancas)
  fixar(cubo, mx + 3.45, topo + 0.26, mz, 0.3, 0.52, 2, false, ouro)
  for (const [x, z, w, d] of [[mx, pe, 3.6, 0.22], ...mirante.protecoes] as const) {
    for (const y of z === pe ? [0.6, 1.8] : [0.7, 2.1, 3.5]) {
      const grade = new T.Mesh(geos.get('cerca_bambu_3_5m'), pedra)
      grade.position.set(x, piso + y, z)
      grade.scale.set(Math.max(w, d), z === pe ? 1.2 : 1.4, 0.22)
      if (w < d) grade.rotation.y = Math.PI / 2
      trancas.add(grade)
    }
  }
  for (const { meio, y, giro, largura } of mirante.secoes) {
    for (const lado of [-1, 0, 1]) {
      const a = lado ? 0.14 : -0.14
      fixar(
        cubo,
        meio - Math.sin(giro) * a,
        y + Math.cos(giro) * a,
        mz + lado * 0.86,
        largura + 0.03,
        lado ? 0.52 : 0.28,
        lado ? 0.18 : 1.85,
        false,
        lado ? ouro : tintas.s,
        false,
        giro,
      )
    }
  }
  const retorno = [
    [mx, pe + 1],
    [pouso.x, pe + 1],
    [pouso.x, mz],
    [pouso.x, -135.5],
    [rec.entrada.x, -135.5],
  ] as const
  for (const i of [1, 3, 4]) {
    const [a, b] = retorno[i - 1]!,
      [x, z] = retorno[i]!
    const n = Math.ceil(Math.hypot(x - a, z - b) / 1.28)
    for (let j = 0; j < n; j++) {
      fixar(
        cilindro,
        a + ((x - a) * j) / n,
        piso - 0.03,
        b + ((z - b) * j) / n,
        1.65,
        0.1,
        1.65,
        false,
        j % 5 ? areia : tintas.s,
      )
    }
  }
  yield 'patio-mirante'
  const apoio = centro(rec.salas[3]!.r, 3 * rec.salas[3]!.r.w + 3)
  const guia = new T.InstancedMesh(
    new T.RingGeometry(0.55, 0.69, 8, 1, 0, 0.34).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: tintas.a }),
    12,
  )
  for (let j = 0; j < 12; j++) guia.setMatrixAt(j, new T.Matrix4().makeRotationY((j * Math.PI) / 6))
  guia.position.set(apoio.x, piso + 0.12, apoio.z)
  guia.visible = false
  arte.add(guia)
  const tons = new Map<string, T.MeshLambertMaterial>()
  function material(cor: string) {
    let mat = tons.get(cor)
    if (!mat) {
      mat = new T.MeshLambertMaterial({ color: cor })
      tons.set(cor, mat)
    }
    return mat
  }
  const grupos = rec.salas.map(({ r, muros, blocos, grades, saida }) => {
    const setor = new T.Group()
    arte.add(setor)
    const centroSala = centro(r, Math.floor((r.w * r.h) / 2))
    for (let i = 0; i < r.w * r.h; i++) {
      const { x, z } = centro(r, i)
      if (!r.muros.has(i)) fixar(pisoFriso, x, piso - 0.2, z, 2.086, 0.45, 2.086)
    }
    for (const { x, z, w, d } of muros)
      fixar(
        'muro_friso_7m',
        x,
        piso + altura / 2,
        z,
        Math.max(w, d),
        altura,
        Math.min(w, d),
        w < d,
        undefined,
        true,
      )
    const alvo = centro(r, r.alvo)
    placa(alvo.x, alvo.z, 's', true)
    for (const t of r.travas) {
      const { x, z } = centro(r, t.placa)
      placa(x, z, t.peca)
    }
    fixar(
      'portao_01_pacote',
      saida.x,
      piso + 1.88,
      saida.z,
      3.14,
      3.76,
      0.36,
      saida.w < saida.d,
      undefined,
      true,
    )
    const caixas = Array.from(blocos, ([k, col]) => {
      const bloco = new T.Mesh(geos.get('bloco_01_pacote'), material(tintas[k]))
      bloco.scale.set(largura, alto, fundo)
      const marca = new T.Mesh(
        marcas[k],
        new T.MeshBasicMaterial({ color: sinal(k), side: T.DoubleSide }),
      )
      marca.scale.set(0.43 / largura, 1, 0.43 / fundo)
      marca.position.y = 0.54
      bloco.add(marca)
      setor.add(bloco)
      return { bloco, col }
    })
    const acesas = r.travas.map((t) => {
      const p = centro(r, t.placa)
      const aro = new T.Mesh(
        new T.RingGeometry(0.81, 0.94, 28).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ color: '#ffffff' }),
      )
      aro.position.set(p.x, piso + 0.13, p.z)
      setor.add(aro)
      return aro
    })
    const portas = [...grades, saida].map(({ x, z, w, d, col }, i) => {
      const portao = new T.Group()
      const k = r.travas[i]?.peca ?? 's'
      const mat = material(tintas[k])
      for (const t of [0.25, 0.75]) {
        const faixa = new T.Mesh(geos.get('cerca_bambu_3_5m'), mat)
        faixa.scale.set(u, altura / 2, 0.3)
        faixa.position.y = altura * t
        portao.add(faixa)
      }
      // A mesma forma no peso, na placa e nos dois lados da grade.
      const selo = new T.Group()
      const fundo = new T.Mesh(cilindro, mat)
      fundo.scale.set(0.96, 0.34, 0.96)
      selo.add(fundo)
      const desenho = new T.Mesh(
        marcas[k],
        new T.MeshBasicMaterial({ color: sinal(k), side: T.DoubleSide }),
      )
      desenho.scale.set(0.38, 1, 0.38)
      desenho.position.y = 0.18
      selo.add(desenho)
      selo.position.y = altura * 0.64
      selo.rotation.x = Math.PI / 2
      const verso = selo.clone()
      verso.remove(verso.children[0]!)
      verso.rotation.x = -Math.PI / 2
      portao.add(selo, verso)
      portao.rotation.y = w < d ? Math.PI / 2 : 0
      portao.position.set(x, piso, z)
      setor.add(portao)
      return { portao, col }
    })
    let sincronizado = false
    return (x: number, z: number) => {
      setor.visible = Math.hypot(centroSala.x - x, centroSala.z - z) < 32
      if (mudou) sincronizado = false
      if (!setor.visible || (!mudou && !animando && sincronizado)) return
      sincronizado = true
      for (const { bloco, col } of caixas) {
        bloco.visible = col.isEnabled()
        if (bloco.visible) bloco.position.copy(col.translation())
      }
      for (const { portao, col } of portas) portao.visible = col.isEnabled()
      if (r.nivel === 4)
        guia.visible =
          saida.col.isEnabled() &&
          !grades[0]!.col.isEnabled() &&
          Math.abs(blocos.get('s')!.translation().x - apoio.x) < 0.1
      for (const [i, aro] of acesas.entries()) aro.visible = !portas[i]!.portao.visible
    }
  })
  yield 'patio-salas'
  const setores: Array<(x: number, z: number) => void> = []
  for (const [geo, grupos] of lotes)
    for (const [indice, itens] of grupos) {
      const lote = new T.InstancedMesh(geo, itens[0]!.cor ? liso : pedra, itens.length)
      itens.forEach(({ m, cor, limite }, i) => {
        lote.setMatrixAt(i, m)
        if (cor) lote.setColorAt(i, new T.Color(cor))
        if (limite) mostrar.registrar(lote, m, i, limite)
      })
      arte.add(lote)
      if (indice) {
        const simples = new T.InstancedMesh(cubo, liso, itens.length)
        const tinta = new T.Color(geo === geos.get('muro_friso_7m') ? '#a78d70' : '#d8bd92')
        itens.forEach(({ m }, i) => {
          simples.setMatrixAt(i, m)
          simples.setColorAt(i, tinta)
        })
        arte.add(simples)
        setores.push((x, z) => {
          const d = Math.hypot(x + (indice % 2 ? 96.5 : 75.5), z + (indice <= 2 ? 162.4 : 145.6))
          lote.visible = d < (lote.visible ? 23 : 21)
          simples.visible = !lote.visible
        })
      }
      yield 'patio-lote'
    }
  const dica = new T.Mesh(
    new T.RingGeometry(0.52, 0.67, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: tintas.a }),
  )
  dica.visible = false
  arte.add(dica)
  const seta = new T.Mesh(new T.ConeGeometry(0.28, 0.6, 6).rotateX(Math.PI / 2), dica.material)
  dica.add(seta)
  const pontos = new T.InstancedMesh(cilindro, dica.material, 49)
  dica.add(pontos)
  function indicar(
    x: number,
    z: number,
    [dx, dz]: readonly number[],
    caminho: { x: number; z: number }[],
  ) {
    dica.visible = true
    dica.position.set(x, piso + 0.18, z)
    seta.rotation.y = Math.atan2(dx!, dz!)
    seta.position.set(dx! * 0.93, 0.09, dz! * 0.93)
    pontos.count = caminho.length
    caminho.forEach((p, i) => {
      pontos.setMatrixAt(
        i,
        new T.Matrix4().makeScale(0.3, 0.02, 0.3).setPosition(p.x - x, 0, p.z - z),
      )
    })
    pontos.instanceMatrix.needsUpdate = true
    pontos.computeBoundingSphere()
  }
  const ponto = new T.Vector3()
  let versao = -1,
    mudou = false,
    animando = false
  return {
    arte,
    fechar() {
      dica.visible = false
      const mat = new T.MeshLambertMaterial({ color: noite })
      for (const t of [0.25, 0.75]) {
        const grade = new T.Mesh(geos.get('cerca_bambu_3_5m'), mat)
        grade.scale.set(u, altura / 2, 0.3)
        grade.position.set(rec.entrada.x, piso + altura * t, rec.entrada.z)
        arte.add(grade)
      }
    },
    dica,
    indicar,
    atualizar(cam: T.Camera, x: number, y: number, z: number, dt: number) {
      arte.visible = Math.hypot(x + 86, z + 137) < 135
      if (!arte.visible) return
      mudou = versao !== rec.versao
      versao = rec.versao
      animando = rec.movendo
      if (anteriores !== mirante.raios) {
        anteriores = mirante.raios
        for (let i = 0; i < 9; i++) raios.setColorAt(i, i < anteriores ? aceso : apagado)
        raios.instanceColor!.needsUpdate = true
      }
      trancas.visible = mirante.grade.isEnabled()
      for (const atualizar of setores) atualizar(x, z)
      for (const atualizar of grupos) atualizar(x, z)
      mostrar.ajustar(cam, ponto.set(x, y + 0.84, z), dt)
    },
  }
}
