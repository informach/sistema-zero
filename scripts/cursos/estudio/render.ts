/** Render das pranchetas de aula com o avaliador de trilhas do EdiSVG. */

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { EDISVG_APP } from '../lib/edisvg'
import { read, work } from './kit'

const load = (s: string) => import(pathToFileURL(join(EDISVG_APP, s + '.ts')).href)
const { evaluateAnimation, transformAttribute } = await load('../../packages/edi-motion/src/index')
const { renderEditorComposition, compileArtboard } = await load('src/shared/components')
const { parseProject } = await load('src/shared/project')
sharp.concurrency(1)
sharp.cache(false)
export async function render(
  name: string,
  film: boolean,
  folder?: string,
  draft = false,
  range?: { start: number; end: number },
  stills?: number[],
) {
  const dir = folder ?? join(work, name, 'filme'),
    spec = JSON.parse(read(join(dir, draft ? 'ensaio.json' : 'origem.json')))
  const project = parseProject(JSON.parse(read(join(dir, spec.clip + '.edisvg'))))
  const board = project.artboards[0],
    clip = project.motion.animations.find((a: any) => a.id === board.production.animationId)
  if (
    !board.production ||
    !clip ||
    clip.fps !== 30 ||
    board.production.clip !== spec.clip ||
    board.production.course !== spec.course ||
    Math.abs(board.production.duration - spec.duration) > 0.001
  )
    throw Error('Relógio ou origem do projeto divergente')
  // Conferir novamente depois de ajustes manuais e antes de gastar tempo no lote.
  const events = join(dir, 'gestos.json')
  if (existsSync(events)) {
    const nodes = new Map<string, any>()
    function index(n: any) {
      nodes.set(n.name, n)
      n.children?.forEach(index)
    }
    board.scene.nodes.forEach(index)
    const gestures = JSON.parse(read(events))
    const cues = JSON.parse(read(join(dir, 'sons.json')))
    for (const cue of cues)
      if (
        cue.efeito === 'palma' &&
        !gestures.some((g: any) => g.pose === 'palma' && g.quadro === cue.quadro)
      )
        throw Error('Som sem gesto no quadro ' + cue.quadro)
    // Verifique também o contato durante a sustentação silenciosa.
    for (const g of gestures.flatMap((event: any) => {
      if (event.pose !== 'palmas-juntas') return [event]
      const frames = Math.floor((event.seconds - 0.42) * clip.fps)
      return [0, Math.floor(frames / 2), frames].map((offset) => ({
        ...event,
        pose: 'palma',
        quadro: event.quadro + offset,
      }))
    })) {
      const point = g.pose.startsWith('apontar-')
      if (!point && !['palma', 'maos-ao-alto', 'mao-direita'].includes(g.pose)) continue
      const pose = evaluateAnimation(clip, g.quadro)
      const get = (name: string, prop: string) => {
        const n = nodes.get(g.actor + '-' + name)
        if (!n) throw Error('Peça ausente em ' + g.actor + ' ' + name)
        return pose.get(n.id)?.[prop] ?? n.transform[prop]
      }
      for (const side of ['d', 'e']) {
        if (point && !g.pose.endsWith(side)) continue
        const expected = point
          ? 'point'
          : g.pose === 'palma'
            ? 'palma'
            : g.pose === 'mao-direita' && side === 'd'
              ? 'open'
              : 'alto'
        for (const part of ['point', 'alto', 'palma', 'present', 'open']) {
          if (get(part + '-' + side, 'opacity') !== (part === expected ? 100 : 0))
            throw Error('Mão divergente de ' + g.pose + ' em ' + g.actor + ' no quadro ' + g.quadro)
        }
        if (expected === 'palma') {
          const sign = side === 'd' ? 1 : -1
          const upper = get('braco-' + side, 'rotation') - 10 * sign
          const lower = upper + get('antebraco-' + side, 'rotation') + 5 * sign
          const wrist =
            get('braco-' + side, 'px') -
            89 * Math.sin((upper * Math.PI) / 180) -
            84 * Math.sin((lower * Math.PI) / 180)
          if (
            Math.abs(wrist - 240 - 10 * sign) > 0.1 ||
            Math.abs(
              89 * Math.cos((upper * Math.PI) / 180) + 84 * Math.cos((lower * Math.PI) / 180) - 33,
            ) > 0.1 ||
            Math.abs(lower + sign * get('palma-' + side, 'rotation')) > 0.1
          )
            throw Error('Palmas fora de contato em ' + g.actor + ' no quadro ' + g.quadro)
        }
      }
    }
  }
  const compiled = compileArtboard(project, board.id)
  const bases = new Map<string, any>()
  function walk(node: any) {
    bases.set(node.id, node.transform)
    node.children?.forEach(walk)
  }
  compiled.scene.nodes.forEach(walk)
  const svg = renderEditorComposition(compiled)
  const fragments = svg.split(/(<g\b[^>]*>|<\/g>)/g)
  const ids = fragments.map(
    (s) => s.match(/^<g data-object="([^"]+)" transform="[^"]+" opacity="[^"]+">/)?.[1],
  )
  const ends = new Map<number, number>(),
    stack: number[] = []
  for (const [i, fragment] of fragments.entries()) {
    if (fragment.startsWith('<g ') || fragment === '<g>') {
      if (!fragment.endsWith('/>')) stack.push(i)
    } else if (fragment === '</g>') {
      const j = stack.pop()
      if (j === undefined) throw Error('SVG inválido')
      ends.set(j, i)
    }
  }
  if (stack.length) throw Error('Grupo SVG aberto')
  const refs = new Set(clip.tracks.map((t: any) => t.targetId))
  for (const id of refs) if (!ids.includes(id as string)) throw Error('Camada ausente ' + id)
  const frameXml = (f: number) => {
    const pose = evaluateAnimation(clip, f)
    const chunks: string[] = []
    for (let i = 0; i < fragments.length; i++) {
      const id = ids[i]
      if (!id || !pose.has(id)) {
        chunks.push(fragments[i]!)
        continue
      }
      const t = { ...bases.get(id), ...pose.get(id) }
      if (t.opacity === 0 && ends.has(i)) {
        i = ends.get(i)!
        continue
      }
      chunks.push('<g transform="' + transformAttribute(t) + '" opacity="' + t.opacity / 100 + '">')
    }
    return chunks.join('')
  }
  const frame = (f: number) => sharp(Buffer.from(frameXml(f)))
  if (stills) {
    for (const f of stills)
      await frame(f)
        .png()
        .toFile(join(dir, 'quadro-' + f + '.png'))
    return
  }
  if (!film) {
    const times = folder
      ? [0.04, 0.21, 0.38, 0.56, 0.72, 0.88].map((t) => t * spec.duration)
      : name === 'pais'
        ? [3, 21, 44, 96, 107, 126]
        : name === 'arquiteto-1'
          ? [2, 6, 12, 23, 30, 38]
          : name === 'faisca-1'
            ? [2, 8, 11, 25.05, 26.58, 40]
            : [4, 15, 25, 33, 43, 49]
    const tiles = []
    for (const [i, t] of times.entries()) {
      const input = await frame(Math.round(t * 30))
        .resize(640)
        .png()
        .toBuffer()
      tiles.push({ input, left: (i % 2) * 640, top: Math.floor(i / 2) * 360 })
    }
    await sharp({ create: { width: 1280, height: 1080, channels: 3, background: 'white' } })
      .composite(tiles)
      .png()
      .toFile(join(dir, 'quadros.png'))
    return
  }
  const from = range ? Math.round(range.start * clip.fps) : 0,
    to = range ? Math.round(range.end * clip.fps) : clip.frames
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to > clip.frames ||
    from >= to ||
    (range && to - from > clip.fps * 30)
  )
    throw Error('Selecione um trecho de até 30 segundos dentro da aula.')
  const out = join(dir, range ? 'trecho.mp4' : 'aula.mp4')
  if (!range && existsSync(out)) throw Error('Render já existe: ' + out)
  const tmp = join(dir, 'render-' + crypto.randomUUID() + '.tmp.mp4')
  // O ensaio não tem voz: o filme dele é mudo e serve só para conferir desenho, gestos e câmera.
  const sound = join(dir, 'narracao.mp3')
  if (!draft) writeFileSync(sound, Buffer.from(board.production.audio, 'base64'))
  const encoder = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-s',
      '1920x1080',
      '-r',
      '30',
      '-i',
      '-',
      ...(range ? ['-ss', String(from / clip.fps), '-t', String((to - from) / clip.fps)] : []),
      ...(draft ? [] : ['-i', sound, '-map', '0:v', '-map', '1:a']),
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      ...(draft ? ['-an'] : ['-c:a', 'aac', '-b:a', '160k']),
      '-movflags',
      '+faststart',
      tmp,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true },
  )
  const stopped = once(encoder, 'close')
  let last = ''
  let pixels: Promise<Buffer> | undefined
  // Rasterize em paralelo com fila limitada. A ordem entregue ao FFmpeg é a da aula.
  const queue: Promise<Buffer>[] = []
  async function drain() {
    const next = await queue.shift()!
    if (!encoder.stdin.write(next)) await once(encoder.stdin, 'drain')
  }
  try {
    for (let f = from; f < to; f++) {
      // Movimentos de personagens ocultos não alteram o quadro visível.
      const stamp = frameXml(f)
      if (stamp !== last || !pixels) {
        pixels = sharp(Buffer.from(stamp)).flatten({ background: '#ffffff' }).raw().toBuffer()
        pixels.catch(() => {})
        last = stamp
      }
      queue.push(pixels)
      if (queue.length >= 5) await drain()
    }
    while (queue.length) await drain()
  } finally {
    encoder.stdin.end()
  }
  if ((await stopped)[0] !== 0) throw Error('Falha no FFmpeg')
  renameSync(tmp, out)
  if (range || draft) return out
  const { importar } = await load('../ediaula/scripts/aula-automatica/importar-vetorial')
  importar(dir, !!folder)
  console.log(out)
}
if (import.meta.main)
  for (const n of process.argv.slice(2).filter((s) => !s.startsWith('--')))
    await render(n, process.argv.includes('--filme'))
