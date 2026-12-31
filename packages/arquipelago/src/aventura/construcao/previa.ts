import * as T from 'three'
import type { cameraDoLote } from '../cameraDoLote'
import type { Consulta, Objeto, Ponto, Terreno } from '../contratos'
import { pontoMaisPerto } from '../motor'
import type { Construcao } from './casa'
import { type Casa, ehMovel } from './catalogo'
import { enquadrarLote } from './vista'

type Entrada = Casa['decor'][number]
type Validacao = ReturnType<typeof import('./validar').validacaoDoLote>
const { abs, max } = Math

export interface CenaDaPrevia {
  scene: Objeto
  cube(
    parent: Objeto,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    cor: string,
  ): T.Mesh<T.BufferGeometry, T.Material>
  ray(e: PointerEvent, cam: T.Camera): void
  caster: T.Raycaster

  tamanho(): HTMLElement
  invalidar(): void
}
type Dependencias = CenaDaPrevia &
  Pick<Validacao, 'boxOf' | 'conflict'> & {
    $: Consulta
    vista: ReturnType<typeof cameraDoLote>
    lotX: number
    centroZ: number
    editI: number
    land: Terreno
    buildings: Construcao[]
  }

// A grade e o material da prévia pertencem a uma edição. A geometria do
// cubo continua compartilhada pela cena. O plano serve ao clique e ao arrasto.
export function previaDoLote({
  scene,
  cube,
  ray,
  caster,
  tamanho,
  invalidar,
  boxOf,
  conflict,
  $,
  vista,
  lotX,
  centroZ,
  editI,
  land,
  buildings,
}: Dependencias) {
  const editCam = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 180)
  const lines = []
  for (let x = -16; x <= 16; x++) lines.push(x, 0, -14, x, 0, 14)
  for (let z = -14; z <= 14; z++) lines.push(-16, 0, z, 16, 0, z)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  const layoutGrid = new T.LineSegments(geom, new T.LineBasicMaterial({ color: 0x235384 }))
  layoutGrid.position.set(lotX, land(lotX, centroZ) + 0.15, centroZ - 2)
  layoutGrid.material.opacity = 0.42
  layoutGrid.material.transparent = true
  scene.add(layoutGrid)
  const ghost = cube(scene, 0, 0, 0, 1, 0.17, 1, '#175bfa')
  ghost.visible = false
  ghost.material = new T.MeshBasicMaterial({
    color: 0x175bfa,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    depthTest: false,
  })
  ghost.castShadow = false
  ghost.renderOrder = 110

  const plano = new T.Plane(new T.Vector3(0, 1, 0), -layoutGrid.position.y)
  const intersecao = new T.Vector3()
  function editPoint(e: PointerEvent) {
    ray(e, editView())
    const q = caster.ray.intersectPlane(plano, intersecao)
    if (q) return { x: q.x - lotX, z: q.z - centroZ }
  }
  function marcar(p: Ponto) {
    if (ghost.material instanceof T.MeshBasicMaterial) ghost.material.color.set(0x175bfa)
    ghost.visible = true
    ghost.scale.set(0.57, 0.32, 0.57)
    ghost.position.set(lotX + p.x, layoutGrid.position.y + 0.15, centroZ + p.z)
  }
  function preview(
    e: PointerEvent,
    mark: Ponto | null,
    tool: string,
    angle: number,
    temp: Casa,
    picked: number,
  ) {
    ghost.visible = false
    invalidar()
    if (!mark && !ehMovel(tool)) return
    const q = editPoint(e)
    if (!q || abs(q.x) > 16 || abs(q.z + 2) > 14) return
    const p = pontoMaisPerto(q.x, q.z)
    let x = Math.floor(q.x) + 0.5,
      z = Math.floor(q.z) + 0.5,
      w: number,
      d: number,
      invalid = false
    if (mark) {
      let dx = p.x - mark.x,
        dz = p.z - mark.z
      if (tool !== 'room') {
        if (abs(dx) > abs(dz)) dz = 0
        else dx = 0
      }
      x = mark.x + dx / 2
      z = mark.z + dz / 2
      w = max(0.17, abs(dx))
      d = max(0.17, abs(dz))
      invalid = tool === 'room' && (w < 3 || d < 3)
      $('.tools p').textContent =
        (tool === 'room' ? w + ' × ' + d : max(w, d)) +
        ' m · ' +
        (invalid ? 'Use pelo menos 3 × 3.' : 'Toque para confirmar.')
    } else {
      if (!ehMovel(tool)) return false
      const item: Entrada = [tool, x, z, angle]
      ;({ w, d } = boxOf(item))
      invalid = !!conflict(item, temp, buildings[editI]!.plan, picked)
    }
    if (ghost.material instanceof T.MeshBasicMaterial)
      ghost.material.color.set(invalid ? 0xe83d52 : 0x175bfa)
    ghost.visible = true
    ghost.scale.set(w, 0.08, d)
    ghost.position.set(lotX + x, layoutGrid.position.y + 0.05, centroZ + z)
  }
  function editView() {
    return enquadrarLote(editCam, vista, tamanho(), $, lotX, centroZ, layoutGrid.position.y)
  }

  let removida = false
  function remover() {
    if (removida) return
    removida = true
    layoutGrid.removeFromParent()
    layoutGrid.geometry.dispose()
    layoutGrid.material.dispose()
    ghost.removeFromParent()
    ghost.material.dispose()
  }
  return { ghost, layoutGrid, editPoint, editView, marcar, preview, remover }
}
