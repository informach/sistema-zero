/**
 * O Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda para o Visionário"): o
 * portão (só com `VISIONARIO_FORMATO.grava`, no vetor), o trilho em grupos com as letras comuns, a
 * carta da ferramenta nova, protótipo → arte final num desfazer, Alinhar e distribuir, o Testar com
 * Pessoas (consentimento só na tela, "Mostrar por 5 s", pergunta que induz fora da conta, registro e
 * "Virar decisão") e Custo (estudo de simplificar), o Comparar com o peso medido, os painéis
 * Proposta, Entrega e Apoios, o rodapé com o Zappy a pedido e o modo aula.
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
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PAINEIS_DA_FERRAMENTA } from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
} from '../../../core/project'
import type { PintaHostAdapter, PintaHostChrome } from '../../../core/types'
import { PintaLesson } from '../../../lesson/PintaLesson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { clearIdbMock } from '../../../testing/idbMock'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makePath, makeRect } from '../../../vector/shapes'
import { catmullRomToPath } from '../../../vector/smoothing'
import { PintaHostChromeProvider } from '../../hostChrome'
import { PintaApp } from '../../PintaApp'
import { ARQUITETO_COPY as A } from './arquitetoCopy'
import { CHAVE_USADAS_DO_VISIONARIO, MOSTRAR_POR } from './visionario'
import { VISIONARIO_COPY as V } from './visionarioCopy'

// Cada mudança do documento espera o autosave e o `onChange` do host.
setDefaultTimeout(30_000)

const VISIONARIO = creatorPedagogicalPresentation('pinta', 'visionario')
const antes = {
  visionario: VISIONARIO_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  naAula: FAIXA_NA_AULA.liga,
  mostrar: MOSTRAR_POR.ms,
}

function ligar(): void {
  VISIONARIO_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
}

beforeAll(ligar)
afterAll(() => {
  VISIONARIO_FORMATO.grava = antes.visionario
  ARQUITETO_FORMATO.grava = antes.arquiteto
  INVENTOR_FORMATO.grava = antes.inventor
  FAIXA_NA_AULA.liga = antes.naAula
  MOSTRAR_POR.ms = antes.mostrar
})
beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
  ligar()
})
afterEach(() => {
  cleanup()
  ligar()
  FAIXA_NA_AULA.liga = antes.naAula
  MOSTRAR_POR.ms = antes.mostrar
})

const AMARELO = '#ffc02e'

function retangulo(id: string, cor: string, x = 10, grupo = 'capa'): VectorShape {
  return {
    ...makeRect({ x, y: 10 }, { x: x + 20, y: 60 }, { ...DEFAULT_STYLE, fill: cor, stroke: null }),
    id,
    groupId: grupo,
  } as VectorShape
}

/** Um traço de pincel tremido (40 pontos), para o estudo de simplificar. */
function traco(id: string): VectorShape {
  const pontos = Array.from({ length: 40 }, (_, i) => ({ x: 4 + i * 2, y: 80 + (i % 2) * 0.4 }))
  return {
    ...makePath(catmullRomToPath(pontos), DEFAULT_STYLE),
    id,
    groupId: 'capa',
  } as VectorShape
}

/** Os critérios da Proposta: o do Arquiteto e o da Proposta com o mesmo id. */
function comProposta(nomes: string[], extra: VisionarioWork = {}) {
  const arquiteto: ArquitetoWork = {
    criterios: nomes.map((nome, i) => ({
      id: `k${i + 1}`,
      nome,
      contexto: null,
      estado: 'hipotese',
      evidencia: '',
      impressao: null,
    })),
  }
  const visionario: VisionarioWork = {
    ...extra,
    proposta: {
      objetivo: 'Jogo do intervalo',
      publico: 'turma do 7º ano',
      criterios: nomes.map((nome, i) => ({ id: `k${i + 1}`, nome, origem: 'meu' as const })),
      primeira: [],
      fora: [],
    },
  }
  return { arquiteto, visionario }
}

function cenario(
  shapes: VectorShape[],
  trabalho: { arquiteto?: ArquitetoWork; visionario?: VisionarioWork } = {},
): VectorBackgroundAsset {
  return {
    ...createVectorBackgroundAsset({ name: 'torre', width: 120, height: 120 }),
    shapes,
    vectorLayers: [{ id: 'capa', name: 'Capa' }],
    ...trabalho,
  } as VectorBackgroundAsset
}

