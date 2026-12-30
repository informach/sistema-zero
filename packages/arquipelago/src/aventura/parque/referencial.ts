import type { Object3D, Quaternion, Vector3 } from 'three'

// Lê o assento no espaço do parque, sem trazer a rotação do terreno junto.
// Os suportes do parque são corpos rígidos e não herdam escala do avatar.
export function apoioLocal(raiz: Object3D, assento: Object3D, pos: Vector3, rot: Quaternion) {
  pos.set(0, 0, 0)
  rot.identity()
  let pai: Object3D | null = assento
  while (pai !== raiz) {
    if (!pai) throw Error('Assento fora do parque')
    pos.multiply(pai.scale).applyQuaternion(pai.quaternion).add(pai.position)
    rot.premultiply(pai.quaternion)
    pai = pai.parent
  }
}
