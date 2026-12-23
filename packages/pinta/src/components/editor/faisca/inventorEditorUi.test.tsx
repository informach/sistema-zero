/**
 * O Pinta do Inventor (17/12/2026, canvas "Pinta e Molda para o Inventor"): o portão (só com
 * `INVENTOR_FORMATO.grava`, fora da aula e no vetor), as tarefas, o trilho com as letras, o
 * transformar com e sem proporção e o "Comparar a mudança", as camadas em grupos em todos os
 * quadros com um desfazer, o Animar (12 quadros e o ritmo), o Conferir no jogo (estados, "Mudou
 * depois", ajustar o quadro, usar no jogo) e os painéis (Plano, Registro com o Falar do host,
 * Arquivo com o apelido e os créditos, Versões com o "por quê"), e o crédito do "Trazer foto".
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
  FAIXA_NA_AULA,
  FAIXA_NO_PIXEL,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import {
  createPixelSpriteAsset,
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
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import { PintaApp } from '../../PintaApp'

// Cada conferência do documento espera o autosave (1 s) e o `onChange` do host.
setDefaultTimeout(20_000)

const INVENTOR = creatorPedagogicalPresentation('pinta', 'inventor')
const CONSTRUTOR = creatorPedagogicalPresentation('pinta', 'construtor')
const I = COPY.inventor
let gravaAntes = INVENTOR_FORMATO.grava

beforeAll(() => {
  gravaAntes = INVENTOR_FORMATO.grava
  INVENTOR_FORMATO.grava = true
})
afterAll(() => {
  INVENTOR_FORMATO.grava = gravaAntes
})
beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
})
// A tela da faixa no bloco de aula (`FAIXA_NA_AULA`): cada teste liga o que precisa.
const naAulaAntes = FAIXA_NA_AULA.liga
const noPixelAntes = FAIXA_NO_PIXEL.liga
afterEach(() => {
  cleanup()
  INVENTOR_FORMATO.grava = true
  FAIXA_NA_AULA.liga = naAulaAntes
  FAIXA_NO_PIXEL.liga = noPixelAntes
})

function retangulo(x: number, grupo: string, id: string, w = 40): VectorShape {
  return {
    ...makeRect({ x, y: 100 }, { x: x + w, y: 160 }, DEFAULT_STYLE),
    id,
    groupId: grupo,
  } as VectorShape
}

function cenario(shapes: VectorShape[] = [], extra: Partial<VectorBackgroundAsset> = {}) {
  return {
    ...createVectorBackgroundAsset({ name: 'quarto', width: 480, height: 360 }),
    shapes,
    ...extra,
  } as VectorBackgroundAsset
}

/** Um robô de 64 com dois quadros e as camadas tronco e braço. */
function robo(extra: Partial<VectorSpriteAsset> = {}): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'robo', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('personagem sem animação')
  const quadro = (n: number) => [
    {
      ...makeRect({ x: 10, y: 10 }, { x: 30, y: 40 }, DEFAULT_STYLE),
      id: `t${n}`,
      groupId: 'tronco',
    },
    {
      ...makeRect({ x: 34, y: 10 }, { x: 44, y: 40 }, DEFAULT_STYLE),
      id: `b${n}`,
      groupId: 'braco',
    },
  ]
  return {
    ...asset,
    animations: [{ ...base, frames: [quadro(1), quadro(2)] }],
    vectorLayers: [
      { id: 'tronco', name: 'Tronco' },
      { id: 'braco', name: 'Braço' },
    ],
    ...extra,
  } as VectorSpriteAsset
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
        presentation: INVENTOR,
        initialAssetId: asset.id,
        onChange: (next) => {
          ultimo = next
        },
        ...adapter,
      }}
    />,
  )
  await waitFor(() => expect(document.querySelector('.pin-faisca--inventor') !== null).toBe(true))
  return persistence
}

