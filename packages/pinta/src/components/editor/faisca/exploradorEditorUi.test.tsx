/**
 * O Pinta do Explorador (17/12/2026, prancha 2 do canvas do Explorador): o editor da Faísca com
 * `band="explorador"`. A barra com Refazer, o trilho com a Linha e o Escolher, as cartas (formas
 * com Cheia/Contorno e tocar na folha; Escolher com Girar de 90° e Espelhar), as Partes, os
 * Quadros e as frases. Mesmo arranjo do `faiscaEditorUi.test.tsx`.
 *
 * ⚠️ Dentro de `waitFor`, nunca um elemento num `expect` que pode falhar (o Bun formata o
 * documento inteiro): compare com `null` e afirme o booleano.
 */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { FAIXA_NA_AULA } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
} from '../../../core/project'
import type { PintaHostAdapter } from '../../../core/types'
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makePolygonFromPoints, makeRect } from '../../../vector/shapes'
import { PintaApp } from '../../PintaApp'
import { alternarParte, juntarPartes, parteDoGrupo, partesDoDesenho } from './partes'

beforeEach(clearIdbMock)
// A tela da faixa no bloco de aula (`FAIXA_NA_AULA`): cada teste liga o que precisa.
const naAulaAntes = FAIXA_NA_AULA.liga
afterEach(() => {
  FAIXA_NA_AULA.liga = naAulaAntes
})

const EXPLORADOR = creatorPedagogicalPresentation('pinta', 'explorador')

function desenho(shapes: VectorShape[] = []): PintaAsset {
  return { ...createVectorBackgroundAsset({ name: 'meu-gato', width: 480, height: 360 }), shapes }
}

function personagem(shapes: VectorShape[] = []): PintaAsset {
  const asset = createVectorSpriteAsset({ name: 'gato-pulando', frameSize: 64 })
  const [animacao] = asset.animations
  if (!animacao) throw new Error('personagem sem animação')
  return { ...asset, animations: [{ ...animacao, frames: [shapes] }] }
}

async function abrir(asset: PintaAsset = desenho(), adapter: Partial<PintaHostAdapter> = {}) {
  const persistence = createMemoryPersistence([asset])
  render(
    <PintaApp
      persistence={persistence}
      adapter={{ presentation: EXPLORADOR, initialAssetId: asset.id, ...adapter }}
    />,
  )
  await waitFor(() =>
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
  )
  return persistence
}

const trilho = () => within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
const instrumento = (nome: string) => trilho().getByRole('button', { name: nome })
const palco = () => screen.getByRole('img', { name: COPY.a11y.drawArea })
const fala = () => document.querySelector('.pin-faisca-lado .pin-faisca-balao p')?.textContent
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement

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

