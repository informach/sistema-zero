/** Entrega de autoria. O pacote é lido e gravado pelo próprio EdiAula. */
import { execFileSync } from 'node:child_process'
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { read, sha, work } from './kit'
import { build, paths, refresh, report } from './producao'
import type { Entry } from './receita'
import { render } from './render'
import { group } from './unidade'

const load = (path: string) => import(pathToFileURL(join(EDISVG_APP, path + '.ts')).href)
const { parseProject } = await load('src/shared/project')
const { projectSchema } = await load('../ediaula/src/shared/project-schema')
const { packProject, unpackProject, inspectPackage } = await load('../ediaula/src/main/package')
const { readEdisvgSummary, linkState } = await load('../ediaula/src/main/edisvgLink')
const exportsRoot = join(homedir(), 'Videos', 'Sistema Zero - Estudio SVG', 'Editaveis')
const digest = (file: string) => sha(readFileSync(file))

export async function editable(entries: Entry[], draft = false, output = exportsRoot) {
  const first = entries[0]
  if (
    !first ||
    entries.some((e) => e.curso !== first.curso || e.c.aula !== first.c.aula) ||
    new Set(entries.map((e) => e.id)).size !== entries.length
  )
    throw Error('Seleção de aula inválida')
  const name = entries.length === 1 ? first.c.clipe : 'aula-' + first.c.aula
  const label = (draft ? 'ensaio-' : '') + first.curso + '-' + name
  mkdirSync(work, { recursive: true })
  const stage = mkdtempSync(join(work, 'pacote-'))
  const assets = [],
    clips = [],
    checks = []
  let frames = 0
  const now = Date.now()
  for (const [i, e] of entries.entries()) {
    const dir = await build(e, draft)
    const state = paths(e, draft).state
    if (state.avisos.length) throw Error(e.id + ' · ' + state.avisos.join(', '))
    const file = join(dir, e.c.clipe + '.edisvg')
    const before = digest(file)
    const project = parseProject(JSON.parse(read(file)))
    const board = project.artboards[0]
    const prod = board.production
    const anim = project.motion.animations.find((a: { id: string }) => a.id === prod?.animationId)
    if (
      !anim ||
      prod.clip !== e.c.clipe ||
      prod.course !== e.curso ||
      anim.fps !== 30 ||
      board.scene.viewBox.join() !== '0,0,1920,1080' ||
      Math.abs(anim.frames - prod.duration * 30) > 1
    )
      throw Error('Confira o relógio e a origem de ' + e.id)
    await readEdisvgSummary(file)
    // A imagem só ocupa o lugar da cena até o primeiro salvamento no EdiSVG.
    await render(e.key, false, dir, draft, undefined, [0])
    const image = join(dir, 'quadro-0.png')
    const start = frames / 30,
      duration = anim.frames / 30
    const link = { app: 'edisvg', project: file, animationId: anim.id, artboardId: board.id }
    const common = { proxyStatus: 'none', name: e.c.clipe }
    assets.push({
      ...common,
      id: 'visual-' + i,
      path: image,
      kind: 'image',
      alpha: true,
      width: 1920,
      height: 1080,
      fps: 0,
      duration: 0,
      hasVideo: true,
      hasAudio: false,
      size: statSync(image).size,
      link,
    })
    // A mixagem da prancheta já inclui convidados e efeitos. Um único áudio por cena.
    if (!draft) {
      const sound = join(stage, e.c.clipe + '.wav')
      execFileSync(
        'ffmpeg',
        [
          '-nostdin',
          '-v',
          'error',
          '-n',
          '-i',
          'pipe:0',
          '-vn',
          '-af',
          'aresample=48000,apad,atrim=end_sample=' + anim.frames * 1600,
          '-c:a',
          'pcm_s16le',
          sound,
        ],
        { input: Buffer.from(prod.audio, 'base64'), windowsHide: true },
      )
      assets.push({
        ...common,
        id: 'som-' + i,
        path: sound,
        kind: 'audio',
        width: 0,
        height: 0,
        fps: 0,
        duration,
        hasVideo: false,
        hasAudio: true,
        size: statSync(sound).size,
      })
    }
    for (const trackId of draft ? ['visual'] : ['visual', 'som']) {
      const assetId = trackId + '-' + i
      clips.push({ id: 'clip-' + assetId, trackId, assetId, start, in: 0, duration, volume: 1 })
    }
    frames += anim.frames
    checks.push(() => {
      if (digest(file) !== before || paths(e, draft).folder !== dir || report(e).erro)
        throw Error('A cena mudou durante a transferência. Confira ' + e.id)
    })
  }
  if (frames > 108000) throw Error('Divida a aula em unidades de até uma hora.')
  const track = { muted: false, hidden: false, locked: false }
  const project = projectSchema.parse({
    version: 1,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    name: label,
    course: first.curso,
    settings: { width: 1920, height: 1080, fps: 30 },
    assets,
    clips,
    tracks: [
      { ...track, id: 'visual', kind: 'video', name: 'Animações do EdiSVG' },
      ...(draft ? [] : [{ ...track, id: 'som', kind: 'audio', name: 'Vozes e efeitos' }]),
    ],
  })
  const parent = join(output, first.curso)
  mkdirSync(parent, { recursive: true })
  const zip = join(
    parent,
    label +
      '-' +
      new Date(now).toISOString().replace(/[:.]/g, '-') +
      '-' +
      crypto.randomUUID().slice(0, 6) +
      '.zip',
  )
  for (const check of checks) check()
  const temp = join(stage, 'pacote.zip')
  await packProject(project, temp, async (file: string) => file)
  const info = await inspectPackage(temp, stage)
  if (info.files !== 1 + entries.length * (draft ? 2 : 3)) throw Error('Pacote incompleto')
  for (const check of checks) check()
  copyFileSync(temp, zip, constants.COPYFILE_EXCL)
  unlinkSync(temp)
  for (const a of assets) if (a.kind === 'audio') unlinkSync(a.path)
  rmdirSync(stage)
  return zip
}

