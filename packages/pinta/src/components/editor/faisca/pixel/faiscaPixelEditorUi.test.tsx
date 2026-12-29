/**
 * O pixel de cada faixa (`FAIXA_NO_PIXEL`, 17/12/2026, plano §3): o portão no `EditorScreen`
 * (ligado e desligado, por faixa, com os formatos do Construtor/Inventor/Arquiteto), mapa e peças no
 * editor comum, as ferramentas de cada faixa pelo dicionário comum, uma ação = um desfazer, o
 * trabalho no documento (plano, conferências, Arquiteto) e o modo aula (curadoria e o "Pronto!"
 * chamando o `onFinish` do `PintaLesson`). O Visionário (18/12/2026): portão nas duas posições do
 * `VISIONARIO_FORMATO`, Proposta, Testar (Contextos, Pessoas com consentimento e pergunta que induz,
 * Custo), Entrega, Protótipo | Arte final, o rodapé e a aula com Pessoas a pedido. As versões
 * no desenho (18/12/2026): o protótipo guardado ao passar para a arte, o painel Versões, os estudos
 * do "Começar por aqui" e o "Trazer de volta" (fora da aula; ausentes na aula).
 *
 * ⚠️ Dentro de `waitFor`, nunca um elemento num `expect` que pode falhar (o Bun formata o documento
 * inteiro): compare com `null` e afirme o booleano.
 */
import { afterEach, beforeEach, describe, expect, mock, setDefaultTimeout, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  FAIXA_NA_AULA,
  FAIXA_NO_PIXEL,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PINTA_PIXEL_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import { PAINEIS_DA_FERRAMENTA } from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../../core/copy'
import { savePixelVersion } from '../../../../core/pixelVersions'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createTilesetAsset,
  PINTA_LIMITS,
  type PintaAsset,
  type PixelSpriteAsset,
} from '../../../../core/project'
import type { PintaHostAdapter } from '../../../../core/types'
import { assetToJson } from '../../../../export/assetJson'
import { PintaLesson } from '../../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../../state/memoryPersistence'
import { clearIdbMock } from '../../../../testing/idbMock'
import { PintaApp } from '../../../PintaApp'
import { ARQUITETO_COPY as C } from '../arquitetoCopy'
import { MOSTRAR_POR } from '../visionario'
import { VISIONARIO_COPY as V } from '../visionarioCopy'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

setDefaultTimeout(20_000)

const FAIXAS = ['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto'] as const
type Faixa = (typeof FAIXAS)[number]
const apresentacao = (band: Faixa) => creatorPedagogicalPresentation('pinta', band)

const antes = {
  pixel: FAIXA_NO_PIXEL.liga,
  aula: FAIXA_NA_AULA.liga,
  construtor: CONSTRUTOR_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
}

beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
  FAIXA_NO_PIXEL.liga = true
  FAIXA_NA_AULA.liga = false
  CONSTRUTOR_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
})
afterEach(() => {
  cleanup()
  FAIXA_NO_PIXEL.liga = antes.pixel
  FAIXA_NA_AULA.liga = antes.aula
  CONSTRUTOR_FORMATO.grava = antes.construtor
  INVENTOR_FORMATO.grava = antes.inventor
  ARQUITETO_FORMATO.grava = antes.arquiteto
})

/** O desenho de cada edição (o `onChange` do host, depois do autosave). */
let ultimo: PintaAsset | null = null

function sprite(): PixelSpriteAsset {
  return createPixelSpriteAsset({ name: 'heroi', frameSize: 16 })
}

function abrir(asset: PintaAsset, band: Faixa, adapter: Partial<PintaHostAdapter> = {}): void {
  ultimo = null
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: apresentacao(band),
        initialAssetId: asset.id,
        onChange: (next) => {
          ultimo = next
        },
        ...adapter,
      }}
    />,
  )
}

const casca = () => document.querySelector('[data-pin-pixel]')
const esperarCasca = async () => {
  await waitFor(() => expect(casca() !== null).toBe(true))
  // O teclado e a sessão da ferramenta são ligados depois de montar a casca.
  await act(async () => {})
}
const esperarComum = () =>
  waitFor(() =>
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
  )
const trilho = () => within(screen.getByRole('navigation', { name: P.ferramentas }))
const nomesDoTrilho = () =>
  trilho()
    .getAllByRole('button')
    .filter((b) => b.hasAttribute('aria-keyshortcuts'))
    .map((b) => b.getAttribute('aria-keyshortcuts'))
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement
const nomeDe = (id: keyof typeof PINTA_PIXEL_TOOL_NAMES) => PINTA_PIXEL_TOOL_NAMES[id].nome

describe('o portão', () => {
  test.each(FAIXAS)('com FAIXA_NO_PIXEL ligado, o pixel da faixa %s abre a casca', async (band) => {
    abrir(sprite(), band)
    await esperarCasca()
    expect(casca()?.getAttribute('data-pin-faixa')).toBe(band)
    expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) === null).toBe(true)
    // O palco é o PixelCanvas de sempre.
    expect(screen.queryByRole('img', { name: COPY.a11y.drawArea }) !== null).toBe(true)
  })

  test('o cenário de pixel também abre a casca', async () => {
    abrir(createPixelBackgroundAsset({ name: 'ceu', width: 32, height: 24 }), 'construtor')
    await esperarCasca()
    // Cenário não tem quadros.
    expect(screen.queryByRole('region', { name: P.quadros }) === null).toBe(true)
  })

  test('com FAIXA_NO_PIXEL desligado (passo A), tudo segue no editor comum', async () => {
    FAIXA_NO_PIXEL.liga = false
    abrir(sprite(), 'faisca')
    await esperarComum()
    expect(casca() === null).toBe(true)
  })

  test('sem o formato da faixa, Construtor, Inventor e Arquiteto seguem no comum', async () => {
    CONSTRUTOR_FORMATO.grava = false
    INVENTOR_FORMATO.grava = false
    ARQUITETO_FORMATO.grava = false
    for (const band of ['construtor', 'inventor', 'arquiteto'] as const) {
      abrir(sprite(), band)
      await esperarComum()
      expect(casca() === null).toBe(true)
      cleanup()
    }
    // Faísca e Explorador não dependem de formato.
    abrir(sprite(), 'explorador')
    await esperarCasca()
  })

  test('as peças (tileset) seguem no editor comum', async () => {
    abrir(createTilesetAsset({ name: 'pecas', tileSize: 16 }), 'inventor')
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(casca() === null).toBe(true)
  })
})

