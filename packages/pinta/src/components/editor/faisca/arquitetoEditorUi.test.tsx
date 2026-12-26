/**
 * O Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Arquiteto"): o
 * portão (só com `ARQUITETO_FORMATO.grava`, no vetor; na aula só com `FAIXA_NA_AULA.liga`), a
 * barra e o trilho com os nomes e as letras comuns, a carta da ferramenta nova, as tarefas
 * Desenhar | Comparar | Conferir | Estados, os contextos com o contraste medido, os critérios
 * (Conferido, Não passou, Mudou depois), as cores com nome (recolorir num desfazer), as decisões e
 * o modo aula.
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
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import {
  ARQUITETO_FORMATO,
  FAIXA_NA_AULA,
  FAIXA_NO_PIXEL,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PAINEIS_DA_FERRAMENTA } from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
import { chaveDasSetas, lerContexto } from './arquiteto'
import { ARQUITETO_COPY as A } from './arquitetoCopy'

// Cada mudança do documento espera o autosave e o `onChange` do host.
setDefaultTimeout(20_000)

const ARQUITETO = creatorPedagogicalPresentation('pinta', 'arquiteto')
const gravaAntes = ARQUITETO_FORMATO.grava
const naAulaAntes = FAIXA_NA_AULA.liga
const noPixelAntes = FAIXA_NO_PIXEL.liga

beforeAll(() => {
  ARQUITETO_FORMATO.grava = true
})
afterAll(() => {
  ARQUITETO_FORMATO.grava = gravaAntes
})
beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  ARQUITETO_FORMATO.grava = true
  FAIXA_NA_AULA.liga = naAulaAntes
  FAIXA_NO_PIXEL.liga = noPixelAntes
})

const AMARELO = '#ffc02e'

function retangulo(id: string, cor: string, x = 10, grupo = 'capa'): VectorShape {
  return {
    ...makeRect({ x, y: 10 }, { x: x + 40, y: 60 }, { ...DEFAULT_STYLE, fill: cor, stroke: null }),
    id,
    groupId: grupo,
  } as VectorShape
}

const CORES: ArquitetoWork = { cores: [{ id: 'capa', nome: 'Capa', cor: AMARELO }] }

function cenario(shapes: VectorShape[], arquiteto?: ArquitetoWork): VectorBackgroundAsset {
  return {
    ...createVectorBackgroundAsset({ name: 'torre', width: 120, height: 120 }),
    shapes,
    vectorLayers: [{ id: 'capa', name: 'Capa' }],
    ...(arquiteto ? { arquiteto } : {}),
  } as VectorBackgroundAsset
}

/** A guardiã de 64 com dois quadros, a capa amarela em cada um. */
function guardia(arquiteto?: ArquitetoWork): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('personagem sem animação')
  return {
    ...asset,
    animations: [{ ...base, frames: [[retangulo('a1', AMARELO)], [retangulo('a2', AMARELO, 14)]] }],
    vectorLayers: [{ id: 'capa', name: 'Capa' }],
    ...(arquiteto ? { arquiteto } : {}),
  } as VectorSpriteAsset
}

/**
 * A guardiã com dois estados: Parado com 4 quadros (o 3º fora do lugar: a capa salta 38 px) e
 * Andando com um quadro.
 */
function guardiaComEstados(arquiteto?: ArquitetoWork): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('personagem sem animação')
  const em = (x: number, n: number) => [retangulo(`c${n}`, AMARELO, x)]
  return {
    ...asset,
    animations: [
      { ...base, id: 'parado', name: 'Parado', frames: [em(0, 1), em(2, 2), em(40, 3), em(2, 4)] },
      { ...base, id: 'andando', name: 'Andando', frames: [em(0, 5)] },
    ],
    vectorLayers: [{ id: 'capa', name: 'Capa' }],
    ...(arquiteto ? { arquiteto } : {}),
  } as VectorSpriteAsset
}

/** O desenho de cada edição (o `onChange` do host). */
let ultimo: PintaAsset | null = null
const trabalho = () =>
  ultimo && 'arquiteto' in ultimo ? (ultimo.arquiteto as ArquitetoWork | undefined) : undefined
const quadrosDe = (asset: PintaAsset | null) =>
  asset?.kind === 'vector-sprite'
    ? asset.animations[0]?.frames.map((frame) => frame.map((shape) => shape.fill))
    : null

async function abrir(asset: PintaAsset, adapter: Partial<PintaHostAdapter> = {}) {
  ultimo = null
  render(
    <PintaApp
      persistence={createMemoryPersistence([asset])}
      adapter={{
        presentation: ARQUITETO,
        initialAssetId: asset.id,
        onChange: (next) => {
          ultimo = next
        },
        ...adapter,
      }}
    />,
  )
  await waitFor(() => expect(document.querySelector('.pin-faisca--arquiteto') !== null).toBe(true))
}

