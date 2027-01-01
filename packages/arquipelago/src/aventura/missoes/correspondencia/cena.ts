import {
  type OficinaDoNico,
  oficinasDoNico,
  type Placas,
} from '@sistemazero/arquipelago-contracts/correspondencia'
import * as T from 'three'
import { MAR } from '../../aguas'
import type { Ponto, Solido, Terreno } from '../../contratos'
import type { objetosDaIlha } from '../../ilhas/objetos'
import { entrega, espera, oficinas, piers, testeDeAtracacao } from './locais'

type Arte = Pick<ReturnType<typeof objetosDaIlha>, 'boxGeo' | 'paint' | 'shape' | 'cube'>
type Alvo = { oficina: OficinaDoNico; indice?: number }
type Trecho = { x: number; y: number; z: number }

export function montarCorrespondencia(scene: T.Scene, land: Terreno, solid: Solido, arte: Arte) {
  const grupos = { vento: new T.Group(), cais: new T.Group() }
  const madeira = '#9a562e',
    azul = '#164891',
    creme = '#fff3c9',
    ouro = '#ffc52e'
  const hit: T.Object3D[] = []
  const pecasDoCais: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[] = []
  const estaticos: Record<OficinaDoNico, Map<T.Material, T.Mesh[]>> = {
    vento: new Map(),
    cais: new Map(),
  }
  const birutas: T.Object3D[][] = []
  const mostrar = { vento: [] as T.Object3D[][], cais: [] as T.Object3D[][] }
  const forma = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const angulo = Math.PI * (j / 5 + 0.5)
    const raio = j % 2 ? 0.23 : 0.5
    const x = Math.cos(angulo) * raio,
      y = Math.sin(angulo) * raio
    if (j === 0) forma.moveTo(x, y)
    else forma.lineTo(x, y)
  }
  forma.closePath()
  const estrela = new T.ExtrudeGeometry(forma, { depth: 0.12, bevelEnabled: false })
  const circulo = new T.CylinderGeometry(0.43, 0.43, 0.16, 16)
  const bico = new T.ConeGeometry(0.45, 0.53, 3)
  function cubo(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    estacao?: OficinaDoNico,
  ) {
    const o = arte.cube(g, x, y, z, w, h, d, c)
    if (estacao) {
      const lote = estaticos[estacao]
      const grupo = lote.get(o.material) ?? []
      grupo.push(o)
      lote.set(o.material, grupo)
    }
    return o
  }
  function simbolos(g: T.Group, vento: boolean) {
    return [0, 1, 2].map((i) => {
      const m = new T.Group()
      g.add(m)
      if (vento) {
        // Cada seta é uma pequena biruta sobre a placa.
        m.position.set(0, 0.03, 0.13)
        m.rotation.z = ((1 - i) * Math.PI) / 2
        cubo(m, 0, -0.14, 0, 0.24, 0.58, 0.11, creme)
        const ponta = new T.Mesh(bico, arte.paint(ouro))
        ponta.position.y = 0.27
        m.add(ponta)
      } else {
        const p = new T.Mesh([estrela, circulo, arte.boxGeo][i], arte.paint(creme))
        if (i === 1) p.rotation.x = Math.PI / 2
        if (i === 2) p.scale.set(0.88, 0.27, 0.15)
        p.position.z = 0.14
        m.add(p)
      }
      m.visible = false
      return m
    })
  }
  for (const id of oficinasDoNico) {
    const lugar = oficinas[id],
      grupo = grupos[id]
    scene.add(grupo)
    const { x, z } = lugar.entrada
    arte.shape('box', x, land(x, z), z, 0.8, 0.25, grupo)
    if (id === 'vento') {
      // Bancada da Íris. O envelope repousa na superfície antes do teste.
      const y = land(x, z)
      for (const dx of [-0.72, 0.72]) cubo(grupo, x + dx, y + 0.45, z, 0.15, 0.9, 0.7, madeira, id)
      cubo(grupo, x, y + 0.9, z, 1.92, 0.15, 1.03, madeira, id)
      cubo(grupo, x, y + 1.01, z, 0.6, 0.07, 0.38, creme, id)
    }
    solid(x, z, 0.8, 0.8, 0, false, land(x, z), 0.8)
    for (const [i, p] of lugar.placas.entries()) {
      const y = land(p.x, p.z)
      const poste = new T.Group()
      poste.position.set(p.x, y, p.z)
      poste.rotation.y = id === 'vento' ? 0.24 : 2.8
      grupo.add(poste)
      const h = 1.38 + i * 0.27
      const suporte = cubo(
        poste,
        0,
        h / 2,
        0,
        0.16,
        h,
        0.16,
        madeira,
        id === 'vento' ? id : undefined,
      )
      solid(p.x, p.z, 0.16, 0.16, 0, false, y, h)
      const placa = cubo(poste, 0, h, 0, 1.15, 1.03, 0.17, azul)
      placa.userData.estacao = { oficina: id, indice: i } satisfies Alvo
      hit.push(placa)
      if (id === 'cais') pecasDoCais.push(suporte, placa)
      const glifos = new T.Group()
      glifos.position.y = h
      poste.add(glifos)
      mostrar[id].push(simbolos(glifos, id === 'vento'))
      if (id === 'vento') {
        cubo(poste, 0, h + 0.67, 0, 0.09, 0.43, 0.09, madeira, id)
        const biruta = new T.Group()
        biruta.scale.setScalar(0.52)
        biruta.position.set(0, h + 0.77, 0)
        poste.add(biruta)
        birutas.push(simbolos(biruta, true))
        // A rede recebe o envelope quando o teste termina nesta guia.
        for (let j = -2; j <= 2; j++) {
          cubo(poste, -0.12 + j * 0.12, 0.47, 0.65, 0.027, 0.3, 0.62, creme, id).rotation.y =
            j * 0.12
        }
        cubo(poste, -0.12, 0.7, 0.87, 0.77, 0.06, 0.06, madeira, id)
      }
    }
  }
  const papel = new T.Group()
  cubo(papel, 0, 0, 0, 0.82, 0.12, 0.54, creme)
  cubo(papel, 0, 0.075, 0, 0.17, 0.04, 0.17, '#c45024')
  grupos.vento.add(papel)
  papel.visible = false
  const caixa = new T.Group()
  caixa.position.set(29, land(29, 211) + 0.06, 211)
  grupos.cais.add(caixa)
  pecasDoCais.push(cubo(caixa, 0, 0.25, 0, 0.86, 0.5, 0.66, madeira))
  const copia = cubo(caixa, 0, 0.58, 0, 0.68, 0.13, 0.55, creme)
  copia.visible = false
  for (const [i, p] of piers.entries()) {
    for (let j = 0; j < 4; j++)
      cubo(grupos.cais, p.x, MAR + 0.68, p.z - j * 1.15, 3, 0.24, 1.11, madeira, 'cais')
    for (const x of [p.x - 1.3, p.x + 1.3])
      cubo(grupos.cais, x, MAR, p.z, 0.25, 1.7, 0.25, madeira, 'cais')
    const boia = new T.Group()
    boia.position.set(p.x, MAR + 0.7, p.z + 2)
    simbolos(boia, false)[i]!.visible = true
    grupos.cais.add(boia)
  }
  // Os suportes, as redes e as tábuas usam a mesma malha por material.
  // O envelope, as placas acionáveis e o barco mantêm sua apresentação própria.
  for (const id of oficinasDoNico) {
    grupos[id].updateMatrixWorld(true)
    for (const [material, pecas] of estaticos[id]) {
      const lote = new T.InstancedMesh(arte.boxGeo, material, pecas.length)
      pecas.forEach((p, i) => {
        lote.setMatrixAt(i, p.matrixWorld)
        p.removeFromParent()
      })
      lote.castShadow = true
      lote.receiveShadow = true
      lote.computeBoundingSphere()
      grupos[id].add(lote)
    }
    estaticos[id].clear()
  }
  // O lote da praia é separado dos píeres. As placas originais ficam na
  // hierarquia para a seleção por raio, mas somente as instâncias são desenhadas.
  const placasDoCais = new T.InstancedMesh(arte.boxGeo, arte.paint(0xffffff), pecasDoCais.length)
  for (const [i, p] of pecasDoCais.entries()) {
    placasDoCais.setMatrixAt(i, p.matrixWorld)
    placasDoCais.setColorAt(i, p.material.color)
    p.visible = false
  }
  placasDoCais.castShadow = true
  placasDoCais.receiveShadow = true
  placasDoCais.computeBoundingSphere()
  grupos.cais.add(placasDoCais)
  const barco = arte.shape('boat', espera.x, MAR, espera.z, 3.3, Math.PI, grupos.cais)
  let animacao: { id: OficinaDoNico; pontos: Trecho[]; inicio: number; duracao: number } | undefined
  function iniciar(
    id: OficinaDoNico,
    falha: number | null,
    quantidade: number,
    tempo: number,
    reduzir: boolean,
  ) {
    const pontos: Trecho[] = []
    if (id === 'vento') {
      const base = oficinas.vento.entrada
      pontos.push({ ...base, y: land(base.x, base.z) + 1.15 })
      for (const [i, p] of oficinas.vento.placas.slice(0, quantidade).entries()) {
        pontos.push({ ...p, y: land(p.x, p.z) + 2.38 })
        if (falha === i) {
          const x = p.x - 0.12,
            z = p.z + 0.65
          pontos.push({ x, y: land(x, z) + 0.55, z })
          break
        }
      }
      if (falha === null) pontos.push({ ...entrega, y: land(entrega.x, entrega.z) + 1.16 })
    } else {
      for (const p of falha === null ? testeDeAtracacao : [espera]) pontos.push({ ...p, y: MAR })
    }
    const objeto = id === 'vento' ? papel : barco
    objeto.visible = true
    const alvo = reduzir ? pontos.at(-1)! : pontos[0]!
    objeto.position.set(alvo.x, alvo.y, alvo.z)
    animacao =
      reduzir || pontos.length === 1
        ? undefined
        : { id, pontos, inicio: tempo, duracao: (pontos.length - 1) * 0.68 }
  }
  function atualizar(u: Ponto, tempo: number, reduzir: boolean) {
    for (const id of oficinasDoNico) {
      const p = oficinas[id].entrada
      grupos[id].visible = Math.abs(u.x - p.x) < 58 && Math.abs(u.z - p.z) < 68
    }
    if (!animacao) return
    const { id, pontos, inicio, duracao } = animacao
    const t = reduzir ? 1 : Math.max(0, Math.min(1, (tempo - inicio) / duracao))
    const pos = t * (pontos.length - 1),
      j = Math.min(pontos.length - 2, Math.floor(pos))
    const a = pontos[j]!,
      b = pontos[j + 1]!,
      k = pos - j
    const objeto = id === 'vento' ? papel : barco
    objeto.position.set(
      a.x + (b.x - a.x) * k,
      a.y + (b.y - a.y) * k + (id === 'vento' ? 0.42 * Math.sin(k * Math.PI) : 0),
      a.z + (b.z - a.z) * k,
    )
    if (t >= 1) animacao = undefined
  }
  function vento(vez: Placas, n: number) {
    for (const [i, grupo] of birutas.entries()) {
      for (const [j, s] of grupo.entries()) s.visible = i < n && vez[i] === j
    }
  }
  function placas(id: OficinaDoNico, valores: Placas, n: number) {
    for (const [i, grupo] of mostrar[id].entries())
      for (const [j, s] of grupo.entries()) s.visible = i < n && j === valores[i]
  }
  return {
    atualizar,
    iniciar,
    placas,
    vento,
    animando: () => !!animacao,
    entregue: (chegou: boolean) => {
      copia.visible = chegou
    },
    toque(ray: T.Raycaster, u: Ponto): Alvo | undefined {
      const objetos = hit.filter(
        (o) =>
          o.parent?.parent?.visible &&
          Math.hypot(u.x - o.parent!.position.x, u.z - o.parent!.position.z) < 6,
      )
      return ray.intersectObjects(objetos, false)[0]?.object.userData.estacao
    },
  }
}
