import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { editable, openEditable } from './editavel'
import { read, sha, work } from './kit'
import { paths, refresh } from './producao'
import { available } from './receita'

const entries = refresh().filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 1)
const load = (path: string) => import(pathToFileURL(join(EDISVG_APP, path + '.ts')).href)
test.skipIf(process.platform !== 'win32' || !entries.every(available))(
  'Autoria sem filme, edição nos dois projetos, novo pacote e vínculos restaurados em outra pasta',
  async () => {
    expect(entries.length).toBe(2)
    const base = mkdtempSync(join(work, 'transfer-'))
    const { packProject } = await load('../ediaula/src/main/package')
    const { parseProject } = await load('src/shared/project')
    const { serializeProject } = await load('src/shared/projectPolicy')
    const { pendingAnimation, applyRender } = await load('../ediaula/src/shared/linkedMedia')
    const zip = await editable(entries, false, base)
    const first = await openEditable(zip, join(base, 'pc2'))
    const lesson = JSON.parse(read(first))
    expect(lesson.assets.length).toBe(4)
    expect(lesson.clips.length).toBe(4)
    expect(lesson.assets.some((a: any) => a.kind === 'video')).toBe(false)
    expect(pendingAnimation(lesson)).toBeDefined()
    let frames = 0
    for (const [i, e] of entries.entries()) {
      const visual = lesson.assets[i * 2]
      const audio = lesson.assets[i * 2 + 1]
      expect(visual.link.project.startsWith(join(base, 'pc2'))).toBe(true)
      const source = join(paths(e, false).folder!, e.c.clipe + '.edisvg')
      expect(sha(readFileSync(visual.link.project))).toBe(sha(readFileSync(source)))
      const project = parseProject(JSON.parse(read(visual.link.project)))
      const anim = project.motion.animations[0]
      expect(visual.link.animationId).toBe(anim.id)
      expect(visual.link.artboardId).toBe(project.artboards[0].id)
      expect(audio.kind).toBe('audio')
      expect(existsSync(audio.path)).toBe(true)
      for (const c of lesson.clips.slice(2 * i, 2 * i + 2)) {
        expect(c.start).toBeCloseTo(frames / 30, 6)
        expect(c.duration).toBeCloseTo(anim.frames / 30, 6)
      }
      frames += anim.frames
      project.artboards[0].name = 'Cena revisada ' + i
      writeFileSync(visual.link.project, serializeProject(project))
    }
    lesson.tracks[1].name = 'Voz revisada'
    lesson.clips[1].volume = 0.75
    const second = join(base, 'revisada.zip')
    await packProject(lesson, second, async (path: string) => path)
    const file = await openEditable(second, join(base, 'pc3'))
    const updated = JSON.parse(read(file))
    expect(read(file)).not.toContain('pc2')
    expect(updated.tracks[1].name).toBe('Voz revisada')
    expect(updated.clips[1].volume).toBe(0.75)
    let preview = updated
    for (const i of [0, 1]) {
      const a = updated.assets[i * 2]
      const source = parseProject(JSON.parse(read(a.link.project)))
      expect(source.artboards[0].name).toBe('Cena revisada ' + i)
      const duration = updated.clips[i * 2].duration
      preview = applyRender(
        preview,
        a.id,
        { ...a.link, name: a.name, render: { hash: '0123456789abcdef' } },
        { path: 'substituicao.webm', duration, width: 1920, height: 1080, fps: 30, size: 100 },
      )
    }
    expect(pendingAnimation(preview)).toBeUndefined()
    expect(preview.clips[1].volume).toBe(0.75)
    expect(preview.clips[2].start).toBe(updated.clips[2].start)
  },
  90000,
)
