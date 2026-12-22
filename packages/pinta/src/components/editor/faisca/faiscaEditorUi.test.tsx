/**
 * O Pinta da Faísca (16/12/2026, prancha 2 do canvas aprovado): a barra, o trilho, as cartas, as
 * cores, o Zappy, o "Pronto!" e o que muda na galeria. Mesmo arranjo do `faiscaVector.test.tsx`:
 * o `PintaApp` inteiro com a apresentação da Faísca e o desenho aberto direto.
 *
 * ⚠️ Dentro de `waitFor`, nunca um elemento num `expect` que pode falhar (o Bun formata o
 * documento inteiro): compare com `null` e afirme o booleano.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { FAIXA_NO_PIXEL } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { COPY } from '../../../core/copy'
import {
  createPixelSpriteAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
} from '../../../core/project'
import type { PintaHostAdapter, PintaHostChrome } from '../../../core/types'
import { galleryToPintaJson } from '../../../export/projectJson'
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import { PintaHostChromeProvider } from '../../hostChrome'
import { PintaApp } from '../../PintaApp'

beforeEach(clearIdbMock)

const INSTRUMENTOS = ['Lápis', 'Balde', 'Formas', 'Peças', 'Mexer', 'Apagar']

function desenho(): PintaAsset {
  return createVectorBackgroundAsset({ name: 'meu-gato', width: 480, height: 360 })
}

async function abrir(
  asset: PintaAsset = desenho(),
  adapter: Partial<PintaHostAdapter> = {},
  chrome: PintaHostChrome | null = null,
) {
  const persistence = createMemoryPersistence([asset])
  const app = (
    <PintaApp
      persistence={persistence}
      adapter={{
        presentation: creatorPedagogicalPresentation('pinta', 'faisca'),
        initialAssetId: asset.id,
        ...adapter,
      }}
    />
  )
  render(chrome ? <PintaHostChromeProvider value={chrome}>{app}</PintaHostChromeProvider> : app)
  await waitFor(() =>
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
  )
  return persistence
}

const trilho = () => within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
const instrumento = (nome: string) => trilho().getByRole('button', { name: nome })
const palco = () => screen.getByRole('img', { name: COPY.a11y.drawArea })
const fala = () => document.querySelector('.pin-faisca-lado .pin-faisca-balao p')?.textContent

/** happy-dom não faz layout: o palco ganha a medida do desenho (480 x 360, zoom 1). */
function medirPalco(width = 480, height = 360): HTMLElement {
  const svg = palco()
  ;(svg as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      width,
      height,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  return svg
}

function tocarNoPalco(x: number, y: number): void {
  const svg = medirPalco()
  fireEvent.pointerDown(svg, { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
  fireEvent.pointerUp(svg, { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
}
const desfazer = () => screen.getByRole('button', { name: COPY.faisca.undo }) as HTMLButtonElement

function chromeCom(extra: Partial<PintaHostChrome>): PintaHostChrome {
  return { menu: null, status: null, back: null, account: null, ...extra }
}

test('Fazer outra pose copia o desenho e separa as edições sem uma terceira pose', async () => {
  const persistence = await abrir(createVectorSpriteAsset({ name: 'rosto', frameSize: 128 }))
  const button = (name: string) => screen.getByRole('button', { name })
  fireEvent.click(button('Fazer outra pose'))
  expect(screen.queryByRole('button', { name: 'Pose 2' }) === null).toBe(true)
  tocarNoPalco(220, 160)
  fireEvent.click(button('Fazer outra pose'))
  expect(button('Pose 2').getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByRole('button', { name: 'Fazer outra pose' }) === null).toBe(true)
  tocarNoPalco(265, 184)
  fireEvent.click(button('Pose 1'))
  expect(button('Pose 1').getAttribute('aria-pressed')).toBe('true')
  await waitFor(
    async () => {
      const [asset] = await persistence.listAllAssets()
      expect(
        asset?.kind === 'vector-sprite' ? asset.animations[0]?.frames.map((f) => f.length) : [],
      ).toEqual([1, 2])
    },
    { timeout: 4500 },
  )
})

describe('a barra da Faísca', () => {
  test('Voltar, nome com "Guardado", Desfazer e Pronto!; sem Tamanho, Baixar, Usar no Estúdio, Refazer e atalhos', async () => {
    const asset = { ...desenho(), projectRef: { id: 'jogo', name: 'Meu jogo' } }
    await abrir(asset, { sendToStudio: () => ({ ok: true }) })
    const barra = within(document.querySelector('.pin-faisca-barra') as HTMLElement)
    expect(barra.getByRole('button', { name: COPY.faisca.back })).toBeTruthy()
    expect(barra.getByText('meu-gato')).toBeTruthy()
    expect(barra.getByRole('status').textContent).toBe(COPY.faisca.saved)
    expect(barra.getByRole('button', { name: COPY.faisca.undo })).toBeTruthy()
    expect(barra.getByRole('button', { name: COPY.faisca.done })).toBeTruthy()
    const texto = document.body.textContent ?? ''
    expect(texto.includes('Tamanho')).toBe(false)
    expect(screen.queryByRole('button', { name: COPY.editor.download }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.editor.sendToStudio }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.editor.redo }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.shortcuts.button }) === null).toBe(true)
    // Sem a régua e sem a escolha do fundo: a folha é branca.
    expect(document.querySelector('.pin-fundo') === null).toBe(true)
    expect(
      document.querySelector('.pin-faisca .pin-paper')?.className.includes('transparent'),
    ).toBe(false)
  })

  test('"Me ajuda" só com o askHelp do host, apontando para o href dele', async () => {
    await abrir(desenho(), {}, chromeCom({ askHelp: { href: '/como-fazer', label: 'Me ajuda' } }))
    const link = screen.getByRole('link', { name: 'Me ajuda' })
    expect(link.getAttribute('href')).toBe('/como-fazer')
  })

  test('"Me ajuda" com onNavigate: o clique simples navega pelo host', async () => {
    let navegou = 0
    await abrir(
      desenho(),
      {},
      chromeCom({
        askHelp: { href: '/como-fazer', label: 'Me ajuda', onNavigate: () => (navegou += 1) },
      }),
    )
    fireEvent.click(screen.getByRole('link', { name: 'Me ajuda' }))
    expect(navegou).toBe(1)
  })

  test('sem askHelp não há "Me ajuda"', async () => {
    await abrir(desenho(), {}, chromeCom({}))
    expect(screen.queryByRole('link', { name: 'Me ajuda' }) === null).toBe(true)
  })

  test('Voltar salva e volta para a galeria', async () => {
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.back }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Desenhar' }) !== null).toBe(true),
    )
  })
})

