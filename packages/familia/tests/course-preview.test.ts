import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { FAMILY_STANDALONE_COURSES } from '@sistemazero/core/course/family-standalone-courses'
import { loginMetadata, presentFamilyCourse, publicCourseCover } from '../src/lib/course-preview'

const origin = 'https://familia.example.test'
test('a pasta pública contém somente as capas das ofertas avulsas', () => {
  const files = readdirSync(new URL('../public/marca/cursos/', import.meta.url), {
    withFileTypes: true,
  })
  expect(files.every((entry) => entry.isFile())).toBe(true)
  expect(files.map((entry) => entry.name).sort()).toEqual(
    FAMILY_STANDALONE_COURSES.map(({ slug }) => `${slug}.jpg`).sort(),
  )
})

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

test('a oferta, o catálogo e a aula usam o mesmo título sem alterar a matrícula ou a autoria', () => {
  const slug = 'transformando-o-vilao-em-aliado'
  const card = {
    courseSlug: slug,
    title: 'Título editorial',
    coverImageUrl: null,
    hasAccess: false,
  }
  const detail = {
    slug,
    title: card.title,
    coverImageUrl: '/capa.png',
    progress: { completedLessons: 2 },
  }
  const title = 'Transformando o vilão em aliado'
  expect(presentFamilyCourse(card)).toEqual({
    ...card,
    title,
    coverImageUrl: publicCourseCover(slug),
  })
  expect(presentFamilyCourse(detail)).toEqual({ ...detail, title })
  expect(card.title).toBe('Título editorial')
  const other = { ...card, courseSlug: 'curso-antigo' }
  expect(presentFamilyCourse(other)).toBe(other)
})

test('só as duas ofertas de lançamento têm preço e prévia comercial', () => {
  expect(FAMILY_STANDALONE_COURSES.map(({ slug, price }) => [slug, price])).toEqual([
    ['transformando-o-vilao-em-aliado', 47],
    ['como-ajudar-seu-filho-autista-nas-frustracoes', 67],
  ])
  for (const slug of [
    'cade-todo-mundo-adulto',
    'desafio-primeiro-jogo-adulto',
    'apoiar-a-preparacao-matematica',
    'pensar-tambem-se-treina',
    'computacao-realizador-responsaveis',
    'educacao-financeira-realizador-responsaveis',
    'tecnologia-para-aprender-a-vida-toda',
  ]) {
    expect(publicCourseCover(slug)).toBeNull()
    const enrolled = { slug, title: 'Nome da aula', coverImageUrl: '/privada.jpg', hasAccess: true }
    expect(presentFamilyCourse(enrolled)).toBe(enrolled)
    const meta = loginMetadata(`/cursos/${slug}`, origin)
    expect(meta.openGraph?.title).toBe('Sistema Zero Família')
    expect(JSON.stringify(meta)).not.toContain(slug)
  }
})
