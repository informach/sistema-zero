import { expect, test } from 'bun:test'
import { turtleHeading, turtleKernelHeading, turtleNativePose } from './pythonTurtlePose'

const identity = [0, 0, 0, 1] as const

test('a stationary actor keeps its heading; movement changes presentation in each direction', () => {
  expect(turtleHeading([0, 0, 0], 90, { position: [0, 0, 0], rotation: identity })).toBe(90)
  expect(turtleHeading([0, 0, 0], 90, { position: [1, 0, 0], rotation: identity })).toBe(0)
  expect(turtleHeading([0, 0, 0], 0, { position: [0, 1, 0], rotation: identity })).toBe(90)
  expect(turtleHeading([0, 0, 0], 90, { position: [-1, 0, 0], rotation: identity })).toBe(180)
  expect(turtleHeading([0, 0, 0], 90, { position: [0, -1, 0], rotation: identity })).toBe(-90)
})

test('an explicit kernel rotation takes precedence over the direction of travel', () => {
  expect(turtleHeading([0, 0, 0], 0, { position: [1, 0, 0], rotation: [0, 0, 1, 0] })).toBe(180)
  expect(
    turtleHeading([0, 0, 0], 0, {
      position: [1, 0, 0],
      rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
    }),
  ).toBeCloseTo(90)
})

test('the native pose has the same scale as the renderer, y up and a normalized orientation', () => {
  const pose = turtleNativePose({
    position: [2, -3, 0],
    rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
  })
  expect(pose.x).toBe(40)
  expect(pose.y).toBe(-60)
  expect(pose.qz).toBeCloseTo(Math.SQRT1_2, 12)
  expect(pose.qw).toBeCloseTo(Math.SQRT1_2, 12)
  expect(pose.qz * pose.qz + pose.qw * pose.qw).toBeCloseTo(1, 12)
})

test('native identity orientation does not depend on missing or coalesced movement history', () => {
  expect(turtleKernelHeading(identity)).toBe(0)
  expect(turtleKernelHeading([0, 0, 0, -1])).toBe(0)
  expect(turtleKernelHeading([0, 0, 1, 0])).toBe(180)
})
