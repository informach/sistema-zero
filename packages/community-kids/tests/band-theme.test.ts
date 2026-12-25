import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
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

test('o Visionário e o Realizador também ficam de fora dos layouts simplificados', () => {
  expect(bandTheme('visionario')).toBe('visionario')
  expect(bandTheme('realizador')).toBe('realizador')
  expect(bandVisual('visionario')).toBeNull()
  expect(bandVisual('realizador')).toBeNull()
})

test('do Arquiteto em diante a identidade é uma só: nenhuma folha de estilo de uma faixa sozinha', () => {
  const globals = css('globals.css')
  // A régua antes das peças, e as peças antes das folhas das telas.
  const ordem = ['ui/kids/regua.css', 'ui/kids/pecas.css', './moldura.css', './faisca.css'].map(
    (nome) => globals.indexOf(nome),
  )
  expect(ordem).toEqual([...ordem].sort((a, b) => a - b))
  expect(ordem[0]).toBeGreaterThan(-1)
  for (const nome of ['visionario.css', 'realizador.css'])
    expect(globals.includes(nome)).toBe(false)
  // As três faixas entram juntas em cada regra.
  const juntas = ':is([data-band="arquiteto"], [data-band="visionario"], [data-band="realizador"])'
  const folha = css('arquiteto.css')
    .replace(/\s+/g, ' ')
    .replaceAll('( [', '([')
    .replaceAll('] )', '])')
  expect(folha.split('[data-band="arquiteto"]').length).toBe(folha.split(juntas).length)
})
