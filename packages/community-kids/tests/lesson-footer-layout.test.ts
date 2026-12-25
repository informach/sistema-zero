import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readStylesheet } from '../../ui/scripts/read-stylesheet.mjs'

const source = (relativePath: string) =>
  relativePath.endsWith('.css')
    ? readStylesheet(resolve(import.meta.dir, '..', relativePath))
    : readFileSync(resolve(import.meta.dir, '..', relativePath), 'utf8')

const outlinePadding =
  'padding-right: calc(var(--kids-lesson-gutter, 2rem) + var(--lesson-outline-width))'

describe('rodapé da aula entre os menus abertos', () => {
  test('Kids usa a mesma largura do menu e recua somente no desktop', () => {
    const css = source('src/app/globals.css')
    const sidebar = source('src/components/kids/moldura/menu-lateral.tsx')
    const fallback = source('../member-shell/src/components/creator/focus-mode.tsx')
    const layout = source('src/app/(app)/layout.tsx')

    expect(layout).toContain('kids-shell-row')
    expect(sidebar).toContain('kids-menu kz-menu kz-lateral')
    expect(css).toMatch(/\.kz-lateral \{[^}]*width: var\(--fx-menu\)/)
    expect(fallback).toContain('w-(--fx-menu)')
    // A alça e o pé da aula leem `--kids-menu-width`: no Kids ela é a largura da faixa.
    expect(css).toMatch(/\.kids-shell-row \{\s*--kids-menu-width: var\(--fx-menu\);/)
    // O tema compartilhado reconhece os dois menus e conserva a medida Kids como reserva.
    const rule =
      '.kids-shell-row:has(:is(aside.kids-menu, aside.sz-community-menu):not([aria-hidden="true"])) .sz-lesson-nav-immersive { left: var(--sz-community-sidebar-width, var(--kids-menu-width)); }'
    for (const stylesheet of [css, source('../familia/src/app/globals.generated.css')]) {
      // Evita despejar o CSS inteiro nos logs quando a regra não corresponde.
      expect(stylesheet.replace(/\s+/g, ' ').includes(rule)).toBe(true)
    }
  })

  test('a lista Kids ocupa a borda direita e acompanha o rodapé sem cobrir a aula', () => {
    const kidsCss = source('src/app/globals.css')
    const kidsPlayer = source(
      'src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx',
    )

    expect(kidsPlayer).toContain('id="kids-lesson-outline"')
    expect(kidsPlayer).toContain('inert={outlineCollapsed}')
    expect(kidsPlayer).toContain('translate-x-full')
    expect(kidsPlayer).toContain('transition-transform duration-300')
    expect(kidsPlayer).toContain('w-(--lesson-outline-width)')
    expect(kidsCss).toContain('--lesson-outline-width: min(20rem, 90vw)')
    const outline = source('../member-shell/src/components/lesson-ui/outline.tsx')
    expect(kidsPlayer).toContain('<LessonOutlineContent')
    expect(outline).toContain('lg:max-h-none lg:min-h-0 lg:flex-1')
    expect(outline).toContain('lg:rounded-none lg:border-0')
    expect(kidsPlayer).toContain('transition-opacity duration-300 motion-reduce:transition-none')
    expect(kidsPlayer).not.toContain("outlineCollapsed && 'hidden'")
    expect(kidsCss).toContain('transition: padding-right 0.3s ease-in-out')
    expect(kidsCss).toContain(outlinePadding)
    expect(kidsCss).toContain(
      '.kids-aula:has(#kids-lesson-outline:not([aria-hidden="true"])) .sz-lesson-nav-immersive',
    )
    expect(kidsCss).toContain('right: var(--lesson-outline-width)')
  })

  test('a lista Adulto acompanha o rodapé e conserva a leitura da aula', () => {
    const adultCss = source('../familia/src/app/globals.generated.css')
    const adultPlayer = source(
      '../familia/src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx',
    )
    // A Mesa do Família usa o próprio painel. O tema ainda depende do id e de
    // aria-hidden para reservar a coluna e deslocar o rodapé quando ele abre.
    const panel = source('../familia/src/components/familia/aprender/cursos/aula.tsx')
    expect(adultPlayer).toContain('<PainelDasAulas')
    expect(adultPlayer).toContain('aberto={outlineOpen}')
    expect(adultPlayer).toContain('onFechar={() => setOutlineOpen(false)}')
    expect(adultPlayer).toContain("matchMedia?.('(min-width: 1024px)')")
    expect(panel).toContain('aria-controls="kids-lesson-outline"')
    expect(panel).toContain('id="kids-lesson-outline"')
    expect(panel).toContain('aria-hidden={aberto === false ? true : undefined}')
    expect(panel).toContain('inert={aberto === false}')
    expect(panel).toContain("aberto === null && 'max-lg:hidden'")
    expect(panel).toContain("aberto === false && 'hidden'")
    expect(panel).toContain('fixed inset-y-0 right-0')
    expect(panel).toContain('w-[var(--lesson-outline-width,min(20rem,90vw))]')
    expect(panel).toContain('overflow-y-auto')
    expect(adultCss).toContain('--lesson-outline-width: min(20rem, 90vw)')
    expect(adultCss).toContain(':where(body:has(.sz-lesson-ui)) .kids-aula')
    expect(adultCss).toContain('max-width: none')
    expect(adultCss).toContain(outlinePadding)
    expect(adultCss).toContain(
      '.kids-aula:has(#kids-lesson-outline:not([aria-hidden="true"])) .sz-lesson-nav-immersive',
    )
    expect(adultCss).toContain('right: var(--lesson-outline-width)')
  })
})

describe('o rodapé fixo diz à página quanto ele mede (30/09/2026)', () => {
  // ⚠️ Com a faixa "o que falta para seguir" o rodapé passou de ~69px para ~125px (duas linhas ou o
  // "+N" aberto, mais): uma reserva fixa deixava o fim do último cartão para sempre sob ele.
  test('o member-shell publica `--sz-lesson-nav-height` e os dois apps reservam a partir dela', () => {
    const shell = source('../member-shell/src/components/lesson-sections.tsx')
    const kidsCss = source('src/app/globals.css')
    const adultCss = source('../familia/src/app/globals.generated.css')
    expect(shell).toMatch(/raiz\.style\.setProperty\(\s*'--sz-lesson-nav-height'/)
    expect(shell).toContain('new ResizeObserver(publicar)')
    expect(shell).toContain("raiz.style.removeProperty('--sz-lesson-nav-height')")
    expect(kidsCss).toContain('.kids-aula:has(.sz-lesson-nav-immersive) {')
    // O biome quebra o `calc` em linhas: comparar sem os espaços.
    expect(kidsCss.replace(/\s+/g, ' ')).toContain(
      'var(--sz-lesson-nav-height, 7rem) + var(--sz-lesson-tabs-height, calc(3.5rem + env(safe-area-inset-bottom))) + 1.5rem',
    )
    expect(kidsCss).toContain('padding-bottom: calc(var(--sz-lesson-nav-height, 7rem) + 1.5rem);')
    expect(adultCss).toContain('padding-bottom: calc(var(--sz-lesson-nav-height, 7rem) + 1.5rem);')
    // A regra do kids fica FORA de camada (é o que a deixa vencer o `pb-40 md:pb-32` do `<main>`):
    // toda `@layer x {` aberta antes dela já fechou.
    const antes = kidsCss.slice(0, kidsCss.indexOf('.kids-aula:has(.sz-lesson-nav-immersive) {'))
    let profundidade = 0
    let dentroDeLayer = 0
    for (const linha of antes.split('\n')) {
      if (/^@layer [a-z]+ \{/.test(linha)) dentroDeLayer = profundidade + 1
      for (const ch of linha) {
        if (ch === '{') profundidade++
        if (ch === '}') {
          profundidade--
          if (dentroDeLayer && profundidade < dentroDeLayer) dentroDeLayer = 0
        }
      }
    }
    expect(dentroDeLayer).toBe(0)
  })
})
