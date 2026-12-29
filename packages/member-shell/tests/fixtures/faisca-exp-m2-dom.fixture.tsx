import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_M2_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-m2'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import { M2_PACE } from '../../src/components/activity-library/games/explorador/m2-comum'
import {
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from '../../src/components/activity-library/games/explorador/pedido-da-vez'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// O robô anda depressa no teste.
M2_PACE.passo = 1

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_M2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  const disabled = false
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  // A pergunta da vez vai para o balão do Zappy; aqui ela fica guardada para conferir.
  const pedidos: Record<keyof PedidosDoJogo, string | null> = { ...SEM_PEDIDOS }
  const dizer = (qual: keyof PedidosDoJogo, pergunta: string | null) => {
    pedidos[qual] = pergunta
  }
  const render = () =>
    root.render(
      <PedidoDaVez.Provider value={dizer}>
        <FaiscaGameFields
          id="jogo"
          config={item.config}
          state={state}
          disabled={disabled}
          marks={marks}
          mode={mode}
          onChange={(next) => {
            state = next
            marks = new Set()
            render()
          }}
          onSay={(text) => said.push(text)}
        />
      </PedidoDaVez.Provider>,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  /** Toca no botão cujo `aria-label` começa com `label` (ou é igual, com `exato`). */
  const tap = async (label: string, nth = 0, exato = false) => {
    const found = buttons().filter((element) => {
      const aria = element.getAttribute('aria-label') ?? ''
      return exato ? aria === label : aria.startsWith(label)
    })[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** As cartas de número: o `aria-label` é só o número. */
  const carta = (n: number) => tap(String(n), 0, true)
  const count = (label: string) =>
    buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))
      .length
  const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  /** Nenhum número como bolinha (o Explorador lê algarismos). */
  const noDots = () =>
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    carta,
    count,
    wait,
    said,
    state: () => state,
    /** A jogada, com os campos da mecânica que o teste lê. */
    play: <T,>() => state.play as unknown as T,
    evaluate,
    mark,
    close,
    noDots,
  }
}

const enabled = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => !button.disabled && !button.closest('fieldset:disabled'))

