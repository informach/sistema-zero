import type { TurtlePoint } from './graphicsProtocol'

/** One raster policy for native glyphs and the original Turtle child canvas. */
export function drawTurtlePolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly TurtlePoint[],
  fill: string,
  outline: string,
  width: number,
) {
  if (!points.length) return
  const shape = new Path2D()
  shape.moveTo(points[0]![0], points[0]![1])
  for (let index = 1; index < points.length; index++) {
    const point = points[index]!
    shape.lineTo(point[0], point[1])
  }
  shape.closePath()
  if (fill) {
    ctx.fillStyle = fill
    // Tk fills polygons by the even-odd rule, including self-crossing stars.
    ctx.fill(shape, 'evenodd')
  }
  if (outline && width > 0) {
    ctx.strokeStyle = outline
    ctx.lineWidth = width
    ctx.stroke(shape)
  }
}
