import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K1_AULAS } from '@sistemazero/core/activity-games/explorador/k1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = K1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). */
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
  /** Toca no botão com este nome (exato, se houver; senão o que começa com ele). */
  const tap = async (label: string, nth = 0) => {
    const exatos = buttons().filter((element) => element.getAttribute('aria-label') === label)
    const found = (
      exatos.length
        ? exatos
        : buttons().filter((element) =>
            (element.getAttribute('aria-label') ?? '').startsWith(label),
          )
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Digita o número no teclado de toque (“1”…“9”, “0”) e aperta “Pronto”. */
  const digita = async (n: number) => {
    for (const c of String(n)) await tap(c)
    await tap('Pronto')
  }
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const has = (label: string) =>
    [...container.querySelectorAll('[aria-label]')].some((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const teclado = () => container.querySelector('[aria-label="Teclado de números"]')
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    has,
    el,
    teclado,
    said,
    check,
    close,
    state: () => state,
    decided: () => decided,
  }
}

test('C01 M1: o 3 na centena volta com o porquê; 4, 3 e 0 montam 430; 7 soma os algarismos; 430 passa', async () => {
  const game = await mount(momento(1, 1))
  expect(game.teclado()).toBeNull()
  await game.tap('Casa das centenas')
  expect(game.said.at(-1)).toContain('Escolha um cartão.')
  await game.tap('Cartão 3')
  expect(game.said.at(-1)).toBe('Agora toque numa casa.')
  await game.tap('Casa das centenas')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Para o maior número, a centena recebe o maior cartão.',
    marks: ['casa-0', 'volta-0'],
  })
  expect(game.el('Casa das centenas')?.classList).toContain('fg-wrong')
  // Tocar no cartão e depois na casa: a alternativa ao arrastar.
  await game.tap('Cartão 4')
  await game.tap('Casa das centenas')
  expect(game.state().play).toMatchObject({ casas: [2, null, null] })
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: o 4 na centena. Agora a dezena.',
    marks: ['etapa-2'],
  })
  await game.tap('Cartão 3')
  await game.tap('Casa das dezenas')
  await game.check()
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  expect(await game.check()).toMatchObject({
    feedback: 'Número montado. Agora complete o registro: quanto dá ao todo? Use o teclado.',
    marks: ['etapa-3'],
  })
  expect(game.teclado()).not.toBeNull()
  await game.digita(7)
  const errado = await game.check()
  expect(errado).toMatchObject({
    feedback: '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
  })
  expect(errado.marks).toContain('lacuna-0')
  await game.digita(430)
  expect(game.state().play).toMatchObject({ registro: [430] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C01 M2: zero na frente volta; 504 explica a dezena; 540 passa', async () => {
  const game = await mount(momento(1, 2))
  await game.tap('Cartão 0')
  await game.tap('Casa das centenas')
  expect(await game.check()).toMatchObject({ marks: ['casa-0', 'volta-0'] })
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  expect(game.said.at(-1)).toBe('E os outros cartões?')
  await game.tap('Cartão 4')
  await game.tap('Casa das unidades')
  expect(await game.check()).toMatchObject({
    feedback: '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
  })
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C02 M1: o +1 hora fora da hora cheia é recusado; 40 + 60 + 10; 190 acende a hora; 110 passa', async () => {
  const game = await mount(momento(2, 1))
  await game.tap('Andar mais 1 hora')
  expect(game.said.at(-1)).toBe('Primeiro chegue à hora cheia. O +1 hora anda de 9h para 10h.')
  expect(game.state().play).toMatchObject({ chegou: 20 })
  for (let k = 0; k < 4; k++) await game.tap('Andar mais 10 minutos')
  expect(game.state().play).toMatchObject({ chegou: 60 })
  await game.tap('Andar mais 1 hora')
  expect(game.decided()).toBe(0)
  await game.tap('Andar mais 1 hora')
  expect(game.said.at(-1)).toBe('Passou das 10h10. Volte a andar de 10 em 10.')
  await game.tap('Andar mais 10 minutos')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Chegou às 10h10! Complete o registro: some os três trechos.',
  })
  expect(game.container.textContent).toContain('40 + 60 + 10 =')
  await game.digita(190)
  const errado = await game.check()
  expect(errado).toMatchObject({
    feedback: 'Isso conta a hora como 100 minutos. Uma hora tem 60.',
  })
  expect(errado.marks).toContain('hora')
  expect(errado.marks).toContain('lacuna-0')
  await game.digita(110)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C02 M2: começa às 8h30; 110 era o outro caso (o começo treme); 100 passa', async () => {
  const game = await mount(momento(2, 2))
  for (let k = 0; k < 3; k++) await game.tap('Andar mais 10 minutos')
  await game.tap('Andar mais 1 hora')
  await game.tap('Andar mais 10 minutos')
  expect(game.state().play).toMatchObject({ chegou: 130 })
  await game.check()
  expect(game.container.textContent).toContain('total:')
  await game.digita(110)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: 'Esse era o outro caso. Agora começa às 8h30.' })
  expect(errado.marks).toContain('inicio')
  expect(game.el('Começa às 8h30')?.classList).toContain('fg-wrong')
  await game.digita(100)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C03 M1: a estrela do 4 volta; 7 blocos de 3; o 8º não cabe; 3 fecha outro bloco; círculo passa', async () => {
  const game = await mount(momento(3, 1))
  await game.tap('Posição 4: estrela')
  expect(await game.check()).toMatchObject({
    feedback: 'A estrela voltou: aqui o bloco recomeça. Toque nos primeiros.',
    marks: ['fila-3'],
  })
  await game.tap('Pular mais 1 bloco')
  expect(game.said.at(-1)).toBe('Primeiro toque no bloco que se repete.')
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
  expect(game.state().play).toMatchObject({ marcados: [0, 1, 2] })
  expect(await game.check()).toMatchObject({
    feedback: 'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 23.',
  })
  for (let k = 0; k < 6; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  expect(game.said.at(-1)).toBe('Ainda cabe mais um bloco antes do 23.')
  await game.tap('Pular mais 1 bloco')
  await game.tap('Pular mais 1 bloco')
  expect(game.said.at(-1)).toBe('Passou da posição 23. Esse bloco não cabe inteiro.')
  expect(game.state().play).toMatchObject({ blocos: 7, parou: false })
  await game.tap('Parar aqui')
  expect(await game.check()).toMatchObject({
    feedback: '7 blocos chegam ao 21. Complete o registro: quanto sobra até o 23?',
  })
  await game.digita(3)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: 'Com 3 fecha outro bloco: chegaria ao 24.' })
  expect(errado.marks).toContain('outro')
  await game.digita(2)
  expect(await game.check()).toMatchObject({
    feedback: 'Sobram 2: o 22 e o 23. Qual símbolo fica no 23?',
  })
  await game.tap('estrela')
  expect(await game.check()).toMatchObject({ feedback: 'Sobra 2: é o 2º do bloco.' })
  await game.tap('círculo')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C03 M2: o bloco já vem; 10 blocos chegam ao 30; estrela e círculo dizem por quê; quadrado passa', async () => {
  const game = await mount(momento(3, 2))
  for (let k = 0; k < 10; k++) await game.tap('Pular mais 1 bloco')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: '10 blocos chegam ao 30. Qual símbolo fica no 30?',
  })
  await game.tap('estrela')
  expect(await game.check()).toMatchObject({
    feedback: 'Sobra zero: a posição 30 fecha o 10º bloco.',
  })
  await game.tap('círculo')
  expect(await game.check()).toMatchObject({ feedback: 'Círculo fica no meio do bloco.' })
  await game.tap('quadrado')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C04 M1: a tesoura do terço é recusada; metade 6; o terço é do resto; 4 é das 12; sobram 4', async () => {
  const game = await mount(momento(4, 1))
  await game.tap('Cortar depois da peça 4')
  expect(game.said.at(-1)).toBe('Assim seria um terço. Primeiro a metade: 2 partes iguais.')
  await game.tap('Cortar em 3 partes iguais')
  expect(game.said.at(-1)).toBe('Primeiro a metade: 2 partes iguais.')
  await game.tap('Cortar depois da peça 6')
  expect(game.state().play).toMatchObject({ corte: 6 })
  await game.tap('Parte de 6 peças')
  expect(await game.check()).toMatchObject({
    feedback: 'Metade usada. Complete: metade de 12 é quanto?',
  })
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso! Restam 6: elas são o novo inteiro. Agora corte esse resto em 3.',
  })
  await game.tap('Cortar depois da peça 4')
  expect(game.said.at(-1)).toBe('O terço é do que restou, não das 12.')
  await game.tap('Cortar depois da peça 8')
  expect(game.said.at(-1)).toBe('Mais um corte: 3 partes iguais do resto.')
  await game.tap('Cortar depois da peça 10')
  expect(game.state().play).toMatchObject({ cortes: [8, 10] })
  await game.tap('Parte de 2 peças')
  expect(await game.check()).toMatchObject({
    feedback: 'Um terço usado. Complete: um terço de 6 é quanto?',
  })
  await game.digita(4)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: '4 é o terço de 12. O inteiro agora é o resto: 6.' })
  expect(errado.marks).toContain('resto')
  await game.digita(2)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso! Agora conte: quantas peças sobram?',
  })
  await game.digita(6)
  expect(await game.check()).toMatchObject({ feedback: 'Falta tirar o terço que você usou.' })
  await game.digita(4)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C04 M2: ÷ 2 e ÷ 3 sem tesouras; ÷ 2 no resto é recusado; 4 é das 24; sobram 8', async () => {
  const game = await mount(momento(4, 2))
  expect(game.has('Cortar depois da peça')).toBe(false)
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 12 peças', 1)
  expect(game.state().play).toMatchObject({ metade: 'direita' })
  expect(await game.check()).toMatchObject({
    feedback: 'Metade usada. O que restou é o novo inteiro. Agora um terço dele.',
  })
  await game.tap('Cortar em 2 partes iguais')
  expect(game.said.at(-1)).toBe('Agora é um terço: 3 partes iguais do resto.')
  await game.tap('Cortar em 3 partes iguais')
  expect(game.state().play).toMatchObject({ cortes: [4, 8] })
  await game.tap('Parte de 4 peças')
  expect(await game.check()).toMatchObject({ feedback: 'Quantas peças sobram, das 24?' })
  await game.digita(4)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: 'O terço é do resto, 12 peças, não das 24.' })
  expect(errado.marks).toContain('resto')
  await game.digita(8)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C05 M1: a caixa fica; o lado que subiu recusa; só as caixas contra 10; 14 e 10 com o porquê; 5 passa', async () => {
  const game = await mount(momento(5, 1))
  expect(game.teclado()).toBeNull()
  await game.tap('Caixa, prato da esquerda')
  expect(game.said.at(-1)).toBe('A caixa fica: queremos saber quanto ela vale.')
  // Tocar na peça tira (a alternativa a arrastar para fora do prato).
  await game.tap('Peça pequena, prato da direita')
  expect(game.said.at(-1)).toBe('A balança inclinou. Tire o mesmo dos dois lados.')
  await game.tap('Peça pequena, prato da direita')
  expect(game.said.at(-1)).toBe('Esse lado já subiu. Tire do outro lado.')
  await game.tap('Peça pequena, prato da esquerda')
  expect(game.said.at(-1)).toBe('Igual de novo! Continue: tire o mesmo dos dois lados.')
  await game.tap('Peça pequena, prato da esquerda')
  expect(game.decided()).toBe(0)
  await game.tap('Peça pequena, prato da direita')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Igual! Ficaram só as caixas. Complete: 12 − 2 é quanto?',
  })
  await game.digita(14)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: 'Tiramos 2: é menos, não mais.' })
  expect(errado.marks).toContain('direita')
  await game.digita(10)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: as duas caixas valem 10. Agora reparta entre as duas.',
  })
  await game.digita(10)
  expect(await game.check()).toMatchObject({ feedback: '10 é para as duas caixas juntas.' })
  await game.digita(5)
  expect(game.state().play).toMatchObject({ registro: [10, 5] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C05 M2: o teclado já vem; 6 antes de tirar; tira 4 de cada lado; 8 é das duas; 4 passa', async () => {
  const game = await mount(momento(5, 2))
  expect(game.teclado()).not.toBeNull()
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: 'Primeiro tire as 4 unidades dos dois lados.',
  })
  for (let k = 0; k < 4; k++) {
    await game.tap('Peça pequena, prato da esquerda')
    await game.tap('Peça pequena, prato da direita')
  }
  expect(game.state().play).toMatchObject({ registro: [] })
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({
    feedback: 'Igual! Só as caixas de um lado. Quanto vale cada caixa?',
  })
  await game.tap('Peça pequena, prato da direita')
  expect(game.said.at(-1)).toBe('Agora digite quanto vale cada caixa.')
  await game.digita(8)
  expect(await game.check()).toMatchObject({ feedback: '8 é para as duas caixas juntas.' })
  await game.digita(4)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