function guardia(
  trabalho: { arquiteto?: ArquitetoWork; visionario?: VisionarioWork } = {},
): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('personagem sem animação')
  return {
    ...asset,
    animations: [
      {
        ...base,
        name: 'Parado',
        frames: [[retangulo('a1', AMARELO)], [retangulo('a2', AMARELO, 14)]],
      },
    ],
    vectorLayers: [{ id: 'capa', name: 'Capa' }],
    ...trabalho,
  } as VectorSpriteAsset
}

/** O desenho de cada edição (o `onChange` do host). */
let ultimo: PintaAsset | null = null
const visionario = (): VisionarioWork | undefined =>
  ultimo && 'visionario' in ultimo
    ? ((ultimo as { visionario?: VisionarioWork }).visionario ?? undefined)
    : undefined
const arquiteto = (): ArquitetoWork | undefined =>
  ultimo && 'arquiteto' in ultimo ? (ultimo.arquiteto as ArquitetoWork | undefined) : undefined
const versoes = () =>
  ultimo && 'versions' in ultimo ? (ultimo.versions ?? []).map((versao) => versao.name) : []

async function abrir(
  asset: PintaAsset,
  adapter: Partial<PintaHostAdapter> = {},
  chrome?: PintaHostChrome,
) {
  ultimo = null
  const app = (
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
    />
  )
  render(chrome ? <PintaHostChromeProvider value={chrome}>{app}</PintaHostChromeProvider> : app)
  await waitFor(() => expect(document.querySelector('.pin-faisca--visionario') !== null).toBe(true))
}

const trilho = () => within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
const tarefas = () => within(screen.getByRole('group', { name: A.tarefa }))
const subs = () => within(screen.getByRole('group', { name: V.subsAria }))
const botao = (nome: string) => screen.getByRole('button', { name: nome }) as HTMLButtonElement
const dica = () => document.querySelector('.kz-rodape-da-ferramenta > p')?.textContent
const esperar = (fn: () => void) => waitFor(fn, { timeout: 4000 })
const escrever = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } })
const desfazer = () => fireEvent.click(botao(COPY.faisca.undo))

describe('o portão do Visionário', () => {
  test('com o interruptor desligado, o Visionário segue no editor comum', async () => {
    VISIONARIO_FORMATO.grava = false
    const asset = cenario([])
    render(
      <PintaApp
        persistence={createMemoryPersistence([asset])}
        adapter={{ presentation: VISIONARIO, initialAssetId: asset.id }}
      />,
    )
    await screen.findByRole('toolbar', { name: COPY.a11y.tools })
    expect(document.querySelector('.pin-faisca--visionario') === null).toBe(true)
  })

  test('ligado: o trilho em grupos com as letras comuns e o Escolher de partida', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    const grupos = within(screen.getByRole('navigation', { name: COPY.faisca.tools }))
      .getAllByRole('group')
      .map((grupo) => grupo.getAttribute('aria-label'))
    expect(grupos).toEqual([V.grupos.escolher, V.grupos.desenhar, V.grupos.cor, V.grupos.combinar])
    const botoes = trilho().getAllByRole('button')
    expect(botoes.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual([
      'V',
      'A',
      'H',
      'B',
      'P',
      'L',
      'U',
      'Y',
      'S',
      'T',
      'G',
      null,
      'I',
      null,
      'E',
    ])
    expect(botoes[0]?.getAttribute('aria-pressed')).toBe('true')
    // Só Polígono e Estrela levam a marca de nova.
    expect(
      botoes.filter((b) => b.textContent?.includes(V.novaNestaFaixaSr)).map((b) => b.title),
    ).toEqual(['Polígono (Y)', 'Estrela (S)'])
    expect(screen.queryByRole('button', { name: COPY.faisca.done }) !== null).toBe(true)
    // Sem o host, sem "Pedir orientação".
  })

  test('a carta "Nova nesta faixa": estudo ou usar; a marca some e fica no aparelho', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(trilho().getByRole('button', { name: /^Polígono/ }))
    const carta = screen.getByRole('dialog', { name: V.novidade.poligono.titulo })
    expect(within(carta).getByText(V.novidade.poligono.faz) !== null).toBe(true)
    expect(within(carta).getByRole('button', { name: A.experimentar }) !== null).toBe(true)
    fireEvent.click(within(carta).getByRole('button', { name: A.usarNoDesenho }))
    expect(screen.queryByRole('dialog', { name: V.novidade.poligono.titulo }) === null).toBe(true)
    expect(JSON.parse(localStorage.getItem(CHAVE_USADAS_DO_VISIONARIO) ?? '[]')).toEqual([
      'poligono',
    ])
    expect(
      trilho()
        .getByRole('button', { name: /^Polígono/ })
        .textContent?.includes(V.novaNestaFaixaSr),
    ).toBe(false)
    // Os lados do Polígono mudam na carta da ferramenta.
    const lados = within(screen.getByRole('group', { name: V.lados }))
    expect(lados.getByText('6') !== null).toBe(true)
    fireEvent.click(lados.getByRole('button', { name: V.mais(V.lados) }))
    expect(lados.getByText('7') !== null).toBe(true)
    // Experimentar a Estrela abre o estudo (uma versão temporária).
    fireEvent.click(trilho().getByRole('button', { name: /^Estrela/ }))
    fireEvent.click(botao(A.experimentar))
    await esperar(() => expect(versoes()).toEqual([A.antesDoEstudo(V.novidade.estrela.titulo)]))
    expect(screen.getByText(A.estudoFaixa(V.novidade.estrela.titulo)) !== null).toBe(true)
  })
})

