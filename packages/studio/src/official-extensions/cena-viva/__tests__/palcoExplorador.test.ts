import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { CENA_MONTAGEM } from '../arrumacaoAoVivo'
import {
  CORES_DO_PALCO,
  montagemDoPalco,
  palcoExploradorCss,
  palcoExploradorScript,
  paletaDaTela,
  TOKENS_DA_PALETA,
} from '../palcoExplorador'
import { cenaStageShellSource } from '../runtimeStage'
import { cenaView2DSource } from '../runtimeView2D'
import { cenaView3DSource } from '../runtimeView3D'

/**
 * O palco do Explorador mora noutro documento (a prévia) e escreve por extenso as medidas e as cores
 * do design system. Aqui elas são comparadas com a régua: mudou lá, este teste avisa.
 */
const ui = (caminho: string) =>
  readFileSync(new URL(`../../../../../ui/src/${caminho}`, import.meta.url), 'utf8')
const regua = ui('kids/regua.css')
const faixa = regua.slice(regua.indexOf('\n[data-band="explorador"] {'))
const px = (medida: string) => {
  const valor = faixa.match(new RegExp(`${medida}: ([\\d.]+)(rem|px);`))
  return Number(valor?.[1]) * (valor?.[2] === 'rem' ? 16 : 1)
}

describe('o palco do Explorador segue a régua do design system', () => {
  test('cores dos botões e dos avisos', () => {
    const naRegua = {
      verde: 'verde',
      verdeDegrau: 'verde-degrau',
      vermelho: 'vermelho',
      vermelhoDegrau: 'vermelho-degrau',
      quaseSuave: 'quase-suave',
      quaseTexto: 'quase-texto',
    } as const
    for (const [cor, token] of Object.entries(naRegua))
      expect(regua).toContain(`--kz-${token}: ${CORES_DO_PALCO[cor as keyof typeof naRegua]};`)
  })

  test('altura, canto, relevo, desenho e letra dos botões', () => {
    const botao = palcoExploradorCss.match(/\.sz-palco__b\{[^}]*\}/)?.[0] ?? ''
    expect(botao).toContain(`min-height:${px('--fx-toque')}px`)
    expect(botao).toContain(`border-radius:${px('--fx-raio')}px`)
    expect(botao).toContain(`0 ${px('--fx-relevo')}px 0 var(--degrau)`)
    expect(botao).toContain(`font:900 ${px('--fx-letra')}px/`)
    expect(palcoExploradorCss).toContain(
      `.sz-palco__b::before{content:"";flex:none;width:${px('--fx-icone')}px`,
    )
  })

  test('as cores da paleta partem do azul e aceitam a que a criança escolheu', () => {
    const paletas = ui('styles/palettes/community.css')
    for (const [token, cor] of Object.entries(TOKENS_DA_PALETA))
      expect(paletas).toContain(`${token}: ${cor};`)
    const tela = document.createElement('div')
    tela.style.setProperty('--sz-action', '#0f7b6c')
    tela.style.setProperty('--sz-ink', 'url(https://exemplo.test/x)')
    document.body.append(tela)
    expect(paletaDaTela(tela)).toEqual({ ...TOKENS_DA_PALETA, '--sz-action': '#0f7b6c' })
    tela.remove()
  })

  test('toda classe do palco que o motor usa tem estilo aqui', () => {
    const palco = cenaStageShellSource + cenaView2DSource + cenaView3DSource
    const usadas = new Set(
      [...palco.matchAll(/(?:sz-palco|veste\(')(__[a-z0-9]+)/g)].map(
        ([, classe]) => `.sz-palco${classe}`,
      ),
    )
    expect(usadas.size).toBeGreaterThan(8)
    for (const classe of usadas) expect(palcoExploradorCss).toContain(classe)
  })

  test('entra na prévia como os outros scripts: sem crase e sem fechar a tag', () => {
    const script = palcoExploradorScript('')
    expect(script.includes('`')).toBe(false)
    expect(/<\/s(cript|tyle)/i.test(script)).toBe(false)
  })

  test('a montagem para o jogo, destaca o Rodar e, com o programa velho, só avisa o Estúdio', () => {
    const ouvintes: ((e: unknown) => void)[] = []
    const estudio = {}
    const avisos: unknown[] = []
    const janela = {
      parent: estudio,
      addEventListener: (_: string, fn: (e: unknown) => void) => ouvintes.push(fn),
      __szCenaVivaReport: ((info: unknown) => avisos.push(info)) as unknown,
      __szCenaVivaParado: false,
    }
    const pagina = document.implementation.createHTMLDocument('')
    new Function('window', 'document', montagemDoPalco)(janela, pagina)
    const diz = (data: object, source: unknown = estudio) => {
      for (const ouvinte of ouvintes) ouvinte({ source, data: { type: CENA_MONTAGEM, ...data } })
    }
    const raiz = pagina.documentElement

    // O palco 3D ainda não chegou: ele já nasce parado.
    diz({ parar: true, velho: false, testar: false })
    expect(janela.__szCenaVivaParado).toBe(true)

    const rodou: string[] = []
    for (const nome of ['rodar', 'parar']) {
      const botao = pagina.createElement('button')
      botao.className = `sz-palco__b sz-palco__b--${nome}`
      botao.addEventListener('click', () => {
        rodou.push(nome)
        if (typeof janela.__szCenaVivaReport === 'function')
          janela.__szCenaVivaReport({ acao: nome })
      })
      pagina.body.append(botao)
    }
    const rodar = pagina.querySelector('button') as HTMLButtonElement

    // De outra janela, nada.
    diz({ parar: true, velho: true, testar: true }, {})
    expect(rodou).toEqual([])
    // Mudou um bloco: o palco para sem contar ao Estúdio (foi ele que pediu) e o Rodar se destaca.
    diz({ parar: true, velho: true, testar: true })
    expect(rodou).toEqual(['parar'])
    expect(avisos).toEqual([])
    expect(raiz.hasAttribute('data-sz-testar')).toBe(true)
    // O programa velho não roda: o pedido vai ao Estúdio, que abre o documento novo.
    rodar.click()
    expect(rodou).toEqual(['parar'])
    expect(avisos).toEqual([{ acao: 'rodar' }])
    expect(raiz.hasAttribute('data-sz-testar')).toBe(false)
    // Com o programa em dia, o Rodar do palco roda na hora.
    diz({ parar: false, velho: false, testar: false })
    rodar.click()
    expect(rodou).toEqual(['parar', 'rodar'])
    expect(janela.__szCenaVivaParado).toBe(false)
    expect(palcoExploradorCss).toContain('[data-sz-testar] .sz-palco__b--rodar{')
  })
})
