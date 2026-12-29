/**
 * O Pinta do Construtor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Construtor"): o
 * editor da faixa com `band="construtor"`. O portão (só com `CONSTRUTOR_FORMATO.grava`), o
 * Escolher com o alvo e os três jeitos, o Prever, as camadas em todos os quadros, os Quadros, o
 * Ver no cenário, o Plano, as Versões, o Conferir, a imagem e o arquivo, e o reenvio ao Estúdio.
 *
 * ⚠️ Dentro de `waitFor`, nunca um elemento num `expect` que pode falhar (o Bun formata o
 * documento inteiro): compare com `null` e afirme o booleano.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  mock,
  setDefaultTimeout,
  spyOn,
  test,
} from 'bun:test'
import {
  CONSTRUTOR_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
} from '../../../core/project'
import type { PintaHostAdapter } from '../../../core/types'
import * as studioBundle from '../../../export/studioMapBundle'
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import type { VectorShape } from '../../../vector/model'
import * as rasterize from '../../../vector/rasterize'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import { PintaApp } from '../../PintaApp'

// Cada conferência do documento espera o autosave (1 s) e o `onChange` do host.
setDefaultTimeout(20_000)

const CONSTRUTOR = creatorPedagogicalPresentation('pinta', 'construtor')
const C = COPY.construtor
let gravaAntes = CONSTRUTOR_FORMATO.grava

beforeAll(() => {
  gravaAntes = CONSTRUTOR_FORMATO.grava
  CONSTRUTOR_FORMATO.grava = true
})
afterAll(() => {
  CONSTRUTOR_FORMATO.grava = gravaAntes
})
beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
})
// A tela da faixa no bloco de aula (`FAIXA_NA_AULA`): cada teste liga o que precisa.
const naAulaAntes = FAIXA_NA_AULA.liga
afterEach(() => {
  cleanup()
  FAIXA_NA_AULA.liga = naAulaAntes
})

function retangulo(x: number, grupo: string | null, id: string): VectorShape {
  const rect = { ...makeRect({ x, y: 100 }, { x: x + 40, y: 160 }, DEFAULT_STYLE), id }
  return grupo ? ({ ...rect, groupId: grupo } as VectorShape) : rect
}

function cenario(shapes: VectorShape[] = [], extra: Partial<VectorBackgroundAsset> = {}) {
  return {
    ...createVectorBackgroundAsset({ name: 'quarto', width: 480, height: 360 }),
    shapes,
    ...extra,
  } as VectorBackgroundAsset
}

/** Um personagem de 64 com uma animação de dois quadros e as camadas corpo e capa. */
function personagem(extra: Partial<VectorSpriteAsset> = {}): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'heroi', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('personagem sem animação')
  const quadro = (n: number) => [
    {
      ...makeRect({ x: 10, y: 10 }, { x: 30, y: 40 }, DEFAULT_STYLE),
      id: `corpo${n}`,
      groupId: 'corpo',
    },
    {
      ...makeRect({ x: 34, y: 10 }, { x: 54, y: 40 }, DEFAULT_STYLE),
      id: `capa${n}`,
      groupId: 'capa',
    },
  ]
  return { ...asset, animations: [{ ...base, frames: [quadro(1), quadro(2)] }], ...extra }
}

/** O desenho de cada edição (o `onChange` do host). */
let ultimo: PintaAsset | null = null