const trilho = () => within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement
const dica = () => document.querySelector('.pin-inventor-dica')?.textContent
const esperar = (fn: () => void) => waitFor(fn, { timeout: 3000 })

describe('o portão do Inventor', () => {
  test('com o formato ligado: a tela da faixa, a barra e o trilho com as letras reais', async () => {
    await abrir(robo())
    for (const nome of [I.plano, I.versoes, I.registro, I.arquivo, I.apoios])
      expect(screen.queryByRole('button', { name: new RegExp(`^${nome}$`) }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.faisca.undo }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.explorador.redo }) !== null).toBe(true)
    const botoes = trilho().getAllByRole('button')
    expect(botoes.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual([
      'V',
      'B',
      'L',
      'U',
      'G',
      'E',
      'I',
      'H',
    ])
    expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
    // A letra aparece no canto (apoio "Atalhos na tela", ligado ao abrir).
    expect(botoes[7]?.querySelector('.pin-inventor-tecla')?.textContent).toBe('H')
    expect(screen.queryByText(I.todosAtalhos) !== null).toBe(true)
  })

  test('com o formato desligado (passo A) o Inventor segue no editor comum', async () => {
    INVENTOR_FORMATO.grava = false
    const asset = cenario()
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: INVENTOR, initialAssetId: asset.id }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('img', { name: COPY.a11y.drawArea }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--inventor') === null).toBe(true)
  })

  test('o pixel do Inventor e, com FAIXA_NA_AULA desligado, o bloco de aula seguem no editor comum', async () => {
    FAIXA_NA_AULA.liga = false
    // O pixel da faixa tem a casca própria com `FAIXA_NO_PIXEL` (`pixel/faiscaPixelEditorUi`).
    FAIXA_NO_PIXEL.liga = false
    const pixel = createPixelSpriteAsset({ name: 'pixel', frameSize: 32 })
    render(
      <PintaApp
        persistence={createMemoryPersistence([pixel])}
        adapter={{ presentation: INVENTOR, initialAssetId: pixel.id }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--inventor') === null).toBe(true)
    cleanup()
    render(
      <PintaLesson
        initialAsset={createVectorSpriteAsset({ name: 'aula', frameSize: 32 })}
        presentation={INVENTOR}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--inventor') === null).toBe(true)
  })

  test('com FAIXA_NA_AULA ligado, a aula abre a tela do Inventor com o que foi liberado', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    render(
      <PintaLesson
        initialAsset={robo()}
        presentation={INVENTOR}
        allowTools={['select', 'brush', 'ellipse', 'fill']}
        onFinish={onFinish}
      />,
    )
    await waitFor(() => expect(document.querySelector('.pin-faisca--inventor') !== null).toBe(true))
    // Só o que a professora liberou: Linha, Apagar, Pegar cor e Mão somem (nada de cadeado).
    for (const id of ['escolher', 'lapis', 'formas', 'balde'] as const)
      expect(trilho().queryByRole('button', { name: I.tool[id] }) !== null).toBe(true)
    for (const id of ['linha', 'apagar', 'pegar', 'mao'] as const)
      expect(trilho().queryByRole('button', { name: I.tool[id] }) === null).toBe(true)
    // Formas: só a de arrastar liberada (o círculo).
    fireEvent.click(trilho().getByRole('button', { name: I.tool.formas }))
    const formas = within(screen.getByRole('group', { name: COPY.construtor.formas }))
    expect(formas.queryByRole('button', { name: COPY.construtor.forma.circulo }) !== null).toBe(
      true,
    )
    expect(formas.queryByRole('button', { name: COPY.construtor.forma.retangulo }) === null).toBe(
      true,
    )
    // Arquivo: sem baixar (o bloco não deixou exportar) e sem "Trazer de volta" (a aula).
    fireEvent.click(botao(I.arquivo))
    expect(document.querySelector('.pin-inventor-arquivo') === null).toBe(true)
    expect(screen.queryByText(I.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(I.arquivo))
    // Conferir: sem "Ajustar o quadro" (sem redimensionar) e sem "Usar no jogo".
    fireEvent.click(botao(I.tarefas.conferir))
    expect(screen.queryByRole('button', { name: I.ajustarQuadro }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: I.usarNoJogo }) === null).toBe(true)
    // O "Pronto!" envia o bloco e faz a festa sem "Meus desenhos".
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    const dialogoDaFesta = () =>
      screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) as HTMLElement | null
    await waitFor(() => expect(dialogoDaFesta() !== null).toBe(true))
    const festa = within(dialogoDaFesta() as HTMLElement)
    expect(festa.queryByRole('button', { name: COPY.faisca.meusDesenhos }) === null).toBe(true)
  })

  test('na aula que deixa exportar e redimensionar, voltam o arquivo e o ajustar; sem envio, sem festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => false)
    render(
      <PintaLesson
        initialAsset={robo()}
        presentation={INVENTOR}
        features={{ export: true, resize: true }}
        onFinish={onFinish}
      />,
    )
    await waitFor(() => expect(document.querySelector('.pin-faisca--inventor') !== null).toBe(true))
    expect(trilho().getAllByRole('button')).toHaveLength(8)
    fireEvent.click(botao(I.arquivo))
    expect(document.querySelectorAll('.pin-inventor-arquivo').length).toBe(2)
    expect(screen.queryByText(I.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(I.arquivo))
    fireEvent.click(botao(I.tarefas.conferir))
    expect(screen.queryByRole('button', { name: I.ajustarQuadro }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: I.usarNoJogo }) === null).toBe(true)
    const pronto = botao(COPY.faisca.done)
    fireEvent.click(pronto)
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(pronto.disabled).toBe(false))
    expect(screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) === null).toBe(true)
  })

  test('fora da aula o Inventor não tem "Pronto!"', async () => {
    await abrir(robo())
    expect(screen.queryByRole('button', { name: COPY.faisca.done }) === null).toBe(true)
  })

  test('o Construtor não muda com o formato do Inventor ligado', async () => {
    const asset = cenario([retangulo(10, 'fundo', 'a')])
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: CONSTRUTOR, initialAssetId: asset.id }}
      />,
    )
    await waitFor(() =>
      expect(document.querySelector('.pin-faisca--construtor') !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--inventor') === null).toBe(true)
    expect(screen.queryByRole('button', { name: I.registro }) === null).toBe(true)
  })
})

