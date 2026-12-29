/** Produz uma aula a partir das partes do catálogo, na ordem editorial, sem pedir novas vozes. */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { conferirMix } from './conferir-mix'
import { emendasCortadas } from './emenda'
import { read, save, sha, work } from './kit'
import { summary } from './medidas'
import { build, film, paths, published, refresh, report, root, validarPausas } from './producao'
import { type Entry, pathSVG, recipe } from './receita'

const fileHash = (f: string) => sha(readFileSync(f))
// A tomada preserva a direção do ElevenLabs. A citação contém só a fala.
export function textoDoDialogo(texto: string) {
  return texto
    .replace(/\[[^\]\r\n]+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
export function group(entries: Entry[], key: Entry) {
  const rows = entries.filter((e) => e.curso === key.curso && e.c.aula === key.c.aula)
  if (!rows.length || !rows.includes(key)) throw Error('Aula fora do catálogo')
  return rows
}
export function diagnosis(e: Entry) {
  const info = report(e)
  const issues: string[] = []
  let missing: string[] = []
  let duration = 0
  let file = '',
    video = ''
  try {
    if (info.erro) issues.push(info.erro)
    if (!info.receita) {
      issues.push('Falta direção de cena')
      missing = (e.c.objetos ?? []).filter((n: string) => !existsSync(pathSVG(n)))
    } else {
      const r = recipe.parse(JSON.parse(read(e.file)))
      for (const line of r.dialogos) {
        if (
          !['.mp3', '.txt', '.json'].every((ext) => existsSync(join(work, line.tomada + ext))) ||
          textoDoDialogo(read(join(work, line.tomada + '.txt'))) !== textoDoDialogo(line.fala)
        )
          issues.push('Rever fala de ' + line.ator + ' · ' + line.tomada)
      }
      const dir = published(e)
      if (dir) {
        const spec = JSON.parse(read(join(dir, 'origem.json')))
        const proof = JSON.parse(read(join(dir, 'verificado.json')))
        if (
          proof.video !== fileHash(join(dir, 'aula.mp4')) ||
          proof.projeto !== fileHash(join(dir, e.c.clipe + '.edisvg'))
        )
          throw Error('Mídia editada após a verificação')
        duration = spec.duration
        file = dir
        video = proof.video
      }
      const state = paths(e, !info.projeto).state
      if (state?.avisos?.length) issues.push(...state.avisos)
    }
    if (!info.voz) issues.push('Falta voz alinhada')
    if (!issues.length && !file) issues.push(info.projeto ? 'Render pendente' : 'Montagem pendente')
  } catch (err) {
    issues.push(String(err))
  }
  return {
    id: e.id,
    curso: e.curso,
    aula: e.c.aula,
    parte: e.c.clipe,
    perfil: e.faixa,
    papel: e.papel,
    area: e.area,
    voz: e.c.locutor,
    receita: info.receita,
    gravado: info.voz,
    ensaio: !!info.ensaio,
    pendencias: issues,
    artes: missing,
    segundos: duration,
    filme: file,
    video,
    tempo: summary(e, video),
  }
}
export function inventory(entries: Entry[]) {
  const rows = entries.map(diagnosis)
  const result = {
    data: new Date().toISOString(),
    trechos: rows.length,
    filmes: rows.filter((r) => r.filme).length,
    segundos: rows.reduce((s, r) => s + r.segundos, 0),
    segundosAprovados: rows.filter((r) => r.tempo.aprovado).reduce((n, r) => n + r.segundos, 0),
    tempoSegundos: Object.fromEntries(
      (['acervo', 'autoria', 'revisao'] as const).map((k) => [
        k,
        rows.reduce((n, r) => n + r.tempo[k], 0),
      ]),
    ),
    semDirecao: rows.filter((r) => !r.receita).length,
    semVoz: rows.filter((r) => !r.gravado).length,
    partes: rows,
  }
  mkdirSync(root, { recursive: true })
  save(join(root, 'diagnostico.json'), result)
  return result
}
function stamp(ms: number) {
  return new Date(ms).toISOString().slice(11, 23)
}
function parseStamp(stamp: string) {
  if (!/^\d{2}:\d{2}:\d{2}\.\d{3}$/.test(stamp)) throw Error('Tempo de legenda inválido')
  const [h, m, s] = stamp.split(':').map(Number)
  return Math.round((h! * 3600 + m! * 60 + s!) * 1000)
}
export function captions(parts: { vtt: string; frames: number }[]) {
  let frames = 0
  const lines = ['WEBVTT']
  for (const p of parts) {
    const shift = Math.round((1000 * frames) / 30)
    frames += p.frames
    const limit = Math.round((1000 * frames) / 30)
    const [header, ...blocks] = p.vtt.trim().split(/\n\n+/)
    if (header !== 'WEBVTT' || !blocks.length) throw Error('Parte sem legenda')
    for (const block of blocks) {
      const [interval, ...body] = block.split('\n')
      const [s, t] = interval!.split(' --> ').map(parseStamp)
      if (
        s === undefined ||
        t === undefined ||
        !body.length ||
        t <= s ||
        shift + s >= limit ||
        shift + t > limit + 34
      )
        throw Error('Legenda fora da parte')
      const fala = body
        .join('\n')
        .replace(/^\[andre\]/, '[André]')
        .replace(/^\[debora\]/, '[Débora]')
      lines.push(stamp(shift + s) + ' --> ' + stamp(Math.min(limit, shift + t)) + '\n' + fala)
    }
  }
  return lines.join('\n\n') + '\n'
}
async function cli(cmd: string[]) {
  const proc = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe', windowsHide: true })
  const [status, out, err] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ])
  if (status !== 0) throw Error(cmd[0] + ' · ' + err.slice(-600))
  return out
}
async function validate(file: string) {
  const { streams } = JSON.parse(
    await cli(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', file]),
  )
  const [v, a] = streams
  const frames = Number(v?.nb_frames)
  if (
    streams.length !== 2 ||
    v.codec_name !== 'h264' ||
    a.codec_name !== 'aac' ||
    v.width !== 1920 ||
    v.height !== 1080 ||
    v.r_frame_rate !== '30/1' ||
    !Number.isSafeInteger(frames) ||
    frames <= 0 ||
    !Number.isFinite(+a.duration) ||
    Math.abs(+a.duration - frames / 30) > 1 / 30
  )
    throw Error('Verifique vídeo, áudio e relógio de ' + file)
  return frames
}
export async function assemble(entries: Entry[], key: Entry) {
  const start = performance.now()
  const groupRows = group(entries, key)
  const rows = groupRows.map(diagnosis)
  const blocked = rows.filter((r) => !r.filme || r.pendencias.length)
  if (blocked.length)
    throw Error(blocked.map((r) => r.parte + ' · ' + r.pendencias.join(', ')).join('\n'))
  for (const [i, e] of groupRows.entries()) validarPausas(e, rows[i]!.filme!)
  const cortadas = (await Promise.all(groupRows.map(emendasCortadas))).flat()
  if (cortadas.length)
    throw Error(
      cortadas.join('\n') + '\nAlinhe a tomada de novo, com o corte na pausa (`alinha.py`).',
    )
  const name = 'aula-' + key.c.aula
  const parent = join(
    homedir(),
    'Videos',
    'Sistema Zero - Estudio SVG',
    'Projetos',
    key.curso,
    name,
  )
  const id = crypto.randomUUID()
  const stage = join(parent, '.montando-' + id)
  mkdirSync(stage, { recursive: true })
  let frames = 0
  const args: string[] = [],
    filters: string[] = [],
    inputs: string[] = []
  const parts = []
  for (const [i, r] of rows.entries()) {
    const file = join(r.filme, 'aula.mp4')
    const length = await validate(file)
    conferirMix(r.filme, r.parte)
    const folder = 'parte-' + String(i + 1).padStart(2, '0')
    const part = join(stage, folder)
    mkdirSync(part)
    for (const f of [
      r.parte + '.edisvg',
      'origem.json',
      'gestos.json',
      'pausas.json',
      'legendas.vtt',
      'sons.json',
      'producao.json',
      'aula.mp4',
      'verificado.json',
    ])
      copyFileSync(join(r.filme, f), join(part, f))
    copyFileSync(groupRows[i]!.file, join(part, 'direcao.json'))
    const camera = join(r.filme, 'camera.json')
    if (existsSync(camera)) copyFileSync(camera, join(part, 'camera.json'))
    args.push('-i', join(part, 'aula.mp4'))
    // Quantidade exata de amostras por trecho. Não acumular padding de AAC nos cortes.
    filters.push(
      '[' +
        i +
        ':v]setpts=PTS-STARTPTS[v' +
        i +
        '];[' +
        i +
        ':a]aresample=48000,apad,atrim=end_sample=' +
        length * 1600 +
        ',asetpts=PTS-STARTPTS[a' +
        i +
        ']',
    )
    inputs.push('[v' + i + '][a' + i + ']')
    parts.push({
      id: r.id,
      pasta: folder,
      inicio: frames,
      frames: length,
      vtt: read(join(part, 'legendas.vtt')),
      hash: fileHash(join(part, 'aula.mp4')),
    })
    frames += length
  }
  if (frames > 108000) throw Error('O EdiAula aceita até uma hora por entrega. Divida a unidade.')
  const video = join(stage, 'aula.mp4')
  writeFileSync(join(stage, 'legendas.vtt'), captions(parts))
  if (rows.length === 1) copyFileSync(join(stage, parts[0]!.pasta, 'aula.mp4'), video)
  else
    await cli([
      'ffmpeg',
      '-nostdin',
      '-n',
      '-v',
      'error',
      ...args,
      '-filter_complex',
      filters.join(';') + ';' + inputs.join('') + 'concat=n=' + rows.length + ':v=1:a=1[v][a]',
      '-map',
      '[v]',
      '-map',
      '[a]',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      video,
    ])
  if ((await validate(video)) !== frames)
    throw Error('A contagem final não coincide com a soma das partes')
  save(join(stage, 'origem.json'), {
    version: 1,
    source: 'edisvg',
    course: key.curso,
    clip: name,
    duration: frames / 30,
    width: 1920,
    height: 1080,
    fps: 30,
    media: { kind: 'full', video: 'aula.mp4', voice: 'embedded' },
  })
  const { editable } = await import('./editavel')
  const zip = await editable(groupRows, false, stage)
  for (const [i, e] of groupRows.entries()) {
    if (
      published(e) !== rows[i]!.filme ||
      fileHash(e.file) !== fileHash(join(stage, parts[i]!.pasta, 'direcao.json'))
    )
      throw Error('A direção mudou durante a montagem. Confira ' + e.id)
  }
  const manifest = {
    curso: key.curso,
    aula: key.c.aula,
    frames,
    fps: 30,
    duracao: frames / 30,
    partes: parts.map(({ vtt, ...p }) => p),
    editavel: { arquivo: zip.slice(stage.length + 1), sha256: fileHash(zip) },
    video: fileHash(video),
    tempoMontagemMs: Math.round(performance.now() - start),
  }
  save(join(stage, 'unidade.json'), manifest)
  const dest = join(parent, new Date().toISOString().replace(/[:.]/g, '-') + '-' + id.slice(0, 6))
  renameSync(stage, dest)
  return { pasta: dest, ...manifest }
}
export async function batch(entries: Entry[], key: Entry, mode: 'ensaio' | 'lote') {
  const rows = []
  for (const e of group(entries, key)) {
    const start = performance.now()
    try {
      const before = mode === 'lote' ? published(e) : paths(e, true).folder
      const project = await build(e, mode === 'ensaio')
      const done = performance.now()
      const result = mode === 'lote' ? await film(e) : project
      rows.push({
        id: e.id,
        resultado: result,
        reutilizado: result === before,
        montagemMs: Math.round(done - start),
        renderMs: Math.round(performance.now() - done),
      })
    } catch (err) {
      rows.push({ id: e.id, erro: String(err), tempoMs: Math.round(performance.now() - start) })
    }
  }
  save(join(root, 'lote-' + Date.now() + '.json'), rows)
  return rows
}
if (import.meta.main) {
  const [mode = 'diagnostico', course, lesson] = process.argv.slice(2)
  const entries = refresh()
  if (mode === 'diagnostico') {
    const { partes, ...info } = inventory(entries)
    console.log(info)
  } else {
    const e = entries.find((e) => e.curso === course && e.c.aula === Number(lesson))
    if (!e) throw Error('Informe curso e aula')
    if (mode === 'unir') console.log(await assemble(entries, e))
    else if (mode === 'ensaio' || mode === 'lote') {
      const result = await batch(entries, e, mode)
      console.log(result)
      if (result.some((r) => r.erro)) process.exitCode = 1
    } else throw Error('Use diagnostico, ensaio, lote ou unir')
  }
}
