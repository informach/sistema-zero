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
  for (const nome of ['faixa-tokens.css', 'visionario.css', 'realizador.css'])
    expect(globals).toContain(`@import "./${nome}";`)
  // Os tokens antes das peças que os leem.
  expect(globals.indexOf('faixa-tokens.css')).toBeLessThan(globals.indexOf('faisca.css'))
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

const ESCALA = {
  faisca: ['4.25rem', '5.25rem', '1.375rem', '5px', '6rem', '3.5rem'],
  explorador: ['3.625rem', '4.375rem', '1.125rem', '5px', '5rem', '2.875rem'],
  construtor: ['3.25rem', '3.875rem', '1rem', '4px', '4rem', '2.25rem'],
  inventor: ['3.125rem', '3.625rem', '0.9375rem', '4px', '4rem', '2.25rem'],
  arquiteto: ['2.75rem', '3.25rem', '0.875rem', '4px', '3.25rem', '1.875rem'],
  visionario: ['2.75rem', '3rem', '0.75rem', '2px', '2.75rem', '1.625rem'],
  realizador: ['2.5rem', '2.75rem', '0.625rem', '0px', '2.5rem', '1.5rem'],
} as const

test('cada uma das 7 faixas tem a sua escala de toque, raio, relevo e interruptor', () => {
  const folha = css('faixa-tokens.css')
  for (const [faixa, [toque, toqueG, raio, relevo, intW, intH]] of Object.entries(ESCALA)) {
    const corpo = folha.match(new RegExp(`\\n\\[data-band="${faixa}"\\] \\{([^}]*)\\}`))?.[1] ?? ''
    expect({ faixa, corpo: corpo.includes(`--fx-toque: ${toque};`) }).toEqual({
      faixa,
      corpo: true,
    })
    expect(corpo).toContain(`--fx-toque-g: ${toqueG};`)
    expect(corpo).toContain(`--fx-raio: ${raio};`)
    expect(corpo).toContain(`--fx-relevo: ${relevo};`)
    expect(corpo).toContain(`--fx-int-w: ${intW};`)
    expect(corpo).toContain(`--fx-int-h: ${intH};`)
  }
  // ⚠️ `--fx-degrau` é a cor do degrau de cada peça (`corDa`): o token de faixa não pode usá-lo.
  expect(folha).not.toContain('--fx-degrau')
})

test('Botões maiores sobem um degrau: cada faixa usa o toque da anterior; a Faísca vai a 84', () => {
  const folha = css('faixa-tokens.css')
  const maior = (faixa: string) =>
    folha.match(
      new RegExp(
        `\\[data-sz-large-controls="true"\\] \\[data-band="${faixa}"\\]\\s*\\) \\{([^}]*)\\}`,
      ),
    )?.[1] ?? ''
  expect(maior('faisca')).toContain('--fx-toque: 5.25rem;')
  const ordem = Object.keys(ESCALA) as (keyof typeof ESCALA)[]
  for (let i = 1; i < ordem.length; i++) {
    const anterior = ESCALA[ordem[i - 1]!]
    expect({
      faixa: ordem[i],
      ok: maior(ordem[i]!).includes(`--fx-toque: ${anterior[0]};`),
    }).toEqual({
      faixa: ordem[i],
      ok: true,
    })
  }
})