const trilho = () => within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
const tarefas = () => within(screen.getByRole('group', { name: A.tarefa }))
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement
const dica = () => document.querySelector('.kz-rodape-da-ferramenta > p')?.textContent
const esperar = (fn: () => void) => waitFor(fn, { timeout: 4000 })

test('o mesmo desenho reabre nas sete faixas e chega intacto ao editor comum', async () => {
  const source = cenario([retangulo('a', AMARELO)])
  const saved = structuredClone(source)
  const persistence = createMemoryPersistence([source])
  for (const band of AGE_BANDS) {
    const view = render(
      <PintaApp
        persistence={persistence}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', band),
          initialAssetId: source.id,
        }}
      />,
    )
    try {
      if (band === 'realizador') {
        await screen.findByRole('toolbar', { name: COPY.a11y.tools })
        const more = screen.getByRole('button', { name: 'Recolher ferramentas' })
        expect(more.getAttribute('aria-expanded')).toBe('true')
        fireEvent.click(more)
        fireEvent.click(screen.getByRole('button', { name: 'Mais ferramentas' }))
        expect(screen.getByRole('button', { name: 'Recolher ferramentas' })).toBeTruthy()
      } else {
        const selector = band === 'faisca' ? '.pin-faisca' : `.pin-faisca--${band}`
        await waitFor(() => expect(view.container.querySelector(selector)).not.toBeNull())
      }
    } finally {
      view.unmount()
    }
    expect(await persistence.listAllAssets()).toEqual([saved])
  }
})

describe('o portão do Arquiteto', () => {
  test('com o formato ligado: a barra, as tarefas e o trilho com as letras comuns', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    for (const nome of (['decisoes', 'versoes', 'arquivo', 'apoios'] as const).map(
      (id) => PAINEIS_DA_FERRAMENTA[id].nome,
    ))
      expect(screen.queryByRole('button', { name: nome }) !== null).toBe(true)
    for (const nome of Object.values(A.tarefas))
      expect(tarefas().queryByRole('button', { name: new RegExp(`^${nome}$`) }) !== null).toBe(true)
    const botoes = trilho().getAllByRole('button')
    expect(botoes.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual([
      'V',
      'A',
      'B',
      'P',
      'L',
      'U',
      'T',
      'G',
      null,
      null,
      'E',
      'I',
      'H',
    ])
    // As novas desta faixa levam a marca até a primeira vez (no nome acessível também).
    const novas = botoes.filter((b) => b.querySelector('.kz-instrumento__novo') !== null)
    expect(novas.map((b) => b.textContent?.replace(A.novaSr, '').replace(/[A-Z]$/, ''))).toEqual([
      'Pontos',
      'Caneta',
      'Texto',
      'Degradê',
      'Misturar',
    ])
    expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('button', { name: COPY.faisca.done }) !== null).toBe(true)
  })

  test('com o formato desligado (passo A) o Arquiteto segue no editor comum; o pixel também', async () => {
    ARQUITETO_FORMATO.grava = false
    // O pixel da faixa tem a casca própria com `FAIXA_NO_PIXEL` (`pixel/faiscaPixelEditorUi`).
    FAIXA_NO_PIXEL.liga = false
    const asset = cenario([])
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: ARQUITETO, initialAssetId: asset.id }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('img', { name: COPY.a11y.drawArea }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--arquiteto') === null).toBe(true)
    cleanup()
    ARQUITETO_FORMATO.grava = true
    const pixel = createPixelSpriteAsset({ name: 'pixel', frameSize: 32 })
    render(
      <PintaApp
        persistence={createMemoryPersistence([pixel])}
        adapter={{ presentation: ARQUITETO, initialAssetId: pixel.id }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--arquiteto') === null).toBe(true)
  })

  test('a ferramenta nova abre a carta; "Usar no desenho" tira a marca e lembra', async () => {
    await abrir(cenario([]))
    fireEvent.click(
      trilho().getByRole('button', { name: new RegExp(`^${A.novidade.caneta.titulo}`) }),
    )
    const carta = screen.getByRole('dialog', { name: A.novidade.caneta.titulo })
    expect(within(carta).queryByText(A.novidade.caneta.faz) !== null).toBe(true)
    expect(within(carta).queryByRole('button', { name: A.experimentar }) !== null).toBe(true)
    fireEvent.click(within(carta).getByRole('button', { name: A.usarNoDesenho }))
    expect(screen.queryByRole('dialog', { name: A.novidade.caneta.titulo }) === null).toBe(true)
    expect(dica()).toBe(A.usarFala)
    const caneta = trilho().getByRole('button', { name: 'Caneta' })
    expect(caneta.getAttribute('aria-pressed')).toBe('true')
    expect(caneta.querySelector('.kz-instrumento__novo') === null).toBe(true)
    expect(localStorage.getItem('sz:pinta:arquiteto:usadas')).toBe('["caneta"]')
  })
})

describe('as ferramentas novas na escolha', () => {
  test('Misturar une as duas formas escolhidas num commit; Degradê pinta a escolhida', async () => {
    await abrir(cenario([retangulo('a', AMARELO, 10), retangulo('b', '#1b5cf3', 30)]))
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(`^${A.tool.misturar}`) }))
    fireEvent.click(botao(A.usarNoDesenho))
    const jeitos = within(screen.getByRole('group', { name: A.misturarAria }))
    fireEvent.click(jeitos.getByRole('button', { name: A.misturar.unir }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-background' ? ultimo.shapes.length : 0).toBe(1),
    )
    expect(dica()).toBe(A.misturarFeito)
    fireEvent.click(trilho().getByRole('button', { name: new RegExp(`^${A.tool.degrade}`) }))
    fireEvent.click(botao(A.usarNoDesenho))
    const degrade = within(screen.getByRole('group', { name: A.degradeAria }))
    fireEvent.click(degrade.getByRole('button', { name: A.degradePresets.vertical }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-background' ? typeof ultimo.shapes[0]?.fill : 'string').toBe(
        'object',
      ),
    )
    expect(dica()).toBe(A.degradeFeito)
  })
})