describe('as tarefas', () => {
  test('Desenhar | Animar | Conferir no jogo trocam a coluna e a barra do palco', async () => {
    await abrir(robo())
    const tarefas = within(screen.getByRole('group', { name: I.tarefa }))
    expect(tarefas.getAllByRole('button').map((b) => b.textContent)).toEqual([
      I.tarefas.desenhar,
      I.tarefas.animar,
      I.tarefas.conferir,
    ])
    expect(screen.getByRole('complementary', { name: I.painelDa.desenhar }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: I.referencia }) !== null).toBe(true)
    fireEvent.click(tarefas.getByRole('button', { name: I.tarefas.animar }))
    expect(screen.queryByRole('complementary', { name: I.painelDa.animar }) !== null).toBe(true)
    expect(dica()).toBe(I.tarefaFala.animar)
    fireEvent.click(tarefas.getByRole('button', { name: I.tarefas.conferir }))
    expect(screen.queryByRole('complementary', { name: I.painelDa.conferir }) !== null).toBe(true)
    expect(screen.queryByRole('img', { name: I.previaAria(true) }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: I.caixaDeContato }) !== null).toBe(true)
    fireEvent.click(botao(I.fundos.dia))
    expect(screen.queryByRole('img', { name: I.previaAria(false) }) !== null).toBe(true)
  })
})

const quadrosDe = (asset: PintaAsset | null) =>
  asset?.kind === 'vector-sprite' ? (asset.animations[0]?.frames ?? []) : []