describe('Desenhar', () => {
  test('protótipo com quatro cinzas; passar para a arte guarda o Protótipo num desfazer', async () => {
    await abrir(guardia(comProposta(['Reconhece em 5 segundos'])))
    const fase = within(screen.getByRole('group', { name: V.faseAria }))
    expect(fase.getByRole('button', { name: V.fases.prototipo }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    const cinzas = within(screen.getByRole('region', { name: V.cinzasRotulo }))
    expect(cinzas.getAllByRole('button').map((b) => b.textContent)).toEqual(
      V.cinzas.map((item) => item.nome),
    )
    expect(screen.getByText(V.prototipoVerificar) !== null).toBe(true)
    expect(screen.getByText('Reconhece em 5 segundos') !== null).toBe(true)
    fireEvent.click(botao(V.passarParaArte))
    await esperar(() => expect(visionario()?.fase).toBe('arte'))
    expect(versoes()).toEqual([V.nomeDoPrototipo])
    expect(visionario()?.prototipoVersao).toBe(
      (ultimo as VectorSpriteAsset).versions?.[0]?.id ?? '',
    )
    expect(dica()).toBe(V.passouParaArte)
    expect(screen.getByRole('region', { name: A.coresDoProjeto }) !== null).toBe(true)
    // Um desfazer volta tudo: a fase e a versão.
    desfazer()
    await esperar(() => expect(visionario()?.fase).toBeUndefined())
    expect(versoes()).toEqual([])
  })

  test('Alinhar e distribuir (novo): alinha as partes escolhidas num desfazer', async () => {
    // Duas camadas: ao abrir, a de cima (a lança) fica escolhida; sozinha, alinha pela folha.
    await abrir({
      ...cenario([retangulo('a', AMARELO, 10), retangulo('b', '#1b5cf3', 50, 'lanca')]),
      vectorLayers: [
        { id: 'capa', name: 'Capa' },
        { id: 'lanca', name: 'Lança' },
      ],
    } as VectorBackgroundAsset)
    const abrirAlinhar = screen.getByRole('button', { name: new RegExp(`^${V.alinharDistribuir}`) })
    expect(abrirAlinhar.textContent?.includes(V.novaNestaFaixaSr)).toBe(true)
    fireEvent.click(abrirAlinhar)
    expect(dica()).toBe(V.alinharFala)
    expect(JSON.parse(localStorage.getItem(CHAVE_USADAS_DO_VISIONARIO) ?? '[]')).toEqual([
      'alinhar',
    ])
    fireEvent.click(botao(V.alinhar.left))
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-background'
          ? ultimo.shapes.map((shape) => (shape.type === 'rect' ? shape.x : -1))
          : null,
      ).toEqual([10, 0]),
    )
    expect(dica()).toBe(V.alinhado)
    desfazer()
    await esperar(() =>
      expect(
        ultimo?.kind === 'vector-background'
          ? ultimo.shapes.map((shape) => (shape.type === 'rect' ? shape.x : -1))
          : null,
      ).toEqual([10, 50]),
    )
  })
})

