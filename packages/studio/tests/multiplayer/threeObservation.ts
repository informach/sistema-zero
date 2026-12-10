/** Observe scene objects rather than adapter requests. Bun harness only. */
import { Box3, type Object3D, Vector3 } from 'three'
import type { NativeReplica } from './contract'

export function createThreeObserver() {
  const cache = new WeakMap<Object3D, NativeReplica>()
  const native = (object: Object3D): NativeReplica => {
    const existing = cache.get(object)
    if (existing) return existing
    const result: NativeReplica = {
      get x() {
        return object.position.x
      },
      get y() {
        return object.position.y
      },
      get z() {
        return object.position.z
      },
      get quaternion(): readonly [number, number, number, number] {
        return [object.quaternion.x, object.quaternion.y, object.quaternion.z, object.quaternion.w]
      },
      get w() {
        return new Box3().setFromObject(object).getSize(new Vector3()).x
      },
      get h() {
        return new Box3().setFromObject(object).getSize(new Vector3()).y
      },
      get opacity() {
        return object.visible ? 1 : 0
      },
    }
    cache.set(object, result)
    return result
  }
  return native
}