describe('as tarefas', () => {
  test('cada tarefa troca a coluna e a frase do Zappy (frase fixa da plataforma)', async () => {
    await abrir(guardia())
    for (const id of ['comparar', 'conferir', 'estados', 'desenhar'] as const) {
      fireEvent.click(tarefas().getByRole('button', { name: A.tarefas[id] }))
      expect(screen.queryByRole('complementary', { name: A.colunaDa[id] }) !== null).toBe(true)
      expect(dica()).toBe(A.tarefaFala[id])
    }
  })

  test('Comparar sem critérios leva à criação do primeiro em vez de declarar empate', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.comparar }))
    fireEvent.click(screen.getAllByRole('button', { name: A.fazerAlternativa })[0] as HTMLElement)
    await esperar(() => expect(trabalho()?.comparacao?.b).toBe('agora'))
    expect(screen.queryByText(A.placarEmpate)).toBeNull()
    fireEvent.click(botao(A.novoCriterio))
    expect(screen.getByText(A.meusCriterios)).toBeTruthy()
  })

  test('Comparar: "Fazer uma alternativa", julgar e "Ficar com a A" vão para o diário', async () => {
    await abrir(
      cenario([retangulo('a', AMARELO)], {
        criterios: [
          {
            id: 'k1',
            nome: 'Lê-se no ícone',
            contexto: 'icone',
            estado: 'hipotese',
            evidencia: '',
            impressao: null,
          },
        ],
      }),
    )
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.comparar }))
    fireEvent.click(screen.getAllByRole('button', { name: A.fazerAlternativa })[0] as HTMLElement)
    await esperar(() => expect(trabalho()?.comparacao?.b).toBe('agora'))
    expect(ultimo?.kind === 'vector-background' ? ultimo.versions?.length : 0).toBe(1)
    expect(screen.queryByRole('region', { name: A.alternativaAria('A') }) !== null).toBe(true)
    expect(screen.queryByRole('region', { name: A.alternativaAria('B') }) !== null).toBe(true)
    const julgar = within(screen.getByRole('group', { name: 'Lê-se no ícone' }))
    fireEvent.click(julgar.getByRole('button', { name: 'Empate' }))
    await esperar(() => expect(trabalho()?.comparacao?.notas.k1).toBe('E'))
    expect(screen.getByText(A.placarEmpate)).toBeTruthy()
    expect(botao(A.novoCriterio).hasAttribute('disabled')).toBe(false)
    expect(trabalho()?.comparacao?.escolhida).toBeNull()
    fireEvent.click(julgar.getByRole('button', { name: 'A' }))
    await esperar(() => expect(trabalho()?.comparacao?.notas.k1).toBe('A'))
    expect(screen.getByText(A.placar(1, 0, 0, 0)).getAttribute('role')).toBe('status')
    fireEvent.click(botao(A.ficarCom('A')))
    await esperar(() => expect(trabalho()?.comparacao?.escolhida).toBe('A'))
    expect(trabalho()?.decisoes?.[0]?.decidi).toBe(A.decidiFicar('A'))
    expect(dica()).toBe(A.ficouFala('A'))
  })

  test('Estados: um estado novo com nome num commit; o cenário não tem estados', async () => {
    await abrir(guardia())
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.estados }))
    fireEvent.change(screen.getByRole('textbox', { name: A.nomeDoEstado }), {
      target: { value: 'Pulando' },
    })
    fireEvent.click(botao(A.novoEstado))
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-sprite' ? ultimo.animations.map((item) => item.name).at(-1) : null,
      ).toBe('Pulando'),
    )
    expect(dica()).toBe(A.estadoCriado('Pulando'))
    expect(screen.queryByText(A.salto(2, 1)) === null).toBe(true)
  })

  test('Estados: "Suavizar o quadro" põe a capa no meio do caminho num desfazer', async () => {
    await abrir(guardiaComEstados())
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.estados }))
    expect(screen.queryByText(A.salto(2, 3)) !== null).toBe(true)
    const xDoQuadro3 = () =>
      ultimo?.kind === 'vector-sprite'
        ? (ultimo.animations[0]?.frames[2]?.[0] as { x?: number } | undefined)?.x
        : null
    fireEvent.click(botao(A.suavizar(3)))
    await esperar(() => expect(xDoQuadro3()).toBe(2))
    expect(dica()).toBe(A.suavizado(3, true))
    await esperar(() => expect(screen.queryByText(A.semSalto) !== null).toBe(true))
    expect(screen.queryByRole('button', { name: A.suavizar(3) }) === null).toBe(true)
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(xDoQuadro3()).toBe(40))
  })

  test('Estados: Ver mexer e Papel de seda ficam na fila de quadros', async () => {
    await abrir(guardia())
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.estados }))
    const fila = within(screen.getByRole('region', { name: COPY.construtor.quadros }))
    const seda = fila.getByRole('button', { name: COPY.construtor.papelDeSeda })
    const antes = seda.getAttribute('aria-pressed')
    fireEvent.click(seda)
    expect(seda.getAttribute('aria-pressed')).not.toBe(antes)
    fireEvent.click(fila.getByRole('button', { name: COPY.inventor.verMexer }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) !== null).toBe(true)
    // Trocar de tarefa para o desenho.
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.desenhar }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) === null).toBe(true)
  })

  test('Estados: a seta vai para o documento num commit; um Desfazer a tira', async () => {
    await abrir(guardiaComEstados())
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.estados }))
    expect(screen.queryByText(A.semSetas) !== null).toBe(true)
    fireEvent.change(screen.getByRole('combobox', { name: A.de }), { target: { value: 'parado' } })
    fireEvent.change(screen.getByRole('combobox', { name: A.para }), {
      target: { value: 'andando' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: A.quando }), {
      target: { value: 'quando anda' },
    })
    fireEvent.click(botao(A.guardarSeta))
    await esperar(() =>
      expect(trabalho()?.setas?.map(({ de, para, quando }) => ({ de, para, quando }))).toEqual([
        { de: 'parado', para: 'andando', quando: 'quando anda' },
      ]),
    )
    expect(dica()).toBe(A.setaGuardada)
    // Nada no aparelho: a seta mora no desenho.
    expect(localStorage.getItem(chaveDasSetas(ultimo?.id ?? ''))).toBeNull()
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(trabalho()?.setas).toBeUndefined())
    await esperar(() => expect(screen.queryByText(A.semSetas) !== null).toBe(true))
  })

  test('Estados: as setas antigas do aparelho aparecem e vão ao documento no primeiro commit', async () => {
    const asset = guardiaComEstados()
    localStorage.setItem(
      chaveDasSetas(asset.id),
      JSON.stringify([{ de: 'parado', para: 'andando', quando: 'quando anda' }]),
    )
    await abrir(asset)
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.estados }))
    expect(screen.queryByText('quando anda') !== null).toBe(true)
    // Abrir não grava nada.
    expect(ultimo === null).toBe(true)
    expect(localStorage.getItem(chaveDasSetas(asset.id)) !== null).toBe(true)
    // O primeiro commit (um estado novo) leva as setas junto.
    fireEvent.change(screen.getByRole('textbox', { name: A.nomeDoEstado }), {
      target: { value: 'Pulando' },
    })
    fireEvent.click(botao(A.novoEstado))
    await esperar(() => expect(trabalho()?.setas?.[0]?.quando).toBe('quando anda'))
    expect(ultimo?.kind === 'vector-sprite' ? ultimo.animations.length : 0).toBe(3)
    await esperar(() => expect(localStorage.getItem(chaveDasSetas(asset.id))).toBeNull())
  })

  test('Estados: um commit fora da tela (guardar uma versão) também leva as setas antigas', async () => {
    const asset = guardiaComEstados()
    localStorage.setItem(
      chaveDasSetas(asset.id),
      JSON.stringify([{ de: 'andando', para: 'parado', quando: 'quando para' }]),
    )
    await abrir(asset)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.versoes.nome))
    fireEvent.change(screen.getByRole('textbox', { name: COPY.inventor.nomeDaVersao }), {
      target: { value: 'Antes da capa' },
    })
    fireEvent.click(botao(COPY.inventor.guardarVersao))
    await esperar(() => expect(trabalho()?.setas?.[0]?.quando).toBe('quando para'))
    expect(ultimo?.kind === 'vector-sprite' ? ultimo.versions?.length : 0).toBe(1)
    await esperar(() => expect(localStorage.getItem(chaveDasSetas(asset.id))).toBeNull())
  })
})