describe('o trilho e as cartas', () => {
  test('seis instrumentos na ordem do canvas, abrindo em Lápis', async () => {
    await abrir()
    const botoes = trilho().getAllByRole('button')
    expect(botoes.map((b) => b.textContent)).toEqual(INSTRUMENTOS)
    expect(botoes.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
      'false',
    ])
  })

  test('cada instrumento mostra a sua carta (o Balde, nenhuma)', async () => {
    await abrir()
    const grupo = (nome: string) => screen.queryByRole('group', { name: nome })
    expect(
      within(grupo(COPY.faisca.thickness) as HTMLElement)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Fino', 'Médio', 'Grosso'])
    fireEvent.click(instrumento('Balde'))
    expect(grupo(COPY.faisca.thickness) === null).toBe(true)
    expect(document.querySelector('.pin-faisca-opcoes')?.children.length).toBe(0)
    fireEvent.click(instrumento('Formas'))
    expect(
      within(grupo(COPY.faisca.shapes) as HTMLElement)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Linha', 'Bola', 'Quadrado', 'Triângulo', 'Estrela', 'Coração', 'Nuvem'])
    fireEvent.click(instrumento('Peças'))
    expect(
      within(grupo(COPY.faisca.pieces) as HTMLElement)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Olhos', 'Boca', 'Chapéu', 'Roda', 'Janela', 'Flor'])
    fireEvent.click(instrumento('Mexer'))
    const mexer = grupo(COPY.faisca.change) as HTMLElement
    expect(
      within(mexer)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Levar', 'Maior', 'Menor', 'Copiar', 'Na frente', 'Atrás', 'Tirar'])
    // Os rótulos ficam embaixo dos ícones.
    expect(mexer.textContent).toBe('LevarMaiorMenorCopiarNa frenteAtrásTirar')
    fireEvent.click(instrumento('Apagar'))
    expect(grupo(COPY.faisca.thickness) !== null).toBe(true)
  })

  test('a grossura escolhida fica marcada (abre no Médio)', async () => {
    await abrir()
    const carta = within(screen.getByRole('group', { name: COPY.faisca.thickness }))
    expect(carta.getByRole('button', { name: 'Médio' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(carta.getByRole('button', { name: 'Grosso' }))
    expect(carta.getByRole('button', { name: 'Grosso' }).getAttribute('aria-pressed')).toBe('true')
    expect(carta.getByRole('button', { name: 'Médio' }).getAttribute('aria-pressed')).toBe('false')
  })

  test('a frase do Zappy acompanha o instrumento', async () => {
    await abrir()
    expect(fala()).toBe('Escolha uma cor e desenhe.')
    const frases: Record<string, string> = {
      Balde: 'Toque dentro para pintar.',
      Formas: 'Escolha uma forma.',
      Peças: 'Ponha uma peça no desenho.',
      Mexer: 'Toque num desenho para mudar.',
      Apagar: 'Passe o dedo para apagar.',
      Lápis: 'Escolha uma cor e desenhe.',
    }
    for (const [nome, frase] of Object.entries(frases)) {
      fireEvent.click(instrumento(nome))
      expect(fala()).toBe(frase)
    }
  })
})

test('a grade de um cenário antigo acompanha a área que aparece na Cena Viva', async () => {
  await abrir(createVectorBackgroundAsset({ name: 'cenario-antigo', width: 590, height: 400 }))
  expect(palco().getAttribute('viewBox')).toBe('0 0 590 400')
  const grade = palco().querySelector('[data-pin-cena-viva-grade]')
  expect(grade?.getAttribute('d')).toContain('M 295 50 v 300')
  expect(grade?.getAttribute('d')).toContain('M 0 200 h 590')
  expect(grade?.getAttribute('d')).toContain('M 0 50 h 590 v 300 h -590 Z')
})

describe('formas, peças e o Mexer', () => {
  test('Linha mostra a prévia na cor e grossura escolhidas e guarda o desenho ao soltar', async () => {
    const persistence = await abrir()
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.thick }))
    fireEvent.click(instrumento(COPY.faisca.tool.formas))
    const formas = within(screen.getByRole('group', { name: COPY.faisca.shapes }))
    const linha = formas.getByRole('button', { name: COPY.tools.line })
    const bola = formas.getByRole('button', { name: COPY.faisca.shape.bola })
    const contornos = (botao: HTMLElement) =>
      Array.from(botao.querySelectorAll('[stroke]'), (traco) => traco.getAttribute('stroke'))
    expect(contornos(linha)).toEqual(['#1B5CF3'])
    expect(contornos(linha)).toEqual(contornos(bola))

    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.color.vermelho }))
    expect(contornos(linha)).toEqual(['#FF5A4E'])
    expect(contornos(linha)).toEqual(contornos(bola))
    fireEvent.click(linha)
    expect(linha.getAttribute('aria-pressed')).toBe('true')
    expect(fala()).toBe(COPY.explorador.fala.linha)
    // Como nas formas, o contorno escuro mantém o ícone branco visível.
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.color.branco }))
    expect(contornos(linha)).toEqual(['#0F1A33', '#FFFFFF'])
    expect(contornos(linha)).toEqual(contornos(bola))
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.color.azul }))

    const svg = medirPalco()
    fireEvent.pointerDown(svg, {
      isPrimary: true,
      pointerId: 1,
      pointerType: 'touch',
      clientX: 40,
      clientY: 50,
    })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 180, clientY: 100 })
    expect(svg.querySelector('line')?.getAttribute('x2')).toBe('180')
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 200, clientY: 120 })
    const previa = svg.querySelector('line')
    expect(previa?.getAttribute('x1')).toBe('40')
    expect(previa?.getAttribute('x2')).toBe('200')
    expect(previa?.getAttribute('y2')).toBe('120')
    expect(previa?.getAttribute('stroke')?.toLowerCase()).toBe('#1b5cf3')
    expect(previa?.getAttribute('stroke-width')).toBe('16')
    expect(desfazer().disabled).toBe(true)

    // A soltura capturada no document também precisa usar a posição final do ponteiro.
    fireEvent.pointerUp(document, { pointerId: 1, clientX: 225, clientY: 155 })
    expect(desfazer().disabled).toBe(false)
    expect(svg.querySelectorAll('line')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.back }))
    await screen.findByRole('button', { name: 'Desenhar' })
    const [salvo] = await persistence.listAllAssets()
    expect(salvo?.kind === 'vector-background' && salvo.shapes).toEqual([
      expect.objectContaining({
        type: 'line',
        x1: 40,
        y1: 50,
        x2: 225,
        y2: 155,
        stroke: { color: '#1B5CF3', width: 16 },
      }),
    ])
  })

  test.each([
    'toque cancelado',
    'troca de ferramenta',
  ])('Linha descarta a prévia: %s', async (interrupcao) => {
    await abrir()
    fireEvent.click(instrumento(COPY.faisca.tool.formas))
    fireEvent.click(screen.getByRole('button', { name: COPY.tools.line }))
    const svg = medirPalco()

    fireEvent.pointerDown(svg, {
      isPrimary: true,
      pointerId: 1,
      pointerType: 'touch',
      clientX: 40,
      clientY: 50,
    })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 180, clientY: 100 })
    expect(svg.querySelector('line')?.getAttribute('x2')).toBe('180')
    if (interrupcao === 'toque cancelado')
      fireEvent.pointerCancel(svg, { pointerId: 1, pointerType: 'touch' })
    else fireEvent.click(instrumento(COPY.faisca.tool.lapis))

    expect(svg.querySelectorAll('line')).toHaveLength(0)
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 180, clientY: 100 })
    expect(svg.querySelectorAll('line')).toHaveLength(0)
    expect(desfazer().disabled).toBe(true)
  })

  const aulasComFormas: { allowTools: string[]; opcoes: string[] }[] = [
    { allowTools: ['line'], opcoes: ['Linha'] },
    { allowTools: ['select', 'ellipse'], opcoes: ['Bola', 'Coração', 'Nuvem'] },
  ]
  test.each(aulasComFormas)('Formas respeita a curadoria da aula ($allowTools)', async ({
    allowTools,
    opcoes,
  }) => {
    render(
      <PintaLesson
        initialAsset={desenho()}
        presentation={creatorPedagogicalPresentation('pinta', 'faisca')}
        allowTools={allowTools}
      />,
    )
    const formas = await screen.findByRole('group', { name: COPY.faisca.shapes })
    const botoes = within(formas).getAllByRole('button')
    expect(botoes.map((botao) => botao.getAttribute('aria-label'))).toEqual(opcoes)
    if (allowTools.includes('line')) expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
  })

  test('Levar muda a posição por toque e um desfazer devolve a figura', async () => {
    await abrir()
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    const x = () => Number(palco().querySelector('ellipse')?.getAttribute('cx'))
    const antes = x()
    const levar = screen.getByRole('button', { name: 'Levar' })
    fireEvent.click(levar)
    expect(levar.getAttribute('aria-pressed')).toBe('true')
    tocarNoPalco(155, 180)
    expect(levar.getAttribute('aria-pressed')).toBe('false')
    expect(x()).toBeCloseTo(155, 0)
    fireEvent.click(desfazer())
    expect(x()).toBe(antes)
  })

  test('uma forma entra no meio, só o contorno na cor escolhida, com UM desfazer, e o trilho vai para o Mexer', async () => {
    await abrir()
    expect(desfazer().disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Vermelho' }))
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    const bola = palco().querySelector('ellipse')
    expect(bola !== null).toBe(true)
    expect(bola?.getAttribute('fill')).toBe('none')
    expect(bola?.getAttribute('stroke')?.toLowerCase()).toBe('#ff5a4e')
    expect(Number(bola?.getAttribute('cx'))).toBe(240)
    expect(Number(bola?.getAttribute('cy'))).toBe(180)
    expect(instrumento('Mexer').getAttribute('aria-pressed')).toBe('true')
    expect(fala()).toBe('Toque num desenho para mudar.')
    expect(desfazer().disabled).toBe(false)
    fireEvent.click(desfazer())
    expect(palco().querySelector('ellipse') === null).toBe(true)
    expect(desfazer().disabled).toBe(true)
  })

  test('uma peça de várias partes entra inteira com UM desfazer', async () => {
    await abrir()
    fireEvent.click(instrumento('Peças'))
    fireEvent.click(screen.getByRole('button', { name: 'Olhos' }))
    expect(palco().querySelectorAll('ellipse').length).toBe(4)
    expect(instrumento('Mexer').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(desfazer())
    expect(palco().querySelectorAll('ellipse').length).toBe(0)
    expect(desfazer().disabled).toBe(true)
  })

  test('as seis peças entram inteiras e sobrevivem à gravação', async () => {
    const persistence = await abrir()
    const partes: Record<string, number> = {
      Olhos: 4,
      Boca: 2,
      Chapéu: 3,
      Roda: 2,
      Janela: 3,
      Flor: 6,
    }
    for (const nome of Object.keys(partes)) {
      fireEvent.click(instrumento('Peças'))
      fireEvent.click(screen.getByRole('button', { name: nome }))
    }
    const total = Object.values(partes).reduce((a, b) => a + b, 0)
    // O sanitize da gravação descarta forma malformada em silêncio: todas precisam voltar.
    await waitFor(
      async () => {
        const salvo = (await persistence.listAllAssets())[0]
        expect(salvo?.kind === 'vector-background' ? salvo.shapes.length : -1).toBe(total)
      },
      { timeout: 4000 },
    )
  })

  test('Maior, Menor, Copiar e Tirar mudam a forma escolhida', async () => {
    await abrir()
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    const rx = () => Number(palco().querySelector('ellipse')?.getAttribute('rx'))
    const antes = rx()
    fireEvent.click(screen.getByRole('button', { name: 'Maior' }))
    expect(rx()).toBeCloseTo(antes * 1.2, 1)
    fireEvent.click(screen.getByRole('button', { name: 'Menor' }))
    expect(rx()).toBeCloseTo(antes, 1)
    fireEvent.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(palco().querySelectorAll('ellipse').length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Tirar' }))
    expect(palco().querySelectorAll('ellipse').length).toBe(1)
  })

  test('Na frente e Atrás mudam a ordem da forma escolhida', async () => {
    await abrir()
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Quadrado' }))
    const ordem = () =>
      [...palco().querySelectorAll('ellipse, rect[data-shape-id], rect')]
        .map((el) => el.tagName.toLowerCase())
        .filter((tag, i, all) => all.indexOf(tag) === i)
    expect(ordem()[0]).toBe('ellipse')
    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }))
    expect(ordem()[0]).toBe('rect')
    fireEvent.click(screen.getByRole('button', { name: 'Na frente' }))
    expect(ordem()[0]).toBe('ellipse')
  })

  test('o Quadrado nasce com os cantos retos', async () => {
    await abrir()
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Quadrado' }))
    const quadrado = palco().querySelector('rect[data-shape-id]') ?? palco().querySelector('rect')
    expect(quadrado !== null).toBe(true)
    expect(quadrado?.getAttribute('rx') ?? '0').toBe('0')
  })

  test('o Balde e o Mexer alcançam a bola vazia sobre um fundo pintado', async () => {
    await abrir()
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
    fireEvent.click(instrumento('Formas'))
    click('Quadrado')
    fireEvent.click(instrumento('Balde'))
    tocarNoPalco(240, 180)
    fireEvent.click(instrumento('Formas'))
    click('Bola')
    const bola = () => palco().querySelector('ellipse')
    fireEvent.click(instrumento('Balde'))
    click('Vermelho')
    tocarNoPalco(240, 180)
    expect(bola()?.getAttribute('fill')?.toLowerCase()).toBe('#ff5a4e')
    fireEvent.click(desfazer())
    expect(bola()?.getAttribute('fill')).toBe('none')
    fireEvent.click(instrumento('Mexer'))
    tocarNoPalco(240, 180)
    click('Levar')
    tocarNoPalco(120, 180)
    expect(Number(bola()?.getAttribute('cx'))).toBeCloseTo(120, 0)
  })

  test('o Balde enche o MIOLO vazio da forma, com UM desfazer; o Mexer a escolhe pelo miolo', async () => {
    await abrir()
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    const bola = () => palco().querySelector('ellipse')
    expect(bola()?.getAttribute('fill')).toBe('none')
    const rx = () => Number(bola()?.getAttribute('rx'))
    const antes = rx()
    // Tocar longe da bola: o Mexer solta a escolha, e o Maior não muda nada.
    fireEvent.click(instrumento('Mexer'))
    tocarNoPalco(20, 20)
    fireEvent.click(screen.getByRole('button', { name: 'Maior' }))
    expect(rx()).toBe(antes)
    // Tocar no meio da bola vazia: o Mexer a escolhe, e o Maior a aumenta.
    tocarNoPalco(240, 180)
    fireEvent.click(screen.getByRole('button', { name: 'Maior' }))
    expect(rx()).toBeCloseTo(antes * 1.2, 1)
    fireEvent.click(instrumento('Balde'))
    fireEvent.click(screen.getByRole('button', { name: 'Amarelo' }))
    tocarNoPalco(240, 180)
    expect(bola()?.getAttribute('fill')?.toLowerCase()).toBe('#ffc02e')
    // Um Desfazer volta só o Balde: a bola continua lá, vazia (e do tamanho do Maior).
    fireEvent.click(desfazer())
    expect(bola()?.getAttribute('fill')).toBe('none')
    expect(rx()).toBeCloseTo(antes * 1.2, 1)
  })

  test('o Balde num traço do Lápis continua pintando o traço', async () => {
    await abrir()
    fireEvent.click(instrumento('Lápis'))
    const svg = medirPalco()
    fireEvent.pointerDown(svg, { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 200, clientY: 200 })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 100, clientY: 200 })
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 100, clientY: 200 })
    const traco = () => palco().querySelector('path')
    expect(traco() !== null).toBe(true)
    fireEvent.click(instrumento('Balde'))
    fireEvent.click(screen.getByRole('button', { name: 'Vermelho' }))
    // No meio do "U" aberto não há miolo: nada muda.
    tocarNoPalco(150, 150)
    expect(traco()?.getAttribute('fill')).toBe('none')
    // Em cima do traço: pinta o traço.
    tocarNoPalco(150, 100)
    expect(traco()?.getAttribute('stroke')?.toLowerCase()).toBe('#ff5a4e')
    expect(traco()?.getAttribute('fill')).toBe('none')
  })

  test('a segunda forma igual não nasce exatamente em cima da primeira', async () => {
    await abrir()
    for (let i = 0; i < 2; i += 1) {
      fireEvent.click(instrumento('Formas'))
      fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    }
    const [a, b] = [...palco().querySelectorAll('ellipse')]
    expect(a?.getAttribute('cx') === b?.getAttribute('cx')).toBe(false)
  })
})

