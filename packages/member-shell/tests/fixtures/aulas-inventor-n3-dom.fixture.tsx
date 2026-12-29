import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { N3_AULAS } from '@sistemazero/core/activity-games/explorador/n3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = N3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const explanation = (item: AulaFaiscaMomento) =>
  (item.solution as unknown as { explanation: string }).explanation

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelos textos). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let decided = 0
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={(next) => {
          state = next
          marks = new Set()
          render()
        }}
        onDecide={(next) => {
          decided++
          state = next
          marks = new Set()
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Toca no botão cujo nome começa com `label`. */
  const tap = async (label: string) =>
    press(
      buttons().find((element) => (element.getAttribute('aria-label') ?? '').startsWith(label)),
      label,
    )
  /** Toca no botão de nome exato (“Peça 1” não é “Peça 10”, a tecla “1” não é “100”). */
  const exato = async (nome: string) =>
    press(
      buttons().find((element) => element.getAttribute('aria-label') === nome),
      nome,
    )
  /** Digita o número no teclado de toque e confirma. */
  const digita = async (n: number) => {
    for (const c of String(n)) await exato(c)
    await exato('Pronto')
  }
  /** Escolhe a previsão pelo texto do botão (dentro do painel da previsão). */
  const prever = async (texto: string) => {
    const painel = container.querySelector('[aria-label="Antes de fazer, preveja"]')
    const botao = [...(painel?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(
      (element) => element.textContent === texto,
    )
    await press(botao, `previsão ${texto}`)
  }
  /** O cartão do “Por quê?” com este texto. */
  const cartao = (texto: string) =>
    buttons().find(
      (element) =>
        element.getAttribute('aria-pressed') !== null &&
        (element.textContent ?? '').endsWith(texto),
    )
  const porque = async (texto: string) => press(cartao(texto), `porquê ${texto}`)
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const teclado = () => container.querySelector('[aria-label="Teclado de números"]')
  return {
    container,
    tap,
    exato,
    digita,
    prever,
    cartao,
    porque,
    said,
    check,
    close,
    el,
    teclado,
    state: () => state,
    decided: () => decided,
  }
}
type Jogo = Awaited<ReturnType<typeof mount>>

/** O fim de todo momento: o “Por quê?” abre com a comparação; o errado treme e diz o porquê. */
async function porQue(
  game: Jogo,
  item: AulaFaiscaMomento,
  comparacao: 'previsao-certa' | 'previsao-diferente',
  errado: string,
  fala: string,
  certo: string,
) {
  const aberto = await game.check()
  expect(aberto).toMatchObject({ result: 'not_yet', marks: ['porque', comparacao] })
  const pergunta = (item.config as unknown as { porque: { pergunta: string } }).porque.pergunta
  expect(game.el(pergunta)).not.toBeNull()
  expect(game.container.textContent).toContain(
    comparacao === 'previsao-certa' ? 'Deu certo!' : 'Deu diferente',
  )
  expect(game.teclado()).toBeNull()
  await game.porque(errado)
  expect(await game.check()).toMatchObject({ result: 'not_yet', feedback: fala })
  expect(game.cartao(errado)?.classList).toContain('fg-wrong')
  await game.porque(certo)
  expect(await game.check()).toMatchObject({ result: 'passed', feedback: explanation(item) })
}

test('I18 M1: +2 e −2; “ímpar” só depois de 4 jogadas; sobra 1 e 1; o porquê', async () => {
  const item = momento(18, 1)
  const game = await mount(item)
  expect(game.el('Antes de fazer, preveja')?.textContent).toContain('dá para chegar a 12?')
  await game.prever('Não dá')
  expect(game.el('Sua previsão: Não dá')).not.toBeNull()
  expect(game.container.textContent).not.toContain('ímpar')
  await game.tap('Tira 2 peças')
  expect(game.said.at(-1)).toBe('Ficou 3. Faltam 3 jogadas.')
  await game.tap('Tira 2 peças')
  await game.tap('Tira 2 peças')
  expect(game.said.at(-1)).toBe('Não dá para tirar 2 de 1.')
  expect(game.el('Tira 2 peças')?.style.animation).toContain('fg-shake')
  expect(game.state().play).toMatchObject({ jogadas: [-1, -1] })
  await game.tap('Põe 2 peças')
  expect(game.said.at(-1)).toBe('Ficou 3. Falta 1 jogada.')
  expect(game.container.textContent).not.toContain('ímpar')
  expect(game.decided()).toBe(0)
  await game.tap('Põe 2 peças')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback:
      'Olhe o histórico: todos são ímpares! E 12 é par. Registro: 5 em pares, sobra quanto?',
    marks: ['etapa-2'],
  })
  expect(game.el('Histórico')?.textContent).toContain('ímpar')
  expect(game.container.querySelectorAll('[data-peca="sobra"]')).toHaveLength(1)
  expect(game.teclado()).not.toBeNull()
  await game.tap('Põe 2 peças')
  expect(game.said.at(-1)).toBe('Agora complete o registro com o teclado.')
  await game.digita(2)
  expect(await game.check()).toMatchObject({
    feedback: '2 são os pares. A sobra é a peça sem par.',
  })
  expect(game.el('Lacuna da sobra')?.classList).toContain('fg-wrong')
  await game.digita(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: sobra 1. E quando a jogada põe ou tira 2, essa sobra muda?',
  })
  await game.digita(3)
  expect(await game.check()).toMatchObject({
    feedback: 'Os 2 que entram formam um par novo: a sobra não muda.',
  })
  await game.digita(1)
  await porQue(
    game,
    item,
    'previsao-certa',
    'Porque testei e não deu.',
    'Testes não bastam. Diga o que nunca muda.',
    '5 é ímpar, e somar ou tirar 2 mantém ímpar; 12 é par.',
  )
  await game.close()
})