/** Também permite que uma sessão de chat abra o pacote sem usar a interface gráfica. */
export async function openEditable(zip: string, into: string) {
  mkdirSync(into, { recursive: true })
  const { folder, project } = await unpackProject(resolve(zip), resolve(into))
  let linked = 0
  for (const a of project.assets) {
    if (!existsSync(a.path)) throw Error('Mídia ausente em ' + a.name)
    if (!a.link) continue
    const state = await linkState(a.link.project)
    const source = await readEdisvgSummary(a.link.project)
    const match = (i: { animationId: string; artboardId: string }) =>
      i.animationId === a.link.animationId && i.artboardId === a.link.artboardId
    if (
      !state.items.some(match) ||
      !source.motion?.animations.some((i: { id: string }) => i.id === a.link.animationId) ||
      !source.artboards.some((i: { id: string }) => i.id === a.link.artboardId)
    )
      throw Error('Vínculo ausente em ' + a.name)
    linked++
  }
  if (!linked) throw Error('O pacote não tem cenas EdiSVG vinculadas.')
  const file = join(folder, 'aula.ediaula')
  writeFileSync(file, JSON.stringify(projectSchema.parse(project)), { flag: 'wx' })
  return file
}

if (import.meta.main) {
  const [mode, id, lesson] = process.argv.slice(2)
  if (mode === 'abrir' && id && lesson) console.log(await openEditable(id, lesson))
  else {
    const entries = refresh()
    const e = entries.find((e) =>
      mode === 'trecho' ? e.id === id : e.curso === id && e.c.aula === Number(lesson),
    )
    if (!e || !['trecho', 'aula', 'ensaio'].includes(mode ?? ''))
      throw Error('Use aula/ensaio CURSO NÚMERO, trecho CURSO/CLIPE ou abrir ZIP PASTA')
    console.log(await editable(mode === 'trecho' ? [e] : group(entries, e), mode === 'ensaio'))
  }
}