describe('Testar', () => {
  test('Pessoas: consentimento só na tela, mostrar por 5 s, pergunta que induz fora da conta e "Virar decisão"', async () => {
    MOSTRAR_POR.ms = 30
    const asset = guardia(comProposta(['Vê a lança no celular']))
    await abrir(asset)
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.testar }))
    fireEvent.click(subs().getByRole('button', { name: V.subs.pessoas }))
    const mostrar = botao(V.mostrar)
    expect(mostrar.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(mostrar)
    expect(dica()).toBe(V.mostrarAntes)
    fireEvent.click(screen.getByRole('checkbox', { name: V.topou }))
    fireEvent.click(screen.getByRole('checkbox', { name: V.podeParar }))
    expect(botao(V.mostrar).getAttribute('aria-disabled')).toBe('false')
    fireEvent.click(botao(V.mostrar))
    const tela = screen.getByRole('region', { name: V.telaParaMostrar })
    // O desenho no tamanho do jogo, SEM o nome.
    expect(within(tela).getByRole('img', { name: V.desenhoParaMostrar }) !== null).toBe(true)
    expect(within(tela).queryByText('guardia') === null).toBe(true)
    expect(dica()).toBe(V.mostrando)
    await esperar(() => expect(screen.queryByText(V.escondidoTexto) !== null).toBe(true))
    expect(dica()).toBe(V.escondido)

    // A intenção (só a pessoa vê) entra no documento num commit.
    escrever(V.intencao, 'Uma guardiã que protege a torre')
    fireEvent.click(botao(V.guardarIntencao))
    await esperar(() =>
      expect(visionario()?.intencoes?.[asset.id]).toBe('Uma guardiã que protege a torre'),
    )

    // A pergunta escrita que repete a intenção: o aviso, e o registro fica fora da conta.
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
    await esperar(() => expect(visionario()?.testes?.length).toBe(1))
    expect(visionario()?.testes?.[0]?.pergunta).toBe('induz')
    expect(dica()).toBe(V.registroInduz)
    expect(screen.getByText(V.resumo(0, 0, 1, 0)) !== null).toBe(true)

    // Uma pergunta aberta, com barreira e o critério.
    fireEvent.click(botao(V.perguntas.aberta))
    fireEvent.click(botao(V.novoRegistro))
    escrever(V.quem, 'alguém do 7º ano')
    escrever(V.entendeu, 'uma menina de capa')
    fireEvent.click(
      within(screen.getByRole('group', { name: V.bateu })).getByRole('button', {
        name: V.bate.parcial,
      }),
    )
    escrever(V.barreira, 'A lança some')
    fireEvent.change(screen.getByLabelText(V.criterioDoTeste), { target: { value: 'k1' } })
    fireEvent.click(botao(V.guardarRegistro))
    await esperar(() => expect(visionario()?.testes?.length).toBe(2))
    expect(screen.getByText(V.resumo(0, 1, 1, 1)) !== null).toBe(true)
    expect(screen.getByText(V.poucosTestes) !== null).toBe(true)
    // O consentimento nunca vai ao documento.
    expect(JSON.stringify(ultimo)).not.toContain('topou')

    // "Virar decisão": a decisão no diário, num commit, e o painel Decisões aberto.
    fireEvent.click(botao(V.virarDecisao))
    await esperar(() => expect(arquiteto()?.decisoes?.[0]?.decidi).toBe(V.decidiDoTeste))
    expect(arquiteto()?.decisoes?.[0]?.criterio).toBe('k1')
    expect(screen.getByRole('complementary', { name: A.decisoesTitulo }) !== null).toBe(true)
    desfazer()
    await esperar(() => expect(arquiteto()?.decisoes).toBeUndefined())
    expect(visionario()?.testes?.length).toBe(2)
  })

  test('Custo: formas, pontos e peso ao lado da meta; simplificar num estudo e voltar', async () => {
    await abrir(
      cenario([retangulo('a', AMARELO), traco('t')], comProposta(['Até 40 KB por personagem'])),
    )
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.testar }))
    fireEvent.click(subs().getByRole('button', { name: V.subs.custo }))
    const numero = (id: string) => document.querySelector(`[data-custo="${id}"]`)?.textContent
    expect(numero('formas')).toBe('2')
    expect(numero('pontos')).toBe(String(4 + 40))
    expect(numero('peso')?.endsWith('KB')).toBe(true)
    expect(screen.getByText(V.metaTexto('40 KB')) !== null).toBe(true)
    expect(screen.getByText(V.naMeta) !== null).toBe(true)
    fireEvent.click(botao(V.simplificar))
    await esperar(() => expect(versoes()).toEqual([A.antesDoEstudo(V.simplificarTitulo)]))
    expect(dica()).toBe(V.estudoSimplificar)
    expect(screen.getByText(A.estudoFaixa(V.simplificarTitulo)) !== null).toBe(true)
    expect(Number(numero('pontos'))).toBeLessThan(44)
    // Sair do estudo: o desenho volta e o estudo fica em Versões.
    fireEvent.click(botao(A.voltarAoDesenho))
    await esperar(() => expect(versoes()).toEqual([A.nomeDoEstudo(V.simplificarTitulo)]))
    await esperar(() => expect(numero('pontos')).toBe(String(4 + 40)))
  })

  test('Comparar: o peso é medido, não votado, e entra no placar', async () => {
    await abrir(
      cenario([retangulo('a', AMARELO)], comProposta(['Reconhece em 5 segundos', 'Até 40 KB'])),
    )
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.comparar }))
    fireEvent.click(screen.getAllByRole('button', { name: A.fazerAlternativa })[0] as HTMLElement)
    await esperar(() => expect(arquiteto()?.comparacao !== undefined).toBe(true))
    expect(screen.queryByRole('group', { name: 'Até 40 KB' }) === null).toBe(true)
    expect(
      document.querySelector('[data-medido]')?.textContent?.startsWith('Medido, não votado'),
    ).toBe(true)
    // Só o critério votado falta; o medido já é empate (as duas na meta).
    expect(screen.getByText(A.placar(0, 0, 1, 1)) !== null).toBe(true)
  })
})