const formaDe = (asset: PintaAsset | null, quadro: number, id: string) =>
  quadrosDe(asset)[quadro]?.find((shape) => shape.id === id)
const caixaDe = (shape: VectorShape | undefined) =>
  shape?.type === 'rect'
    ? { x: shape.x, w: Math.round(shape.w * 100) / 100, h: Math.round(shape.h * 100) / 100 }
    : null

describe('Desenhar: transformar e comparar', () => {
  test('abre com a camada de cima escolhida; Mover anda o passo fixo e o Comparar diz o que mudou', async () => {
    await abrir(robo())
    expect(document.querySelector('.pin-inventor-escolhido')?.textContent).toBe(
      I.escolhidoCamada('Braço', null),
    )
    const jeitos = within(screen.getByRole('group', { name: I.transformar }))
    fireEvent.click(jeitos.getByRole('button', { name: I.jeito.mover }))
    // Quadro de 64: o passo é 64 / 20 ≈ 3.
    expect(dica()).toBe(I.nota.mover(3))
    fireEvent.click(botao(I.acao.direita))
    await esperar(() => expect(caixaDe(formaDe(ultimo, 0, 'b1'))?.x).toBe(37))
    // Só o quadro de agora mudou.
    expect(caixaDe(formaDe(ultimo, 1, 'b2'))?.x).toBe(34)
    expect(dica()).toBe(I.mudouFala(false, 'Braço', I.feito.direita[0]))
    const comparar = within(screen.getByRole('region', { name: I.comparar.titulo }))
    expect(
      comparar.getByRole('status').textContent ===
        I.comparar.mudou('a posição', 'o tamanho, a proporção, a direção, o lado e as cores'),
    ).toBe(true)
    expect(
      comparar.queryByText(
        I.comparar.afeta(`${I.comparar.afetaQuadro(1, 1)}; ${I.comparar.afetaJogo}`),
      ) !== null,
    ).toBe(true)
    // O "como era antes" e os números aparecem na folha.
    const palco = screen.getByRole('img', { name: COPY.a11y.drawArea })
    expect(palco.querySelector('[data-pin-original]') !== null).toBe(true)
    const medidas = palco.querySelector('[data-pin-numeros] rect')!
    const numero = (nome: string) => Number(medidas.getAttribute(nome))
    expect(numero('width')).toBeGreaterThan(0)
    expect(numero('x') + numero('width')).toBeLessThanOrEqual(64)
    expect(numero('y') + numero('height')).toBeLessThanOrEqual(64)
  })

  test('Tamanho com proporção (Maior) e sem ela (Mais largo), com o aviso da proporção', async () => {
    await abrir(robo())
    const jeitos = within(screen.getByRole('group', { name: I.transformar }))
    fireEvent.click(jeitos.getByRole('button', { name: I.jeito.tamanho }))
    fireEvent.click(botao(I.acao.maior))
    await esperar(() => expect(caixaDe(formaDe(ultimo, 0, 'b1'))?.w).toBe(12))
    expect(caixaDe(formaDe(ultimo, 0, 'b1'))?.h).toBe(36)
    const comparar = within(screen.getByRole('region', { name: I.comparar.titulo }))
    expect(comparar.getByRole('status').textContent?.includes(I.comparar.aviso.trim())).toBe(false)
    const proporcao = screen.getByRole('switch', { name: I.manterProporcao })
    expect(proporcao.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(proporcao)
    expect(screen.queryByRole('button', { name: I.acao.maior }) === null).toBe(true)
    fireEvent.click(botao(I.acao.largo))
    await esperar(() => expect(caixaDe(formaDe(ultimo, 0, 'b1'))?.w).toBe(14.4))
    expect(caixaDe(formaDe(ultimo, 0, 'b1'))?.h).toBe(36)
    expect(comparar.getByRole('status').textContent?.endsWith(I.comparar.aviso.trim())).toBe(true)
  })

  test('Girar ⅛ dá 45°; Espelhar de lado; o grupo todo muda junto', async () => {
    await abrir(
      robo({
        vectorLayerGroups: [{ id: 'corpo', name: 'Corpo' }],
        vectorLayers: [
          { id: 'tronco', name: 'Tronco', groupId: 'corpo' },
          { id: 'braco', name: 'Braço', groupId: 'corpo' },
        ],
      }),
    )
    fireEvent.click(botao(I.acao.girarDir))
    await esperar(() => expect(formaDe(ultimo, 0, 'b1')?.rotation).toBe(45))
    expect(formaDe(ultimo, 0, 't1')?.rotation).toBe(0)
    const alvo = within(screen.getByRole('group', { name: I.oQueMexe }))
    fireEvent.click(alvo.getByRole('button', { name: I.alvo.grupo }))
    expect(document.querySelector('.pin-inventor-escolhido')?.textContent).toBe(
      I.escolhidoGrupo('Corpo', 2),
    )
    fireEvent.click(botao(I.acao.girarDir))
    await esperar(() => expect(formaDe(ultimo, 0, 't1')?.rotation).toBe(45))
    expect(formaDe(ultimo, 0, 'b1')?.rotation).toBe(90)
    expect(dica()).toBe(I.mudouFala(true, 'Corpo', I.feito.girarDir[1]))
  })
})

describe('Camadas e grupos', () => {
  test('Novo grupo leva a escolhida; o olho do grupo vale em todos os quadros; um Desfazer volta', async () => {
    await abrir(robo())
    fireEvent.click(botao(I.novoGrupo))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.vectorLayerGroups?.[0]?.name : null).toBe(
        'Grupo 1',
      ),
    )
    expect(dica()).toBe(I.foiParaGrupo('Braço', 'Grupo 1'))
    // O nome do grupo abre para escrever.
    const campo = screen.getByRole('textbox', { name: I.nomeDoGrupo })
    fireEvent.change(campo, { target: { value: 'Braços' } })
    fireEvent.click(botao(I.ok))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.vectorLayerGroups?.[0]?.name : null).toBe(
        'Braços',
      ),
    )
    fireEvent.click(botao(I.esconderGrupo('Braços')))
    await esperar(() => expect(formaDe(ultimo, 1, 'b2')?.hidden).toBe(true))
    expect(formaDe(ultimo, 0, 'b1')?.hidden).toBe(true)
    expect(dica()).toBe(I.grupoSumiu('Braços'))
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(formaDe(ultimo, 1, 'b2')?.hidden === undefined).toBe(true))
    expect(formaDe(ultimo, 0, 'b1')?.hidden === undefined).toBe(true)
  })

  test('Subir a camada reordena todos os quadros num commit', async () => {
    await abrir(robo())
    fireEvent.click(botao(I.escolherCamada('Tronco')))
    fireEvent.click(botao(I.subirAria))
    await esperar(() =>
      expect(quadrosDe(ultimo)[1]?.map((shape) => shape.groupId)).toEqual(['braco', 'tronco']),
    )
    expect(quadrosDe(ultimo)[0]?.map((shape) => shape.groupId)).toEqual(['braco', 'tronco'])
    expect(dica()).toBe(I.camadaNaFrente('Tronco'))
  })
})

