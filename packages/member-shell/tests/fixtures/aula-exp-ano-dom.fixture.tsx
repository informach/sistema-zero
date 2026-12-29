import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  type FaiscaGameSolution,
} from '@sistemazero/core/activity-games'
import { AULAS_EXPLORADOR } from '@sistemazero/core/activity-games/aulas-explorador'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import {
  CASAS_DO_ANO,
  jogadaCertaDoAno,
} from '@sistemazero/core/activity-games/explorador/aula-exp-ano'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

type Rodada = Readonly<{ nome: string; config: FaiscaGameConfig; solution: FaiscaGameSolution }>
type DoAno = Extract<FaiscaGameConfig, { mechanic: 'aula_exp_ano' }>

const CARTAS = '[aria-label="Respostas"]'
const doCurso: Rodada[] = Object.entries(AULAS_EXPLORADOR).flatMap(([aula, momentos]) =>
  momentos.flatMap((m, i) =>
    m.config.mechanic === 'aula_exp_ano'
      ? [{ nome: `aula ${aula}.${i + 1}`, config: m.config, solution: m.solution }]
      : [],
  ),
)
const daBiblioteca = (nivel: string, jogos: typeof EXPLORADOR_BASICO_ACTIVITIES): Rodada[] =>
  jogos
    .filter((jogo) => jogo.number >= 19)
    .flatMap((jogo) =>
      jogo.rounds.map((r, i) => ({ nome: `${nivel} ${jogo.number}.${i + 1}`, ...r })),
    )

