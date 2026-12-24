import { describe, expect, test } from 'bun:test'
import { CENA_READY_ART, svgDataUrl } from '../art'
import { cenaRuntimeArtUrl } from '../runtime'
import { cenaView2DSource } from '../runtimeView2D'
import { CENA_ZAPPY_SHEET } from '../zappyArt'

const actors = CENA_READY_ART.filter((a) => a.kind === 'character')
const faces = ['feliz', 'triste', 'bravo', 'surpreso']
const ready = (second: boolean) =>
  Object.fromEntries(actors.map((a) => [a.value, cenaRuntimeArtUrl(second ? a.svg2! : a.svg)]))

// Exercita a pintura real da vista. O canvas de teste registra cada imagem separada.
function painter(zappy = svgDataUrl(CENA_ZAPPY_SHEET), hasFace = false) {
  const drawn: string[] = []
  const ctx = new Proxy(
    { drawImage: (img: { src: string }) => drawn.push(img.src) },
    { get: (target, key) => Reflect.get(target, key) ?? (() => {}) },
  )
  const draw = new Function(
    'READY',
    'READY2',
    'ASSETS',
    'FACES',
    'ctx',
    'hasFace',
    `var P = {}, actorCell = function () {return {col:0,row:0,hop:0};};
    var frameRect = function () {if(hasFace)return {hasFace:true,sx:0,sy:0,sw:80,sh:80};}, poseTilt = function () {return 0;};
    var thumbUrl = function (name) {return READY[name] || ASSETS[name];};
    var G = {loadImage:function (url) {return {loaded:true,img:{src:url,naturalWidth:80,naturalHeight:80}};}};
    ${cenaView2DSource}
    return function (quem,frame,face) {
      drawActor(ctx,{quem:quem,frame:frame,face:face,visible:true,size:1,flip:frame===2},0);
    };`,
  )(
    ready(false),
    ready(true),
    { zappy },
    Object.fromEntries(faces.map((f) => [f, `icone:${f}`])),
    ctx,
    hasFace,
  )
  return (name: string, frame: number, face: string) => {
    drawn.length = 0
    draw(name, frame, face)
    return [...drawn]
  }
}

describe('Carinha no palco 2D', () => {
  for (const name of [...actors.map((a) => a.value), 'zappy']) {
    test(`${name} troca o próprio rosto em ambas as poses e volta ao original`, () => {
      const paint = painter()
      for (const frame of [1, 2]) {
        const normal = paint(name, frame, '')
        const drawings = new Set(normal)
        for (const face of faces) {
          const images = paint(name, frame, face)
          expect(images).toHaveLength(1)
          const url = images[0]!
          const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1))
          expect(svg).not.toContain("id='cara'")
          expect(svg).not.toContain('undefined')
          expect(svg.endsWith('</svg>')).toBe(true)
          drawings.add(url)
        }
        expect(drawings.size).toBe(5)
        expect(paint(name, frame, '')).toEqual(normal)
      }
    })
  }

  test('uma carinha do Pinta já ocupa o rosto e dispensa o balão', () => {
    const custom = 'data:image/png;base64,AAAA'
    const paint = painter(custom, true)
    for (const face of faces) expect(paint('zappy', 2, face)).toEqual([custom])
  })

  test('um desenho próprio chamado zappy continua intacto, mesmo com o mesmo tamanho', () => {
    const custom = svgDataUrl(CENA_ZAPPY_SHEET.replace('#111215', '#111217'))
    const paint = painter(custom)
    expect(paint('zappy', 1, 'triste')).toEqual([custom, 'icone:triste'])
  })
})
