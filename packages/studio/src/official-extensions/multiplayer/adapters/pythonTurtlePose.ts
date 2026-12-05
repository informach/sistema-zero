import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { PYTHON_TURTLE_PRESENTATION } from './pythonTurtlePresentation'

type Pose = Pick<AuthorizedEntityView, 'position' | 'rotation'>

/** One presentation convention for the renderer and the execution's confirmed Python objects. */
export function turtleHeading(previous: Pose['position'], heading: number, current: Pose) {
  const [, , qz, qw] = current.rotation
  if (qz !== 0) return (2 * Math.atan2(qz, qw) * 180) / Math.PI
  const dx = current.position[0] - previous[0]
  const dy = current.position[1] - previous[1]
  if (Math.abs(dx) + Math.abs(dy) > 1e-6) return (Math.atan2(dy, dx) * 180) / Math.PI
  return heading
}

/** Native authoring uses only the confirmed orientation, independent of delivery history. */
export function turtleKernelHeading(rotation: Pose['rotation']) {
  return rotation[2] === 0 ? 0 : (2 * Math.atan2(rotation[2], rotation[3]) * 180) / Math.PI
}

/** Native Turtle coordinates are y up; screen inversion belongs only to the canvas renderer. */
export function turtleNativePose(current: Pose) {
  return {
    x: current.position[0] * PYTHON_TURTLE_PRESENTATION.unitsPerKernelUnit,
    y: current.position[1] * PYTHON_TURTLE_PRESENTATION.unitsPerKernelUnit,
    qz: current.rotation[2],
    qw: current.rotation[3],
  }
}
