/** Leitura da linha do tempo e correções no mesmo contrato que o EdiSVG. */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { EDISVG_APP } from '../lib/edisvg'
import { read, save, sha } from './kit'
import { paths, report } from './producao'
import type { Entry } from './receita'
import { render } from './render'

const load = (p: string) => import(pathToFileURL(join(EDISVG_APP, p + '.ts')).href)
const { executeDocumentTransaction } = await load('src/shared/documentCommands')
const { parseProject } = await load('src/shared/project')
const { serializeProject } = await load('src/shared/projectPolicy')
const { compileArtboard, renderEditorComposition } = await load('src/shared/components')
const { mouthChanges, mouths } = await load('../../packages/edi-motion/src/acting')
const { mouthCommand } = await load('src/shared/production')
const revision = z.string().regex(/^[a-z0-9]{12}-[a-z0-9]{8}$/)
function current(e: Entry) {
  const r = paths(e, false)
  if (!r.folder || !report(e).voz || report(e).erro)
    throw Error('Monte a versão atual com voz para abrir a linha do tempo.')
  const file = e.c.clipe + '.edisvg'
  const source = readFileSync(join(r.folder, file))
  const project = parseProject(JSON.parse(source.toString('utf8')))
  const prod = project.artboards[0].production
  const anim = project.motion.animations.find((a: any) => a.id === prod.animationId)
  if (prod.clip !== e.c.clipe || !anim) throw Error('Projeto não corresponde ao trecho')
  return { ...r, folder: r.folder, project, prod, anim, file, version: sha(source) }
}
export function timeline(e: Entry) {
  const { prod: p, folder, version, anim, state, dir, project } = current(e)
  const previous =
    state.anterior && revision.safeParse(state.anterior).success ? join(dir, state.anterior) : null
  const undo =
    previous &&
    existsSync(join(previous, 'producao.json')) &&
    JSON.parse(read(join(previous, 'producao.json'))).hash === state.hash &&
    sha(readFileSync(join(previous, e.c.clipe + '.edisvg'))) === state.edicaoAnterior
  const names = new Map()
  function visit(n: any) {
    names.set(n.id, n.name)
    n.children?.forEach(visit)
  }
  project.artboards[0].scene.nodes.forEach(visit)
  const roots = new Set(
    project.artboards[0].scene.nodes.flatMap((n: any) => [
      n.id,
      ...(n.children || []).map((c: any) => c.id),
    ]),
  )
  const tracks = anim.tracks
    .filter((t: any) => roots.has(t.targetId))
    .map((t: any) => ({
      alvo: names.get(t.targetId),
      campo: t.property,
      quadros: t.keys.map((k: any) => k.frame),
    }))
  const marks = mouthChanges(p.phones, anim.fps, anim.frames, p.overrides)
  for (const g of p.guests ?? [])
    for (const { from, to } of g.lines) {
      for (const frame of [from, to]) {
        if (frame >= anim.frames || marks.some((m: any) => m.frame === frame)) continue
        const pose = marks.findLast((m: any) => m.frame < frame)?.pose ?? 'rest'
        marks.push({ pose, frame })
        marks.sort((a: any, b: any) => a.frame - b.frame)
      }
    }
  return {
    version,
    undo: !!undo,
    revision: state.revisao,
    words: p.words,
    overrides: p.overrides,
    poses: mouths,
    speaker: p.speaker,
    guests: p.guests || [],
    frames: anim.frames,
    fps: anim.fps,
    marks,
    gestures: JSON.parse(read(join(folder, 'gestos.json'))),
    tracks,
    pauses: JSON.parse(read(join(folder, 'pausas.json'))),
  }
}
export function changePose(project: any, command: unknown) {
  const c = mouthCommand.parse(command)
  const p = project.artboards[0].production
  const anim = project.motion.animations.find((a: any) => a.id === p.animationId)
  if (!anim || c.to > anim.frames) throw Error('Selecione quadros da fala.')
  const turns = (p.guests ?? []).flatMap((g: any) => g.lines)
  if (turns.some((line: any) => [line.from, line.to].some((f) => f > c.from && f < c.to)))
    throw Error('O intervalo atravessa uma troca de personagem.')
  const sessionId = crypto.randomUUID()
  return executeDocumentTransaction(
    { project, revision: 0, sessionId },
    {
      projectId: project.id,
      sessionId,
      revision: 0,
      artboardId: project.artboards[0].id,
      commands: [c],
    },
  ).project
}
export async function adjust(e: Entry, request: unknown) {
  const input = z
    .strictObject({
      version: z.string(),
      undo: z.boolean().optional(),
      command: z.unknown().optional(),
    })
    .parse(request)
  const { state, dir, folder, record, file, version, project } = current(e)
  if (input.version !== version)
    throw Error('Outra edição alterou a cena. Reabra a linha do tempo.')
  const check = () => {
    if (
      sha(readFileSync(join(folder, file))) !== version ||
      JSON.parse(read(record)).revisao !== state.revisao ||
      report(e).erro
    )
      throw Error('O projeto mudou durante a revisão.')
  }
  const tmp = record + '.' + crypto.randomUUID()
  if (input.undo) {
    if (!timeline(e).undo) throw Error('Não há correção compatível para desfazer.')
    const prior = join(dir, revision.parse(state.anterior))
    const saved = JSON.parse(read(join(prior, 'producao.json')))
    if (saved.revisao !== state.anterior) throw Error('Histórico inconsistente')
    check()
    save(tmp, saved)
    renameSync(tmp, record)
    return
  }
  const changed = changePose(project, input.command)
  const saved = serializeProject(changed)
  const next = state.hash.slice(0, 12) + '-' + crypto.randomUUID().slice(0, 8)
  const out = join(dir, next)
  mkdirSync(out)
  for (const f of [
    'base.json',
    'origem.json',
    'gestos.json',
    'pausas.json',
    'sons.json',
    'voz.mp3',
    'mix.mp3',
    'legendas.vtt',
  ]) {
    if (existsSync(join(folder, f))) copyFileSync(join(folder, f), join(out, f))
  }
  writeFileSync(join(out, file), saved, { flag: 'wx' })
  writeFileSync(
    join(out, 'cena.svg'),
    renderEditorComposition(compileArtboard(changed, changed.artboards[0].id)),
  )
  const meta = {
    ...state,
    revisao: next,
    anterior: state.revisao,
    edicaoAnterior: version,
    ajuste: input.command,
  }
  save(join(out, 'producao.json'), meta)
  await render(e.key, false, out)
  check()
  save(tmp, meta)
  renameSync(tmp, record)
}
export function mixedAudio(e: Entry) {
  const { folder } = paths(e, false)
  if (!folder) throw Error('Sem montagem')
  const mix = join(folder, 'mix.mp3')
  return existsSync(mix) ? mix : join(folder, 'voz.mp3')
}
export async function previewFrame(e: Entry, frame: number, version: string) {
  const { folder, anim, version: live } = current(e)
  if (live !== version || !Number.isInteger(frame) || frame < 0 || frame >= anim.frames)
    throw Error('Reabra o quadro ou atualize a cena.')
  const file = join(folder, 'quadro-' + frame + '.png')
  await render(e.key, false, folder, false, undefined, [frame])
  return file
}