describe('as ferramentas de cada faixa', () => {
  test('Faísca: Lápis, Apagar e Balde, 9 cores, grade e Pronto', async () => {
    abrir(sprite(), 'faisca')
    await esperarCasca()
    expect(nomesDoTrilho()).toEqual(['P', 'E', 'G'])
    expect(trilho().getByRole('button', { name: /Lápis/ }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    const cores = within(screen.getByRole('group', { name: P.cores })).getAllByRole('button')
    expect(cores).toHaveLength(9)
    expect(screen.queryByRole('button', { name: P.grade }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.espelho }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.faisca.done }) !== null).toBe(true)
    // Sem Refazer, sem quadros, sem camadas na Faísca.
    expect(screen.queryByRole('button', { name: COPY.explorador.redo }) === null).toBe(true)
    expect(screen.queryByRole('region', { name: P.quadros }) === null).toBe(true)
    expect(screen.queryByRole('region', { name: P.camadas }) === null).toBe(true)
  })

  test('Explorador: + Linha, Retângulo, Círculo, Pegar cor, Espelho e quadros curtos', async () => {
    abrir(sprite(), 'explorador')
    await esperarCasca()
    expect(nomesDoTrilho()).toEqual(['P', 'E', 'G', 'L', 'U', 'O', 'I'])
    expect(screen.queryByRole('button', { name: P.espelho }) !== null).toBe(true)
    const quadros = within(screen.getByRole('region', { name: P.quadros }))
    expect(quadros.queryByRole('button', { name: P.verMexer }) !== null).toBe(true)
    expect(quadros.queryByText(P.quadrosDe(1, 4)) !== null).toBe(true)
    expect(quadros.queryByRole('button', { name: P.papelDeSeda }) === null).toBe(true)
    // Ver mexer com um quadro só pede outro; com dois, toca.
    fireEvent.click(quadros.getByRole('button', { name: P.novoQuadro }))
    fireEvent.click(quadros.getByRole('button', { name: P.verMexer }))
    await waitFor(() => expect(document.querySelector('[data-pin-tocando]') !== null).toBe(true))
  })

  test('Construtor: + Escolher, camadas com nome e o Plano', async () => {
    abrir(sprite(), 'construtor')
    await esperarCasca()
    expect(nomesDoTrilho()).toEqual(['P', 'E', 'G', 'L', 'U', 'O', 'I', 'M'])
    expect(screen.queryByRole('region', { name: P.camadas }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.plano }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.conferir }) === null).toBe(true)
  })

  test('Inventor: + Trocar cor, giros no Escolher, papel de seda e Conferir no jogo', async () => {
    abrir(sprite(), 'inventor')
    await esperarCasca()
    expect(nomesDoTrilho()).toEqual(['P', 'E', 'G', 'L', 'U', 'O', 'I', 'M', 'R'])
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('select')) }))
    const giros = within(screen.getByRole('group', { name: P.giros }))
    expect(giros.getAllByRole('button').map((b) => b.textContent)).toEqual([
      P.espelharLado,
      P.espelharCima,
      P.girar,
    ])
    const quadros = within(screen.getByRole('region', { name: P.quadros }))
    expect(quadros.getByRole('button', { name: P.papelDeSeda }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(quadros.queryByText(P.quadrosDe(1, 12)) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.contextos }) === null).toBe(true)
  })

  test('Arquiteto: + Contextos, Decisões, cores com nome e Estados', async () => {
    abrir(sprite(), 'arquiteto')
    await esperarCasca()
    for (const nome of [P.plano, P.conferir, P.contextos, P.decisoes, P.apoios])
      expect(screen.queryByRole('button', { name: nome }) !== null).toBe(true)
    expect(screen.queryByRole('region', { name: P.coresComNome }) !== null).toBe(true)
    expect(screen.queryByRole('region', { name: P.estados }) !== null).toBe(true)
  })

  test('as letras do dicionário trocam a ferramenta', async () => {
    abrir(sprite(), 'explorador')
    await esperarCasca()
    fireEvent.keyDown(window, { key: 'l' })
    await waitFor(() =>
      expect(
        trilho()
          .getByRole('button', { name: new RegExp(nomeDe('line')) })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    )
    // A letra de uma ferramenta de outra faixa não faz nada (o Escolher é do Construtor).
    fireEvent.keyDown(window, { key: 'm' })
    expect(
      trilho()
        .getByRole('button', { name: new RegExp(nomeDe('line')) })
        .getAttribute('aria-pressed'),
    ).toBe('true')
  })
})

describe('uma ação, um desfazer', () => {
  test('Nova camada, renomear e esconder: cada uma é um Desfazer', async () => {
    abrir(sprite(), 'construtor')
    await esperarCasca()
    const camadas = () => within(screen.getByRole('region', { name: P.camadas }))
    expect(camadas().getAllByRole('textbox')).toHaveLength(1)
    fireEvent.click(camadas().getByRole('button', { name: P.novaCamada }))
    expect(camadas().getAllByRole('textbox')).toHaveLength(2)
    const campo = camadas().getAllByRole('textbox')[0] as HTMLInputElement
    fireEvent.change(campo, { target: { value: 'Capa' } })
    fireEvent.blur(campo)
    expect((camadas().getAllByRole('textbox')[0] as HTMLInputElement).value).toBe('Capa')
    fireEvent.click(botao(COPY.faisca.undo))
    expect((camadas().getAllByRole('textbox')[0] as HTMLInputElement).value).not.toBe('Capa')
    expect(camadas().getAllByRole('textbox')).toHaveLength(2)
    fireEvent.click(botao(COPY.faisca.undo))
    expect(camadas().getAllByRole('textbox')).toHaveLength(1)
  })

  test('o teto das camadas é o do formato', async () => {
    abrir(sprite(), 'construtor')
    await esperarCasca()
    const camadas = () => within(screen.getByRole('region', { name: P.camadas }))
    for (let i = 1; i < PINTA_LIMITS.maxPixelLayers; i += 1)
      fireEvent.click(camadas().getByRole('button', { name: P.novaCamada }))
    expect(camadas().getAllByRole('textbox')).toHaveLength(PINTA_LIMITS.maxPixelLayers)
    expect(camadas().queryByRole('button', { name: P.novaCamada }) === null).toBe(true)
  })

  test('Novo quadro e Espelhar são um Desfazer cada', async () => {
    abrir(sprite(), 'inventor')
    await esperarCasca()
    const quadros = () => within(screen.getByRole('region', { name: P.quadros }))
    fireEvent.click(quadros().getByRole('button', { name: P.novoQuadro }))
    expect(quadros().getAllByRole('button', { name: /^Quadro / })).toHaveLength(2)
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('select')) }))
    fireEvent.click(botao(P.espelharLado))
    fireEvent.click(botao(COPY.faisca.undo))
    expect(quadros().getAllByRole('button', { name: /^Quadro / })).toHaveLength(2)
    fireEvent.click(botao(COPY.faisca.undo))
    expect(quadros().getAllByRole('button', { name: /^Quadro / })).toHaveLength(1)
  })
})

