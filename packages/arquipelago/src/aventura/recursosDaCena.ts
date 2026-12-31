import {
  type BufferGeometry,
  InstancedMesh,
  type Material,
  type Object3D,
  SkinnedMesh,
  Texture,
} from 'three'

type Descartavel = { dispose(): void }
type Desenhavel = Object3D & { geometry?: BufferGeometry; material?: Material | Material[] }
// No encerramento, o dono do avatar libera as peças. Em uma perda de
// contexto, elas continuam em cena e precisam descartar só os vínculos
// da GPU anterior, inclusive texturas de ossos e malhas compartilhadas.
export function liberarCena(
  scene: Object3D,
  files: Record<string, { frames: BufferGeometry[] }>,
  motivo: 'saida' | 'contexto-perdido' = 'saida',
  fontes: readonly Object3D[] = [],
) {
  const descartar = new Set<Descartavel>()
  function recolher(obj: Desenhavel, incluirEsqueleto: boolean) {
    if (obj instanceof SkinnedMesh) {
      if (!incluirEsqueleto) return
      if (obj.skeleton) descartar.add(obj.skeleton)
    }
    if (obj.geometry) descartar.add(obj.geometry)
    if (obj.material)
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        descartar.add(m)
        for (const valor of Object.values(m)) if (valor instanceof Texture) descartar.add(valor)
      }
    if (obj instanceof InstancedMesh) obj.dispose()
  }
  scene.traverse((obj) => recolher(obj, motivo === 'contexto-perdido'))
  for (const fonte of fontes) fonte.traverse((obj) => recolher(obj, true))
  for (const f of Object.values(files)) for (const geom of f.frames) descartar.add(geom)
  for (const recurso of descartar) recurso.dispose()
}