async function abrir(
  asset: PintaAsset,
  adapter: Partial<PintaHostAdapter> = {},
  outros: PintaAsset[] = [],
) {
  ultimo = null
  const persistence = createMemoryPersistence([asset, ...outros])
  render(
    <PintaApp
      persistence={persistence}
      adapter={{
        presentation: CONSTRUTOR,
        initialAssetId: asset.id,
        onChange: (next) => {
          ultimo = next
        },
        ...adapter,
      }}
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
const fala = () =>
  document.querySelector('.kz-lado-da-ferramenta .kz-zappy-da-ferramenta p')?.textContent
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement
/** O `onChange` do host vem depois do autosave (1 s): espera com folga. */
const esperar = (fn: () => void) => waitFor(fn, { timeout: 3000 })
const etiqueta = () => document.querySelector('.pin-construtor-etiqueta > span')?.textContent

describe('o portão do Construtor', () => {
  test('construtor com o formato ligado: a tela da faixa, o trilho e a barra do canvas', async () => {
    await abrir(cenario([retangulo(10, 'fundo', 'a')]))
    expect(document.querySelector('.pin-faisca.pin-faisca--construtor') !== null).toBe(true)
    expect(
      trilho()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Escolher', 'Lápis', 'Linha', 'Formas', 'Balde', 'Apagar', 'Pegar cor'])
    expect(instrumento('Escolher').getAttribute('aria-pressed')).toBe('true')
    // O Conferir fica ao lado do "Pronto!".
    for (const nome of [
      C.plano,
      C.versoes,
      C.conferir,
      C.apoios,
      COPY.explorador.redo,
      COPY.faisca.done,
    ])
      expect(screen.queryByRole('button', { name: nome }) !== null).toBe(true)
  })
})

describe('o portão do Construtor: o que fica no editor comum', () => {
  async function esperarEditorComum(): Promise<void> {
    await waitFor(() =>
      expect(screen.queryByRole('img', { name: COPY.a11y.drawArea }) !== null).toBe(true),
    )
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) === null).toBe(true)
  }

  test('com o formato desligado (passo A) o Construtor segue no editor comum', async () => {
    CONSTRUTOR_FORMATO.grava = false
    try {
      const asset = cenario()
      render(
        <PintaApp
          persistence={createMemoryPersistence([asset])}
          adapter={{ presentation: CONSTRUTOR, initialAssetId: asset.id }}
        />,
      )
      await esperarEditorComum()
    } finally {
      CONSTRUTOR_FORMATO.grava = true
    }
  })

  test('o Inventor no passo A do formato dele segue no editor comum', async () => {
    const inventorPublicado = INVENTOR_FORMATO.grava
    INVENTOR_FORMATO.grava = false
    try {
      const asset = cenario()
      render(
        <PintaApp
          persistence={createMemoryPersistence([asset])}
          adapter={{
            presentation: creatorPedagogicalPresentation('pinta', 'inventor'),
            initialAssetId: asset.id,
          }}
        />,
      )
      await esperarEditorComum()
    } finally {
      INVENTOR_FORMATO.grava = inventorPublicado
    }
  })

  test('com FAIXA_NA_AULA desligado, o bloco de aula do Construtor segue no editor comum', async () => {
    FAIXA_NA_AULA.liga = false
    render(
      <PintaLesson
        initialAsset={createVectorSpriteAsset({ name: 'aula', frameSize: 32 })}
        presentation={CONSTRUTOR}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) === null).toBe(true)
  })

  test('com FAIXA_NA_AULA ligado, a aula abre a tela do Construtor com o que foi liberado', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    render(
      <PintaLesson
        initialAsset={personagem()}
        presentation={CONSTRUTOR}
        allowTools={['select', 'brush', 'rect', 'fill']}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--construtor') !== null).toBe(true)
    const trilho = within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
    // Linha, Apagar e Pegar cor não foram liberados: somem (nada de cadeado).
    expect(trilho.getAllByRole('button').map((b) => b.textContent)).toEqual([
      C.tool.escolher,
      C.tool.lapis,
      C.tool.formas,
      C.tool.balde,
    ])
    // Formas: só a de arrastar liberada (o retângulo).
    fireEvent.click(trilho.getByRole('button', { name: C.tool.formas }))
    const formas = within(screen.getByRole('group', { name: C.formas }))
    expect(formas.queryByRole('button', { name: C.forma.retangulo }) !== null).toBe(true)
    for (const id of ['circulo', 'triangulo', 'estrela'] as const)
      expect(formas.queryByRole('button', { name: C.forma[id] }) === null).toBe(true)
    // Versões sem imagem nem arquivo (o bloco não deixou exportar).
    fireEvent.click(screen.getByRole('button', { name: C.versoes }))
    expect(screen.queryByRole('button', { name: C.fazerImagem }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: C.baixarArquivo }) === null).toBe(true)
    // O Conferir fica; o "Pronto!" envia o bloco e faz a festa sem "Meus desenhos".
    expect(screen.queryByRole('button', { name: C.conferir }) !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: COPY.faisca.done }))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    const dialogoDaFesta = () =>
      screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) as HTMLElement | null
    await waitFor(() => expect(dialogoDaFesta() !== null).toBe(true))
    const festa = within(dialogoDaFesta() as HTMLElement)
    expect(festa.queryByText(COPY.faisca.festaEnviado) !== null).toBe(true)
    expect(festa.queryByRole('button', { name: COPY.faisca.meusDesenhos }) === null).toBe(true)
  })

  test('na aula que deixa exportar, as Versões têm imagem e arquivo; o envio recusado não faz festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => false)
    render(
      <PintaLesson
        initialAsset={personagem()}
        presentation={CONSTRUTOR}
        features={{ export: true }}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: C.versoes }))
    expect(screen.queryByRole('button', { name: C.fazerImagem }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: C.baixarArquivo }) !== null).toBe(true)
    const pronto = screen.getByRole('button', { name: COPY.faisca.done }) as HTMLButtonElement
    fireEvent.click(pronto)
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(pronto.disabled).toBe(false))
    expect(screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) === null).toBe(true)
  })

  test('a galeria do Construtor não traz arquivo, mas baixa', async () => {
    const asset = cenario()
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: CONSTRUTOR }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: COPY.gallery.downloadAll }) !== null).toBe(true),
    )
    for (const nome of [COPY.gallery.importImage, COPY.gallery.restore, COPY.scene.trazerMapa])
      expect(screen.queryByRole('button', { name: nome }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.gallery.select }) !== null).toBe(true)
  })
})