describe('o trabalho no documento', () => {
  test('Plano: a parte entra no documento (plan) num commit', async () => {
    abrir(sprite(), 'construtor')
    await esperarCasca()
    fireEvent.click(botao(P.plano))
    const painel = within(screen.getByRole('complementary', { name: P.plano }))
    fireEvent.change(painel.getByRole('textbox'), { target: { value: 'Cabeça' } })
    fireEvent.click(painel.getByRole('button', { name: P.planoPor }))
    const parte = painel.getByRole('button', {
      name: P.planoParte('Cabeça', COPY.inventor.estadoDaParte.fazer),
    })
    fireEvent.click(parte)
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.plan?.[0]?.state).toBe('fazendo'),
    )
    expect((ultimo as PixelSpriteAsset | null)?.plan?.[0]?.name).toBe('Cabeça')
  })

  test('Conferir no jogo: marcar guarda a impressão; mexer depois vira "Mudou depois"', async () => {
    abrir(sprite(), 'inventor')
    await esperarCasca()
    fireEvent.click(botao(P.conferir))
    const tamanho = () => within(screen.getByRole('region', { name: COPY.inventor.cartao.tamanho }))
    await waitFor(() =>
      expect(tamanho().queryByRole('button', { name: COPY.inventor.conferi }) !== null).toBe(true),
    )
    fireEvent.click(tamanho().getByRole('button', { name: COPY.inventor.conferi }))
    await waitFor(() =>
      expect(tamanho().queryByText(COPY.inventor.estado.conferido) !== null).toBe(true),
    )
    await waitFor(() =>
      expect(typeof (ultimo as PixelSpriteAsset | null)?.checks?.tamanho).toBe('string'),
    )
    // Mexer no desenho (espelhar o quadro não muda um quadro vazio; um quadro novo muda).
    fireEvent.click(
      within(screen.getByRole('region', { name: P.quadros })).getByRole('button', {
        name: P.novoQuadro,
      }),
    )
    await waitFor(() =>
      expect(tamanho().queryByText(COPY.inventor.estado.mudou) !== null).toBe(true),
    )
  })

  test('Arquiteto: nome da cor, decisão e contextos com tritanopia nos Apoios', async () => {
    abrir(sprite(), 'arquiteto')
    await esperarCasca()
    const cores = within(screen.getByRole('region', { name: P.coresComNome }))
    fireEvent.change(cores.getByRole('textbox'), { target: { value: 'Capa' } })
    fireEvent.click(cores.getByRole('button', { name: P.guardarNome }))
    // A cor escolhida ganha o nome da criança na grade.
    await waitFor(() =>
      expect(
        within(screen.getByRole('group', { name: P.cores })).queryByRole('button', {
          name: 'Capa',
        }) !== null,
      ).toBe(true),
    )
    fireEvent.click(botao(P.decisoes))
    const decisoes = within(screen.getByRole('complementary', { name: P.decisoes }))
    fireEvent.change(decisoes.getByRole('textbox', { name: P.decidi }), {
      target: { value: 'Capa azul' },
    })
    fireEvent.click(decisoes.getByRole('button', { name: P.guardarDecisao }))
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.arquiteto?.decisoes?.[0]?.decidi).toBe(
        'Capa azul',
      ),
    )
    expect((ultimo as PixelSpriteAsset | null)?.arquiteto?.cores?.[0]?.nome).toBe('Capa')
    // Contextos: deuteranopia e protanopia no palco; a tritanopia só pelos Apoios.
    fireEvent.click(botao(P.contextos))
    const contextos = () => within(screen.getByRole('complementary', { name: P.contextos }))
    expect(contextos().queryByRole('button', { name: P.contexto.deuteranopia }) !== null).toBe(true)
    expect(contextos().queryByRole('button', { name: P.contexto.protanopia }) !== null).toBe(true)
    expect(contextos().queryByRole('button', { name: P.contexto.tritanopia }) === null).toBe(true)
    fireEvent.click(contextos().getByRole('button', { name: P.contexto.deuteranopia }))
    expect(contextos().queryByText(P.contextoComo.deuteranopia) !== null).toBe(true)
    fireEvent.click(botao(P.apoios))
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(P.apoioTritanopia.nome) }))
    fireEvent.click(botao(P.contextos))
    expect(contextos().queryByRole('button', { name: P.contexto.tritanopia }) !== null).toBe(true)
  })

  test('Estados: um estado novo é uma animação com nome', async () => {
    abrir(sprite(), 'arquiteto')
    await esperarCasca()
    const estados = () => within(screen.getByRole('region', { name: P.estados }))
    fireEvent.click(estados().getByRole('button', { name: P.novoEstado }))
    expect(estados().getAllByRole('textbox')).toHaveLength(2)
    const campo = estados().getAllByRole('textbox')[1] as HTMLInputElement
    fireEvent.change(campo, { target: { value: 'pular' } })
    fireEvent.blur(campo)
    await waitFor(() =>
      expect(
        (ultimo as PixelSpriteAsset | null)?.animations.map((animation) => animation.name),
      ).toContain('pular'),
    )
  })
})