function tocar(alvo: Element, x: number, y: number): void {
  fireEvent.pointerDown(alvo, { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
  fireEvent.pointerUp(palco(), { isPrimary: true, pointerId: 1, clientX: x, clientY: y })
}

/** Põe uma forma da carta no ponto tocado (fica escolhida e o trilho vai para o Escolher). */
function porForma(nome: string, x = 240, y = 180): void {
  fireEvent.click(instrumento('Formas'))
  fireEvent.click(botao(nome))
  tocar(medirPalco(), x, y)
}

async function salvo(persistence: ReturnType<typeof createMemoryPersistence>) {
  return (await persistence.listAllAssets())[0]
}

describe('a tela do Explorador', () => {
  test('a régua do Explorador, a barra com Refazer e o trilho sem Peças', async () => {
    await abrir()
    expect(document.querySelector('.pin-faisca.pin-faisca--explorador') !== null).toBe(true)
    expect(botao(COPY.explorador.redo).disabled).toBe(true)
    const botoes = trilho().getAllByRole('button')
    expect(botoes.map((b) => b.textContent)).toEqual([
      'Lápis',
      'Linha',
      'Formas',
      'Balde',
      'Escolher',
      'Apagar',
    ])
    expect(botoes.map((b) => b.getAttribute('aria-pressed'))[0]).toBe('true')
    expect(trilho().queryByRole('button', { name: 'Peças' }) === null).toBe(true)
  })

  test('Desfazer e Refazer trocam a forma posta', async () => {
    await abrir()
    porForma('Bola')
    expect(palco().querySelector('ellipse') !== null).toBe(true)
    fireEvent.click(botao(COPY.faisca.undo))
    expect(palco().querySelector('ellipse') === null).toBe(true)
    expect(botao(COPY.explorador.redo).disabled).toBe(false)
    fireEvent.click(botao(COPY.explorador.redo))
    expect(palco().querySelector('ellipse') !== null).toBe(true)
    expect(botao(COPY.explorador.redo).disabled).toBe(true)
  })

  test('cada instrumento mostra a sua carta, com os rótulos do canvas', async () => {
    await abrir()
    const grupo = (nome: string) => screen.queryByRole('group', { name: nome })
    const rotulos = (nome: string) =>
      within(grupo(nome) as HTMLElement)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label'))
    for (const nome of ['Lápis', 'Linha', 'Apagar']) {
      fireEvent.click(instrumento(nome))
      expect(rotulos(COPY.explorador.thickness)).toEqual(['Fino', 'Médio', 'Grosso'])
    }
    fireEvent.click(instrumento('Balde'))
    expect(document.querySelector('.pin-faisca-opcoes')?.children.length).toBe(0)
    fireEvent.click(instrumento('Formas'))
    expect(rotulos(COPY.explorador.shapes)).toEqual([
      'Quadrado',
      'Bola',
      'Triângulo',
      'Estrela',
      'Coração',
      COPY.explorador.fillToggle,
    ])
    fireEvent.click(instrumento('Escolher'))
    const escolher = grupo(COPY.explorador.change) as HTMLElement
    expect(rotulos(COPY.explorador.change)).toEqual([
      'Copiar',
      'Maior',
      'Menor',
      'Girar',
      'Espelhar',
      'Na frente',
      'Atrás',
      'Tirar',
    ])
    expect(escolher.textContent).toBe('CopiarMaiorMenorGirarEspelharNa frenteAtrásTirar')
  })

  test('as frases do Zappy acompanham o instrumento', async () => {
    await abrir()
    expect(fala()).toBe(COPY.explorador.fala.lapis)
    const frases: Record<string, string> = {
      Linha: 'Arraste para fazer uma linha reta.',
      Formas: 'Escolha uma forma e toque na folha.',
      Balde: 'Toque dentro de uma forma para pintar.',
      Escolher: 'Toque numa parte do desenho para mudar.',
      Apagar: 'Passe o dedo onde quer apagar.',
      Lápis: 'Desenhe com o dedo. Mude a cor quando quiser.',
    }
    for (const [nome, frase] of Object.entries(frases)) {
      fireEvent.click(instrumento(nome))
      expect(fala()).toBe(frase)
    }
    // A coluna tem o Zappy compacto: o Ouvir redondo, só com o ícone.
    expect(document.querySelector('.pin-faisca-zappy--compacto') !== null).toBe(true)
  })
})

describe('Linha e Formas', () => {
  test('a Linha faz uma linha reta na grossura escolhida', async () => {
    await abrir()
    fireEvent.click(instrumento('Linha'))
    fireEvent.click(botao('Grosso'))
    const svg = medirPalco()
    fireEvent.pointerDown(svg, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 50 })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 200, clientY: 120 })
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 200, clientY: 120 })
    const linha = palco().querySelector('line')
    expect(linha !== null).toBe(true)
    expect(Number(linha?.getAttribute('x1'))).toBe(40)
    expect(Number(linha?.getAttribute('x2'))).toBe(200)
    expect(linha?.getAttribute('stroke-width')).toBe('16')
  })

  test('a forma entra onde a criança toca, só o contorno na cor; um desfazer só', async () => {
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Vermelho' }))
    fireEvent.click(instrumento('Formas'))
    fireEvent.click(botao('Bola'))
    expect(botao('Bola').getAttribute('aria-pressed')).toBe('true')
    expect(fala()).toBe(COPY.explorador.formaEscolhida('Bola'))
    // Sem tocar na folha, nada entra.
    expect(palco().querySelector('ellipse') === null).toBe(true)
    tocar(medirPalco(), 100, 80)
    const bola = palco().querySelector('ellipse')
    expect(Number(bola?.getAttribute('cx'))).toBe(100)
    expect(Number(bola?.getAttribute('cy'))).toBe(80)
    expect(bola?.getAttribute('fill')).toBe('none')
    expect(bola?.getAttribute('stroke')?.toLowerCase()).toBe('#ff5a4e')
    expect(instrumento('Escolher').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(botao(COPY.faisca.undo))
    expect(palco().querySelector('ellipse') === null).toBe(true)
    expect(botao(COPY.faisca.undo).disabled).toBe(true)
  })

  test('Cheia: a forma entra cheia na cor, com o contorno escuro', async () => {
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))
    fireEvent.click(instrumento('Formas'))
    const cheia = botao(COPY.explorador.fillToggle)
    // Começa no Contorno (17/12/2026): quem enche é o Balde.
    expect(cheia.getAttribute('aria-pressed')).toBe('false')
    expect(cheia.parentElement?.textContent).toBe(COPY.explorador.contorno)
    fireEvent.click(cheia)
    expect(cheia.getAttribute('aria-pressed')).toBe('true')
    expect(cheia.parentElement?.textContent).toBe(COPY.explorador.cheia)
    fireEvent.click(botao('Quadrado'))
    tocar(medirPalco(), 240, 180)
    const rects = [...palco().querySelectorAll('rect')].filter(
      (r) => r.getAttribute('fill')?.toLowerCase() === '#2fbf71',
    )
    expect(rects.length).toBe(1)
    expect(rects[0]?.getAttribute('stroke')?.toLowerCase()).toBe('#0f1a33')
  })
})