describe('as cores', () => {
  test('12 cores com nome, a escolhida marcada; no Mexer a cor pinta a forma escolhida', async () => {
    await abrir()
    const cores = within(screen.getByRole('group', { name: COPY.faisca.colors }))
    const nomes = cores.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(nomes).toEqual([
      'Preto',
      'Branco',
      'Vermelho',
      'Laranja',
      'Amarelo',
      'Verde',
      'Verde-escuro',
      'Azul-claro',
      'Azul',
      'Roxo',
      'Rosa',
      'Marrom',
    ])
    expect(cores.getByRole('button', { name: 'Azul' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(cores.getByRole('button', { name: 'Rosa' }))
    expect(cores.getByRole('button', { name: 'Rosa' }).getAttribute('aria-pressed')).toBe('true')
    expect(cores.getByRole('button', { name: 'Azul' }).getAttribute('aria-pressed')).toBe('false')
    // A bolinha da grossura mostra a cor.
    const fino = screen.getByRole('button', { name: 'Fino' }).firstElementChild as HTMLElement
    expect(fino.style.background.toLowerCase().includes('f368a6')).toBe(true)
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    fireEvent.click(cores.getByRole('button', { name: 'Verde' }))
    // A forma nasce só com o contorno: a cor do Mexer pinta o contorno.
    expect(palco().querySelector('ellipse')?.getAttribute('stroke')?.toLowerCase()).toBe('#2fbf71')
  })
})

describe('o Ouvir', () => {
  test('o host com renderPlatformListen recebe a frase do instrumento', async () => {
    const pedidos: Array<{ textos: readonly string[]; rotulo?: string }> = []
    await abrir(desenho(), {
      renderPlatformListen: (props): ReactNode => {
        pedidos.push(props)
        return <button type="button">Ouvir do host</button>
      },
    })
    expect(pedidos.at(-1)?.textos).toEqual(['Escolha uma cor e desenhe.'])
    expect(screen.getByRole('button', { name: 'Ouvir do host' })).toBeTruthy()
    fireEvent.click(instrumento('Balde'))
    expect(pedidos.at(-1)?.textos).toEqual(['Toque dentro para pintar.'])
  })
})

describe('o Pronto!', () => {
  test('salva, abre a festa com a frase; Continuar fecha e Meus desenhos volta à galeria', async () => {
    const pedidos: string[] = []
    await abrir(desenho(), {
      renderPlatformListen: ({ textos }) => {
        pedidos.push(textos[0] ?? '')
        return null
      },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.done }))
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
    const festa = within(screen.getByRole('dialog'))
    expect(festa.getByText(COPY.faisca.festaFala)).toBeTruthy()
    expect(pedidos.includes(COPY.faisca.festaFala)).toBe(true)
    fireEvent.click(festa.getByRole('button', { name: COPY.faisca.continuar }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.done }))
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: COPY.faisca.meusDesenhos }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Desenhar' }) !== null).toBe(true),
    )
  })
})