function sugestaoPara(contexto: 'noite' | 'icone') {
  const sugestao = A.sugestao.find((item) => item.contexto === contexto)
  if (!sugestao) throw new Error(`Falta sugestão para ${contexto}`)
  return sugestao
}

describe('Conferir em contextos', () => {
  test('o palco mostra cada contexto ligado com o contraste medido; a tritanopia só pelo apoio', async () => {
    const shapes = [retangulo('a', AMARELO)]
    await abrir(cenario(shapes))
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    const contextos = () =>
      [...document.querySelectorAll('.pin-arquiteto-contexto')].map((li) =>
        li.getAttribute('data-contexto'),
      )
    expect(contextos()).toEqual(['dia', 'noite', 'icone', 'semcor', 'silhueta'])
    // O contraste da cor principal com o céu, medido (amarelo some de dia e aparece de noite).
    const dia = lerContexto('dia', shapes)
    const noite = lerContexto('noite', shapes)
    expect(dia.selo).toBe('naoPassa')
    expect(noite.selo).toBe('passa')
    const rotuloDia = document.querySelector('[data-contexto="dia"]')?.getAttribute('aria-label')
    expect(rotuloDia).toBe(`${A.contextoAria(A.contexto.dia)}. ${A.selo.naoPassa}. ${dia.nota}`)
    expect(rotuloDia?.includes(': 1')).toBe(true)
    const pilulas = within(screen.getByRole('group', { name: A.contextosNoPalco }))
    expect(pilulas.queryByRole('button', { name: A.contexto.tritanopia }) === null).toBe(true)
    fireEvent.click(pilulas.getByRole('button', { name: A.contexto.deuteranopia }))
    expect(contextos()).toContain('deuteranopia')
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(A.apoioTritanopia.nome) }))
    fireEvent.click(botao(COPY.construtor.fechar))
    fireEvent.click(pilulas.getByRole('button', { name: A.contexto.tritanopia }))
    expect(contextos()).toContain('tritanopia')
  })

  test('o critério medido: Conferido com a evidência; o desenho muda e vira "Mudou depois"', async () => {
    await abrir(cenario([retangulo('a', AMARELO)], CORES))
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    const sugestao = sugestaoPara('noite')
    fireEvent.click(botao(sugestao.nome))
    await esperar(() => expect(trabalho()?.criterios?.[0]?.nome).toBe(sugestao.nome))
    // Sem a noite ligada, pede para ligar.
    const pilulas = within(screen.getByRole('group', { name: A.contextosNoPalco }))
    fireEvent.click(pilulas.getByRole('button', { name: A.contexto.noite }))
    fireEvent.click(botao(`${A.marcarConferido}: ${sugestao.nome}`))
    expect(dica()).toBe(A.ligueOContexto(A.contexto.noite))
    fireEvent.click(pilulas.getByRole('button', { name: A.contexto.noite }))
    fireEvent.click(botao(`${A.marcarConferido}: ${sugestao.nome}`))
    await esperar(() => expect(trabalho()?.criterios?.[0]?.estado).toBe('conferido'))
    expect(trabalho()?.criterios?.[0]?.evidencia).toBe(
      lerContexto('noite', [retangulo('a', AMARELO)]).nota,
    )
    const chip = () => document.querySelector('.pin-arquiteto-criterio .pin-inventor-chip')
    await esperar(() => expect(chip()?.textContent).toBe(A.criterioEstado.conferido))
    // Trocar a cor com nome muda o desenho: o critério pede conferir de novo.
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.desenhar }))
    fireEvent.click(botao(A.usarCor('Capa')))
    const troca = within(screen.getByRole('group', { name: A.trocarCor('Capa') }))
    fireEvent.click(troca.getByRole('button', { name: COPY.faisca.color.branco }))
    await esperar(() =>
      expect(ultimo?.kind === 'vector-background' ? ultimo.shapes[0]?.fill : null).toBe('#ffffff'),
    )
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    await esperar(() => expect(chip()?.textContent).toBe(A.criterioEstado.mudou))
  })

  test('o critério de olhar: "Não passou" guarda o que a pessoa viu', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    fireEvent.change(screen.getByRole('textbox', { name: A.nomeDoCriterio }), {
      target: { value: 'Reconhece-se de longe' },
    })
    fireEvent.change(screen.getByRole('combobox', { name: A.contextoDoCriterio }), {
      target: { value: 'icone' },
    })
    fireEvent.click(botao(A.guardarCriterio))
    await esperar(() => expect(trabalho()?.criterios?.[0]?.contexto).toBe('icone'))
    fireEvent.click(botao(`${A.naoPassouBotao}: Reconhece-se de longe`))
    await esperar(() => expect(trabalho()?.criterios?.[0]?.estado).toBe('naoPassou'))
    expect(trabalho()?.criterios?.[0]?.evidencia).toBe(A.evidenciaOlhei(A.contexto.icone))
    // O nome do critério é da criança: a frase não vai à voz (o Ouvir lê a da tarefa).
    expect(dica()).toBe(A.naoPassouFala('Reconhece-se de longe'))
  })
})