test('I18 M2: passa 1 de b para a; (5, 7) não é (5, 8); 12 pinta as somas; 13; o porquê', async () => {
  const item = momento(18, 2)
  const game = await mount(item)
  await game.prever('Dá')
  await game.tap('Passa 1 de b para a')
  expect(game.said.at(-1)).toBe('Ficou (4, 8). Passe de novo.')
  await game.tap('Passa 1 de b para a')
  expect(game.said.at(-1)).toBe('a chegou a 5, mas b ficou 7, e não 8. Passe mais uma vez.')
  await game.tap('Passa 1 de b para a')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'O a passou por 5, mas o b estava em 7, não em 8. Some a 1ª dupla: 3 + 9.',
  })
  expect(game.el('Histórico')?.textContent).toBe('(3, 9)(4, 8)(5, 7)(6, 6)')
  await game.tap('Passa 1 de b para a')
  expect(game.said.at(-1)).toBe('Agora complete o registro com o teclado.')
  await game.digita(27)
  expect(await game.check()).toMatchObject({
    feedback: 'Aqui é somar, não multiplicar: 3 mais 9.',
  })
  await game.digita(12)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 12. Veja o histórico: toda dupla soma 12. E o alvo, 5 + 8?',
  })
  expect(game.el('Histórico')?.textContent?.match(/soma 12/g)).toHaveLength(4)
  await game.digita(12)
  expect(await game.check()).toMatchObject({
    feedback: '5 + 8 não dá 12. Conte de novo: 5 mais 8.',
  })
  await game.digita(13)
  await porQue(
    game,
    item,
    'previsao-diferente',
    'Porque 8 é par.',
    'Par não decide aqui. O que não muda é a soma.',
    'Toda jogada conserva a soma 12, e 5 + 8 = 13.',
  )
  await game.close()
})