describe('Estados', () => {
  test('Ver mexer e Papel de seda ficam na fila de quadros', async () => {
    await abrir(guardia())
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.estados }))
    const fila = within(screen.getByRole('region', { name: COPY.construtor.quadros }))
    const seda = fila.getByRole('button', { name: COPY.construtor.papelDeSeda })
    const antes = seda.getAttribute('aria-pressed')
    fireEvent.click(seda)
    expect(seda.getAttribute('aria-pressed')).not.toBe(antes)
    fireEvent.click(fila.getByRole('button', { name: COPY.inventor.verMexer }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) !== null).toBe(true)
    // Trocar de tarefa para o desenho.
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.desenhar }))
    expect(screen.queryByRole('img', { name: COPY.explorador.verMexer }) === null).toBe(true)
  })

  test('a intenção de cada estado entra no documento num commit', async () => {
    const asset = guardia()
    await abrir(asset)
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.estados }))
    escrever(V.intencaoDoEstado, 'vigiando, calma')
    fireEvent.click(botao(V.guardarIntencao))
    const animacao = asset.animations[0]?.id ?? ''
    await esperar(() => expect(visionario()?.intencoes?.[animacao]).toBe('vigiando, calma'))
    expect(dica()).toBe(V.intencaoDoEstadoGuardada)
  })
})