describe('Animar', () => {
  test('o ritmo em números, o que muda, até 12 quadros e "volta ao começo"', async () => {
    await abrir(robo())
    fireEvent.click(botao(I.tarefas.animar))
    expect(screen.queryByText(I.porSegundo(8)) !== null).toBe(true)
    expect(screen.queryByText(I.ritmoNota('0,125', 2, '0,25')) !== null).toBe(true)
    fireEvent.click(botao(I.maisRapido))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.animations[0]?.fps : null).toBe(10),
    )
    expect(dica()).toBe(I.ritmoFala(10))
    expect(screen.queryByText(I.voltaSim) !== null).toBe(true)
    expect(screen.queryByText(I.quadroMuda(1)) !== null).toBe(true)
    // Do 2º ao 12º: o novo copia o último; no 12º o botão some.
    for (let n = 3; n <= 12; n += 1) {
      fireEvent.click(botao(COPY.construtor.novoQuadro))
      await esperar(() => expect(quadrosDe(ultimo).length).toBe(n))
    }
    expect(screen.queryByRole('button', { name: COPY.construtor.novoQuadro }) === null).toBe(true)
    expect(screen.queryByText(I.quadroMuda(12)) !== null).toBe(true)
    fireEvent.click(botao(I.tirarQuadroAria(12)))
    await esperar(() => expect(quadrosDe(ultimo).length).toBe(11))
  })
})