test('I27 M1: 45 e 15; a peça que estoura volta; a grade com toques; o porquê', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await game.prever('Passa')
  await game.tap('Casa 2')
  expect(game.said.at(-1)).toBe('Primeiro o plano: some todos e reparta em 3. Use o teclado.')
  expect(game.el('Peça 9')).toBeNull()
  expect(game.el('Total da linha 1')).toBeNull()
  await game.digita(36)
  expect(await game.check()).toMatchObject({ feedback: 'Faltou o 9.' })
  expect(game.el('Lacuna da soma de todos')?.classList).toContain('fg-wrong')
  await game.digita(45)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 45. As 3 linhas usam todos os números. Quanto fica em cada uma?',
  })
  await game.digita(9)
  expect(await game.check()).toMatchObject({
    feedback: '9 é o maior número, não a soma da linha.',
  })
  await game.digita(15)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: cada linha soma 15. Complete a grade: toque numa peça e depois numa casa.',
  })
  expect(game.teclado()).toBeNull()
  expect(game.el('Total da linha 1')?.getAttribute('aria-label')).toBe('Total da linha 1: 8')
  expect(game.el('Total da diagonal 1')?.dataset.total).toBe('ok')
  await game.tap('Casa 2')
  expect(game.said.at(-1)).toBe('Escolha uma peça primeiro.')
  // O 9 em cima: a linha passa de 15 e a peça volta.
  await game.exato('Peça 9')
  expect(game.said.at(-1)).toBe('Agora toque numa casa vazia.')
  await game.tap('Casa 2')
  expect(await game.check()).toMatchObject({
    feedback: 'Essa linha passou de 15.',
    marks: ['volta-1', 'casa-1', 'linha-0', 'etapa-3'],
  })
  expect(game.el('Total da linha 1')?.getAttribute('aria-label')).toBe('Total da linha 1: 17')
  expect(game.el('Total da linha 1')?.dataset.total).toBe('passou')
  expect(game.el('Casa 2')?.classList).toContain('fg-wrong')
  expect(game.el('Casa 2')?.getAttribute('aria-label')).toBe('Casa 2: vazia')
  expect(game.el('Peça 9')).not.toBeNull()
  await game.tap('Casa 1')
  expect(game.said.at(-1)).toBe('Essa casa já está cheia.')
  for (const [peca, casa] of [
    ['Peça 7', 'Casa 2'],
    ['Peça 9', 'Casa 4'],
    ['Peça 1', 'Casa 6'],
  ] as const) {
    await game.exato(peca)
    await game.tap(casa)
    expect(await game.check()).toMatchObject({
      feedback: 'Isso! Confira os totais. Qual é a próxima?',
    })
  }
  expect(game.el('Total da linha 1')?.dataset.total).toBe('ok')
  await game.exato('Peça 3')
  await game.tap('Casa 8')
  expect(game.decided()).toBe(9)
  await porQue(
    game,
    item,
    'previsao-certa',
    'Porque 1 + 5 + 9 = 15.',
    'Uma linha é um caso. Por que todas? Os 45 repartidos em 3.',
    'As 3 linhas usam todos os números uma vez: 45 em 3 partes iguais.',
  )
  await game.close()
})

test('I27 M2: 2 a 10, só a soma da linha (18); a peça sem soma fechada volta; o porquê', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await game.prever('1')
  expect(game.el('Lacuna da soma de todos')).toBeNull()
  await game.digita(15)
  expect(await game.check()).toMatchObject({
    feedback: 'Os números agora vão de 2 a 10: a soma de todos é 54.',
  })
  await game.digita(18)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 18. Complete a grade: comece por uma linha com uma casa só vazia.',
  })
  await game.exato('Peça 4')
  await game.tap('Casa 4')
  expect(await game.check()).toMatchObject({
    feedback: 'Ainda não dá para conferir. Comece por uma linha com uma casa só vazia.',
    marks: ['volta-3', 'casa-3', 'etapa-2'],
  })
  for (const [peca, casa] of [
    ['Peça 8', 'Casa 2'],
    ['Peça 5', 'Casa 7'],
    ['Peça 2', 'Casa 6'],
    ['Peça 10', 'Casa 4'],
  ] as const) {
    await game.exato(peca)
    await game.tap(casa)
  }
  expect(game.el('Total da coluna 2')?.getAttribute('aria-label')).toBe('Total da coluna 2: 14')
  await game.exato('Peça 4')
  await game.tap('Casa 8')
  await porQue(
    game,
    item,
    'previsao-diferente',
    'Porque 15 + 1.',
    'São 3 números por linha, e cada um cresceu 1.',
    'Cada linha tem 3 números, e cada um cresceu 1: 15 + 3 = 18.',
  )
  await game.close()
})