describe('na aula', () => {
  test('com FAIXA_NA_AULA desligado, o bloco de pixel segue no editor comum', async () => {
    render(<PintaLesson initialAsset={sprite()} presentation={apresentacao('faisca')} />)
    await esperarComum()
    expect(casca() === null).toBe(true)
  })

  test('com FAIXA_NA_AULA ligado: só o liberado, sem Voltar, e o Pronto envia com festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    render(
      <PintaLesson
        initialAsset={sprite()}
        presentation={apresentacao('explorador')}
        allowTools={['pencil', 'fill', 'line']}
        onFinish={onFinish}
      />,
    )
    await esperarCasca()
    // Apagar, Retângulo, Círculo, Pegar cor, Espelho e Grade não foram liberados: somem.
    expect(nomesDoTrilho()).toEqual(['P', 'G', 'L'])
    expect(screen.queryByRole('button', { name: P.grade }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: P.espelho }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.faisca.back }) === null).toBe(true)
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
    const festa = within(screen.getByRole('dialog'))
    expect(festa.queryByText(COPY.faisca.festaEnviado) !== null).toBe(true)
    expect(festa.queryByRole('button', { name: COPY.faisca.meusDesenhos }) === null).toBe(true)
  })

  test('na aula, o envio que não foi não faz festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => false)
    render(
      <PintaLesson
        initialAsset={sprite()}
        presentation={apresentacao('faisca')}
        onFinish={onFinish}
      />,
    )
    await esperarCasca()
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(botao(COPY.faisca.done).disabled).toBe(false))
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('fora da aula, a festa tem "Meus desenhos"', async () => {
    abrir(sprite(), 'faisca')
    await esperarCasca()
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
    const festa = within(screen.getByRole('dialog'))
    expect(festa.queryByRole('button', { name: COPY.faisca.meusDesenhos }) !== null).toBe(true)
  })
})

/** Um personagem com um pedaço de 2 x 1 pintado em (4, 5) e (5, 5), cores 1 e 2. */
function comPedaco(extra: Partial<PixelSpriteAsset> = {}): PixelSpriteAsset {
  const asset = sprite()
  const cel = asset.animations[0]?.frames[0]?.[0]
  if (!cel) throw new Error('quadro esperado')
  cel.data[5 * cel.width + 4] = 1
  cel.data[5 * cel.width + 5] = 2
  return { ...asset, ...extra }
}

const celDe = (asset: PintaAsset | null) =>
  (asset as PixelSpriteAsset | null)?.animations[0]?.frames[0]?.[0] ?? null
const pixel = (asset: PintaAsset | null, x: number, y: number) => {
  const cel = celDe(asset)
  return cel ? cel.data[y * cel.width + x] : undefined
}
const fala = (texto: string) => screen.queryAllByText(texto).length > 0

describe('girar e espelhar só o pedaço escolhido (18/12/2026)', () => {
  test('com pedaço, Girar gira só ele (preso no quadro) e assenta num Desfazer', async () => {
    abrir(comPedaco(), 'inventor')
    await esperarCasca()
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('select')) }))
    // Sem pedaço, os giros valem para o quadro.
    expect(screen.queryByRole('group', { name: P.giros }) !== null).toBe(true)
    // Ctrl+A escolhe o que está pintado (o pedaço de 2 x 1).
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true })
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: P.girosPedaco }) !== null).toBe(true),
    )
    const giros = within(screen.getByRole('group', { name: P.girosPedaco }))
    fireEvent.click(giros.getByRole('button', { name: P.girar }))
    await waitFor(() => expect(fala(P.falaGirouPedaco)).toBe(true))
    // Sair do Escolher assenta o pedaço: um commit.
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('pencil')) }))
    // 2 x 1 vira 1 x 2 em volta do centro: (4, 4) e (4, 5). O quadro inteiro girado poria o
    // pedaço em (10, 4) e (10, 5).
    await waitFor(() => expect(pixel(ultimo, 4, 4)).toBe(1))
    expect(pixel(ultimo, 4, 5)).toBe(2)
    expect(pixel(ultimo, 5, 5)).toBe(0)
    expect(pixel(ultimo, 10, 4)).toBe(0)
    fireEvent.click(botao(COPY.faisca.undo))
    await waitFor(() => expect(pixel(ultimo, 5, 5)).toBe(2))
    expect(pixel(ultimo, 4, 4)).toBe(0)
  })

  test('com pedaço, Espelhar de lado espelha só ele', async () => {
    abrir(comPedaco(), 'arquiteto')
    await esperarCasca()
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('select')) }))
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true })
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: P.girosPedaco }) !== null).toBe(true),
    )
    fireEvent.click(
      within(screen.getByRole('group', { name: P.girosPedaco })).getByRole('button', {
        name: P.espelharLado,
      }),
    )
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(nomeDe('pencil')) }))
    await waitFor(() => expect(pixel(ultimo, 4, 5)).toBe(2))
    expect(pixel(ultimo, 5, 5)).toBe(1)
  })
})