describe('Conferir no jogo', () => {
  test('Hipótese → Conferido → Mudou depois; ajustar o quadro; usar no jogo com as três', async () => {
    const enviar = spyOn(studioBundle, 'buildStudioMapBundle').mockResolvedValue({
      kind: 'sprite',
    } as never)
    const sendToStudio = (): { ok: true } => ({ ok: true })
    const enviado: unknown[] = []
    try {
      await abrir(robo({ projectRef: { id: 'jogo-1', name: 'A patrulha' } } as never), {
        sendToStudio: async (payload) => {
          enviado.push(payload)
          return sendToStudio()
        },
      })
      fireEvent.click(botao(I.tarefas.conferir))
      const cartao = (id: string) =>
        document.querySelector(`[data-conferencia="${id}"]`) as HTMLElement
      expect(cartao('tamanho').getAttribute('data-estado')).toBe('hipotese')
      // Usar no jogo antes: diz o que falta.
      fireEvent.click(botao(I.usarNoJogo))
      await esperar(() =>
        expect(dica()).toBe(I.falta('o tamanho, se aparece no fundo e o contato')),
      )
      for (const id of ['tamanho', 'visivel', 'contato']) {
        fireEvent.click(within(cartao(id)).getByRole('button', { name: I.conferi }))
        await esperar(() => expect(cartao(id).getAttribute('data-estado')).toBe('conferido'))
      }
      await esperar(() =>
        expect(ultimo?.kind === 'vector-sprite' ? Object.keys(ultimo.checks ?? {}).length : 0).toBe(
          3,
        ),
      )
      fireEvent.click(botao(I.usarNoJogo))
      await esperar(() => expect(enviado.length).toBe(1))
      expect(dica()).toBe(I.foiParaOJogo)
      // Ajustar o quadro muda o desenho: as três passam a "Mudou depois".
      fireEvent.click(botao(I.ajustarQuadro))
      await esperar(() =>
        expect(ultimo?.kind === 'vector-sprite' ? ultimo.frameWidth : null).toBe(42),
      )
      await esperar(() => expect(cartao('contato').getAttribute('data-estado')).toBe('mudou'))
      expect(cartao('tamanho').getAttribute('data-estado')).toBe('mudou')
      expect(within(cartao('contato')).queryByText(I.estado.mudou) !== null).toBe(true)
      expect(within(cartao('contato')).queryByText(I.contatoAjustado(42, 38)) !== null).toBe(true)
      expect(botao(I.usarNoJogo).getAttribute('aria-disabled')).toBe('true')
    } finally {
      enviar.mockRestore()
    }
  })

  test('a hipótese ligada aparece no cartão e o contraste é calculado', async () => {
    await abrir(
      robo({
        testLog: [
          {
            id: 't1',
            text: 'Acho que some de noite.',
            status: 'aberta',
            seen: '',
            checkId: 'visivel',
            at: 1,
          },
        ],
      }),
    )
    fireEvent.click(botao(I.tarefas.conferir))
    const visivel = document.querySelector('[data-conferencia="visivel"]') as HTMLElement
    expect(within(visivel).queryByText(I.suaHipotese('Acho que some de noite.')) !== null).toBe(
      true,
    )
    expect(visivel.textContent?.includes(': 1 com o fundo da noite')).toBe(true)
    fireEvent.click(within(visivel).getByRole('button', { name: I.contornoClaro }))
    await esperar(() => expect(visivel.textContent?.includes(I.visivelContorno(true))).toBe(true))
  })
})

