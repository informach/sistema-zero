import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  COURSE_MODEL_LIB_PREFIX,
  courseModelSha,
  isCourseModelStub,
} from '../../../core/courseModels'
import { readGlbSummary } from '../../../core/glbSummary'
import { knownCourseModels } from '../../../core/knownCourseModels'
import { sanitizeProjectAssets } from '../../../core/projectAssets'
import { CENA_STARTER_ACTOR } from '../stageGrid'
import { cenaVivaStarterAssets } from '../starter'
import { cenaZappyAsset } from '../zappy'
import { CENA_ZAPPY_MODEL_SHA, CENA_ZAPPY_POSES, isCenaZappyModel } from '../zappyArt'

const ARQUIPELAGO_ZAPPY = join(import.meta.dir, '../../../../../arquipelago/src/assets/zappy.glb')

describe('o Zappy da criação nova (16/12/2026)', () => {
  test('é o mesmo modelo do Arquipélago, guardado na biblioteca dos cursos', () => {
    const sha = createHash('sha256').update(readFileSync(ARQUIPELAGO_ZAPPY)).digest('hex')
    expect(CENA_ZAPPY_MODEL_SHA).toBe(sha)
    expect(knownCourseModels()).toContain(sha)
  })

  test('na mesa 3D: a referência compacta com os movimentos voar e parado', () => {
    const asset = cenaZappyAsset('3d')
    expect(asset.name).toBe(CENA_STARTER_ACTOR)
    expect(asset.libId).toBe(`${COURSE_MODEL_LIB_PREFIX}${CENA_ZAPPY_MODEL_SHA}`)
    expect(courseModelSha(asset)).toBe(CENA_ZAPPY_MODEL_SHA)
    expect(isCourseModelStub(asset)).toBe(true)
    expect(isCenaZappyModel(asset)).toBe(true)
    expect(readGlbSummary(asset.dataUrl)?.clips).toEqual(['voar', 'parado'])
    // O projeto leva só a referência, não o modelo.
    expect(asset.dataUrl.length).toBeLessThan(2_000)
    expect(sanitizeProjectAssets([asset])).toEqual([asset])
  })

  test('no palco 2D: a folha de dois quadros com as poses do ediSVG', () => {
    const asset = cenaZappyAsset('2d')
    expect(asset).toMatchObject({
      name: CENA_STARTER_ACTOR,
      kind: 'image',
      width: 512,
      height: 256,
    })
    expect(asset.sprite).toMatchObject({ frameW: 256, frameH: 256 })
    expect(isCenaZappyModel(asset)).toBe(false)
    // As duas poses entram na folha sem repetir ids (os recortes de uma não pegam a outra).
    const sheet = decodeURIComponent(asset.dataUrl.slice(asset.dataUrl.indexOf(',') + 1))
    const ids = [...sheet.matchAll(/id="([^"]+)"/g)].map((match) => match[1])
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const pose of CENA_ZAPPY_POSES) {
      const body = pose.slice(pose.indexOf('>') + 1, -'</svg>'.length)
      expect(sheet).toContain(body)
      const refs = [...pose.matchAll(/url\(#([^)]+)\)/g)]
      expect(refs.length).toBeGreaterThan(0)
      for (const [, id] of refs) expect(pose).toContain(`id="${id}"`)
    }
    expect(CENA_ZAPPY_POSES[0]).not.toBe(CENA_ZAPPY_POSES[1])
    expect(sanitizeProjectAssets([asset])).toEqual([asset])
  })

  test('a criação nova traz só o Zappy do palco escolhido', () => {
    expect(cenaVivaStarterAssets('2d').map((asset) => asset.kind)).toEqual(['image'])
    expect(cenaVivaStarterAssets('3d').map((asset) => asset.kind)).toEqual(['model3d'])
  })
})