describe('o Arquiteto no pixel (18/12/2026)', () => {
  test('contextos com ícone 32 e de longe; critérios com Hipótese, Conferido e Mudou depois', async () => {
    abrir(comPedaco(), 'arquiteto')
    await esperarCasca()
    fireEvent.click(botao(P.contextos))
    const painel = () => within(screen.getByRole('complementary', { name: P.contextos }))
    for (const nome of [P.contexto.icone, P.contexto.longe])
      expect(painel().queryByRole('button', { name: nome }) !== null).toBe(true)
    fireEvent.click(painel().getByRole('button', { name: P.contexto.icone }))
    expect(painel().queryByRole('img', { name: P.contextoAria(P.contexto.icone) }) !== null).toBe(
      true,
    )
    // Um critério sem contexto: nasce hipótese e a pessoa confere olhando.
    fireEvent.change(painel().getByRole('textbox', { name: C.nomeDoCriterio }), {
      target: { value: 'Dá para ver a capa' },
    })
    fireEvent.click(painel().getByRole('button', { name: C.guardarCriterio }))
    await waitFor(() => expect(painel().queryByText(C.criterioEstado.hipotese) !== null).toBe(true))
    // Um critério da noite com o ícone ligado pede ligar a noite.
    fireEvent.change(painel().getByRole('textbox', { name: C.nomeDoCriterio }), {
      target: { value: 'Aparece de noite' },
    })
    fireEvent.change(painel().getByRole('combobox', { name: C.contextoDoCriterio }), {
      target: { value: 'noite' },
    })
    fireEvent.click(painel().getByRole('button', { name: C.guardarCriterio }))
    await waitFor(() =>
      expect(
        painel().queryByRole('button', { name: `${C.marcarConferido}: Aparece de noite` }) !== null,
      ).toBe(true),
    )
    fireEvent.click(
      painel().getByRole('button', { name: `${C.marcarConferido}: Aparece de noite` }),
    )
    await waitFor(() => expect(fala(C.ligueOContexto(P.contexto.noite))).toBe(true))
    // O sem contexto passa e guarda a impressão.
    fireEvent.click(
      painel().getByRole('button', { name: `${C.marcarConferido}: Dá para ver a capa` }),
    )
    await waitFor(() =>
      expect(painel().queryByText(C.criterioEstado.conferido) !== null).toBe(true),
    )
    await waitFor(() =>
      expect(typeof (ultimo as PixelSpriteAsset | null)?.arquiteto?.criterios?.[0]?.impressao).toBe(
        'string',
      ),
    )
    // Mexer depois: "Mudou depois".
    fireEvent.click(
      within(screen.getByRole('region', { name: P.quadros })).getByRole('button', {
        name: P.novoQuadro,
      }),
    )
    await waitFor(() => expect(painel().queryByText(C.criterioEstado.mudou) !== null).toBe(true))
  })

  test('Comparar: a alternativa guarda a A, os votos e "Ficar com a A" num Desfazer', async () => {
    abrir(
      comPedaco({
        arquiteto: {
          criterios: [
            {
              id: 'k1',
              nome: 'Capa visível',
              contexto: null,
              estado: 'hipotese',
              evidencia: '',
              impressao: null,
            },
          ],
        },
      }),
      'arquiteto',
    )
    await esperarCasca()
    fireEvent.click(botao(P.comparar))
    const painel = () => within(screen.getByRole('complementary', { name: P.comparar }))
    expect(painel().queryByText(C.semAlternativa) !== null).toBe(true)
    fireEvent.click(painel().getByRole('button', { name: C.fazerAlternativa }))
    await waitFor(() =>
      expect(typeof (ultimo as PixelSpriteAsset | null)?.arquiteto?.comparacao?.a).toBe('string'),
    )
    const id = (ultimo as PixelSpriteAsset).id
    expect(localStorage.getItem(`sz:pinta:pixel:alternativa:${id}`) !== null).toBe(true)
    // A B muda: um quadro novo.
    fireEvent.click(
      within(screen.getByRole('region', { name: P.quadros })).getByRole('button', {
        name: P.novoQuadro,
      }),
    )
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.animations[0]?.frames.length).toBe(2),
    )
    const votos = within(painel().getByRole('group', { name: P.votosDe('Capa visível') }))
    fireEvent.click(votos.getByRole('button', { name: C.opcoes.A }))
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.arquiteto?.comparacao?.notas.k1).toBe('A'),
    )
    fireEvent.click(painel().getByRole('button', { name: C.ficarCom('A') }))
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.animations[0]?.frames.length).toBe(1),
    )
    const work = (ultimo as PixelSpriteAsset).arquiteto
    expect(work?.comparacao?.escolhida).toBe('A')
    expect(work?.decisoes?.[0]?.decidi).toBe(C.decidiFicar('A'))
    expect(work?.decisoes?.[0]?.criterio).toBe('k1')
    fireEvent.click(botao(COPY.faisca.undo))
    await waitFor(() =>
      expect((ultimo as PixelSpriteAsset | null)?.animations[0]?.frames.length).toBe(2),
    )
  })

  test('Arquivo: baixa o .pinta.json; na aula sem exportar o Arquivo some', async () => {
    abrir(comPedaco(), 'arquiteto')
    await esperarCasca()
    fireEvent.click(botao(P.arquivo))
    const painel = within(screen.getByRole('complementary', { name: P.arquivo }))
    fireEvent.click(painel.getByRole('button', { name: new RegExp(COPY.inventor.baixarEditavel) }))
    await waitFor(() => expect(fala(P.falaBaixado)).toBe(true))
    expect(
      painel.queryByRole('button', { name: new RegExp(COPY.inventor.exportarImagem) }) !== null,
    ).toBe(true)
    cleanup()
    FAIXA_NA_AULA.liga = true
    render(<PintaLesson initialAsset={comPedaco()} presentation={apresentacao('arquiteto')} />)
    await esperarCasca()
    expect(screen.queryByRole('button', { name: P.comparar }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.arquivo }) === null).toBe(true)
  })

  test('"Usar no jogo" só com projectRef e sendToStudio, e pede as três conferências', async () => {
    const sendToStudio = mock(async () => ({ ok: true as const }))
    abrir(comPedaco({ projectRef: { id: 'jogo-1', name: 'A patrulha' } }), 'arquiteto', {
      sendToStudio,
    })
    await esperarCasca()
    fireEvent.click(botao(P.conferir))
    const painel = within(screen.getByRole('complementary', { name: P.conferir }))
    fireEvent.click(painel.getByRole('button', { name: COPY.inventor.usarNoJogo }))
    await waitFor(() =>
      expect(fala(COPY.inventor.falta('o tamanho, se aparece no fundo e o contato'))).toBe(true),
    )
    expect(sendToStudio.mock.calls.length).toBe(0)
    cleanup()
    // Sem o jogo do Pensa, o botão nem aparece.
    abrir(comPedaco(), 'arquiteto', { sendToStudio })
    await esperarCasca()
    fireEvent.click(botao(P.conferir))
    expect(screen.queryByRole('button', { name: COPY.inventor.usarNoJogo }) === null).toBe(true)
  })
})