describe('os painéis do topo', () => {
  test('Proposta: objetivo, critério, item fora da versão, marcos com a nota e renegociar', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.proposta.nome))
    const painel = within(screen.getByRole('complementary', { name: V.propostaTitulo }))
    escrever(V.objetivo, 'Um jogo curto para o intervalo')
    escrever(V.publico, 'a turma do 7º ano')
    fireEvent.click(painel.getByRole('button', { name: V.guardarProposta }))
    await esperar(() => expect(visionario()?.proposta?.publico).toBe('a turma do 7º ano'))
    expect(
      screen.getByText(V.projeto('Um jogo curto para o intervalo', 'a turma do 7º ano')) !== null,
    ).toBe(true)
    escrever(V.novoCriterio, 'Reconhece em 5 segundos')
    fireEvent.click(painel.getByRole('button', { name: V.guardarCriterio }))
    await esperar(() => expect(visionario()?.proposta?.criterios.length).toBe(1))
    expect(arquiteto()?.criterios?.[0]?.id).toBe(visionario()?.proposta?.criterios[0]?.id ?? '')
    escrever(V.novoItem, 'Pulando')
    fireEvent.click(painel.getByRole('button', { name: V.guardarItem }))
    await esperar(() => expect(visionario()?.proposta?.primeira.length).toBe(1))
    fireEvent.click(painel.getByRole('button', { name: `${V.tirarDaVersao}: Pulando` }))
    await esperar(() =>
      expect(visionario()?.proposta?.fora.map((item) => item.texto)).toEqual(['Pulando']),
    )
    // Marcos: estimei 1, levou 2; a nota das estimativas.
    escrever(V.nomeDoMarco, 'Protótipo testado')
    fireEvent.click(painel.getByRole('button', { name: V.guardarMarco }))
    await esperar(() => expect(visionario()?.marcos?.length).toBe(1))
    expect(screen.getByText(V.estimativas(null)) !== null).toBe(true)
    fireEvent.click(painel.getByRole('button', { name: `Começar: Protótipo testado` }))
    await esperar(() => expect(visionario()?.marcos?.[0]?.estado).toBe('fazendo'))
    fireEvent.click(painel.getByRole('button', { name: `Terminar: Protótipo testado` }))
    await esperar(() => expect(visionario()?.marcos?.[0]?.estado).toBe('feito'))
    fireEvent.click(painel.getByRole('button', { name: `${V.levouMais}: Protótipo testado` }))
    await esperar(() => expect(visionario()?.marcos?.[0]?.real).toBe(2))
    expect(screen.getByText(V.estimativas(1)) !== null).toBe(true)
    // Renegociar pede o recado.
    escrever(V.nomeDoMarco, 'Arte da guardiã')
    fireEvent.click(painel.getByRole('button', { name: V.guardarMarco }))
    await esperar(() => expect(visionario()?.marcos?.length).toBe(2))
    fireEvent.click(painel.getByRole('button', { name: `${V.renegociar}: Arte da guardiã` }))
    fireEvent.click(painel.getByRole('button', { name: V.guardarRenegociacao }))
    expect(dica()).toBe(V.renegociacaoSemRecado)
    escrever(V.recado, 'chega no dia 22')
    fireEvent.click(painel.getByRole('button', { name: V.guardarRenegociacao }))
    await esperar(() =>
      expect(visionario()?.marcos?.[1]).toMatchObject({ estimativa: 2, recado: 'chega no dia 22' }),
    )
    // Esc fecha o painel.
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(screen.queryByRole('complementary', { name: V.propostaTitulo }) === null).toBe(true)
  })

  test('Entrega: a ficha com créditos, licença e "o que mudei"; entregar não publica', async () => {
    const arquitetoWork: ArquitetoWork = {
      referencias: [
        { id: 'r1', nome: 'Livro de armaduras', tipo: 'reuso', como: '' },
        { id: 'r2', nome: 'Ponta da lança', tipo: 'ajuda', como: '' },
        { id: 'r3', nome: 'Contorno claro', tipo: 'zappy', como: '' },
      ],
    }
    await abrir(guardia({ arquiteto: arquitetoWork, visionario: comProposta([]).visionario }))
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.entrega.nome))
    const painel = within(screen.getByRole('complementary', { name: V.entregaTitulo }))
    expect(painel.getByText('turma do 7º ano') !== null).toBe(true)
    expect(painel.getByText(V.comoUsarTexto('64 × 64', 'Parado', 8)) !== null).toBe(true)
    const creditos = within(painel.getByRole('list', { name: V.creditos }))
    expect(creditos.getByText(V.tipos.reuso) !== null).toBe(true)
    expect(creditos.getByText(V.tipos.ajuda) !== null).toBe(true)
    expect(creditos.getByText(V.tipos.zappy) !== null).toBe(true)
    const licenca = within(painel.getByRole('group', { name: `${V.licenca}: Livro de armaduras` }))
    fireEvent.click(licenca.getByRole('button', { name: 'Só referência' }))
    await esperar(() => expect(visionario()?.licencas).toEqual({ r1: 'referencia' }))
    escrever(`${V.comoEntrou}: Livro de armaduras`, 'olhei o elmo; não copiei')
    fireEvent.click(painel.getByRole('button', { name: `${V.guardarComo}: Livro de armaduras` }))
    await esperar(() => expect(visionario()?.mudei).toEqual({ r1: 'olhei o elmo; não copiei' }))
    escrever(V.novoLimite, 'A lança some em telas pequenas')
    fireEvent.click(painel.getByRole('button', { name: V.guardarLimite }))
    await esperar(() => expect(visionario()?.limites?.length).toBe(1))
    expect(painel.getByText(V.muralNota) !== null).toBe(true)
    expect(painel.getByRole('button', { name: A.usarNoJogo }) !== null).toBe(true)
    expect(painel.getByText(COPY.inventor.trazerDeVolta) !== null).toBe(true)
  })

  test('Apoios: começar num estudo, aprofundar vira critério, aprender e pedir orientação', async () => {
    const chrome: PintaHostChrome = {
      menu: null,
      status: null,
      back: null,
      account: null,
      askHelp: { href: '/como-fazer', label: 'Como fazer' },
      askGuidance: { href: '/recados', label: 'Pedir orientação à equipe' },
    }
    await abrir(cenario([retangulo('a', AMARELO)]), {}, chrome)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    let painel = within(screen.getByRole('complementary', { name: V.apoiosTitulo }))
    expect(
      painel.getByRole('link', { name: 'Pedir orientação à equipe' }).getAttribute('href'),
    ).toBe('/recados')
    fireEvent.click(painel.getByRole('button', { name: V.desafios[0] }))
    await esperar(() =>
      expect(visionario()?.proposta?.criterios.map((item) => item.nome)).toEqual([V.desafios[0]]),
    )
    escrever(V.aprender, 'Curvas com a Caneta')
    fireEvent.click(painel.getByRole('button', { name: V.anotar }))
    await esperar(() => expect(visionario()?.aprender?.[0]?.texto).toBe('Curvas com a Caneta'))
    painel = within(screen.getByRole('complementary', { name: V.apoiosTitulo }))
    expect(painel.getByRole('link', { name: 'Como fazer' }) !== null).toBe(true)
    fireEvent.click(painel.getByRole('button', { name: new RegExp(`^${V.estudos[0]?.nome}`) }))
    await esperar(() => expect(versoes()).toEqual([A.antesDoEstudo(V.estudos[0]?.nome ?? '')]))
    expect(screen.queryByRole('complementary', { name: V.apoiosTitulo }) === null).toBe(true)
  })

  test('o rodapé: o Zappy só quando pede; com o apoio desligado, ele volta a ficar', async () => {
    await abrir(cenario([retangulo('a', AMARELO)]))
    const rodape = () => document.querySelector('.kz-rodape-da-ferramenta')
    expect(rodape()?.querySelector('img') === null).toBe(true)
    fireEvent.click(botao('Pedir uma dica'))
    expect(dica()).toBe(V.dicas.desenhar)
    expect(rodape()?.querySelector('img') !== null).toBe(true)
    fireEvent.click(botao('Fechar a dica'))
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    fireEvent.click(
      screen.getByRole('switch', { name: new RegExp(V.apoio.zappySoQuandoPedir.nome) }),
    )
    expect(rodape()?.querySelector('img') !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Pedir uma dica' }) === null).toBe(true)
  })
})