describe('o que fica de fora do editor da Faísca', () => {
  // Com `FAIXA_NO_PIXEL` o pixel abre a casca da faixa (`pixel/faiscaPixelEditorUi`).
  const noPixelAntes = FAIXA_NO_PIXEL.liga
  afterEach(() => {
    FAIXA_NO_PIXEL.liga = noPixelAntes
  })
  test('com o pixel da faixa desligado, o desenho de pixel segue no editor comum', async () => {
    FAIXA_NO_PIXEL.liga = false
    const asset = createPixelSpriteAsset({ name: 'boneco', frameSize: 32 })
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', 'faisca'),
          initialAssetId: asset.id,
        }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) === null).toBe(true)
  })

  test('o Explorador abre no mesmo editor, com a régua dele (17/12/2026)', async () => {
    // Desde 17/12/2026 o vetor do Explorador usa este editor com `band="explorador"`; os testes
    // dele moram em `exploradorEditorUi.test.tsx`.
    const asset = desenho()
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', 'explorador'),
          initialAssetId: asset.id,
        }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca.pin-faisca--explorador') !== null).toBe(true)
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) === null).toBe(true)
  })
})

describe('a galeria da Faísca', () => {
  async function galeria(adapter: Partial<PintaHostAdapter> = {}, assets: PintaAsset[] = []) {
    const persistence = createMemoryPersistence(assets)
    render(
      <PintaApp
        persistence={persistence}
        adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'faisca'), ...adapter }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Desenhar' }) !== null).toBe(true),
    )
    return persistence
  }

  test('sem Trazer foto, Trazer de volta, Trazer mapa, Baixar tudo e Selecionar', async () => {
    await galeria({}, [desenho()])
    await waitFor(() =>
      // A galeria da Faísca (19/12/2026): o ladrilho tem o nome como a criança lê.
      expect(screen.queryByRole('button', { name: 'meu gato' }) !== null).toBe(true),
    )
    for (const nome of [
      COPY.gallery.importImage,
      COPY.gallery.restore,
      COPY.scene.trazerMapa,
      COPY.gallery.downloadAll,
      COPY.gallery.select,
    ])
      expect(screen.queryByRole('button', { name: nome }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.gallery.startFromTemplate }) !== null).toBe(
      true,
    )
  })

  test('"Começar de um modelo" só mostra os modelos vetoriais', async () => {
    await galeria()
    fireEvent.click(screen.getByRole('button', { name: COPY.gallery.startFromTemplate }))
    const janela = within(await screen.findByRole('dialog'))
    expect(janela.queryByText(COPY.templates.items['ceu-com-sol'].title) !== null).toBe(true)
    expect(janela.queryByText(COPY.templates.items.fantasminha.title) !== null).toBe(true)
    expect(janela.queryByText(COPY.templates.items.heroi.title) === null).toBe(true)
    expect(janela.queryByText(COPY.templates.items.nave.title) === null).toBe(true)
  })

  test.each([
    { size: { width: 320, height: 240 }, width: 413, height: 210 },
    { size: { width: 480, height: 360 }, width: 590, height: 300 },
    { size: { width: 960, height: 540 }, width: 1003, height: 510 },
  ])('o cenário respeita o porte da folha e abre em $width × $height', async ({
    size,
    width,
    height,
  }) => {
    const persistence = await galeria({ newDrawingSize: size })
    fireEvent.click(screen.getByRole('button', { name: 'Desenhar' }))
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.drawScene }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    const [novo] = await persistence.listAllAssets()
    expect(
      novo?.kind === 'vector-background' && novo.width === width && novo.height === height,
    ).toBe(true)
  })

  test('o Desenhar pergunta antes; Personagem cria um personagem de 128 x 128', async () => {
    const persistence = await galeria({ newDrawingSize: { width: 960, height: 540 } })
    fireEvent.click(screen.getByRole('button', { name: 'Desenhar' }))
    expect(screen.getByRole('dialog', { name: COPY.faisca.drawWhat }) !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.drawCharacter }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    const [novo] = await persistence.listAllAssets()
    expect(novo?.kind).toBe('vector-sprite')
    expect(novo?.name).toBe('meu-personagem')
    expect(
      novo?.kind === 'vector-sprite' && novo.frameWidth === 128 && novo.frameHeight === 128,
    ).toBe(true)
    expect(palco().querySelector('[data-pin-cena-viva-grade]')).toBeNull()
  })

  test('fechar a pergunta não cria nada', async () => {
    const persistence = await galeria({})
    fireEvent.click(screen.getByRole('button', { name: 'Desenhar' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: COPY.faisca.drawWhat }) === null).toBe(true),
    )
    expect((await persistence.listAllAssets()).length).toBe(0)
  })

  test('um tamanho inválido abre a folha padrão com seis colunas e quatro linhas só no editor', async () => {
    const persistence = await galeria({ newDrawingSize: { width: 5, height: 99999 } })
    fireEvent.click(screen.getByRole('button', { name: 'Desenhar' }))
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.drawScene }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    const svg = palco()
    expect(svg.getAttribute('viewBox')).toBe('0 0 590 300')
    const grade = svg.querySelector('[data-pin-cena-viva-grade]')
    const linhas = grade?.getAttribute('d') ?? ''
    expect(linhas.match(/ v /g)).toHaveLength(5)
    expect(linhas.match(/ h /g)).toHaveLength(3)
    expect(linhas).toContain('M 295 0 v 300')
    expect(linhas).toContain('M 0 150 h 590')
    expect(grade?.getAttribute('stroke-dasharray')).toBe('4 6')
    expect(grade?.parentElement?.getAttribute('pointer-events')).toBe('none')
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(screen.getByRole('button', { name: 'Bola' }))
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.back }))
    await screen.findByRole('button', { name: 'Desenhar' })

    const [salvo] = await persistence.listAllAssets()
    expect(salvo?.kind).toBe('vector-background')
    if (salvo?.kind !== 'vector-background') throw Error('Cenário não salvo')
    expect(salvo.shapes.map(({ type }) => type)).toEqual(['ellipse'])
    const { exportLoadedAssetForStudio } = await import('../../../export/studioLibrary')
    const resultado = await exportLoadedAssetForStudio(salvo)
    if (!resultado.ok) throw Error(`Falha ao exportar: ${resultado.reason}`)
    const imagem = decodeURIComponent(resultado.asset.dataUrl)
    expect(imagem).toContain('<ellipse')
    expect(imagem).not.toContain('stroke-dasharray')
  })
})