/** O cartão: a figura própria, a letra certa passa e a errada devolve o porquê. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  expect(exploradorCardFigure(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

/** O brinquedo parado (`still`) não deixa tocar em nada. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── E05 · A fita e a régua ───────────────────────────────────────────────────────────────

test('E05 R1: a rosa parece maior; na parede, a azul passa', async () => {
  const item = round(5, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Fita rosa')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A rosa só estava mais para a frente. Na parede, a azul passa!',
    marks: ['parede', 'fita-0'],
  })
  // O erro mostra o porquê: as duas na parede, com os clipes, e a rosa tremendo.
  await game.mark(['parede', 'fita-0'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  expect(game.container.textContent).toContain('7 clipes')
  expect(game.container.textContent).toContain('9 clipes')
  // O próximo toque já parte delas na parede.
  await game.tap('Fita azul')
  expect(game.state().play).toMatchObject({ pick: 1, at: [0, 0], clips: true })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Na parede, a azul passa: 9 clipes contra 7.',
  })
  await game.close()

  // Outro jeito: encostar e medir antes de escolher.
  const other = await mount(item)
  await other.tap('Encostar na parede')
  expect(other.state().play).toMatchObject({ at: [0, 0], clips: false, pick: null })
  await other.tap('Medir com clipes')
  expect(other.said.at(-1)).toBe('A rosa mede 7 clipes. A azul mede 9 clipes.')
  await other.tap('Fita azul')
  expect(other.evaluate()).toMatchObject({ result: 'passed' })
  await other.close()
})

test('E05 R2: a fita do 3 ao 8 mede 5; 8 é onde ela termina', async () => {
  const item = round(5, 1)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.carta(8)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Oito é onde ela termina. Conte os espaços a partir do 3.',
    marks: ['vaos', 'carta-8'],
  })
  // Os espaços aparecem contados (1 a 5) embaixo da fita.
  await game.mark(['vaos', 'carta-8'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  expect(game.container.textContent).toContain('12345')
  await game.tap('Arrastar para o zero')
  expect(game.state().play).toMatchObject({ at: [0], answer: null })
  await game.wait(350)
  expect(game.said.at(-1)).toBe('No zero! Agora veja onde a ponta chega.')
  await game.carta(5)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Do 3 ao 8 são 5 espaços. A fita mede 5.',
  })
  await game.close()
})

test('E05 R3: o cartão (7) e o brinquedo com o lápis do 2 ao 9', async () => {
  const item = round(5, 2)
  expectCard(item, 1, 0, 'Leu só a ponta.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.carta(9)
  expect(toy.said.at(-1)).toBe('Conte os espaços embaixo do lápis. Eles mostram a medida.')
  expect(toy.container.textContent).toContain('1234567')
  await toy.tap('Arrastar para o zero')
  expect(toy.state().play).toMatchObject({ at: [0] })
  await toy.carta(7)
  expect(toy.said.at(-1)).toBe('Do zero, a ponta chega no 7! Volte ao cartão e escolha.')
  // O brinquedo nunca confere: o estado não vira resposta do cartão.
  expect(toy.state().choice ?? null).toBeNull()
  await toy.close()
})

// ── E06 · Para onde o robô vai? ──────────────────────────────────────────────────────────

test('E06 R1: o programa até a padaria; a esquerda trocada é a mão errada', async () => {
  const item = round(6, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  for (let i = 0; i < 3; i++) await game.tap('Frente')
  await game.tap('Vira à esquerda')
  for (let i = 0; i < 3; i++) await game.tap('Frente')
  await game.tap('Andar')
  await game.wait(40)
  expect(game.state().play).toMatchObject({
    program: ['frente', 'frente', 'frente', 'esquerda', 'frente', 'frente', 'frente'],
  })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Direita de quem? A direita do robô! Olhe a mão verde dele.',
    marks: ['maos'],
  })
  // As mãos do robô piscam (a legenda aparece num lugar no celular e noutro no computador).
  await game.mark(['maos'])
  const maos = [...game.container.querySelectorAll('[aria-label^="As mãos do robô"]')]
  expect(maos.length).toBeGreaterThan(0)
  expect(maos.every((element) => element.classList.contains('animate-pulse'))).toBe(true)
  // Tocar num comando da fila apaga; o resto continua.
  for (let i = 0; i < 4; i++) await game.tap('Comando 4:')
  expect(game.state().play).toMatchObject({ program: ['frente', 'frente', 'frente'] })
  await game.tap('Vira à direita')
  for (let i = 0; i < 3; i++) await game.tap('Frente')
  expect(game.count('Comando ')).toBe(7)
  await game.tap('Andar')
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Chegou na padaria! Subiu até a fila dela e virou para a mão verde.',
  })
  await game.tap('Apagar o programa')
  expect(game.state().play).toMatchObject({ program: [] })
  await game.close()
})

test('E06 R2: o robô vem na sua direção e para na casa A', async () => {
  const item = round(6, 1)
  const game = await mount(item)
  game.noDots()
  expect(game.count('Comando ')).toBe(0)
  await game.tap('Casa C')
  expect(game.said.at(-1)).toBe('Vamos ver! Lá vai o robô.')
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ele está de frente para você: a direita dele é a sua esquerda!',
    marks: ['maos', 'casa-2'],
  })
  await game.mark(['maos', 'casa-2'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('Casa B')
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ele vira antes de andar de novo. Siga os três comandos.',
  })
  await game.tap('Casa A')
  await game.wait(40)
  expect(game.state().play).toMatchObject({ spot: 0 })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Ele virou para a mão verde: a sua esquerda.',
  })
  await game.close()
})

test('E06 R3: o cartão (esquerda) e o brinquedo da seta', async () => {
  const item = round(6, 2)
  expectCard(item, 0, 1, 'Essa é com um quarto de volta.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Pronto')
  expect(toy.said.at(-1)).toBe('Toque em Um quarto de volta para girar a seta.')
  await toy.tap('Um quarto de volta')
  await toy.tap('Pronto')
  expect(toy.said.at(-1)).toBe('Deu um quarto de volta. A pergunta pede 3.')
  await toy.tap('Um quarto de volta')
  await toy.tap('Um quarto de volta')
  expect(
    toy.container.querySelector('[aria-label="Seta apontando para a esquerda"]'),
  ).not.toBeNull()
  await toy.tap('Pronto')
  expect(toy.said.at(-1)).toBe(
    'Três quartos de volta! Veja para onde ela aponta. Volte ao cartão e escolha.',
  )
  await toy.tap('Recomeçar a seta')
  expect(toy.state().play).toMatchObject({ turns: 0 })
  await toy.close()
})

// ── E07 · Sem esquecer, sem repetir ──────────────────────────────────────────────────────

test('E07 R1: as seis fotos, de dois jeitos; a repetida não entra', async () => {
  const item = round(7, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Tirar foto')
  expect(game.said.at(-1)).toBe('Ponha um chapéu no bicho primeiro.')
  // Jeito 1: um bicho por vez, com todos os chapéus.
  for (const bicho of ['gato', 'cachorro']) {
    await game.tap(bicho, 0, true)
    for (const chapeu of ['vermelho', 'azul']) {
      await game.tap(`Chapéu ${chapeu}`)
      await game.tap('Tirar foto')
    }
  }
  expect(game.said.at(-1)).toBe('Foto 4! Faltam 2.')
  await game.tap('Chapéu azul')
  await game.tap('Tirar foto')
  expect(game.said.at(-1)).toBe('Essa já tem! Veja no álbum.')
  expect(game.play<{ photos: unknown[] }>().photos).toHaveLength(4)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Duas fotos faltam. Organize o álbum para ver quais.',
    marks: ['falta-0-2', 'falta-1-2'],
  })
  await game.tap('Organizar')
  expect(game.said.at(-1)).toBe('Na tabela, os lugares vazios mostram as fotos que faltam.')
  expect(game.container.querySelectorAll('[aria-label^="Falta: "]').length).toBe(2)
  await game.tap('Chapéu amarelo')
  await game.tap('Tirar foto')
  await game.tap('gato', 0, true)
  await game.tap('Chapéu amarelo')
  await game.tap('Tirar foto')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis fotos! Dois bichos, cada um com três chapéus.',
  })
  await game.close()

  // Jeito 2: um chapéu por vez, nos dois bichos.
  const other = await mount(item)
  for (const chapeu of ['amarelo', 'vermelho', 'azul'])
    for (const bicho of ['cachorro', 'gato']) {
      await other.tap(bicho, 0, true)
      await other.tap(`Chapéu ${chapeu}`)
      await other.tap('Tirar foto')
    }
  expect(other.play<{ photos: unknown[] }>().photos).toHaveLength(6)
  expect(other.evaluate()).toMatchObject({ result: 'passed' })
  await other.close()
})

test('E07 R2: cinco sorvetes; seis esquece a placa', async () => {
  const item = round(7, 1)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  // Um toque: pode; dois: proibido; três: limpa.
  await game.tap('Sorvete de morango na casquinha simples')
  await game.tap('Sorvete de morango na casquinha de chocolate')
  await game.tap('Sorvete de morango na casquinha de chocolate')
  expect(game.play<{ ticks: number[] }>().ticks.slice(0, 2)).toEqual([1, 2])
  await game.carta(6)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe a placa: morango na casquinha de chocolate não pode!',
    marks: ['carta-6', 'proibida-0-1'],
  })
  await game.mark(['carta-6', 'proibida-0-1'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(2)
  expect(
    game.container.querySelector(
      '[aria-label="Sorvete de morango na casquinha de chocolate, proibido"]',
    ),
  ).not.toBeNull()
  await game.carta(5)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Seis casas, menos a proibida: cinco sorvetes.',
  })
  await game.close()
})

test('E07 R3: o cartão (12) e o brinquedo da tabela de fotos', async () => {
  const item = round(7, 2)
  expectCard(item, 1, 0, 'Somou. Cada bicho usa cada chapéu!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.count('Tirar foto: ')).toBe(12)
  for (let i = 0; i < 12; i++) await toy.tap('Tirar foto: ')
  expect(toy.count('Foto: ')).toBe(12)
  expect(toy.said.at(-1)).toBe('A tabela está cheia! Agora conte as fotos.')
  await toy.carta(7)
  expect(toy.said.at(-1)).toBe('Somar não vale. Conte as fotos da tabela.')
  await toy.carta(10)
  expect(toy.said.at(-1)).toBe('Conte de novo: são quatro linhas de três.')
  await toy.carta(12)
  expect(toy.said.at(-1)).toBe('Doze fotos! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E08 · A tabela da turma ──────────────────────────────────────────────────────────────

test('E08 R1: os votos nas colunas; a maçã ganha por 1', async () => {
  const item = round(8, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  const nomes = ['maçã', 'banana', 'uva', 'laranja']
  await game.tap('Coluna da uva')
  expect(game.said.at(-1)).toBe('Toque primeiro num cartão de voto.')
  // A coluna errada não aceita o voto.
  await game.tap('Voto: maçã')
  await game.tap('Coluna da banana')
  expect(game.said.at(-1)).toBe('Esse voto é de maçã. Leve para a coluna da maçã.')
  expect(game.play<{ placed: (number | null)[] }>().placed.every((column) => column === null)).toBe(
    true,
  )
  expect(game.count('Voto: ')).toBe(10)
  for (const vote of [0, 1, 2, 0, 3, 1, 0, 2, 1, 0]) {
    await game.tap(`Voto: ${nomes[vote]}`)
    await game.tap(`Coluna da ${nomes[vote]}`)
  }
  expect(game.count('Voto: ')).toBe(0)
  expect(game.said.at(-1)).toBe('Pronto! O gráfico está cheio.')
  expect(game.pedido()).toBe('Qual fruta ganhou? Ela tem quantos votos a mais que a banana?')
  await game.carta(4)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quatro são os votos da maçã. Compare as duas colunas.',
    marks: ['diferenca', 'carta-4'],
  })
  await game.carta(1)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! A maçã ganhou por um voto: 4 contra 3.',
  })
  await game.close()
})

test('E08 R2: quatro figurinhas para oito crianças; oito figurinhas são 16', async () => {
  const item = round(8, 1)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  for (let i = 0; i < 8; i++) await game.tap('Figurinha, toque para pôr')
  expect(game.state().play).toMatchObject({ stickers: 8 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Oito figurinhas são 16 crianças! Cada figurinha vale DUAS crianças. Olhe a legenda!',
    marks: ['legenda', 'vale'],
  })
  await game.mark(['legenda', 'vale'])
  expect(game.container.querySelectorAll('.animate-pulse')).toHaveLength(1)
  for (let i = 0; i < 6; i++) await game.tap('Figurinha na banana')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Duas figurinhas valem 4 crianças. Ainda faltam.',
  })
  await game.tap('Figurinha, toque para pôr')
  await game.tap('Figurinha, toque para pôr')
  expect(game.count('Figurinha na banana')).toBe(4)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Quatro figurinhas: 2, 4, 6, 8 crianças!',
  })
  await game.close()
})

test('E08 R3: o cartão (11) e o brinquedo da tabela de dupla entrada', async () => {
  const item = round(8, 2)
  expectCard(item, 2, 0, 'Só as meninas.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Linha meninas')
  expect(toy.said.at(-1)).toBe('Meninas: 5, 3 e 4.')
  await toy.tap('Coluna pipa')
  expect(toy.said.at(-1)).toBe('Pipa: 3 meninas e 2 meninos.')
  await toy.tap('Coluna bola')
  expect(toy.said.at(-1)).toBe('Bola: 5 meninas e 6 meninos. Juntei as bolinhas: conte!')
  await toy.carta(6)
  expect(toy.said.at(-1)).toBe('Seis são só os meninos. E as meninas?')
  await toy.carta(11)
  expect(toy.said.at(-1)).toBe('Juntou as duas casas! Volte ao cartão e escolha.')
  await toy.close()
})
