export interface RaylibImageComparisonPolicy {
  channelDifference: number
  maxDifferentPercent: number
}

/** Browser-side comparison; receives the shared policy as data, with no outer captures. */
export async function compareRaylibImages(input: {
  reference: string
  actual: string
  policy: RaylibImageComparisonPolicy
}) {
  const pixels = async (url: string) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob())
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    if (!context) throw Error('Canvas 2D indisponível para a comparação.')
    context.drawImage(bitmap, 0, 0)
    const result = context.getImageData(0, 0, bitmap.width, bitmap.height)
    bitmap.close()
    return result
  }
  const [reference, actual] = await Promise.all([pixels(input.reference), pixels(input.actual)])
  if (reference.width !== actual.width || reference.height !== actual.height)
    return {
      size: `${reference.width}x${reference.height} × ${actual.width}x${actual.height}`,
      count: -1,
      percent: 100,
      accepted: false,
    }
  let count = 0
  for (let index = 0; index < reference.data.length; index += 4)
    for (let channel = 0; channel < 3; channel++)
      if (
        Math.abs(reference.data[index + channel]! - actual.data[index + channel]!) >
        input.policy.channelDifference
      ) {
        count++
        break
      }
  const percent = (100 * count) / (reference.width * reference.height)
  return {
    size: `${reference.width}x${reference.height}`,
    count,
    percent,
    accepted: percent <= input.policy.maxDifferentPercent,
  }
}
