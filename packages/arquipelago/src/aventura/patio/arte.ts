import type { Peca } from '@sistemazero/arquipelago-contracts/patio/planta'
import * as T from 'three'
import { montarGeometrias } from '../recursos/acervo'
import { type Malha, preparar } from '../recursos/decodificar'
import dados from './arte.json'
import { altura, centro, type Recintos, u } from './recintos'
import { alto, fundo, largura, piso, trilha } from './terreno'
import { visibilidade } from './visibilidade'

export async function carregar(signal: AbortSignal) {
  const modelos = new Map<string, Malha>()
  await preparar(dados, 2, (m) => modelos.set(m.id, m), signal)
  return modelos
}
export function desenharPatio(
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
  const cor = (k: string) => css.getPropertyValue('--kz-' + k).trim()
  const tintas = { s: cor('amarelo'), a: cor('azul'), b: cor('roxo') }
  const noite = cor('noite')
  const pedra = new T.MeshLambertMaterial({ vertexColors: true })
  const liso = new T.MeshLambertMaterial()
  const mostrar = visibilidade(arte)
  const lotes = new Map<T.BufferGeometry, Array<{ m: T.Matrix4; cor?: string; limite?: T.Box3 }>>()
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
  ) {
    const geo = typeof id === 'string' ? geos.get(id)! : id
    const m = new T.Matrix4()
      .makeRotationY(vertical ? Math.PI / 2 : 0)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    const limite = recorte
      ? new T.Box3().setFromCenterAndSize(
          new T.Vector3(x, y, z),
          new T.Vector3(vertical ? d : w, h, vertical ? w : d),
        )
      : undefined
    const lote = lotes.get(geo) ?? []
    lote.push({ m, cor: tinta, limite })
    lotes.set(geo, lote)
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
  fixar('pilar_glifo_curto', rec.pedestal.x, piso + 0.625, rec.pedestal.z, 1, 1.25, 1)
  fixar(marcas.s, rec.pedestal.x, piso + 1.28, rec.pedestal.z, 0.49, 1, 0.49, false, tintas.s)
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
  const grupos = rec.salas.map(({ r, muros, blocos, grades, saida }) => {
    const setor = new T.Group()
    arte.add(setor)
    const centroSala = centro(r, Math.floor((r.w * r.h) / 2))
    for (let i = 0; i < r.w * r.h; i++) {
      const { x, z } = centro(r, i)
      if (!r.muros.has(i)) fixar('plataforma_friso_7x7', x, piso - 0.2, z, 2.086, 0.45, 2.086)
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
      const bloco = new T.Mesh(
        geos.get('bloco_01_pacote'),
        new T.MeshLambertMaterial({ color: tintas[k] }),
      )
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
      const mat = new T.MeshLambertMaterial({ color: tintas[k] })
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
    return (x: number, z: number) => {
      setor.visible = Math.hypot(centroSala.x - x, centroSala.z - z) < 54
      if (!setor.visible) return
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
  for (const [geo, itens] of lotes) {
    const lote = new T.InstancedMesh(geo, itens[0]!.cor ? liso : pedra, itens.length)
    itens.forEach(({ m, cor, limite }, i) => {
      lote.setMatrixAt(i, m)
      if (cor) lote.setColorAt(i, new T.Color(cor))
      if (limite) mostrar.registrar(lote, m, i, limite)
    })
    arte.add(lote)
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
  return {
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
    atualizar(cam: T.Camera, x: number, z: number, dt: number) {
      arte.visible = Math.hypot(x + 86, z + 137) < 135
      if (!arte.visible) return
      for (const atualizar of grupos) atualizar(x, z)
      mostrar.ajustar(cam, ponto.set(x, piso + 0.84, z), dt)
    },
  }
}