describe('Usar no jogo', () => {
  test('diz o que falta; com os critérios conferidos, envia ao Estúdio', async () => {
    const enviar = spyOn(studioBundle, 'buildStudioMapBundle').mockResolvedValue({
      kind: 'sprite',
    } as never)
    const enviado: unknown[] = []
    try {
      await abrir(
        { ...cenario([retangulo('a', AMARELO)]), projectRef: { id: 'jogo-1', name: 'A fase' } },
        {
          sendToStudio: async (payload) => {
            enviado.push(payload)
            return { ok: true }
          },
        },
      )
      fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
      const usar = () => botao(A.usarNoJogo)
      expect(usar().getAttribute('aria-disabled')).toBe('true')
      fireEvent.click(usar())
      await esperar(() => expect(dica()).toBe(A.usarSemCriterios))
      const noite = sugestaoPara('noite')
      fireEvent.click(botao(noite.nome))
      await esperar(() => expect(trabalho()?.criterios?.length).toBe(1))
      fireEvent.click(usar())
      await esperar(() => expect(dica()).toBe(A.usarFaltam(1)))
      expect(enviado.length).toBe(0)
      fireEvent.click(botao(`${A.marcarConferido}: ${noite.nome}`))
      await esperar(() => expect(trabalho()?.criterios?.[0]?.estado).toBe('conferido'))
      await esperar(() => expect(usar().getAttribute('aria-disabled')).toBe('false'))
      fireEvent.click(usar())
      await esperar(() => expect(enviado.length).toBe(1))
      expect(dica()).toBe(COPY.inventor.foiParaOJogo)
      // A criança pode continuar editando enquanto o pacote está sendo montado.
      let liberar!: () => void
      const pendente = new Promise<void>((resolve) => {
        liberar = resolve
      })
      enviar.mockImplementationOnce(async () => {
        await pendente
        return { kind: 'sprite' } as never
      })
      fireEvent.click(usar())
      await esperar(() => expect(enviar.mock.calls.length).toBe(2))
      const icone = sugestaoPara('icone')
      fireEvent.click(botao(icone.nome))
      await esperar(() => expect(trabalho()?.criterios?.length).toBe(2))
      liberar()
      await esperar(() => expect(dica()).toBe(COPY.inventor.mudouNoEnvio))
      expect(enviado.length).toBe(1)
      // Um critério que não passou segura o envio (o nome é da criança: fora da voz).
      fireEvent.click(botao(`${A.naoPassouBotao}: ${icone.nome}`))
      await esperar(() => expect(trabalho()?.criterios?.[1]?.estado).toBe('naoPassou'))
      fireEvent.click(usar())
      await esperar(() => expect(dica()).toBe(A.usarNaoPassou(icone.nome)))
      expect(enviado.length).toBe(1)
    } finally {
      enviar.mockRestore()
    }
  })

  test('desenho fora de um jogo do Pensa: avisa e não envia', async () => {
    const noite = sugestaoPara('noite')
    const sendToStudio = mock(async () => ({ ok: true as const }))
    await abrir(
      cenario([retangulo('a', AMARELO)], {
        criterios: [
          {
            id: 'k1',
            nome: noite.nome,
            contexto: 'noite',
            estado: 'hipotese',
            evidencia: '',
            impressao: null,
          },
        ],
      }),
      { sendToStudio },
    )
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    fireEvent.click(botao(`${A.marcarConferido}: ${noite.nome}`))
    await esperar(() => expect(trabalho()?.criterios?.[0]?.estado).toBe('conferido'))
    fireEvent.click(botao(A.usarNoJogo))
    await esperar(() => expect(dica()).toBe(COPY.inventor.semJogo))
    expect(sendToStudio.mock.calls.length).toBe(0)
  })
})