describe('na aula', () => {
  const PROPOSTA = {
    objetivo: 'Jogo do intervalo',
    publico: 'a turma do 7º ano',
    criterios: ['Reconhece em 5 segundos'],
    pedirTeste: false,
  }

  test('desligado: o Visionário segue no editor comum da aula', async () => {
    FAIXA_NA_AULA.liga = false
    render(<PintaLesson initialAsset={guardia()} presentation={VISIONARIO} />)
    await waitFor(() =>
      expect(screen.queryByRole('toolbar', { name: COPY.a11y.tools }) !== null).toBe(true),
    )
    expect(document.querySelector('.pin-faisca--visionario') === null).toBe(true)
  })

  test('ligado: curadoria, Proposta da parte só para ler, sem Pessoas, sem estudo e "Pronto!"', async () => {
    FAIXA_NA_AULA.liga = true
    const onFinish = mock(async () => true)
    let doc: PintaAsset | null = null
    render(
      <PintaLesson
        initialAsset={guardia()}
        presentation={VISIONARIO}
        allowTools={['select', 'polygon', 'ellipse']}
        lessonBrief={PROPOSTA}
        onFinish={onFinish}
        onChange={(next: PintaAsset) => {
          doc = next
        }}
      />,
    )
    await waitFor(() =>
      expect(document.querySelector('.pin-faisca--visionario') !== null).toBe(true),
    )
    expect(
      trilho()
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-keyshortcuts')),
    ).toEqual(['V', 'U', 'Y', null])
    expect(screen.queryByRole('button', { name: COPY.faisca.back }) === null).toBe(true)
    // A carta da ferramenta nova não oferece o estudo na aula.
    fireEvent.click(trilho().getByRole('button', { name: /^Polígono/ }))
    const carta = screen.getByRole('dialog', { name: V.novidade.poligono.titulo })
    expect(within(carta).queryByRole('button', { name: A.experimentar }) === null).toBe(true)
    fireEvent.click(within(carta).getByRole('button', { name: A.usarNoDesenho }))
    // Sem pedido de teste, a aba Pessoas não aparece.
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.testar }))
    expect(subs().queryByRole('button', { name: V.subs.pessoas }) === null).toBe(true)
    fireEvent.click(subs().getByRole('button', { name: V.subs.custo }))
    expect(screen.queryByRole('button', { name: V.simplificar }) === null).toBe(true)
    // A Proposta da parte: só para ler; a pessoa acrescenta os critérios dela.
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.proposta.nome))
    const painel = within(screen.getByRole('complementary', { name: V.propostaTitulo }))
    expect(painel.getByText(V.daParte) !== null).toBe(true)
    expect(painel.getByText('Jogo do intervalo') !== null).toBe(true)
    expect(painel.getByText('Reconhece em 5 segundos') !== null).toBe(true)
    expect(painel.queryByLabelText(V.objetivo) === null).toBe(true)
    escrever(V.novoCriterio, 'Lê-se em 32 px')
    fireEvent.click(painel.getByRole('button', { name: V.guardarCriterio }))
    // Na primeira gravação da Proposta, os critérios da parte entram no documento (ids `parte-N`,
    // na Proposta e no Arquiteto) para poderem ser votados e conferidos; seguem só para ler.
    await esperar(() =>
      expect(
        (doc as { visionario?: VisionarioWork } | null)?.visionario?.proposta?.criterios,
      ).toEqual([
        { id: 'parte-0', nome: 'Reconhece em 5 segundos', origem: 'parte' },
        expect.objectContaining({ nome: 'Lê-se em 32 px', origem: 'meu' }),
      ]),
    )
    expect(
      (doc as { arquiteto?: ArquitetoWork } | null)?.arquiteto?.criterios?.map((item) => [
        item.id,
        item.estado,
      ]),
    ).toEqual([
      ['parte-0', 'hipotese'],
      [expect.any(String), 'hipotese'],
    ])
    // Na lista da pessoa só o dela; o da parte fica no bloco da aula.
    expect(
      within(painel.getByRole('list', { name: V.criterios }))
        .getAllByRole('listitem')
        .map((item) => item.querySelector('b')?.textContent),
    ).toEqual(['Lê-se em 32 px'])
    // E o Comparar já vota no critério da parte.
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.comparar }))
    fireEvent.click(screen.getAllByRole('button', { name: A.fazerAlternativa })[0] as HTMLElement)
    await esperar(() =>
      expect(screen.queryByRole('group', { name: 'Reconhece em 5 segundos' }) !== null).toBe(true),
    )
    // Na Entrega: sem "Usar no jogo", sem "Trazer de volta"; Apoios sem "Começar por aqui".
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.entrega.nome))
    expect(screen.queryByRole('button', { name: A.usarNoJogo }) === null).toBe(true)
    expect(screen.queryByText(COPY.inventor.trazerDeVolta) === null).toBe(true)
    fireEvent.click(botao(PAINEIS_DA_FERRAMENTA.apoios.nome))
    expect(screen.queryByText(V.comecar) === null).toBe(true)
    fireEvent.click(botao(COPY.faisca.done))
    await esperar(() => expect(onFinish).toHaveBeenCalledTimes(1))
  })

  test('com o pedido de teste, a aba Pessoas aparece e o teste liga ao critério da parte', async () => {
    FAIXA_NA_AULA.liga = true
    let doc: PintaAsset | null = null
    render(
      <PintaLesson
        initialAsset={guardia()}
        presentation={VISIONARIO}
        lessonBrief={{ ...PROPOSTA, pedirTeste: true }}
        onChange={(next: PintaAsset) => {
          doc = next
        }}
      />,
    )
    await waitFor(() =>
      expect(document.querySelector('.pin-faisca--visionario') !== null).toBe(true),
    )
    fireEvent.click(tarefas().getByRole('button', { name: V.tarefas.testar }))
    fireEvent.click(subs().getByRole('button', { name: V.subs.pessoas }))
    // O teste liga ao critério da parte, que entra no documento na mesma gravação.
    fireEvent.click(botao(V.novoRegistro))
    escrever(V.entendeu, 'uma guardiã')
    fireEvent.click(
      within(screen.getByRole('group', { name: V.bateu })).getByRole('button', {
        name: V.bate.sim,
      }),
    )
    fireEvent.change(screen.getByLabelText(V.criterioDoTeste), { target: { value: 'parte-0' } })
    fireEvent.click(botao(V.guardarRegistro))
    const trabalhoDoDoc = () =>
      doc as { visionario?: VisionarioWork; arquiteto?: ArquitetoWork } | null
    await esperar(() => expect(trabalhoDoDoc()?.visionario?.testes?.[0]?.criterio).toBe('parte-0'))
    expect(trabalhoDoDoc()?.arquiteto?.criterios?.map((item) => item.id)).toEqual(['parte-0'])
    // Um desfazer tira o teste e os critérios da parte juntos.
    desfazer()
    await esperar(() => expect(trabalhoDoDoc()?.visionario).toBeUndefined())
  })
})