describe('o Escolher', () => {
  test('Girar dá exatamente um quarto de volta por toque, um desfazer por toque', async () => {
    await abrir()
    porForma('Quadrado')
    const giro = () =>
      [...palco().querySelectorAll('rect')]
        .map((r) => r.getAttribute('transform') ?? '')
        .find((t) => t.startsWith('rotate(')) ?? ''
    fireEvent.click(botao('Girar'))
    expect(giro().startsWith('rotate(90 ')).toBe(true)
    expect(fala()).toBe(COPY.explorador.girou)
    fireEvent.click(botao('Girar'))
    expect(giro().startsWith('rotate(180 ')).toBe(true)
    fireEvent.click(botao(COPY.faisca.undo))
    expect(giro().startsWith('rotate(90 ')).toBe(true)
  })

  test('Espelhar vira a forma escolhida para o outro lado', async () => {
    const tri = makePolygonFromPoints(
      [
        { x: 10, y: 10 },
        { x: 60, y: 10 },
        { x: 10, y: 40 },
      ],
      DEFAULT_STYLE,
    )
    await abrir(desenho([tri]))
    fireEvent.click(instrumento('Escolher'))
    medirPalco()
    const poligono = palco().querySelector('polygon') as Element
    tocar(poligono, 20, 20)
    expect(instrumento('Escolher').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(botao('Espelhar'))
    const pontos = palco().querySelector('polygon')?.getAttribute('points')
    expect(pontos).toBe('60,10 10,10 60,40')
    expect(fala()).toBe(COPY.explorador.espelhou)
  })

  test('sem nada escolhido o Zappy pede para tocar numa parte', async () => {
    await abrir()
    fireEvent.click(instrumento('Escolher'))
    fireEvent.click(botao('Maior'))
    expect(fala()).toBe(COPY.explorador.escolhaPrimeiro)
  })

  test('Copiar, Maior e Tirar falam o que fizeram', async () => {
    await abrir()
    porForma('Bola')
    fireEvent.click(botao('Copiar'))
    expect(palco().querySelectorAll('ellipse').length).toBe(2)
    expect(fala()).toBe(COPY.explorador.copiou)
    fireEvent.click(botao('Maior'))
    expect(fala()).toBe(COPY.explorador.maior)
    fireEvent.click(botao('Tirar'))
    expect(palco().querySelectorAll('ellipse').length).toBe(1)
    expect(fala()).toBe(COPY.explorador.tirou)
  })
})

describe('as Partes', () => {
  test('Nova parte oferece os nomes prontos; a forma nova entra na parte escolhida', async () => {
    const persistence = await abrir()
    expect(document.querySelectorAll('.pin-faisca-parte').length).toBe(0)
    fireEvent.click(botao(COPY.explorador.novaParte))
    const nomes = within(screen.getByRole('group', { name: COPY.explorador.nomeDaParte }))
    expect(nomes.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Céu',
      'Chão',
      'Personagem',
      'Coisa',
      'Detalhe',
    ])
    // Sem campo de texto: o nome é escolhido, nunca digitado.
    expect(document.querySelector('.pin-faisca-partes input') === null).toBe(true)
    fireEvent.click(nomes.getByRole('button', { name: 'Céu' }))
    expect(fala()).toBe(COPY.explorador.parteNova('Céu'))
    expect(botao(COPY.explorador.desenharNaParte('Céu')).getAttribute('aria-pressed')).toBe('true')
    porForma('Bola')
    await waitFor(
      async () => {
        const asset = await salvo(persistence)
        const grupos = asset?.kind === 'vector-background' ? asset.shapes.map((s) => s.groupId) : []
        expect(grupos).toEqual(['parte-ceu'])
      },
      { timeout: 4000 },
    )
  })

  test('até quatro partes: na quarta o "Nova parte" desliga', async () => {
    await abrir()
    for (const nome of ['Céu', 'Chão', 'Personagem', 'Coisa']) {
      fireEvent.click(botao(COPY.explorador.novaParte))
      fireEvent.click(
        within(screen.getByRole('group', { name: COPY.explorador.nomeDaParte })).getByRole(
          'button',
          { name: nome },
        ),
      )
    }
    expect(document.querySelectorAll('.pin-faisca-parte').length).toBe(4)
    expect(botao(COPY.explorador.novaParte).disabled).toBe(true)
    expect(screen.queryByRole('group', { name: COPY.explorador.nomeDaParte }) === null).toBe(true)
    // A última criada é a escolhida.
    expect(botao(COPY.explorador.desenharNaParte('Coisa')).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })

  test('o olho esconde e mostra a parte inteira, e o Zappy diz que ela continua guardada', async () => {
    const ceu = {
      ...makeRect({ x: 0, y: 0 }, { x: 480, y: 200 }, DEFAULT_STYLE),
      groupId: 'parte-ceu',
    }
    const sol = {
      ...makeRect({ x: 400, y: 20 }, { x: 440, y: 60 }, DEFAULT_STYLE),
      groupId: 'parte-ceu',
    }
    const persistence = await abrir(desenho([ceu, sol]))
    const antes = palco().querySelectorAll('rect').length
    fireEvent.click(botao(COPY.explorador.esconderParte('Céu')))
    expect(palco().querySelectorAll('rect').length).toBe(antes - 2)
    expect(fala()).toBe(COPY.explorador.parteSumiu('Céu'))
    const mostrar = botao(COPY.explorador.mostrarParte('Céu'))
    expect(mostrar.getAttribute('aria-pressed')).toBe('false')
    await waitFor(
      async () => {
        const asset = await salvo(persistence)
        const ocultas =
          asset?.kind === 'vector-background' ? asset.shapes.filter((s) => s.hidden).length : -1
        expect(ocultas).toBe(2)
      },
      { timeout: 4000 },
    )
    fireEvent.click(mostrar)
    expect(palco().querySelectorAll('rect').length).toBe(antes)
    expect(fala()).toBe(COPY.explorador.parteVoltou('Céu'))
  })

  test('tocar numa forma da parte escolhe a parte inteira', async () => {
    const a = {
      ...makeRect({ x: 10, y: 10 }, { x: 50, y: 50 }, DEFAULT_STYLE),
      groupId: 'parte-personagem',
    }
    const b = {
      ...makeRect({ x: 100, y: 10 }, { x: 140, y: 50 }, DEFAULT_STYLE),
      groupId: 'parte-personagem',
    }
    await abrir(desenho([a, b]))
    fireEvent.click(instrumento('Escolher'))
    medirPalco()
    // Só as duas formas (a moldura da seleção também é um rect).
    const larguras = () =>
      [...palco().querySelectorAll('rect')]
        .filter((r) => r.getAttribute('fill') === DEFAULT_STYLE.fill)
        .map((r) => Number(r.getAttribute('width')))
    expect(larguras()).toEqual([40, 40])
    tocar(palco().querySelector('rect[x="10"]') as Element, 20, 20)
    fireEvent.click(botao('Maior'))
    expect(larguras()).toEqual([48, 48])
  })
})

describe('os Quadros', () => {
  test('o cenário não tem a faixa dos Quadros', async () => {
    await abrir()
    expect(screen.queryByRole('region', { name: COPY.explorador.quadros }) === null).toBe(true)
  })

  test('até quatro quadros; o novo copia o de agora e fica escolhido', async () => {
    const quadrado = makeRect({ x: 10, y: 10 }, { x: 30, y: 30 }, DEFAULT_STYLE)
    const persistence = await abrir(personagem([quadrado]))
    const faixa = within(screen.getByRole('region', { name: COPY.explorador.quadros }))
    expect(faixa.getByRole('button', { name: 'Quadro 1' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    for (let n = 2; n <= 4; n += 1) {
      fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.novoQuadro }))
      expect(faixa.getByRole('button', { name: `Quadro ${n}` }).getAttribute('aria-pressed')).toBe(
        'true',
      )
    }
    expect(fala()).toBe(COPY.explorador.falaNovoQuadro)
    expect(faixa.queryByRole('button', { name: COPY.explorador.novoQuadro }) === null).toBe(true)
    fireEvent.click(faixa.getByRole('button', { name: 'Quadro 2' }))
    expect(fala()).toBe(COPY.explorador.falaQuadro(2))
    await waitFor(
      async () => {
        const asset = await salvo(persistence)
        const tamanhos =
          asset?.kind === 'vector-sprite' ? asset.animations[0]?.frames.map((f) => f.length) : []
        expect(tamanhos).toEqual([1, 1, 1, 1])
      },
      { timeout: 4000 },
    )
  })

  test('Papel de seda: o quadro anterior a 28%, só de vista; desliga e liga', async () => {
    const quadrado = makeRect({ x: 10, y: 10 }, { x: 30, y: 30 }, DEFAULT_STYLE)
    const persistence = await abrir(personagem([quadrado]))
    const faixa = within(screen.getByRole('region', { name: COPY.explorador.quadros }))
    const seda = faixa.getByRole('button', { name: COPY.explorador.papelDeSeda })
    // O Papel de seda é ligado por um efeito depois da montagem: espera por ele.
    await waitFor(() => expect(seda.getAttribute('aria-pressed') === 'true').toBe(true))
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.novoQuadro }))
    const camada = () => palco().querySelector('[data-pin-onion]')
    expect(camada()?.getAttribute('opacity')).toBe('0.28')
    fireEvent.click(seda)
    expect(seda.getAttribute('aria-pressed')).toBe('false')
    expect(camada() === null).toBe(true)
    fireEvent.click(seda)
    expect(camada() !== null).toBe(true)
    // A vista não entra no documento: o quadro 2 tem só a cópia.
    await waitFor(
      async () => {
        const asset = await salvo(persistence)
        const quadro2 = asset?.kind === 'vector-sprite' ? asset.animations[0]?.frames[1] : null
        expect(quadro2?.length).toBe(1)
      },
      { timeout: 4000 },
    )
  })

  test('Ver mexer toca os quadros na folha; Parar volta para editar', async () => {
    await abrir(personagem([makeRect({ x: 10, y: 10 }, { x: 30, y: 30 }, DEFAULT_STYLE)]))
    const faixa = within(screen.getByRole('region', { name: COPY.explorador.quadros }))
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.verMexer }))
    expect(fala()).toBe(COPY.explorador.falaUmQuadro)
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) === null).toBe(true)
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.novoQuadro }))
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.verMexer }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) !== null).toBe(true)
    expect(fala()).toBe(COPY.explorador.falaMexendo)
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.parar }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) === null).toBe(true)
    expect(fala()).toBe(COPY.explorador.falaParou)
  })

  test('com "menos movimento" o Ver mexer não toca: mostra o quadro seguinte', async () => {
    await abrir(personagem([makeRect({ x: 10, y: 10 }, { x: 30, y: 30 }, DEFAULT_STYLE)]), {
      presentation: creatorPedagogicalPresentation('pinta', 'explorador', { reducedMotion: true }),
    })
    const faixa = within(screen.getByRole('region', { name: COPY.explorador.quadros }))
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.novoQuadro }))
    fireEvent.click(faixa.getByRole('button', { name: COPY.explorador.verMexer }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) === null).toBe(true)
    expect(faixa.getByRole('button', { name: 'Quadro 1' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(faixa.getByRole('button', { name: COPY.explorador.verMexer }).textContent).toBe(
      COPY.explorador.verMexer,
    )
  })
})