describe('as cores com nome', () => {
  test('trocar a cor recolore as formas dela em todos os quadros; um Desfazer volta tudo', async () => {
    await abrir(guardia(CORES))
    expect(screen.queryByRole('region', { name: A.coresDoProjeto }) !== null).toBe(true)
    fireEvent.click(botao(A.usarCor('Capa')))
    const troca = within(screen.getByRole('group', { name: A.trocarCor('Capa') }))
    fireEvent.click(troca.getByRole('button', { name: COPY.faisca.color.branco }))
    await esperar(() => expect(quadrosDe(ultimo)).toEqual([['#ffffff'], ['#ffffff']]))
    expect(trabalho()?.cores?.[0]?.cor).toBe('#ffffff')
    expect(dica()).toBe(A.corTrocada('Capa'))
    fireEvent.click(botao(COPY.faisca.undo))
    await esperar(() => expect(quadrosDe(ultimo)).toEqual([[AMARELO], [AMARELO]]))
    expect(trabalho()?.cores?.[0]?.cor).toBe(AMARELO)
  })

  test('dar nome à cor de agora e criar uma variação', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(botao(A.novaCor))
    fireEvent.change(screen.getByRole('textbox', { name: A.nomeDaCor }), {
      target: { value: 'Pedra' },
    })
    fireEvent.click(botao(A.guardarCor))
    await esperar(() => expect(trabalho()?.cores?.[0]?.nome).toBe('Pedra'))
    const variacoes = within(screen.getByRole('group', { name: A.variacaoAria }))
    fireEvent.click(variacoes.getByRole('button', { name: A.novaVariacao }))
    fireEvent.change(screen.getByRole('textbox', { name: A.nomeDaVariacao }), {
      target: { value: 'Noite' },
    })
    fireEvent.click(botao(A.guardarCor))
    await esperar(() => expect(trabalho()?.variacoes?.[0]?.nome).toBe('Noite'))
    expect(variacoes.getByRole('button', { name: 'Noite' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })
})

describe('os painéis', () => {
  test('Decisões: a decisão com o critério entra no diário; a pendência troca de lado', async () => {
    await abrir(
      cenario([retangulo('a', AMARELO)], {
        criterios: [
          {
            id: 'k1',
            nome: 'Lê-se no ícone',
            contexto: 'icone',
            estado: 'hipotese',
            evidencia: '',
            impressao: null,
          },
        ],
      }),
    )
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.decisoes.nome))
    const painel = within(screen.getByRole('complementary', { name: A.decisoesTitulo }))
    fireEvent.click(painel.getByRole('button', { name: A.novaDecisao }))
    // Sem o Falar do host, o botão não aparece.
    expect(painel.queryByRole('button', { name: A.falarDecisao }) === null).toBe(true)
    fireEvent.change(painel.getByRole('textbox', { name: A.decidi }), {
      target: { value: 'Capa curta' },
    })
    fireEvent.change(painel.getByRole('textbox', { name: A.oQueEuVi }), {
      target: { value: 'No ícone a capa longa vira mancha.' },
    })
    fireEvent.click(painel.getByRole('button', { name: A.guardar }))
    await esperar(() => expect(trabalho()?.decisoes?.[0]?.decidi).toBe('Capa curta'))
    expect(trabalho()?.decisoes?.[0]?.criterio).toBe('k1')
    expect(painel.queryByText('No ícone a capa longa vira mancha.') !== null).toBe(true)
    fireEvent.change(painel.getByRole('textbox', { name: A.novaPendencia }), {
      target: { value: 'Pulando' },
    })
    fireEvent.click(painel.getByRole('button', { name: A.guardarPendenciaAria }))
    await esperar(() => expect(trabalho()?.pendencias?.[0]?.lado).toBe('minima'))
    fireEvent.click(painel.getByRole('button', { name: `${A.mandarDepois}: Pulando` }))
    await esperar(() => expect(trabalho()?.pendencias?.[0]?.lado).toBe('depois'))
  })

  test('Decisões: o Falar do host preenche o último campo tocado; a criança confere e guarda', async () => {
    let falar: ((texto: string) => void) | null = null
    await abrir(cenario([retangulo('a', AMARELO)]), {
      renderVoiceInput: ({ rotulo, onTexto }) => {
        falar = onTexto
        return (
          <button type="button" data-falar="">
            {rotulo}
          </button>
        )
      },
    })
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.decisoes.nome))
    const painel = within(screen.getByRole('complementary', { name: A.decisoesTitulo }))
    fireEvent.click(painel.getByRole('button', { name: A.novaDecisao }))
    expect(painel.queryByRole('button', { name: A.falarDecisao }) !== null).toBe(true)
    const ouvir = (texto: string) => act(() => (falar as unknown as (texto: string) => void)(texto))
    const campo = (nome: string) => painel.getByRole('textbox', { name: nome }) as HTMLInputElement
    ouvir('Capa curta')
    await esperar(() => expect(campo(A.decidi).value).toBe('Capa curta'))
    // A frase do rodapé é da plataforma (o texto ouvido fica só no campo).
    expect(dica()).toBe(COPY.inventor.ouviAssim)
    fireEvent.focus(campo(A.oQueEuVi))
    ouvir('No ícone a capa longa vira mancha.')
    await esperar(() => expect(campo(A.oQueEuVi).value).toBe('No ícone a capa longa vira mancha.'))
    expect(campo(A.decidi).value).toBe('Capa curta')
    fireEvent.change(campo(A.outroCriterio), { target: { value: 'Lê-se no ícone' } })
    fireEvent.click(painel.getByRole('button', { name: A.guardar }))
    await esperar(() =>
      expect(trabalho()?.decisoes?.[0]?.vi).toBe('No ícone a capa longa vira mancha.'),
    )
    expect(trabalho()?.decisoes?.[0]?.decidi).toBe('Capa curta')
  })

  test('Arquivo: a referência com "sugestão do Zappy"; Versões com "Fazer uma alternativa"', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.arquivo.nome))
    const arquivo = within(screen.getByRole('complementary', { name: A.arquivoTitulo }))
    fireEvent.click(arquivo.getByRole('button', { name: A.tipos.zappy }))
    fireEvent.change(arquivo.getByRole('textbox', { name: A.nomeDaReferencia }), {
      target: { value: 'Contorno claro' },
    })
    fireEvent.change(arquivo.getByRole('textbox', { name: A.comoInformou }), {
      target: { value: 'Testei e não usei.' },
    })
    fireEvent.click(arquivo.getByRole('button', { name: A.guardar }))
    await esperar(() => expect(trabalho()?.referencias?.[0]?.tipo).toBe('zappy'))
    expect(arquivo.queryByText(COPY.inventor.trazerDeVolta) !== null).toBe(true)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.versoes.nome))
    expect(screen.queryByRole('complementary', { name: A.arquivoTitulo }) === null).toBe(true)
    fireEvent.click(botao(A.fazerAlternativa))
    await esperar(() => expect(trabalho()?.comparacao?.a).toBeTruthy())
  })
})