describe('o Visionário no pixel (18/12/2026)', () => {
  const VISIONARIO = creatorPedagogicalPresentation('pinta', 'visionario')
  const visionarioAntes = VISIONARIO_FORMATO.grava
  const mostrarAntes = MOSTRAR_POR.ms
  beforeEach(() => {
    VISIONARIO_FORMATO.grava = true
  })
  afterEach(() => {
    VISIONARIO_FORMATO.grava = visionarioAntes
    MOSTRAR_POR.ms = mostrarAntes
  })

  function abrirVisionario(asset: PintaAsset, adapter: Partial<PintaHostAdapter> = {}): void {
    ultimo = null
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{
          presentation: VISIONARIO,
          initialAssetId: asset.id,
          onChange: (next) => {
            ultimo = next
          },
          ...adapter,
        }}
      />,
    )
  }
  const trabalho = () => (ultimo as { visionario?: VisionarioWork } | null)?.visionario
  const versoes = () =>
    ((ultimo as PixelSpriteAsset | null)?.versions ?? []).map((versao) => versao.name)
  const doArquiteto = () => (ultimo as PixelSpriteAsset | null)?.arquiteto
  const escrever = (rotulo: string, valor: string) =>
    fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } })
  const desfazer = () => fireEvent.click(botao(COPY.faisca.undo))
  const subs = () => within(screen.getByRole('group', { name: V.subsAria }))
  const rodape = () => document.querySelector('.kz-rodape-da-ferramenta')
  const linha = () => rodape()?.querySelector('p')?.textContent
  const cores = () =>
    within(screen.getByRole('group', { name: P.cores })).getAllByRole('button').length

  test('o portão: ligado abre a casca do Visionário; desligado, o editor comum', async () => {
    abrirVisionario(sprite())
    await esperarCasca()
    expect(casca()?.getAttribute('data-pin-faixa')).toBe('visionario')
    expect(casca()?.classList.contains('pin-pixel--visionario')).toBe(true)
    cleanup()
    VISIONARIO_FORMATO.grava = false
    abrirVisionario(sprite())
    await esperarComum()
    expect(casca() === null).toBe(true)
  })

  test('as ferramentas e as letras do Arquiteto; Proposta, Testar e Entrega no lugar de Contextos e Arquivo', async () => {
    abrirVisionario(sprite())
    await esperarCasca()
    expect(nomesDoTrilho()).toEqual(
      ['pencil', 'eraser', 'fill', 'line', 'rect', 'ellipse', 'picker', 'select', 'recolor'].map(
        (id) => PINTA_PIXEL_TOOL_NAMES[id as keyof typeof PINTA_PIXEL_TOOL_NAMES].tecla,
      ),
    )
    for (const nome of [
      PAINEIS_DA_FERRAMENTA.proposta.nome,
      P.plano,
      P.conferir,
      P.testar,
      P.comparar,
      P.decisoes,
      PAINEIS_DA_FERRAMENTA.versoes.nome,
      PAINEIS_DA_FERRAMENTA.entrega.nome,
      P.apoios,
    ])
      expect(screen.queryByRole('button', { name: nome }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: P.contextos }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: P.arquivo }) === null).toBe(true)
    // Cores com nome e Estados (do Arquiteto) seguem, com a intenção do estado.
    expect(screen.queryByRole('region', { name: P.coresComNome }) !== null).toBe(true)
    expect(screen.queryByLabelText(V.intencaoDoEstado) !== null).toBe(true)
  })

  test('Protótipo | Arte final: 4 cinzas da paleta; passar para a arte guarda o protótipo num Desfazer', async () => {
    abrirVisionario(sprite())
    await esperarCasca()
    expect(cores()).toBe(4)
    fireEvent.click(botao(V.passarParaArte))
    await waitFor(() => expect(trabalho()?.fase).toBe('arte'))
    // A versão "Protótipo" e a fase entram no MESMO commit.
    expect(versoes()).toEqual([V.nomeDoPrototipo])
    expect(trabalho()?.prototipoVersao).toBe(
      (ultimo as PixelSpriteAsset | null)?.versions?.[0]?.id ?? 'nenhuma',
    )
    expect(cores()).toBeGreaterThan(4)
    expect(screen.queryByText(V.arteNota) !== null).toBe(true)
    desfazer()
    await waitFor(() => expect(trabalho()?.fase).toBeUndefined())
    expect(versoes()).toEqual([])
    expect(cores()).toBe(4)
  })

  test('Versões: guardar com o porquê, a miniatura do retrato e "Voltar a esta", um Desfazer cada', async () => {
    const pintado = comPedaco()
    const salvo = savePixelVersion(sprite(), { name: 'Vazio', now: 1, id: 'vazio' })
    if (!salvo) throw new Error('não guardou')
    abrirVisionario({ ...pintado, versions: salvo.versions })
    await esperarCasca()
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.versoes.nome))
    const painel = within(screen.getByRole('complementary', { name: COPY.inventor.versoes }))
    expect(painel.getAllByRole('img', { name: P.miniaturaDaVersao }).length).toBe(1)
    escrever(COPY.construtor.nomeDaVersao, 'Com o pedaço')
    escrever(COPY.inventor.porqueAria, 'duas cores')
    fireEvent.click(painel.getByRole('button', { name: COPY.construtor.guardarVersao }))
    await waitFor(() => expect(versoes()).toEqual(['Vazio', 'Com o pedaço']))
    expect((ultimo as PixelSpriteAsset | null)?.versions?.[1]?.why).toBe('duas cores')
    expect(painel.getAllByRole('img', { name: P.miniaturaDaVersao }).length).toBe(2)
    // Voltar à "Vazio": o desenho volta e o de agora fica como "Antes de voltar a Vazio".
    fireEvent.click(painel.getByRole('button', { name: COPY.construtor.voltarAVersao('Vazio') }))
    await waitFor(() => expect(pixel(ultimo, 4, 5)).toBe(0))
    expect(versoes()).toEqual(['Vazio', 'Com o pedaço', 'Antes de voltar a Vazio'])
    desfazer()
    await waitFor(() => expect(pixel(ultimo, 4, 5)).toBe(1))
    expect(versoes()).toEqual(['Vazio', 'Com o pedaço'])
  })

  test('Começar por aqui: o estudo abre numa versão temporária e, ao voltar, fica em Versões', async () => {
    abrirVisionario(comPedaco())
    await esperarCasca()
    const nome = V.estudos[0]?.nome ?? ''
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    const apoios = within(screen.getByRole('complementary', { name: V.apoiosTitulo }))
    fireEvent.click(apoios.getByRole('button', { name: new RegExp(`^${nome}`) }))
    await waitFor(() => expect(versoes()).toEqual([C.antesDoEstudo(nome)]))
    expect(screen.queryByRole('complementary', { name: V.apoiosTitulo }) === null).toBe(true)
    expect(screen.queryByText(C.estudoFaixa(nome)) !== null).toBe(true)
    fireEvent.click(botao(C.voltarAoDesenho))
    await waitFor(() => expect(versoes()).toEqual([C.nomeDoEstudo(nome)]))
    expect(screen.queryByText(C.estudoFaixa(nome)) === null).toBe(true)
    expect(pixel(ultimo, 4, 5)).toBe(1)
  })

  test('Entrega: "Trazer de volta" usa o caminho da galeria, sem trocar o desenho aberto', async () => {
    abrirVisionario(comPedaco())
    await esperarCasca()
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.entrega.nome))
    const painel = within(screen.getByRole('complementary', { name: V.entregaTitulo }))
    const input = painel.getByText(COPY.inventor.trazerDeVolta).querySelector('input')
    if (!input) throw new Error('sem o campo do arquivo')
    const outro = createPixelSpriteAsset({ name: 'outro', frameSize: 8 })
    const file = new File([assetToJson(outro)], 'outro.pinta.json', { type: 'application/json' })
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(screen.queryByText(COPY.gallery.restoredOne) !== null).toBe(true))
    expect(casca()?.getAttribute('data-pin-faixa')).toBe('visionario')
  })

  test('Proposta: objetivo e público; o critério entra no Arquiteto com o mesmo id, num Desfazer', async () => {
    abrirVisionario(sprite())
    await esperarCasca()
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.proposta.nome))
    const painel = within(screen.getByRole('complementary', { name: V.propostaTitulo }))
    escrever(V.objetivo, 'Jogo do intervalo')
    escrever(V.publico, 'a turma do 7º ano')
    fireEvent.click(painel.getByRole('button', { name: V.guardarProposta }))
    await waitFor(() => expect(trabalho()?.proposta?.objetivo).toBe('Jogo do intervalo'))
    expect(trabalho()?.proposta?.publico).toBe('a turma do 7º ano')
    escrever(V.novoCriterio, 'Até 40 KB por personagem')
    fireEvent.click(painel.getByRole('button', { name: V.guardarCriterio }))
    await waitFor(() => expect(trabalho()?.proposta?.criterios.length).toBe(1))
    const criterio = trabalho()?.proposta?.criterios[0]
    expect(criterio?.origem).toBe('meu')
    expect(doArquiteto()?.criterios?.[0]?.id).toBe(criterio?.id)
    desfazer()
    await waitFor(() => expect(trabalho()?.proposta?.criterios.length).toBe(0))
    expect(doArquiteto()?.criterios).toBeUndefined()
  })

  test('Testar: o critério novo dos Contextos vai também para a Proposta', async () => {
    abrirVisionario(comPedaco())
    await esperarCasca()
    fireEvent.click(botao(P.testar))
    const painel = within(screen.getByRole('complementary', { name: P.testar }))
    expect(
      subs().getByRole('button', { name: V.subs.contextos }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.change(painel.getByLabelText(C.nomeDoCriterio), { target: { value: 'Capa visível' } })
    fireEvent.click(painel.getByRole('button', { name: C.guardarCriterio }))
    await waitFor(() => expect(trabalho()?.proposta?.criterios[0]?.nome).toBe('Capa visível'))
    expect(doArquiteto()?.criterios?.[0]?.id).toBe(trabalho()?.proposta?.criterios[0]?.id)
  })

  test('Pessoas: consentimento só na tela, mostrar por 5 s, pergunta que induz fora da conta', async () => {
    MOSTRAR_POR.ms = 30
    const asset = comPedaco()
    abrirVisionario(asset)
    await esperarCasca()
    fireEvent.click(botao(P.testar))
    fireEvent.click(subs().getByRole('button', { name: V.subs.pessoas }))
    expect(botao(V.mostrar).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(botao(V.mostrar))
    expect(linha()).toBe(V.mostrarAntes)
    fireEvent.click(screen.getByRole('checkbox', { name: V.topou }))
    fireEvent.click(screen.getByRole('checkbox', { name: V.podeParar }))
    fireEvent.click(botao(V.mostrar))
    const tela = screen.getByRole('region', { name: V.telaParaMostrar })
    // O quadro no tamanho do jogo, SEM o nome do desenho.
    expect(within(tela).getByRole('img', { name: V.desenhoParaMostrar }) !== null).toBe(true)
    expect(within(tela).queryByText('heroi') === null).toBe(true)
    await waitFor(() => expect(screen.queryByText(V.escondidoTexto) !== null).toBe(true))
    expect(linha()).toBe(V.escondido)
    // A intenção entra no documento (por desenho).
    // (O botão do mesmo nome na coluna é o da intenção do estado.)
    escrever(V.intencao, 'Uma guardiã que protege a torre')
    fireEvent.click(
      within(screen.getByRole('complementary', { name: P.testar })).getByRole('button', {
        name: V.guardarIntencao,
      }),
    )
    await waitFor(() =>
      expect(trabalho()?.intencoes?.[asset.id]).toBe('Uma guardiã que protege a torre'),
    )
    // A pergunta que repete a intenção: o aviso, e o registro sai como "induz".
    fireEvent.click(botao(V.perguntas.escrita))
    escrever(V.perguntaTexto, 'Dá para ver que ela é uma guardiã, né?')
    expect(screen.getByText(V.induz('"guardiã"')) !== null).toBe(true)
    fireEvent.click(botao(V.novoRegistro))
    escrever(V.quem, 'colega da turma')
    escrever(V.entendeu, 'uma guardiã')
    fireEvent.click(
      within(screen.getByRole('group', { name: V.bateu })).getByRole('button', {
        name: V.bate.sim,
      }),
    )
    fireEvent.click(botao(V.guardarRegistro))
    await waitFor(() => expect(trabalho()?.testes?.length).toBe(1))
    expect(trabalho()?.testes?.[0]?.pergunta).toBe('induz')
    expect(screen.getByText(V.resumo(0, 0, 1, 0)) !== null).toBe(true)
    // O consentimento nunca vai ao documento; só o rótulo de quem.
    expect(JSON.stringify(ultimo)).not.toContain('topou')
    expect(trabalho()?.testes?.[0]?.quem).toBe('colega da turma')
  })

  test('Custo: quadradinhos, cores, quadros e peso, ao lado da meta da Proposta', async () => {
    abrirVisionario(comPedaco())
    await esperarCasca()
    fireEvent.click(botao(P.testar))
    fireEvent.click(subs().getByRole('button', { name: V.subs.custo }))
    const custo = (id: string) => document.querySelector(`[data-custo="${id}"]`)?.textContent
    expect(custo('pintados')).toBe('2')
    expect(custo('cores')).toBe('2')
    expect(custo('quadros')).toBe('1')
    expect(custo('peso')).toMatch(/KB$/)
    expect(screen.queryByText(V.semMeta) !== null).toBe(true)
    // Sem "Simplificar": o pixel não tem estudo.
    expect(screen.queryByRole('button', { name: V.simplificar }) === null).toBe(true)
  })

  test('Entrega: a ficha, o crédito num Desfazer e os arquivos', async () => {
    abrirVisionario(comPedaco())
    await esperarCasca()
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.entrega.nome))
    const painel = within(screen.getByRole('complementary', { name: V.entregaTitulo }))
    expect(painel.queryByText(V.semPublico) !== null).toBe(true)
    escrever(V.nomeDoCredito, 'um livro de pixel art')
    fireEvent.click(painel.getByRole('button', { name: C.guardar }))
    await waitFor(() => expect(doArquiteto()?.referencias?.[0]?.nome).toBe('um livro de pixel art'))
    expect(
      painel.queryByRole('button', { name: new RegExp(COPY.inventor.baixarEditavel) }) !== null,
    ).toBe(true)
    expect(
      painel.queryByRole('button', { name: new RegExp(COPY.inventor.exportarImagem) }) !== null,
    ).toBe(true)
    // Sem o jogo do Pensa, nada de "Usar no jogo".
    expect(painel.queryByRole('button', { name: C.usarNoJogo }) === null).toBe(true)
    desfazer()
    await waitFor(() => expect(doArquiteto()?.referencias).toBeUndefined())
  })

  test('o rodapé: o Zappy só com "Pedir uma dica"', async () => {
    abrirVisionario(sprite())
    await esperarCasca()
    expect(rodape()?.querySelector('img') === null).toBe(true)
    fireEvent.click(botao('Pedir uma dica'))
    expect(linha()).toBe(V.dicas.desenhar)
    expect(rodape()?.querySelector('img') !== null).toBe(true)
    fireEvent.click(botao('Fechar a dica'))
    expect(rodape()?.querySelector('img') === null).toBe(true)
  })

  const PROPOSTA = {
    objetivo: 'Jogo do intervalo',
    publico: 'a turma do 7º ano',
    criterios: ['Reconhece em 5 segundos'],
    pedirTeste: false,
  }

  test('na aula: curadoria, Proposta da parte só para ler, sem Pessoas nem "Usar no jogo", e o Pronto envia', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    ultimo = null
    render(
      <PintaLesson
        initialAsset={comPedaco({ projectRef: { id: 'jogo-1', name: 'A patrulha' } })}
        presentation={VISIONARIO}
        allowTools={['pencil', 'fill']}
        lessonBrief={PROPOSTA}
        onFinish={onFinish}
        onChange={(next: PintaAsset) => {
          ultimo = next
        }}
      />,
    )
    await esperarCasca()
    expect(casca()?.getAttribute('data-pin-faixa')).toBe('visionario')
    expect(nomesDoTrilho()).toEqual([
      PINTA_PIXEL_TOOL_NAMES.pencil.tecla,
      PINTA_PIXEL_TOOL_NAMES.fill.tecla,
    ])
    expect(screen.queryByRole('button', { name: COPY.faisca.back }) === null).toBe(true)
    fireEvent.click(botao(P.testar))
    expect(subs().queryByRole('button', { name: V.subs.pessoas }) === null).toBe(true)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.proposta.nome))
    const painel = within(screen.getByRole('complementary', { name: V.propostaTitulo }))
    expect(painel.queryByText(V.daParte) !== null).toBe(true)
    expect(painel.queryByText('Jogo do intervalo') !== null).toBe(true)
    expect(painel.queryByText('Reconhece em 5 segundos') !== null).toBe(true)
    expect(painel.queryByLabelText(V.objetivo) === null).toBe(true)
    // Na primeira gravação da Proposta, o critério da parte entra no documento (`parte-0`, na
    // Proposta e no Arquiteto) para poder ser votado e conferido; segue só para ler.
    escrever(V.novoCriterio, 'Lê-se em 32 px')
    fireEvent.click(painel.getByRole('button', { name: V.guardarCriterio }))
    await waitFor(() =>
      expect(trabalho()?.proposta?.criterios.map((item) => [item.id, item.origem])).toEqual([
        ['parte-0', 'parte'],
        [expect.any(String), 'meu'],
      ]),
    )
    expect(doArquiteto()?.criterios?.map((item) => item.id)[0]).toBe('parte-0')
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.entrega.nome))
    const entrega = within(screen.getByRole('complementary', { name: V.entregaTitulo }))
    expect(entrega.queryByText('a turma do 7º ano') !== null).toBe(true)
    expect(entrega.queryByRole('button', { name: C.usarNoJogo }) === null).toBe(true)
    expect(
      entrega.queryByRole('button', { name: new RegExp(COPY.inventor.baixarEditavel) }) === null,
    ).toBe(true)
    // Na aula: sem "Trazer de volta" e sem os estudos do "Começar por aqui".
    expect(entrega.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    const apoios = within(screen.getByRole('complementary', { name: V.apoiosTitulo }))
    expect(apoios.queryByText(V.comecar) === null).toBe(true)
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
  })

  test('na aula com o pedido de teste, a aba Pessoas aparece e o teste liga ao critério da parte', async () => {
    FAIXA_NA_AULA.liga = true
    ultimo = null
    render(
      <PintaLesson
        initialAsset={sprite()}
        presentation={VISIONARIO}
        lessonBrief={{ ...PROPOSTA, pedirTeste: true }}
        onChange={(next: PintaAsset) => {
          ultimo = next
        }}
      />,
    )
    await esperarCasca()
    fireEvent.click(botao(P.testar))
    fireEvent.click(subs().getByRole('button', { name: V.subs.pessoas }))
    fireEvent.click(botao(V.novoRegistro))
    escrever(V.entendeu, 'uma guardiã')
    fireEvent.click(
      within(screen.getByRole('group', { name: V.bateu })).getByRole('button', {
        name: V.bate.sim,
      }),
    )
    fireEvent.change(screen.getByLabelText(V.criterioDoTeste), { target: { value: 'parte-0' } })
    fireEvent.click(botao(V.guardarRegistro))
    await waitFor(() => expect(trabalho()?.testes?.[0]?.criterio).toBe('parte-0'))
    expect(doArquiteto()?.criterios?.map((item) => item.id)).toEqual(['parte-0'])
  })
})