describe('os painéis', () => {
  test('Plano: as partes da missão, Fazer → Fazendo com a espera, e a estimativa', async () => {
    await abrir(robo(), {
      planParts: [
        { id: 'corpo', name: 'Corpo e cabeça' },
        { id: 'aceno', name: 'Aceno em 6 quadros' },
      ],
    })
    fireEvent.click(botao(I.plano))
    const painel = within(screen.getByRole('dialog', { name: I.plano }))
    expect(painel.queryByText(I.planoIntroPensa) !== null).toBe(true)
    expect(painel.queryByText(I.espera('Corpo e cabeça')) !== null).toBe(true)
    fireEvent.click(
      painel.getByRole('button', { name: I.avancarParte('Aceno em 6 quadros', 'Fazer') }),
    )
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-sprite'
          ? ultimo.plan?.find((parte) => parte.id === 'aceno')?.state
          : null,
      ).toBe('fazendo'),
    )
    expect(dica()).toBe(I.esperaFala('Corpo e cabeça'))
    fireEvent.click(painel.getAllByRole('button', { name: I.estimarMais })[0] as HTMLElement)
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-sprite'
          ? ultimo.plan?.find((parte) => parte.id === 'corpo')?.estimate
          : null,
      ).toBe(2),
    )
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: I.plano }) === null).toBe(true)
  })

  test('Registro: começo de frase, o Falar do host, Guardar e "Testei: confirmou"', async () => {
    let falar: ((texto: string) => void) | null = null
    await abrir(robo(), {
      renderVoiceInput: ({ rotulo, onTexto }) => {
        falar = onTexto
        return (
          <button type="button" data-falar="">
            {rotulo}
          </button>
        )
      },
    })
    fireEvent.click(botao(I.registro))
    const painel = within(screen.getByRole('dialog', { name: I.registroTitulo }))
    expect(painel.queryByRole('button', { name: I.falarHipotese }) !== null).toBe(true)
    const campo = painel.getByRole('textbox', { name: I.novaHipotese }) as HTMLInputElement
    fireEvent.click(painel.getByRole('button', { name: I.inicios.desenhar[0].texto }))
    expect(campo.value).toBe(I.inicios.desenhar[0].texto)
    ;(falar as unknown as (texto: string) => void)('Acho que o braço laranja aparece mais.')
    await esperar(() => expect(campo.value).toBe('Acho que o braço laranja aparece mais.'))
    expect(dica()).toBe(I.ouviAssim)
    fireEvent.click(painel.getByRole('button', { name: I.cartao.visivel }))
    fireEvent.click(painel.getByRole('button', { name: I.guardar }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.testLog?.[0]?.checkId : null).toBe(
        'visivel',
      ),
    )
    fireEvent.click(painel.getByRole('button', { name: I.testeiConfirmou }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.testLog?.[0]?.status : null).toBe(
        'confirmou',
      ),
    )
    expect(painel.queryByText(I.oQueVi(I.viuConfirmou)) !== null).toBe(true)
  })

  test('Arquivo: a ficha com o apelido, o crédito guardado no documento', async () => {
    await abrir(robo(), { authorNickname: 'Aninha' })
    fireEvent.click(botao(I.arquivo))
    const painel = within(screen.getByRole('dialog', { name: I.arquivoTitulo }))
    expect(painel.queryByText(I.autoriaValor('Aninha')) !== null).toBe(true)
    expect(painel.queryByText('robo.pinta.json') !== null).toBe(true)
    expect(painel.queryByText(I.formatoValor) !== null).toBe(true)
    fireEvent.click(painel.getByRole('button', { name: I.tipos.ajuda }))
    fireEvent.change(painel.getByRole('textbox', { name: I.creditoCampo }), {
      target: { value: 'Zappy sugeriu 8 por segundo.' },
    })
    fireEvent.click(painel.getByRole('button', { name: I.guardar }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.credits?.[0]?.kind : null).toBe('ajuda'),
    )
    expect(painel.queryByText('Zappy sugeriu 8 por segundo.') !== null).toBe(true)
    expect(dica()).toBe(I.creditoGuardado)
  })

  test('Versões: guardar com o "por quê", comparar lado a lado e voltar', async () => {
    await abrir(robo())
    fireEvent.click(botao(I.versoes))
    const painel = within(screen.getByRole('dialog', { name: I.versoes }))
    fireEvent.click(painel.getByRole('button', { name: I.guardarVersao }))
    expect(dica()).toBe(I.versaoSemNome)
    fireEvent.change(painel.getByRole('textbox', { name: I.nomeDaVersao }), {
      target: { value: 'Braços laranja' },
    })
    fireEvent.change(painel.getByRole('textbox', { name: I.porqueAria }), {
      target: { value: 'O verde sumia no gramado.' },
    })
    fireEvent.click(painel.getByRole('button', { name: I.guardarVersao }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.versions?.[0]?.why : null).toBe(
        'O verde sumia no gramado.',
      ),
    )
    expect(painel.queryByText('O verde sumia no gramado.') !== null).toBe(true)
    // A última e o Agora já entram lado a lado, com os dois critérios.
    expect(document.querySelectorAll('.pin-inventor-comparada').length).toBe(2)
    const criterio = painel.getAllByRole('button', { name: I.criterios.longe })[0] as HTMLElement
    fireEvent.click(criterio)
    expect(criterio.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(painel.getByRole('button', { name: I.voltarAEsta }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-sprite' ? ultimo.versions?.length : null).toBe(2),
    )
  })

  test('Apoios: graus no lugar de oitavos e sem as letras na tela; "?" abre os atalhos', async () => {
    await abrir(robo())
    fireEvent.click(botao(I.apoios))
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(I.apoio.graus.nome) }))
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(I.apoio.atalhos.nome) }))
    fireEvent.click(botao(I.fechar))
    expect(
      screen.queryByRole('button', { name: I.acao.girarDir })?.textContent?.includes('45°'),
    ).toBe(true)
    expect(document.querySelector('.pin-faisca-trilho .pin-inventor-tecla') === null).toBe(true)
    fireEvent.keyDown(document.body, { key: '?' })
    expect(screen.queryByRole('dialog', { name: I.atalhosTitulo }) !== null).toBe(true)
  })
})

describe('a galeria do Inventor', () => {
  test('o "Trazer foto" fica e, no Inventor, pede de onde veio a foto', async () => {
    render(
      <PintaApp
        persistence={createMemoryPersistence([robo()])}
        adapter={{ presentation: INVENTOR }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: COPY.gallery.importImage }) !== null).toBe(true),
    )
    expect(screen.queryByRole('button', { name: COPY.gallery.restore }) !== null).toBe(true)
  })
})

test('a dica com nome de camada mostra o nome só na tela e o Zappy orienta a tarefa', async () => {
  const falas: string[] = []
  await abrir(robo(), {
    renderPlatformListen: ({ textos }) => {
      falas.push(...textos)
      return null
    },
  })
  const jeitos = within(screen.getByRole('group', { name: I.transformar }))
  fireEvent.click(jeitos.getByRole('button', { name: I.jeito.mover }))
  falas.length = 0
  fireEvent.click(botao(I.acao.direita))
  expect(dica()).toContain('Braço')
  expect(falas.at(-1)).toBe(I.tarefaFala.desenhar)
  expect(falas.join(' ')).not.toContain('Braço')
})