describe('o Escolher', () => {
  const desenho = () =>
    cenario([retangulo(10, 'fundo', 'a'), retangulo(200, 'heroi', 'b')], {
      vectorLayers: [
        { id: 'fundo', name: 'Fundo' },
        { id: 'heroi', name: 'Herói' },
      ],
    })
  const formas = () => (ultimo?.kind === 'vector-background' ? ultimo.shapes : [])
  const forma = (id: string) => formas().find((shape) => shape.id === id)
  const largura = (id: string) => {
    const shape = forma(id)
    return shape?.type === 'rect' ? Math.round(shape.w * 100) / 100 : null
  }
  const posicao = (id: string) => {
    const shape = forma(id)
    return shape?.type === 'rect' ? shape.x : null
  }

  test('abre com o desenho todo escolhido; a etiqueta troca para só uma camada', async () => {
    await abrir(desenho())
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(2)))
    // A camada escolhida na coluna é a de cima (Herói).
    fireEvent.click(botao(C.mexerNaCamada('Herói')))
    expect(etiqueta()).toBe(C.escolhidoCamada('Herói'))
    expect(fala()).toBe(C.agoraCamada('Herói'))
    fireEvent.click(botao(C.mexerNoTodo))
    expect(etiqueta()).toBe(C.escolhidoTudo(2))
  })

  test('os três jeitos: Girar abre escolhido; Mover anda um passo fixo; Tamanho cresce', async () => {
    await abrir(desenho())
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(2)))
    const jeitos = within(screen.getByRole('group', { name: C.jeitoDeMudar }))
    expect(
      jeitos.getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Mover', 'false'],
      ['Tamanho', 'false'],
      ['Girar', 'true'],
    ])
    for (const nome of Object.values(C.acaoAria).slice(6))
      expect(screen.queryByRole('button', { name: nome }) !== null).toBe(true)
    fireEvent.click(jeitos.getByRole('button', { name: 'Mover' }))
    expect(fala()).toBe(C.jeitoFala.mover)
    fireEvent.click(botao(C.acaoAria.direita))
    // Folha de 480 x 360: o passo é 360 / 20 = 18.
    await esperar(() => expect(posicao('a')).toBe(28))
    expect(fala()).toBe(C.andou)
    fireEvent.click(jeitos.getByRole('button', { name: 'Tamanho' }))
    fireEvent.click(botao(C.acaoAria.menor))
    await esperar(() => expect(largura('a')).toBe(32))
    // Desfazer volta um passo por toque.
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(largura('a')).toBe(40))
  })

  test('⅛ de volta é 45°, com o Prever: a pergunta, as respostas e a comparação do Zappy', async () => {
    await abrir(desenho())
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(2)))
    fireEvent.click(botao(C.acaoAria.girarDir))
    const cartao = within(screen.getByRole('region', { name: C.prever.cartao }))
    expect(cartao.getByText(C.prever.perguntaGirar(null)) !== null).toBe(true)
    expect(cartao.getAllByRole('button').map((b) => b.textContent)).toEqual([
      C.prever.lado.direita,
      C.prever.lado.esquerda,
      C.prever.lado.meio,
      C.prever.naoSei,
    ])
    // Antes de responder, nada mudou.
    expect(ultimo === null).toBe(true)
    expect(fala()).toBe(C.prever.antes)
    fireEvent.click(cartao.getByRole('button', { name: C.prever.lado.direita }))
    await esperar(() => expect(forma('a')?.rotation).toBe(45))
    expect(forma('b')?.rotation).toBe(45)
    expect(fala()).toBe(`${C.prever.previuCerto} ${C.prever.explicaGirar('direita')}`)
    expect(screen.queryByRole('region', { name: C.prever.cartao }) === null).toBe(true)
    // O original tracejado aparece na folha, só de vista.
    expect(palco().querySelector('[data-pin-original]') !== null).toBe(true)
    // Errar: a resposta dela, o que aconteceu e o "Por que será?".
    fireEvent.click(botao(C.acaoAria.girarEsq))
    fireEvent.click(botao(C.prever.lado.direita))
    await esperar(() => expect(forma('a')?.rotation).toBe(0))
    expect(fala()).toBe(
      `${C.prever.voceDisse(C.prever.lado.direita.toLowerCase())} ${C.prever.explicaGirar('meio')} ${C.prever.porQue}`,
    )
  })

  test('Espelhar pergunta; De ponta não; desligar o Prever em Apoios aplica direto', async () => {
    await abrir(desenho())
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(2)))
    fireEvent.click(botao(C.acaoAria.espelhar))
    expect(screen.queryByRole('region', { name: C.prever.cartao }) !== null).toBe(true)
    fireEvent.click(botao(C.prever.naoSei))
    expect(fala()).toBe(`${C.prever.explicaEspelhar('esquerda')} ${C.prever.proximaVez}`)
    fireEvent.click(botao(C.acaoAria.dePonta))
    expect(screen.queryByRole('region', { name: C.prever.cartao }) === null).toBe(true)
    expect(fala()).toBe(C.dePontaFala)
    fireEvent.click(botao(C.apoios))
    const prever = screen.getByRole('switch', { name: new RegExp(C.apoio.prever.nome) })
    expect(prever.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(prever)
    expect(prever.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(botao(C.acaoAria.girarDir))
    expect(screen.queryByRole('region', { name: C.prever.cartao }) === null).toBe(true)
    expect(fala()).toBe(C.girou)
  })

  test('a alça de girar, com o mouse, para a cada ⅛ de volta', async () => {
    await abrir(
      cenario([retangulo(200, 'heroi', 'b')], { vectorLayers: [{ id: 'heroi', name: 'Herói' }] }),
    )
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(1)))
    const svg = palco()
    ;(svg as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 480, height: 360, right: 480, bottom: 360, x: 0, y: 0 }) as DOMRect
    const girar = (tipo: string, x: number, y: number) => {
      const alca = palco().querySelector('[data-rotate="1"]')
      if (!alca) throw new Error('sem a alça de girar')
      // O centro do retângulo é (220, 130); a alça fica em cima dele.
      fireEvent.pointerDown(alca, {
        isPrimary: true,
        pointerId: 1,
        pointerType: tipo,
        clientX: 220,
        clientY: 60,
      })
      fireEvent.pointerMove(svg, { pointerId: 1, pointerType: tipo, clientX: x, clientY: y })
      fireEvent.pointerUp(svg, { pointerId: 1, pointerType: tipo, clientX: x, clientY: y })
    }
    // Arrastar uns 80° com o mouse: a alça para no ⅛ mais perto, 90°.
    girar('mouse', 300, 116)
    await esperar(() => expect(forma('b')?.rotation).toBe(90))
  })

  test('Copiar guarda como estava numa camada nova; a seleção fica no original', async () => {
    await abrir(desenho())
    await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(2)))
    fireEvent.click(botao(C.mexerNaCamada('Herói')))
    fireEvent.click(botao(C.copiar))
    await esperar(() => expect(formas().length).toBe(3))
    const copia = formas()[2]
    expect(copia?.groupId !== 'heroi' && copia?.groupId !== undefined).toBe(true)
    expect(etiqueta()).toBe(C.escolhidoCamada('Herói'))
    expect(fala()).toBe(C.copiou)
    // A cópia vira uma camada pedindo nome.
    expect(screen.queryByRole('button', { name: C.escolherCamada('Camada 3') }) !== null).toBe(true)
    // Tirar com o desenho todo escolhido só explica.
    fireEvent.click(botao(C.mexerNoTodo))
    fireEvent.click(botao(C.tirar))
    expect(fala()).toBe(C.tirarTudo)
  })
})

