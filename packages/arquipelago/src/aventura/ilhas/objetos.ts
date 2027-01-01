import * as T from 'three'
import { lotesDeInstancias } from '../apresentacao/instancias'
import { invadeLote } from '../cameraDoLote'
import type * as C from '../contratos'
import type { montarGeometrias } from '../recursos/acervo'

export function objetosDaIlha(
  scene: T.Scene,
  files: Record<string, ReturnType<typeof montarGeometrias>>,
  land: C.Terreno,
  solid: C.Solido,
  lotX: number,
  lotZ: (i: number) => number,
  island: (z: number) => number,
) {
  const { max, min, sin, cos, abs } = Math
  const clamp = (v: number, l: number, h: number) => max(l, min(h, v))
  const batch = lotesDeInstancias()
  const common = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    boxGeo = new T.BoxGeometry(),
    paints: Record<string, T.MeshLambertMaterial> = {}
  function paint(c: number | string) {
    paints[c] ??= new T.MeshLambertMaterial({ color: c })
    return paints[c]
  }

  function mesh<M extends T.Material>(
    geo: T.BufferGeometry,
    mat: M,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = scene,
  ) {
    const o = new T.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  function cube(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number | string,
    angle = 0,
  ) {
    const o = mesh(boxGeo, paint(col), x, y, z, parent)
    o.scale.set(w, h, d)
    o.rotation.y = angle
    return o
  }

  function shape(
    id: string,
    x: number,
    y: number,
    z: number,
    h: number,
    dir = 0,
    parent: T.Object3D = scene,
  ) {
    const f = files[id]!,
      o = mesh(f.frames[0]!, common, x, y, z, parent)
    o.scale.setScalar(h / f.d[1]!)
    o.rotation.y = dir
    o.name = id
    return o
  }
  function actor(id: string, h: number) {
    const o = shape(id, 0, 0, 0, h)
    o.frustumCulled = false
    return o
  }
  const mtx = new T.Object3D()
  const put: C.Adicionar = (id, x, z, h, a = 0, block = 0, off = 0, idist = 0, implantacao) => {
    const f = files[id]!,
      k = h / f.d[1]!,
      y = land(x, z) + off,
      w = implantacao?.largura ?? f.d[0]! * k,
      d = implantacao?.profundidade ?? f.d[2]! * k
    mtx.position.set(x, y, z)
    mtx.scale.set(w / f.d[0]!, k, d / f.d[2]!)
    mtx.rotation.set(implantacao?.inclinacao ?? 0, a, 0, implantacao?.ordem ?? 'YXZ')
    mtx.updateMatrix()
    const item: C.Instancia = {
      id,
      x,
      y,
      z,
      h,
      w,
      d,
      copa:
        implantacao?.copa ??
        ['tree', 'oak', 'pine', 'pine2', 'palm', 'sakura', 'orchard', 'bush'].includes(id),
      m: mtx.matrix.clone(),
      dist: idist || clamp(max(h, w) * 8, 12, 136),
      visible: true,
    }
    const i = island(z)
    const lz = z - lotZ(i)
    if (abs(x - lotX) < 16 && lz > -16 && lz < 12) return item
    if (
      !implantacao?.cercaDoLote &&
      (!i ||
        [
          'tree',
          'oak',
          'orchard',
          'sakura',
          'pine',
          'pine2',
          'palm',
          'bush',
          'rock',
          'pink',
          'red',
          'flowers',
          'post',
          'fence',
          'stone',
        ].includes(id)) &&
      invadeLote(x - lotX, lz, w, d, a, 0.16)
    )
      return item
    if (!block && h > 0.45) {
      block =
        {
          tree: 0.14,
          oak: 0.14,
          pine: 0.17,
          pine2: 0.17,
          palm: 0.12,
          sakura: 0.13,
          orchard: 0.14,
          bench: 0.72,
          lamp: 0.13,
          rock: 0.52,
          fence: 0.82,
        }[id] ?? 0
    }
    if (!block && h > 0.24 && ['post', 'seat', 'stone', 'flag2', 'umb', 'parasol'].includes(id))
      block = id === 'seat' ? 0.76 : id === 'stone' ? 0.53 : 0.16
    if (id === 'arch') {
      // Intervalos medidos na malha do arco, preservando o vão central.
      for (const lado of [-1, 1]) {
        item.collider = solid(
          x + lado * w * 0.375 * cos(a),
          z - lado * w * 0.375 * sin(a),
          0.22 * w,
          0.82 * d,
          a,
          false,
          y,
          0.74 * h,
        )
      }
      solid(x, z, 0.84 * w, 0.72 * d, a, false, y + 0.71 * h, h * 0.29)
    } else if (block)
      item.collider = solid(
        x,
        z,
        max(0.23, block * w),
        max(0.23, block * d),
        a,
        false,
        y,
        max(0.42, h),
      )
    item.funcao = item.collider ? 'sólido' : 'decoração'
    batch[id] ??= { items: [] }
    batch[id].items.push(item)
    if (h > 1.6 && y > 0) shadows.push([x, z, min(w, d) * 0.56])
    return item
  }
  const shadows: [number, number, number][] = []

  return { common, boxGeo, paint, mesh, cube, shape, actor, put, batch, shadows }
}
