export function baixar(nome: string, dados: Blob | string, tipo = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(
    typeof dados === 'string' ? new Blob([dados], { type: tipo }) : dados,
  )
  const a = document.createElement('a')
  a.href = url
  a.download = nome.replace(/[/\\:?"<>*|]/g, '-')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function vetor(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const originais = svg.querySelectorAll('*')
  clone.querySelectorAll('*').forEach((el, i) => {
    const estilo = getComputedStyle(originais[i]!)
    for (const p of [
      'fill',
      'stroke',
      'stroke-width',
      'color',
      'font-size',
      'font-family',
      'font-weight',
      'stroke-dasharray',
      'text-anchor',
      'paint-order',
      'stroke-linecap',
      'stroke-linejoin',
    ])
      el.setAttribute(p, estilo.getPropertyValue(p))
  })
  return new XMLSerializer().serializeToString(clone)
}
export async function png(svg: SVGSVGElement, w: number, h: number) {
  const im = new Image()
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(vetor(svg))
  await im.decode()
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(im, 0, 0, w, h)
  return canvas.toDataURL('image/png')
}
