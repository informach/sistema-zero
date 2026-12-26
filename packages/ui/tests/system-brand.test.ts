import { describe, expect, test } from 'bun:test'
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BRAND_APPS } from '../../../scripts/marca/gerar-icones'
import {
  BRAND_ICON_BACKGROUND,
  BRAND_ICON_SIZE,
  BRAND_LAYOUTS,
  BRAND_SURFACES,
  BRAND_SYSTEMS,
  brandFilesOf,
  brandIconFile,
  brandLogoFile,
  brandLogoSize,
} from '../src/lib/system-brand'

const ROOT = join(import.meta.dir, '..', '..', '..')
const CANON = join(ROOT, 'packages', 'ui', 'assets', 'marca')
const read = (path: string) => readFileSync(path, 'utf8')

function viewBox(svg: string): number[] {
  const match = svg.match(/viewBox="([^"]+)"/)
  if (!match?.[1]) throw new Error('SVG sem viewBox')
  return match[1].split(/\s+/).map(Number)
}

describe('marca por área', () => {
  test('a pasta canônica tem exatamente os arquivos das três áreas', () => {
    const expected = BRAND_SYSTEMS.flatMap(brandFilesOf).sort()
    expect(readdirSync(CANON).sort()).toEqual(expected)
  })

  test('largura e altura declaradas batem com a caixa de cada arquivo', () => {
    for (const system of BRAND_SYSTEMS) {
      for (const layout of BRAND_LAYOUTS)
        for (const surface of BRAND_SURFACES) {
          const [, , width, height] = viewBox(
            read(join(CANON, brandLogoFile(system, layout, surface))),
          )
          expect({ width, height }).toEqual(brandLogoSize(system, layout))
        }
      const [, , w, h] = viewBox(read(join(CANON, brandIconFile(system))))
      expect([w, h]).toEqual([BRAND_ICON_SIZE, BRAND_ICON_SIZE])
    }
  })

  test('a cor de fundo do ícone é a do arquivo oficial (base do apple-touch-icon)', () => {
    for (const system of BRAND_SYSTEMS) {
      const svg = read(join(CANON, brandIconFile(system)))
      expect(svg).toContain(`id="fundo"`)
      expect(svg).toContain(`fill="${BRAND_ICON_BACKGROUND[system]}"`)
    }
  })

  test('os arquivos são seguros para servir: sem script, link externo, imagem ou texto', () => {
    for (const file of readdirSync(CANON)) {
      const svg = read(join(CANON, file))
      expect(/<script|<foreignObject|<image|<text|href=|url\(|\son[a-z]+=/i.test(svg)).toBe(false)
      expect(svg.includes('\r')).toBe(false)
    }
  })

  test('cada app serve a marca só da sua área, idêntica à canônica', () => {
    for (const { system, app } of BRAND_APPS) {
      const dir = join(ROOT, 'packages', app, 'public', 'marca')
      const expected = [...brandFilesOf(system)]
      // Só o Família serve as capas públicas aqui. O teste de prévia confere o catálogo exato.
      if (app === 'familia') {
        expect(lstatSync(join(dir, 'cursos')).isDirectory()).toBe(true)
        expected.push('cursos')
      }
      expect(readdirSync(dir).sort()).toEqual(expected.sort())
      for (const file of brandFilesOf(system))
        expect(readFileSync(join(dir, file)).equals(readFileSync(join(CANON, file)))).toBe(true)
      for (const icon of ['favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png'])
        expect(existsSync(join(ROOT, 'packages', app, 'public', icon))).toBe(true)
      expect(existsSync(join(ROOT, 'packages', app, 'src', 'app', 'favicon.ico'))).toBe(true)
    }
  })
})