describe('o modo aula', () => {
  test('com FAIXA_NA_AULA desligado, a aula do Arquiteto segue no editor comum', async () => {
    FAIXA_NA_AULA.liga = false
    render(<PintaLesson initialAsset={guardia()} presentation={ARQUITETO} />)
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--arquiteto') === null).toBe(true)
  })

  test('ligado: só o liberado aparece, sem arquivos nem estudo, e o "Pronto!" envia com festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    render(
      <PintaLesson
        initialAsset={guardia()}
        presentation={ARQUITETO}
        allowTools={['select', 'pen', 'ellipse']}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(document.querySelector('.pin-faisca--arquiteto') !== null).toBe(true),
    )
    // Some o não liberado (nada de cadeado): Pontos, Lápis, Linha, Texto, Balde, Degradê, Apagar,
    // Pegar cor e Mão.
    expect(
      trilho()
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-keyshortcuts')),
    ).toEqual(['V', 'P', 'U', null])
    // A carta da ferramenta nova não oferece o estudo na aula.
    fireEvent.click(
      trilho().getByRole('button', { name: new RegExp(`^${A.novidade.caneta.titulo}`) }),
    )
    const carta = screen.getByRole('dialog', { name: A.novidade.caneta.titulo })
    expect(within(carta).queryByRole('button', { name: A.experimentar }) === null).toBe(true)
    fireEvent.click(within(carta).getByRole('button', { name: A.usarNoDesenho }))
    // Na aula o bloco é a entrega: sem "Usar no jogo" no Conferir.
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    expect(screen.queryByRole('button', { name: A.usarNoJogo }) === null).toBe(true)
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.desenhar }))
    // Arquivo: sem baixar (o bloco não deixou exportar) e sem "Trazer de volta".
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.arquivo.nome))
    expect(document.querySelector('.pin-inventor-arquivo') === null).toBe(true)
    expect(screen.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.arquivo.nome))
    // Sem Voltar; o "Pronto!" é o último da barra.
    expect(screen.queryByRole('button', { name: COPY.faisca.back }) === null).toBe(true)
    expect(document.querySelector('.kz-editor__fim')?.lastElementChild?.textContent).toBe(
      COPY.faisca.done,
    )
    fireEvent.click(botao(COPY.faisca.done))
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    const festa = () =>
      screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) as HTMLElement | null
    await waitFor(() => expect(festa() !== null).toBe(true))
    expect(
      within(festa() as HTMLElement).queryByRole('button', { name: COPY.faisca.meusDesenhos }) ===
        null,
    ).toBe(true)
  })

  test('na aula que deixa exportar, os arquivos voltam (sem "Trazer de volta"); sem envio, sem festa', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => false)
    render(
      <PintaLesson
        initialAsset={guardia()}
        presentation={ARQUITETO}
        features={{ export: true }}
        onFinish={onFinish}
      />,
    )
    await waitFor(() =>
      expect(document.querySelector('.pin-faisca--arquiteto') !== null).toBe(true),
    )
    expect(trilho().getAllByRole('button')).toHaveLength(13)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.arquivo.nome))
    expect(document.querySelectorAll('.pin-inventor-arquivo').length).toBe(2)
    expect(screen.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    const pronto = botao(COPY.faisca.done)
    fireEvent.click(pronto)
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(pronto.disabled).toBe(false))
    expect(screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) === null).toBe(true)
  })
})
