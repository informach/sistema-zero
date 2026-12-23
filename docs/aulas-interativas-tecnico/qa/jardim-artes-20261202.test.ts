import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { compareExecutionValue } from '../../../packages/core/src/learning/project-execution'
import { jardimChecks } from './jardim-criterios'

const root = resolve(import.meta.dir, '../../..')
const course = 'docs/aulas-interativas/arquivados/o-jardim-secreto'
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')
const json = (p: string) => JSON.parse(read(p))
const names = ['regador-azul', 'flor-fechada', 'flor-aberta']
const svg = (url: string) =>
  url.startsWith('data:image/svg+xml;base64,')
    ? Buffer.from(url.split(',')[1]!, 'base64').toString('utf8')
    : decodeURIComponent(url.slice(url.indexOf(',') + 1))

function checkAssets(value: unknown): number {
  if (!value || typeof value !== 'object') return 0
  const obj = value as Record<string, unknown>
  let checked = 0
  if (Array.isArray(obj.assets)) {
    const assets = obj.assets as { name: string; dataUrl: string }[]
    for (const name of names) {
      const asset = assets.find((a) => a.name === name)
      expect(asset, name).toBeDefined()
      expect(svg(asset!.dataUrl), name).toBe(read(`docs/design/jardim-secreto/assets/${name}.svg`))
      checked++
    }
  }
  for (const child of Object.values(obj)) checked += checkAssets(child)
  return checked
}

describe('Jardim: continuidade da arte publicada em 02/12/2026', () => {
  test('o objetivo distingue flor aberta e fechada mesmo com o mesmo final codificado', () => {
    const assets = json(`${course}/jardim-2d.szproject.json`).assets
    const open = assets.find((a: any) => a.name === 'flor-aberta').dataUrl
    const closed = assets.find((a: any) => a.name === 'flor-fechada').dataUrl
    let checked = 0
    for (const check of jardimChecks('2d', 'posicao')) {
      if (check.rule.type !== 'behavior') continue
      const expectations = [
        check.rule.expect,
        ...(check.rule.checkpoints ?? []).map((p) => p.expect),
      ]
      for (const e of expectations) {
        if (e.target.kind !== 'value' || !e.target.path.startsWith('flor.image')) continue
        const named = e.target.path === 'flor.imageName'
        const expectsOpen = e.value === 'flor-aberta' || e.compare === 'contains'
        expect(compareExecutionValue(named ? 'flor-aberta' : open, e.compare, e.value)).toBe(
          expectsOpen,
        )
        expect(compareExecutionValue(named ? 'flor-fechada' : closed, e.compare, e.value)).toBe(
          !expectsOpen,
        )
        expect(named).toBe(true)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(1)
  })

  test('entrada, solução, experiência e todos os exemplos incorporam as mesmas artes atuais', () => {
    expect(checkAssets(json(`${course}/jardim-2d-inicio.szproject.json`))).toBe(3)
    expect(checkAssets(json(`${course}/jardim-2d.szproject.json`))).toBe(3)
    const manifest = json(`${course}/aula-1.manifesto.json`)
    expect(checkAssets(manifest)).toBeGreaterThan(6)
    const studio = manifest.blocks.find((b: any) => b.content?.kind === 'studio').content
    const ids = Object.keys(studio.projectExamples.examples)
    expect(ids.length).toBeGreaterThan(0)
    expect(ids.every((id) => id.startsWith('fa15ca00-0001-'))).toBe(true)
    let flowerChecks = 0
    const visit = (value: unknown) => {
      if (!value || typeof value !== 'object') return
      const o = value as Record<string, any>
      if (o.target?.kind === 'value' && String(o.target.path).startsWith('flor.image')) {
        expect(o.target.path).toBe('flor.imageName')
        expect(o.compare).toBe('equals')
        expect(['flor-aberta', 'flor-fechada']).toContain(o.value)
        flowerChecks++
      }
      for (const child of Object.values(o)) visit(child)
    }
    visit(manifest)
    expect(flowerChecks).toBeGreaterThan(1)
  })

  test('arquivos da animação e pôster correspondem ao manifesto e à fonte editável', () => {
    const all = json('art/edisvg/exports/manifest.json').artifacts
    const entries = all.filter((a: any) => a.key === 'jardim-secreto-m1-b1-a1')
    expect(entries).toHaveLength(1)
    const a = entries[0]
    const hash = (path: string) =>
      createHash('sha256')
        .update(readFileSync(resolve(root, path)))
        .digest('hex')
    expect(hash(`art/edisvg/sources/${a.source}`)).toBe(a.sourceSha256)
    expect(hash(`art/edisvg/exports/${a.file}`)).toBe(a.sha256)
    expect(hash(`art/edisvg/exports/${a.poster.file}`)).toBe(a.poster.sha256)
  })

  test('as duas aulas mantêm a missão sem os quizzes retirados', () => {
    for (const number of [1, 2]) {
      const m = json(`${course}/aula-${number}.manifesto.json`)
      expect(m.blocks.some((b: any) => b.content?.kind === 'quiz')).toBe(false)
      expect(JSON.stringify(m)).not.toMatch(/jardim-(height|memory|view)/)
    }
  })
})
