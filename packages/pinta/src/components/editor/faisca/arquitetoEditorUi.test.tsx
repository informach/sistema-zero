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
  test,
} from 'bun:test'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import {
  ARQUITETO_FORMATO,
  FAIXA_NA_AULA,
  FAIXA_NO_PIXEL,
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
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import { PintaApp } from '../../PintaApp'
import { lerContexto } from './arquiteto'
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
const dica = () => document.querySelector('.pin-inventor-dica')?.textContent
const esperar = (fn: () => void) => waitFor(fn, { timeout: 4000 })

describe('o portão do Arquiteto', () => {
  test('com o formato ligado: a barra, as tarefas e o trilho com as letras comuns', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    for (const nome of Object.values(A.paineis))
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
    const novas = botoes.filter((b) => b.querySelector('.pin-arquiteto-nova-ponto') !== null)
    expect(novas.map((b) => b.textContent?.replace(A.novaSr, '').replace(/[A-Z]$/, ''))).toEqual([
      'Pontos',
      'Caneta',
      'Texto',
      'Degradê',
      'Misturar',
    ])
    expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
    // Fora da aula não há "Pronto!".
    expect(screen.queryByRole('button', { name: COPY.faisca.done }) === null).toBe(true)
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
    expect(caneta.querySelector('.pin-arquiteto-nova-ponto') === null).toBe(true)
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
})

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
    fireEvent.click(botao(A.paineis.apoios))
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(A.apoioTritanopia.nome) }))
    fireEvent.click(botao(COPY.construtor.fechar))
    fireEvent.click(pilulas.getByRole('button', { name: A.contexto.tritanopia }))
    expect(contextos()).toContain('tritanopia')
  })

  test('o critério medido: Conferido com a evidência; o desenho muda e vira "Mudou depois"', async () => {
    await abrir(cenario([retangulo('a', AMARELO)], CORES))
    fireEvent.click(tarefas().getByRole('button', { name: A.tarefas.conferir }))
    const sugestao = A.sugestao[0]
    if (!sugestao) throw new Error('Falta a sugestão do critério noturno')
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
    fireEvent.click(botao(A.paineis.decisoes))
    const painel = within(screen.getByRole('dialog', { name: A.decisoesTitulo }))
    fireEvent.click(painel.getByRole('button', { name: A.novaDecisao }))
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

  test('Arquivo: a referência com "sugestão do Zappy"; Versões com "Fazer uma alternativa"', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(botao(A.paineis.arquivo))
    const arquivo = within(screen.getByRole('dialog', { name: A.arquivoTitulo }))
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
    fireEvent.click(botao(A.paineis.versoes))
    expect(screen.queryByRole('dialog', { name: A.arquivoTitulo }) === null).toBe(true)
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
    // Arquivo: sem baixar (o bloco não deixou exportar) e sem "Trazer de volta".
    fireEvent.click(botao(A.paineis.arquivo))
    expect(document.querySelector('.pin-inventor-arquivo') === null).toBe(true)
    expect(screen.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(A.paineis.arquivo))
    // Sem Voltar; o "Pronto!" é o último da barra.
    expect(screen.queryByRole('button', { name: A.voltar }) === null).toBe(true)
    const barra = document.querySelector('.pin-faisca-barra')
    expect(barra?.lastElementChild?.textContent).toBe(COPY.faisca.done)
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
    fireEvent.click(botao(A.paineis.arquivo))
    expect(document.querySelectorAll('.pin-inventor-arquivo').length).toBe(2)
    expect(screen.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    const pronto = botao(COPY.faisca.done)
    fireEvent.click(pronto)
    await waitFor(() => expect(onFinish.mock.calls.length).toBe(1))
    await waitFor(() => expect(pronto.disabled).toBe(false))
    expect(screen.queryByRole('dialog', { name: COPY.faisca.festaTitulo }) === null).toBe(true)
  })
})
