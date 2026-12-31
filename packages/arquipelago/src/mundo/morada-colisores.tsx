import {
  CuboidCollider,
  type RapierRigidBody,
  RigidBody,
  TrimeshCollider,
  useBeforePhysicsStep,
} from '@react-three/rapier'
import {
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPiece,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { useMemo, useRef } from 'react'
import { Matrix4, type Object3D, Quaternion, Vector3 } from 'three'
import { moradaTransform } from '../sistemas/morada'
import {
  type AuthoredColliderShape,
  authoredColliderShapes,
  syncAuthoredCollider,
} from './morada-colisao'

/** Origem mundial dos nós reais: filhos acompanham o slot e a parte animada do pai. */
export function Collision({
  house,
  loaded,
}: {
  house: MoradaHouse
  loaded: ReadonlyMap<string, Object3D>
}) {
  return (
    <>
      {house.instances.map((instance) => {
        const piece = MORADA_CATALOG.pieces[instance.pieceId]
        if (!piece) return null
        return (
          <PieceCollision
            key={instance.id}
            instance={instance}
            house={house}
            piece={piece}
            root={loaded.get(instance.id)}
          />
        )
      })}
    </>
  )
}

function PieceCollision({
  instance,
  house,
  piece,
  root,
}: {
  instance: MoradaInstance
  house: MoradaHouse
  piece: MoradaPiece
  root?: Object3D
}) {
  const transform = moradaTransform(house, instance)
  return (
    <>
      {piece.colliders.map((box) => (
        <MovingBox
          key={`${box.part ?? ''}:${box.center.join(',')}:${box.size.join(',')}`}
          root={root}
          part={box.part}
          center={box.center}
          size={box.size}
          fallbackPosition={transform.position}
          fallbackRotation={transform.rotation}
        />
      ))}
      {root && piece.collisionMeshes.length ? (
        <AuthoredMeshes root={root} names={piece.collisionMeshes} />
      ) : null}
    </>
  )
}

function MovingBox({
  root,
  part,
  center,
  size,
  fallbackPosition,
  fallbackRotation,
}: {
  root?: Object3D
  part?: string
  center: [number, number, number]
  size: [number, number, number]
  fallbackPosition: [number, number, number]
  fallbackRotation: number
}) {
  const body = useRef<RapierRigidBody>(null)
  const point = useMemo(() => new Vector3(), [])
  const rotation = useMemo(() => new Quaternion(), [])
  const restInverse = useMemo(() => {
    const node = part && root?.getObjectByName(part)
    if (!node || !root) return null
    root.updateWorldMatrix(true, true)
    return new Matrix4().copy(node.matrixWorld).invert().multiply(root.matrixWorld)
  }, [root, part])
  useBeforePhysicsStep(() => {
    if (!body.current || !root) return
    root.updateWorldMatrix(true, true)
    const node = part ? (root.getObjectByName(part) ?? root) : root
    point.fromArray(center)
    if (restInverse) point.applyMatrix4(restInverse)
    node.localToWorld(point)
    node.getWorldQuaternion(rotation)
    body.current.setNextKinematicTranslation(point)
    body.current.setNextKinematicRotation(rotation)
  })
  const offset = useMemo(
    () =>
      new Vector3(...center)
        .applyAxisAngle(new Vector3(0, 1, 0), fallbackRotation)
        .add(new Vector3(...fallbackPosition))
        .toArray(),
    [center, fallbackPosition, fallbackRotation],
  )
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={offset}
      rotation={[0, fallbackRotation, 0]}
    >
      <CuboidCollider args={[size[0] / 2, size[1] / 2, size[2] / 2]} />
    </RigidBody>
  )
}

function AuthoredMeshes({ root, names }: { root: Object3D; names: string[] }) {
  const meshes = useMemo(() => authoredColliderShapes(root, names), [root, names])
  return (
    <>
      {meshes.map((mesh) => (
        <AuthoredMeshCollider key={mesh.name} shape={mesh} />
      ))}
    </>
  )
}

function AuthoredMeshCollider({ shape }: { shape: AuthoredColliderShape }) {
  const body = useRef<RapierRigidBody>(null)
  const position = useMemo(() => new Vector3(), [])
  const rotation = useMemo(() => new Quaternion(), [])
  const initial = useMemo(() => {
    shape.node.updateWorldMatrix(true, false)
    return {
      position: shape.node.getWorldPosition(new Vector3()).toArray(),
      quaternion: shape.node.getWorldQuaternion(new Quaternion()).toArray(),
    }
  }, [shape.node])
  useBeforePhysicsStep(() => {
    if (body.current) syncAuthoredCollider(shape.node, body.current, position, rotation)
  })
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={initial.position}
      quaternion={initial.quaternion}
    >
      <TrimeshCollider args={[shape.vertices, shape.indices]} />
    </RigidBody>
  )
}