describe('os desenhos que o responsável manda', () => {
  function caixa(arquivos: Array<{ id: string; name: string; file: Blob }>) {
    const confirmados: string[] = []
    return {
      confirmados,
      inbox: {
        list: async () => arquivos,
        ack: async (id: string) => {
          confirmados.push(id)
        },
      },
    }
  }

  test('entram pelo caminho do Trazer de volta, são confirmados e um aviso só aparece', async () => {
    const enviado = createVectorBackgroundAsset({ name: 'casa-do-vovo', width: 480, height: 360 })
    const json = galleryToPintaJson([enviado])
    const { inbox, confirmados } = caixa([
      {
        id: 'drop-1',
        name: 'casa.pinta.json',
        file: new Blob([json], { type: 'application/json' }),
      },
    ])
    const persistence = createMemoryPersistence([] as PintaAsset[])
    // Em qualquer faixa: aqui sem apresentação nenhuma.
    render(<PintaApp persistence={persistence} adapter={{ guardianInbox: inbox }} />)
    await waitFor(() => expect(confirmados).toEqual(['drop-1']))
    await waitFor(() => expect(screen.queryByText(COPY.faisca.inboxOne) !== null).toBe(true))
    const nomes = (await persistence.listAllAssets()).map((a) => a.name)
    expect(nomes).toEqual(['casa-do-vovo'])
  })

  test('arquivo que não entra não é confirmado e não mostra aviso', async () => {
    const { inbox, confirmados } = caixa([
      {
        id: 'drop-ruim',
        name: 'x.pinta.json',
        file: new Blob(['não é json'], { type: 'application/json' }),
      },
    ])
    const persistence = createMemoryPersistence([] as PintaAsset[])
    const avisos: unknown[] = []
    const warn = console.warn
    console.warn = (...args: unknown[]) => {
      avisos.push(args)
    }
    try {
      render(<PintaApp persistence={persistence} adapter={{ guardianInbox: inbox }} />)
      await waitFor(() => expect(avisos.length > 0).toBe(true))
    } finally {
      console.warn = warn
    }
    expect(confirmados).toEqual([])
    expect(screen.queryByText(COPY.faisca.inboxOne) === null).toBe(true)
    expect((await persistence.listAllAssets()).length).toBe(0)
  })
})