describe('as Camadas valem para todos os quadros', () => {
  const quadros = () =>
    ultimo?.kind === 'vector-sprite' ? ultimo.animations.flatMap((a) => a.frames) : []
  const camadasPainel = () =>
    within(screen.getByRole('region', { name: C.camadas(2, 6) }) as HTMLElement)

  test('o desenho antigo mostra os grupos como "Camada N"; o nome digitado grava a lista', async () => {
    await abrir(personagem())
    const painel = camadasPainel()
    // A de cima primeiro.
    expect(
      painel
        .getAllByRole('button', { name: /^Desenhar na camada/ })
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([C.escolherCamada('Camada 2'), C.escolherCamada('Camada 1')])
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.nome('Camada 2') }))
    const campo = painel.getByRole('textbox', { name: C.nomeDaCamada })
    fireEvent.change(campo, { target: { value: 'Capa' } })
    fireEvent.click(painel.getByRole('button', { name: C.ok }))
    expect(fala()).toBe(C.camadaNomeOk('Capa'))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.vectorLayers : null).toEqual([
        { id: 'corpo', name: 'Camada 1' },
        { id: 'capa', name: 'Capa' },
      ]),
    )
  })

  test('olho, ordem, cadeado e tirar: em todos os quadros, um Desfazer cada', async () => {
    await abrir(personagem())
    const painel = camadasPainel()
    fireEvent.click(painel.getByRole('button', { name: C.esconderCamada('Camada 2') }))
    expect(fala()).toBe(C.camadaSumiu('Camada 2'))
    await esperar(() =>
      expect(
        quadros()
          .flat()
          .filter((s) => s.groupId === 'capa')
          .map((s) => s.hidden),
      ).toEqual([true, true]),
    )
    fireEvent.click(painel.getByRole('button', { name: C.mostrarCamada('Camada 2') }))
    // A Camada 1 (corpo) sobe para a frente, nos dois quadros.
    fireEvent.click(painel.getByRole('button', { name: C.escolherCamada('Camada 1') }))
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.subir('Camada 1') }))
    expect(fala()).toBe(C.ordemMudou)
    await esperar(() =>
      expect(quadros().map((f) => f.map((s) => s.groupId))).toEqual([
        ['capa', 'corpo'],
        ['capa', 'corpo'],
      ]),
    )
    // Travar: as formas da camada nos dois quadros; a travada não sai.
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.travar('Camada 1') }))
    await esperar(() =>
      expect(
        quadros()
          .flat()
          .filter((s) => s.groupId === 'corpo')
          .every((s) => s.locked === true),
      ).toBe(true),
    )
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.tirar('Camada 1') }))
    expect(fala()).toBe(C.naoTiraTravada('Camada 1'))
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.destravar('Camada 1') }))
    fireEvent.click(painel.getByRole('button', { name: C.camadaAcaoAria.tirar('Camada 1') }))
    expect(fala()).toBe(C.camadaTirada('Camada 1'))
    await esperar(() => expect(quadros().map((f) => f.length)).toEqual([1, 1]))
    // Um Desfazer traz a camada de volta nos dois quadros.
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(quadros().map((f) => f.length)).toEqual([2, 2]))
  })

  test('Nova camada: em cima de todas, com o nome digitado; as formas novas entram nela', async () => {
    await abrir(cenario())
    expect(screen.queryByText(C.semCamadas) !== null).toBe(true)
    fireEvent.click(botao(C.novaCamada))
    expect(fala()).toBe(C.camadaNova)
    fireEvent.change(screen.getByRole('textbox', { name: C.nomeDaCamada }), {
      target: { value: 'Sombra' },
    })
    fireEvent.click(botao(C.ok))
    const layers = () => (ultimo?.kind === 'vector-background' ? ultimo.vectorLayers : null)
    await esperar(() => expect(layers()?.map((l) => l.name)).toEqual(['Sombra']))
    // Uma linha na folha nasce dentro da camada escolhida.
    fireEvent.click(instrumento('Linha'))
    expect(fala()).toBe(C.fala.linha)
    const svg = palco()
    ;(svg as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 480, height: 360, right: 480, bottom: 360, x: 0, y: 0 }) as DOMRect
    fireEvent.pointerDown(svg, { isPrimary: true, pointerId: 1, clientX: 40, clientY: 50 })
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 200, clientY: 120 })
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 200, clientY: 120 })
    const id = layers()?.[0]?.id
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-background' ? ultimo.shapes.map((s) => s.groupId) : null,
      ).toEqual([id]),
    )
  })
})