/** Monta a rodada e joga só com toques, pelos nomes que o leitor de tela diz. */
async function jogar({ nome, config, solution }: Rodada) {
  if (config.mechanic !== 'aula_exp_ano' || solution.mechanic !== 'aula_exp_ano')
    throw new Error(`${nome}: outra mecânica`)
  const { quadro, cartas } = config as DoAno
  const alvo = jogadaCertaDoAno(config, solution)
  if (!alvo) throw new Error(`${nome}: sem jogada certa`)
  let state: ActivityFaiscaGameState = createFaiscaGameState(config)
  let marks: ReadonlySet<string> = new Set()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () => {
    const mudou = (next: ActivityFaiscaGameState) => {
      state = next
      marks = new Set()
      render()
    }
    root.render(
      <FaiscaGameFields
        id="ano"
        config={config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={mudou}
        onDecide={mudou}
        onSay={() => {}}
      />,
    )
  }
  await act(async () => render())
  const toque = async (label: string, dentro = '') => {
    const achado = [
      ...container.querySelectorAll<HTMLElement>(`${dentro} button, ${dentro} [role="button"]`),
    ].find((b) => b.getAttribute('aria-label') === label)
    if (!achado) throw new Error(`${nome}: botão ausente: ${label}`)
    if (achado instanceof HTMLButtonElement && achado.disabled)
      throw new Error(`${nome}: botão desligado: ${label}`)
    await act(async () => {
      achado.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
  }
  const conferir = async () => {
    const r = evaluateFaiscaGame(config, solution, state)
    marks = new Set(r.marks ?? [])
    await act(async () => render())
    return r
  }
  const v = () => {
    if (state.play.mechanic !== 'aula_exp_ano') throw new Error(nome)
    return state.play.valores
  }
  const vezes = async (n: number, label: string) => {
    for (let i = 0; i < n; i++) await toque(label)
  }
  const contar = async (i: number, label: string) => {
    const falta = (alvo[i] ?? 0) - (v()[i] ?? 0)
    await vezes(Math.abs(falta), `${falta < 0 ? 'Tirar' : 'Pôr'}: ${label}`)
  }
  const botoes = () => [...container.querySelectorAll<HTMLButtonElement>('button')]

  // Antes de mexer, a rodada não está pronta (a figura parada já abre as cartas).
  const antes = await conferir()
  expect(antes.result, nome).toBe('not_yet')
  switch (quadro.tipo) {
    case 'relogio': {
      const resto = ((((alvo[0] ?? 0) - (v()[0] ?? 0)) % 720) + 720) % 720
      await vezes(Math.floor(resto / 60), 'Andar 1 hora')
      await vezes((resto % 60) / quadro.passo, `Andar ${quadro.passo} min`)
      break
    }
    case 'medidas':
      for (const [i, p] of quadro.pecas.entries()) await contar(i, p.rotulo)
      break
    case 'blocos':
      for (let i = 3; i >= 4 - quadro.casas; i--) {
        const casa = CASAS_DO_ANO[i] ?? ''
        if (quadro.conta?.op === '+') {
          if ((v()[i] ?? 0) >= 10)
            await toque(`Trocar 10 de ${casa} por 1 de ${CASAS_DO_ANO[i - 1]}`)
        } else if (quadro.conta) {
          const tirar = Math.floor(quadro.conta.b / 10 ** (3 - i)) % 10
          if ((v()[i] ?? 0) < tirar) {
            let origem = i - 1
            while (origem > 4 - quadro.casas && !v()[origem]) origem--
            for (let j = origem; j < i; j++)
              await toque(`Abrir 1 de ${CASAS_DO_ANO[j]} em 10 de ${CASAS_DO_ANO[j + 1]}`)
          }
          await vezes(tirar, `Tirar: ${casa}`)
        } else await contar(i, casa)
      }
      break
    case 'reta': {
      const saltos = [...quadro.saltos].sort((a, b) => b - a)
      for (let n = 0; n < 60 && v()[0] !== alvo[0]; n++) {
        const falta = (alvo[0] ?? 0) - (v()[0] ?? 0)
        const salto = saltos.find((s) => s <= Math.abs(falta)) ?? saltos.at(-1)
        const [mais, menos] =
          quadro.desenho === 'termometro' ? ['Subir', 'Descer'] : ['Andar', 'Voltar']
        await toque(`${falta > 0 ? mais : menos} ${salto}`)
      }
      break
    }
    case 'grupos':
      if (quadro.mexe !== 'cada') await contar(0, quadro.nomes?.[0] ?? 'grupos')
      if (quadro.mexe !== 'grupos') await contar(1, quadro.nomes?.[1] ?? 'em cada grupo')
      break
    case 'partes':
      for (const [i, n] of alvo.entries())
        for (let tem = 0; tem < n; tem++) await toque(`Pôr uma na parte ${i + 1} (tem ${tem})`)
      break
    case 'pintar':
      for (const i of alvo) await toque(quadro.nomes?.[i] ?? `Parte ${i + 1}`)
      break
    case 'malha':
      for (const i of alvo)
        await toque(
          `Linha ${Math.floor(i / quadro.colunas) + 1}, coluna ${(i % quadro.colunas) + 1}`,
        )
      break
    case 'saco':
      for (const i of quadro.cores.keys()) {
        const grupos = [...container.querySelectorAll('[role="group"][aria-label^="bolas "]')]
        await contar(i, grupos[i]?.getAttribute('aria-label') ?? '')
      }
      break
    case 'pesquisa':
      for (const [i, n] of alvo.entries()) {
        const colunas = botoes()
          .map((b) => b.getAttribute('aria-label') ?? '')
          .filter((l) => l.startsWith('Pôr na coluna '))
        await vezes(n, colunas[i] ?? '')
      }
      break
    case 'tabela': {
      const [l = 0, c = 0] = alvo
      const celulas = [...container.querySelectorAll('td button')].map(
        (b) => b.getAttribute('aria-label') ?? '',
      )
      await toque(celulas[l * quadro.colunas.length + c] ?? '')
      break
    }
    case 'pares':
      await vezes(alvo[0] ?? 0, 'Formar um par')
      break
    case 'latino': {
      const lado = quadro.figuras.length
      const prontas = quadro.dadas.map(([casa]) => casa)
      const escolher = botoes()
        .map((b) => b.getAttribute('aria-label') ?? '')
        .filter((l) => l.startsWith('Escolher: '))
      for (const [casa, n] of alvo.entries()) {
        if (prontas.includes(casa)) continue
        await toque(escolher[n] ?? '')
        await toque(`Linha ${Math.floor(casa / lado) + 1}, coluna ${(casa % lado) + 1}: vazia`)
      }
      break
    }
    case 'separar': {
      const nomes = [...container.querySelectorAll('[data-fg-drop="-1"] button')].map(
        (b) => b.getAttribute('aria-label') ?? '',
      )
      const destinos = botoes()
        .map((b) => b.getAttribute('aria-label') ?? '')
        .filter((l) => l.startsWith('Pôr em '))
      expect(new Set(destinos).size, `${nome}: destinos com o mesmo nome`).toBe(destinos.length)
      for (const [i, d] of alvo.entries()) {
        // Peças iguais somem da fila de cima uma a uma: a primeira solta é a desta vez.
        await toque(nomes[i] ?? '')
        await toque(destinos[d] ?? '')
      }
      break
    }
    case 'ordenar': {
      const nomes = botoes()
        .map((b) => b.getAttribute('aria-label') ?? '')
        // O botão do vidro só vira a janela; as figuras vêm depois dele.
        .filter((label) => label !== 'Ver do outro lado')
        .slice(0, quadro.itens.length)
      expect(new Set(nomes).size, `${nome}: itens com o mesmo nome`).toBe(nomes.length)
      for (const i of alvo) await toque(nomes[i] ?? '')
      break
    }
    case 'planta': {
      const casa = (i: number) => {
        const nome = `Linha ${Math.floor(i / quadro.colunas) + 1}, coluna ${(i % quadro.colunas) + 1}`
        const botao = botoes().find((b) => {
          const label = b.getAttribute('aria-label') ?? ''
          return label === nome || label.startsWith(`${nome},`)
        })
        return botao?.getAttribute('aria-label') ?? nome
      }
      for (const [i, c] of alvo.entries()) {
        if (quadro.pecas) await toque(`Peça: ${quadro.pecas[i]?.nome}`)
        await toque(casa(c))
      }
      break
    }
    case 'contas':
      for (const [i, n] of alvo.entries())
        await vezes(
          n / quadro.passo,
          `Pôr: ${i % 2 ? 'segundo' : 'primeiro'} número da conta ${Math.floor(i / 2) + 1}`,
        )
      break
    case 'problema': {
      const opcoes = quadro.partes.flatMap((p) => ('opcoes' in p ? [p.opcoes] : []))
      for (const [i, n] of alvo.entries())
        await toque(opcoes[i]?.[n] ?? '', `[aria-label="Pedaço ${i + 1} da história"]`)
      break
    }
    case 'sobrepor': {
      const [x = 0, y = 0] = alvo
      const eixos = [
        [x - (v()[0] ?? 0), 'direita', 'esquerda'],
        [y - (v()[1] ?? 0), 'baixo', 'cima'],
      ] as const
      for (const [falta, mais, menos] of eixos) {
        const seta = botoes()
          .map((b) => b.getAttribute('aria-label') ?? '')
          .find((label) => label.toLowerCase().includes(falta > 0 ? mais : menos))
        await vezes(Math.abs(falta), seta ?? '')
      }
      break
    }
    case 'mostra':
      break
  }
  let fim = await conferir()
  if (cartas) {
    expect(fim.marks, nome).toContain('etapa-2')
    const certa = solution.resposta ?? 0
    const errada = certa === 0 ? 1 : 0
    await toque(cartas[errada] ?? '', CARTAS)
    expect((await conferir()).marks, nome).toContain(`carta-${errada}`)
    await toque(cartas[certa] ?? '', CARTAS)
    fim = await conferir()
  }
  // Com o cartão A a E, falta só escolher a letra (o cartão é da tela da rodada, não do quadro).
  if (solution.card) {
    state = { ...state, choice: solution.card.answer }
    fim = await conferir()
  }
  expect(fim.result, `${nome}: ${fim.feedback}`).toBe('passed')
  const semNome = botoes().filter(
    (b) => !(b.getAttribute('aria-label') ?? b.textContent ?? '').trim(),
  ).length
  expect(semNome, `${nome}: botão sem nome`).toBe(0)
  await act(async () => root.unmount())
  container.remove()
}

test('as aulas 19 a 32 e os terceiros momentos jogam só com toques', async () => {
  expect(doCurso).toHaveLength(47)
  for (const r of doCurso) await jogar(r)
}, 60_000)

test('os quadros do conteúdo do ano nos jogos 1 a 18 jogam só com toques', async () => {
  const rodadas = (
    [
      ['basico', EXPLORADOR_BASICO_ACTIVITIES],
      ['intermediario', EXPLORADOR_INTERMEDIARIO_ACTIVITIES],
      ['avancado', EXPLORADOR_AVANCADO_ACTIVITIES],
    ] as const
  ).flatMap(([nivel, jogos]) =>
    jogos
      .filter((jogo) => jogo.number < 19)
      .flatMap((jogo) =>
        jogo.rounds.map((r, i) => ({ nome: `${nivel} ${jogo.number}.${i + 1}`, ...r })),
      )
      .filter((r) => r.config.mechanic === 'aula_exp_ano'),
  )
  expect(rodadas.map((r) => r.nome)).toEqual([
    'basico 14.1',
    'basico 17.1',
    'intermediario 5.1',
    'avancado 8.2',
    'avancado 8.3',
    'avancado 11.2',
    'avancado 11.3',
    'avancado 14.3',
  ])
  for (const r of rodadas) await jogar(r)
}, 60_000)

for (const [nivel, jogos] of [
  ['basico', EXPLORADOR_BASICO_ACTIVITIES],
  ['intermediario', EXPLORADOR_INTERMEDIARIO_ACTIVITIES],
  ['avancado', EXPLORADOR_AVANCADO_ACTIVITIES],
] as const)
  test(`os jogos 19 a 32 do ${nivel} jogam só com toques`, async () => {
    const rodadas = daBiblioteca(nivel, jogos as typeof EXPLORADOR_BASICO_ACTIVITIES)
    expect(rodadas).toHaveLength(42)
    for (const r of rodadas) await jogar(r)
  }, 60_000)