test('I28 M1: desfazer do fim (o × 2 antes treme); 12, 6 e conferir 17; o porquê', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await game.prever('O × 2')
  expect(game.el('Tabela de estados')?.textContent).toBe('entrada?depois do × 2?saída17')
  await game.tap('Desfazer × 2')
  expect(game.said.at(-1)).toBe('Desfaça do fim para o começo: o último passo foi + 5.')
  expect(game.el('Desfazer × 2')?.style.animation).toContain('fg-shake')
  expect(game.decided()).toBe(0)
  await game.tap('Desfazer + 5')
  expect(await game.check()).toMatchObject({
    feedback: 'Desfazer o + 5 é tirar 5. Quanto é 17 − 5?',
  })
  expect(game.teclado()).not.toBeNull()
  await game.tap('Desfazer × 2')
  expect(game.said.at(-1)).toBe('Primeiro complete o registro com o teclado.')
  await game.digita(22)
  expect(await game.check()).toMatchObject({ feedback: 'Desfazer o + 5 é tirar 5, não somar.' })
  expect(game.el('Lacuna: 17 − 5 =')?.classList).toContain('fg-wrong')
  await game.digita(12)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: antes do + 5 era 12. Agora desfaça o × 2.',
  })
  expect(game.teclado()).toBeNull()
  expect(game.el('depois do × 2')?.getAttribute('aria-label')).toBe('depois do × 2: 12')
  await game.tap('Desfazer + 5')
  expect(game.said.at(-1)).toBe('O + 5 já foi desfeito.')
  await game.tap('Desfazer × 2')
  expect(await game.check()).toMatchObject({
    feedback: 'Desfazer o × 2 é dividir por 2. Quanto é 12 ÷ 2?',
  })
  await game.digita(9)
  expect(await game.check()).toMatchObject({ feedback: 'Reparta 12 em 2 partes iguais.' })
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: 'A entrada é 6? Confira: rode a máquina para a frente. 6 × 2 + 5 é quanto?',
  })
  expect(game.el('Entrada')?.getAttribute('aria-label')).toBe('Entrada: 6')
  await game.digita(12)
  expect(await game.check()).toMatchObject({
    feedback: 'Falta o + 5: 6 × 2 dá 12, e depois soma 5.',
  })
  await game.digita(17)
  await porQue(
    game,
    item,
    'previsao-diferente',
    'Porque somar é mais fácil.',
    'Não é questão de fácil: a ordem é do fim para o começo.',
    'O + 5 foi o último passo; desfaz-se do fim para o começo.',
  )
  await game.close()
})

test('I28 M2: + 3 e × 3, saiu 33; desfaz os dois e digita a entrada (8); o porquê', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await game.prever('O × 3')
  await game.tap('Desfazer + 3')
  expect(game.said.at(-1)).toBe('Desfaça do fim para o começo: o último passo foi × 3.')
  await game.tap('Desfazer × 3')
  expect(await game.check()).toMatchObject({
    feedback: 'O × 3 foi desfeito. Guarde o resultado de cabeça e desfaça o + 3.',
  })
  expect(game.teclado()).toBeNull()
  await game.tap('Desfazer + 3')
  expect(await game.check()).toMatchObject({
    feedback: 'Os dois passos foram desfeitos. Qual era a entrada? Faça as contas e digite.',
  })
  await game.digita(10)
  expect(await game.check()).toMatchObject({
    feedback: 'Confira: (10 + 3) × 3 = 39. O último passo foi × 3.',
  })
  await game.digita(11)
  expect(await game.check()).toMatchObject({
    feedback: '11 é o meio do caminho: falta desfazer o + 3.',
  })
  await game.digita(8)
  expect(game.el('Tabela de estados')?.textContent).toBe('entrada8depois do + 311saída33')
  await porQue(
    game,
    item,
    'previsao-certa',
    'Porque 33 ÷ 3 = 11.',
    '11 é o meio do caminho; falta desfazer o + 3.',
    '33 ÷ 3 = 11 e 11 − 3 = 8; conferindo, (8 + 3) × 3 = 33.',
  )
  await game.close()
})