describe('o que fica como estava', () => {
  test('a Faísca não ganha Refazer, Partes, Quadros nem a régua do Explorador', async () => {
    const asset = personagem()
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
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--explorador') === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.explorador.redo }) === null).toBe(true)
    expect(screen.queryByRole('region', { name: COPY.explorador.quadros }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.explorador.novaParte }) === null).toBe(true)
    expect(
      trilho()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Lápis', 'Balde', 'Formas', 'Peças', 'Mexer', 'Apagar'])
  })

  test('com FAIXA_NA_AULA desligado, o bloco de aula do Explorador segue no editor comum', async () => {
    FAIXA_NA_AULA.liga = false
    render(
      <PintaLesson
        initialAsset={createVectorSpriteAsset({ name: 'aula', frameSize: 32 })}
        presentation={EXPLORADOR}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) === null).toBe(true)
  })

  test('com FAIXA_NA_AULA ligado, a aula abre a tela da faixa só com o que foi liberado', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    render(
      <PintaLesson
        initialAsset={createVectorSpriteAsset({ name: 'aula', frameSize: 32 })}
        presentation={EXPLORADOR}
        allowTools={['brush', 'fill', 'eraser', 'select']}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--explorador') !== null).toBe(true)
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) === null).toBe(true)
    // Linha e Formas não foram liberadas: somem do trilho (nada de cadeado).
    expect(
      trilho()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Lápis', 'Balde', 'Escolher', 'Apagar'])
    // O bloco mora na aula: sem Voltar.
    expect(screen.queryByRole('button', { name: COPY.faisca.back }) === null).toBe(true)
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
    const festa = within(screen.getByRole('dialog'))
    expect(festa.queryByText(COPY.faisca.festaFala) !== null).toBe(true)
    expect(festa.queryByRole('button', { name: COPY.faisca.meusDesenhos }) === null).toBe(true)
  })

  test('na aula, o envio que não foi não faz festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => false)
    render(
      <PintaLesson
        initialAsset={createVectorSpriteAsset({ name: 'aula', frameSize: 32 })}
        presentation={EXPLORADOR}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    // Sem curadoria, o trilho inteiro.
    expect(trilho().getAllByRole('button')).toHaveLength(6)
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(botao(COPY.faisca.done).disabled).toBe(false))
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('a galeria do Explorador não traz nem baixa arquivo', async () => {
    const asset = desenho()
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: EXPLORADOR }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Continuar Meu gato' }) !== null).toBe(true),
    )
    for (const nome of [
      COPY.gallery.importImage,
      COPY.gallery.restore,
      COPY.scene.trazerMapa,
      COPY.gallery.downloadAll,
      COPY.gallery.select,
    ])
      expect(screen.queryByRole('button', { name: nome }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /^(?!Ouvir).*Um lugar/ }))
    expect(await screen.findByText('Como você quer desenhar?')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^(?!Ouvir).*Com formas/ })).toBeTruthy()
  })
})

describe('partes.ts', () => {
  test('a parte é o grupo `parte-<nome>`; o olho é o hidden, e mostrar tira a chave', () => {
    const a = { ...makeRect({ x: 0, y: 0 }, { x: 4, y: 4 }, DEFAULT_STYLE), groupId: 'parte-chao' }
    const b = { ...makeRect({ x: 0, y: 0 }, { x: 4, y: 4 }, DEFAULT_STYLE), groupId: 'outro' }
    expect(parteDoGrupo('parte-chao')).toBe('chao')
    expect(parteDoGrupo('parte-xyz')).toBe(null)
    expect(parteDoGrupo(undefined)).toBe(null)
    expect(partesDoDesenho([b, a])).toEqual(['chao'])
    expect(juntarPartes(['ceu'], ['chao', 'ceu'])).toEqual(['ceu', 'chao'])
    const escondido = alternarParte([a, b], 'chao')
    expect(escondido[0]?.hidden).toBe(true)
    expect(escondido[1]).toBe(b)
    const mostrado = alternarParte(escondido, 'chao')
    expect('hidden' in (mostrado[0] as object)).toBe(false)
    const semParte = [b]
    expect(alternarParte(semParte, 'ceu')).toBe(semParte)
  })
})