describe('os Quadros', () => {
  test('o cenário não tem a faixa dos Quadros', async () => {
    await abrir(cenario())
    expect(screen.queryByRole('region', { name: C.quadros }) === null).toBe(true)
  })

  test('até oito quadros; o novo copia o último; O que muda e a Velocidade em palavras', async () => {
    await abrir(personagem())
    const faixa = within(screen.getByRole('region', { name: C.quadros }))
    fireEvent.click(faixa.getByRole('button', { name: 'Quadro 1' }))
    for (let n = 3; n <= 8; n += 1) {
      fireEvent.click(faixa.getByRole('button', { name: C.novoQuadro }))
      expect(faixa.getByRole('button', { name: `Quadro ${n}` }).getAttribute('aria-pressed')).toBe(
        'true',
      )
    }
    expect(faixa.queryByRole('button', { name: C.novoQuadro }) === null).toBe(true)
    // O que muda: a criança escolhe, e fica neste aparelho.
    const muda = faixa.getByRole('button', { name: new RegExp(C.oQueMuda) })
    expect(muda.textContent).toContain(C.muda.camada('Camada 1'))
    fireEvent.click(muda)
    expect(muda.textContent).toContain(C.muda.camada('Camada 2'))
    expect(fala()).toBe(C.combinado(C.muda.camada('Camada 2')))
    const guardado = Object.keys(localStorage).find((k) => k.startsWith('sz:pinta:o-que-muda:'))
    expect(guardado !== undefined).toBe(true)
    // Velocidade: Normal (8) → Rápido (12).
    fireEvent.click(faixa.getByRole('button', { name: C.velocidadeAria(C.vel.normal) }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.animations[0]?.fps : null).toBe(12),
    )
    expect(ultimo?.kind === 'vector-sprite' ? ultimo.animations[0]?.frames.length : 0).toBe(8)
  })

  test('várias animações: Nova animação e o nome digitado', async () => {
    await abrir(personagem())
    const faixa = within(screen.getByRole('region', { name: C.quadros }))
    fireEvent.click(faixa.getByRole('button', { name: /^Animação / }))
    fireEvent.click(faixa.getByRole('button', { name: C.novaAnimacao }))
    const campo = faixa.getByRole('textbox', { name: C.nomeDaAnimacao })
    fireEvent.change(campo, { target: { value: 'pular' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-sprite' ? ultimo.animations.map((a) => a.name).at(-1) : null,
      ).toBe('pular'),
    )
  })
})

describe('Ver no cenário', () => {
  test('o cenário da criança aparece atrás, só de vista; nunca entra no desenho', async () => {
    const outroJogo = cenario([retangulo(0, null, 'chao')], { name: 'praia' })
    const doJogo = cenario([retangulo(0, null, 'ceu')], {
      name: 'fase-1',
      projectRef: { id: 'jogo', name: 'Jogo' },
    })
    await abrir(personagem({ projectRef: { id: 'jogo', name: 'Jogo' } }), {}, [outroJogo, doJogo])
    fireEvent.click(botao(C.verNoCenario))
    const escolha = within(screen.getByRole('complementary', { name: C.escolherCenario }))
    // Os do mesmo jogo primeiro.
    expect(
      escolha.getAllByRole('button', { name: /fase-1|praia/ }).map((b) => b.textContent),
    ).toEqual(['fase-1', 'praia'])
    fireEvent.click(escolha.getByRole('button', { name: 'fase-1' }))
    expect(palco().querySelector('[data-pin-vista="atras"]') !== null).toBe(true)
    expect(screen.queryByText(C.soParaVer('fase-1')) !== null).toBe(true)
    expect(fala()).toBe(C.cenarioFala)
    expect(botao(C.verNoCenario).getAttribute('aria-pressed')).toBe('true')
    // Só de vista: nada foi editado.
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(ultimo === null).toBe(true)
    fireEvent.click(botao(C.verNoCenario))
    expect(palco().querySelector('[data-pin-vista="atras"]') === null).toBe(true)
  })

  test('no cenário o botão vira "Ver com o personagem"', async () => {
    await abrir(cenario(), {}, [personagem()])
    fireEvent.click(botao(C.verComPersonagem))
    fireEvent.click(
      within(screen.getByRole('complementary', { name: C.escolherPersonagem })).getByRole(
        'button',
        {
          name: 'heroi',
        },
      ),
    )
    expect(palco().querySelector('[data-pin-vista="frente"] svg') !== null).toBe(true)
  })
})

describe('o Plano', () => {
  test('as partes da missão do Pensa: Fazer, Fazendo e Feito, guardado neste aparelho', async () => {
    const asset = personagem()
    await abrir(asset, {
      planParts: [
        { id: 'heroi', name: 'Herói' },
        { id: 'fundo', name: 'Fundo' },
      ],
    })
    fireEvent.click(botao(C.plano))
    const plano = within(screen.getByRole('complementary', { name: C.planoTitulo }))
    expect(plano.queryByText(C.planoDoPensa) !== null).toBe(true)
    fireEvent.click(plano.getByRole('button', { name: C.passarPara('Herói', 'Fazer', 'fazendo') }))
    expect(fala()).toBe(C.planoFala.fazendo('Herói'))
    expect(
      plano.queryByRole('button', { name: C.passarPara('Herói', 'Fazendo', 'feito') }) !== null,
    ).toBe(true)
    expect(JSON.parse(localStorage.getItem(`sz:pinta:plano:${asset.id}`) ?? '[]')).toEqual([
      { id: 'heroi', nome: 'Herói', etapa: 1 },
      { id: 'fundo', nome: 'Fundo', etapa: 0 },
    ])
  })

  test('sem missão, a criança escreve as partes', async () => {
    await abrir(personagem())
    fireEvent.click(botao(C.plano))
    const plano = within(screen.getByRole('complementary', { name: C.planoTitulo }))
    fireEvent.change(plano.getByRole('textbox', { name: C.nomeDaParte }), {
      target: { value: 'Capa' },
    })
    fireEvent.click(plano.getByRole('button', { name: C.porNoPlano }))
    expect(
      plano.queryByRole('button', { name: C.passarPara('Capa', 'Fazer', 'fazendo') }) !== null,
    ).toBe(true)
  })
})

describe('as Versões', () => {
  const versoes = () => (ultimo?.kind === 'vector-background' ? (ultimo.versions ?? []) : [])

  test('guardar, comparar e voltar a uma versão (o de agora fica como "Antes de voltar")', async () => {
    await abrir(cenario([retangulo(10, 'fundo', 'a')]))
    fireEvent.click(botao(C.versoes))
    let painel = within(screen.getByRole('complementary', { name: C.versoes }))
    expect(painel.queryByText(C.versoesConta(0, 12)) !== null).toBe(true)
    fireEvent.click(painel.getByRole('button', { name: C.guardarVersao }))
    expect(fala()).toBe(C.versaoSemNome)
    fireEvent.change(painel.getByRole('textbox', { name: C.nomeDaVersao }), {
      target: { value: 'Um quadrado' },
    })
    fireEvent.click(painel.getByRole('button', { name: C.guardarVersao }))
    expect(fala()).toBe(C.versaoGuardada('Um quadrado'))
    expect(painel.queryByText(C.versoesConta(1, 12)) !== null).toBe(true)
    await esperar(() => expect(versoes().map((v) => v.name)).toEqual(['Um quadrado']))
    // Muda o desenho (trava a camada) e compara.
    fireEvent.click(botao(C.camadaAcaoAria.travar('Camada 1')))
    fireEvent.click(painel.getByRole('button', { name: C.comparar }))
    expect(document.querySelector('[data-pin-comparar]') !== null).toBe(true)
    expect(fala()).toBe(C.comparando('Um quadrado'))
    fireEvent.click(botao(C.versoes))
    painel = within(screen.getByRole('complementary', { name: C.versoes }))
    fireEvent.click(painel.getByRole('button', { name: C.voltarAVersao('Um quadrado') }))
    expect(fala()).toBe(C.voltou('Um quadrado'))
    await esperar(() =>
      expect(versoes().map((v) => v.name)).toEqual([
        'Um quadrado',
        'Antes de voltar a Um quadrado',
      ]),
    )
    // O conteúdo voltou: a camada destravada de novo.
    expect(
      ultimo?.kind === 'vector-background' ? ultimo.shapes.some((s) => s.locked === true) : true,
    ).toBe(false)
  })

  test('Fazer imagem para mostrar e Baixar arquivo', async () => {
    const png = spyOn(rasterize, 'vectorPngDataUrl').mockResolvedValue(
      'data:image/png;base64,iVBORw0KGgo=',
    )
    const criar = spyOn(URL, 'createObjectURL').mockReturnValue('blob:teste')
    const soltar = spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
    const exportadas: Array<[string, string]> = []
    try {
      const asset = cenario([retangulo(10, 'fundo', 'a')])
      await abrir(asset, {
        onImageExported: (feita, formato) => {
          exportadas.push([feita.id, formato])
        },
      })
      fireEvent.click(botao(C.versoes))
      expect(screen.queryByText(C.imagemNota) !== null).toBe(true)
      fireEvent.click(botao(C.fazerImagem))
      await esperar(() => expect(exportadas).toEqual([[asset.id, 'png']]))
      expect(fala()).toBe(C.imagemFeita)
      fireEvent.click(botao(C.versoes))
      fireEvent.click(botao(C.baixarArquivo))
      await esperar(() => expect(fala()).toBe(C.arquivoBaixado))
      const blobs = criar.mock.calls.map(([blob]) => (blob as Blob).type)
      expect(blobs.map((tipo) => tipo.split(';')[0])).toEqual(['image/png', 'application/json'])
    } finally {
      png.mockRestore()
      criar.mockRestore()
      soltar.mockRestore()
    }
  })
})

describe('o Conferir', () => {
  test('a ferramenta confere camadas e versão; a criança marca o resto; e Usar no jogo', async () => {
    const pacote = spyOn(studioBundle, 'buildStudioMapBundle').mockImplementation(async (a) => ({
      id: a.id,
      name: a.name,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      width: 64,
      height: 64,
    }))
    const enviados: string[] = []
    try {
      const asset = personagem({ projectRef: { id: 'jogo', name: 'Jogo' } })
      await abrir(asset, {
        sendToStudio: async (feito) => {
          enviados.push(feito.id)
          return { ok: true }
        },
      })
      fireEvent.click(botao(C.conferir))
      const conferir = within(screen.getByRole('complementary', { name: C.conferirTitulo }))
      const caixa = (texto: string) => conferir.getByRole('checkbox', { name: new RegExp(texto) })
      expect(caixa(C.check.camadas).getAttribute('aria-checked')).toBe('false')
      expect(caixa(C.check.versao).getAttribute('aria-checked')).toBe('false')
      // Os dois quadros são iguais: a animação volta ao começo.
      expect(caixa(C.check.animacao).getAttribute('aria-checked')).toBe('true')
      // A automática só explica.
      fireEvent.click(caixa(C.check.camadas))
      expect(fala()).toBe(`${C.nota.camadas}.`)
      expect(conferir.queryByRole('img', { name: C.previaAria }) !== null).toBe(true)
      expect(conferir.queryByRole('button', { name: C.usarNoJogo }) === null).toBe(true)
      // A criança marca as dela (ficam neste aparelho).
      fireEvent.click(caixa(C.check.cenario))
      fireEvent.click(caixa(C.check.fora))
      expect(JSON.parse(localStorage.getItem(`sz:pinta:conferir:${asset.id}`) ?? '{}')).toEqual({
        cenario: true,
        fora: true,
      })
      // Nomes nas camadas e uma versão de hoje.
      for (const [antigo, novo] of [
        ['Camada 2', 'Capa'],
        ['Camada 1', 'Corpo'],
      ] as const) {
        fireEvent.click(botao(C.escolherCamada(antigo)))
        fireEvent.click(botao(C.camadaAcaoAria.nome(antigo)))
        fireEvent.change(screen.getByRole('textbox', { name: C.nomeDaCamada }), {
          target: { value: novo },
        })
        fireEvent.click(botao(C.ok))
      }
      fireEvent.click(botao(C.versoes))
      fireEvent.change(screen.getByRole('textbox', { name: C.nomeDaVersao }), {
        target: { value: 'pronto' },
      })
      fireEvent.click(botao(C.guardarVersao))
      fireEvent.click(botao(C.conferir))
      const final = within(screen.getByRole('complementary', { name: C.conferirTitulo }))
      expect(final.queryByText(C.tudoConferido) !== null).toBe(true)
      fireEvent.click(final.getByRole('button', { name: C.usarNoJogo }))
      await esperar(() => expect(enviados).toEqual([asset.id]))
      expect(fala()).toBe(C.foiParaOJogo)
    } finally {
      pacote.mockRestore()
    }
  })

  test('o reenvio ao Estúdio depois de salvar está ligado na tela da faixa', async () => {
    const pacote = spyOn(studioBundle, 'buildStudioMapBundle').mockImplementation(async (a) => ({
      id: a.id,
      name: a.name,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      width: 480,
      height: 360,
    }))
    const reenviados: string[] = []
    try {
      const asset = cenario([retangulo(10, 'fundo', 'a')])
      await abrir(asset, {
        resyncToStudio: async (feito) => {
          reenviados.push(feito.id)
          return { updated: true }
        },
      })
      await waitFor(() => expect(etiqueta()).toBe(C.escolhidoTudo(1)))
      fireEvent.click(botao(C.acaoAria.espelhar))
      fireEvent.click(botao(C.prever.naoSei))
      await waitFor(() => expect(reenviados).toEqual([asset.id]), { timeout: 5000 })
    } finally {
      pacote.mockRestore()
    }
  })
})
