import { expect, test } from 'bun:test'
import { FAMILY_STANDALONE_COURSES } from '@sistemazero/core/course/family-standalone-courses'
import { loginMetadata, publicCourseCover } from '../src/lib/course-preview'

const origin = 'https://familia.example.test'
test('cada link de curso usa sua capa pública, sem expor dados da sessão', async () => {
  for (const course of FAMILY_STANDALONE_COURSES) {
    const meta = loginMetadata(`/cursos/${course.slug}`, origin)
    const path = publicCourseCover(course.slug)
    expect(meta.openGraph?.title).toBe(course.title)
    expect(meta.openGraph?.images).toEqual([
      { url: origin + path, width: 1200, height: 630, alt: course.title },
    ])
    const jpg = Bun.file(new URL(`../public${path}`, import.meta.url))
    expect(jpg.size).toBeGreaterThan(1000)
    expect(jpg.size).toBeLessThan(300000)
    expect(Array.from(new Uint8Array(await jpg.slice(0, 2).arrayBuffer()))).toEqual([255, 216])
  }
})
test('a prévia do login não reflete o endereço recebido nem identifica um curso privado', () => {
  for (const next of [
    '/cursos/privado',
    'https://fora.invalid',
    '/minha-familia',
    '//fora.invalid',
  ]) {
    const og = loginMetadata(next, origin).openGraph
    expect(og?.title).toBe('Sistema Zero Família')
    expect(JSON.stringify(og)).not.toContain(next)
  }
  expect(loginMetadata(undefined, undefined)).toEqual({ title: 'Entrar' })
})
