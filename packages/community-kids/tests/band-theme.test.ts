import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { bandTabletBar } from '../src/components/kids/faisca/faisca-nav'
import { bandTheme, bandVisual } from '../src/lib/band-visual'

const css = (nome: string) =>
  readFileSync(new URL(`../src/app/${nome}`, import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  )

test('o Arquiteto tem apresentação própria sem ligar os layouts simplificados das crianças pequenas', () => {
  expect(bandTheme('arquiteto')).toBe('arquiteto')
  expect(bandVisual('arquiteto')).toBeNull()
  for (const band of ['faisca', 'explorador', 'construtor', 'inventor'] as const)
    expect(bandTheme(band)).toBeNull()
  expect(bandTheme(null)).toBeNull()
})

test('o Visionário e o Realizador têm desenho próprio, sem as telas pequenas nem as do Arquiteto', () => {
  expect(bandTheme('visionario')).toBe('visionario')
  expect(bandTheme('realizador')).toBe('realizador')
  expect(bandVisual('visionario')).toBeNull()
  expect(bandVisual('realizador')).toBeNull()
  // O tablet em pé continua na régua de sempre: a proposta deles não desenhou a barra de baixo.
  expect(bandTabletBar('visionario', '/')).toBe(false)
  expect(bandTabletBar('realizador', '/')).toBe(false)
  expect(bandTabletBar('arquiteto', '/')).toBe(true)
})

test('as folhas do Visionário e do Realizador entram no globals.css e escopam em data-band', () => {
  const globals = css('globals.css')
  for (const nome of ['visionario.css', 'realizador.css'])
    expect(globals).toContain(`@import "./${nome}";`)
  // A régua antes das peças, e as peças antes das folhas de faixa.
  const ordem = ['ui/kids/regua.css', 'ui/kids/pecas.css', 'faisca.css'].map((nome) =>
    globals.indexOf(nome),
  )
  expect(ordem).toEqual([...ordem].sort((a, b) => a - b))
  expect(ordem[0]).toBeGreaterThan(-1)
  for (const [nome, faixa] of [
    ['visionario.css', 'visionario'],
    ['realizador.css', 'realizador'],
  ] as const) {
    const folha = css(nome)
    expect(folha).toContain('@layer components {')
    expect(folha).toContain(`.kids-menu[data-band="${faixa}"]`)
    expect(folha).toContain(`html[data-band="${faixa}"] [data-sz-pagina] .sz-btn-gradient`)
    expect(folha).toContain(`html[data-band="${faixa}"] [data-sz-pagina] .kids-tabs`)
    expect(folha).toContain(`html[data-band="${faixa}"] [data-sz-pagina] .kids-page-header h1`)
  }
  expect(css('visionario.css')).toContain('--sz-ground: #f4f6fb')
  expect(css('visionario.css')).toContain('--kids-menu-width: 14.5rem')
  expect(css('realizador.css')).toContain('--sz-line: #e3e7ef')
  expect(css('realizador.css')).toContain('--kids-menu-width: 15rem')
  expect(css('realizador.css')).toContain('--menu: #fff')
})
