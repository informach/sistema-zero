import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { invParidadeFala, invRestosFala } from '@sistemazero/core/activity-games/explorador/n1'
import { QR1_AULAS } from '@sistemazero/core/activity-games/explorador/qr1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = QR1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  revisao: Readonly<{ errada: number; certo: number }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, das linhas e dos cartões da revisão). Como o palco: o que decide
 * (`onDecide`, ou uma mudança que `faiscaGameDecides` reconhece) guarda a jogada e o servidor
 * confere; as marcas voltam para a tela e passar trava o jogo.
 */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let passou = false
  let pendente = false
  const said: (string | null)[] = []
  const falas: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const confere = () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    falas.push(result.feedback)
    marks = new Set(result.result === 'not_yet' ? (result.marks ?? []) : [])
    passou = result.result === 'passed'
  }
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={passou}
        marks={marks}
        onChange={(next) => {
          const decide = faiscaGameDecides(item.config, state, next)
          state = next
          marks = new Set()
          pendente ||= decide
          render()
        }}
        onDecide={(next) => {
          state = next
          marks = new Set()
          pendente = true
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const buttons = (dentro: ParentNode = container) => [
    ...dentro.querySelectorAll<HTMLButtonElement>('button'),
  ]
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
    if (!pendente) return
    pendente = false
    await act(async () => {
      confere()
      render()
    })
  }
  /** Toca no botão com este nome (exato, se houver; senão o `nth` que começa com ele). */
  const tap = async (label: string, nth = 0) => {
    const exatos = buttons().filter((element) => element.getAttribute('aria-label') === label)
    const found = exatos.length
      ? exatos[nth]
      : buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))[
          nth
        ]
    await press(found, `${label} (${nth})`)
  }
  /** Uma tecla do teclado de toque (dentro do “Teclado de números”, quando ele tem esse nome). */
  const tecla = async (nome: string) => {
    const teclado = container.querySelector('[aria-label="Teclado de números"]') ?? container
    await press(
      buttons(teclado).find((element) => element.getAttribute('aria-label') === nome),
      `tecla ${nome}`,
    )
  }
  /** Digita o número no teclado de toque e confirma (✓). */
  const digita = async (n: number) => {
    for (const c of String(n)) await tecla(c)
    await tecla('Pronto')
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  /** O elemento com este nome exato (o título da revisão pode ter caracteres especiais). */
  const exato = (label: string) =>
    [...container.querySelectorAll<HTMLElement>('[aria-label]')].find(
      (element) => element.getAttribute('aria-label') === label,
    ) ?? null
  const has = (label: string) => el(label) !== null
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    tecla,
    digita,
    el,
    exato,
    has,
    said,
    fala: () => falas.at(-1),
    marks: () => marks,
    state: () => state,
    passou: () => passou,
    buttons,
    press,
    close,
  }
}
type Jogo = Awaited<ReturnType<typeof mount>>

/** Antes de jogar: a previsão cobre o brinquedo; a escolha (toque no texto) vira o selo. */
async function preve(game: Jogo, item: AulaFaiscaMomento, texto: string) {
  const { previsao } = item.config as unknown as Passo
  const painel = game.el('Antes de fazer, preveja')
  expect(painel).not.toBeNull()
  expect(painel?.textContent).toContain(previsao.pergunta)
  expect(previsao.opcoes).toContain(texto)
  await game.press(
    game.buttons(painel ?? undefined).find((botao) => botao.textContent === texto),
    `previsão ${texto}`,
  )
  expect(game.el('Antes de fazer, preveja')).toBeNull()
  expect(game.el(`Sua previsão: ${texto}`)).not.toBeNull()
  expect(game.passou()).toBe(false)
}

/**
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa
 * treme e o Zappy diz por que ela está certa; a linha com o erro fica riscada e aparecem os 3
 * cartões; a correção errada fica marcada e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  certa: number,
  falaCerta: string,
  errado: number,
  falaErrada: string,
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.exato(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain('Revise a solução')
  expect(painel()?.textContent).toContain('Toque na linha que tem o erro.')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const linha = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${indice + 1}${revisao.linhas[indice]}`)
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${revisao.itens[indice]}`)
  expect(revisao.linhas.every((_, i) => linha(i) !== undefined)).toBe(true)
  expect(cartao(0)).toBeUndefined()
  // Uma linha certa: treme, e o Zappy diz por que ela está certa.
  expect(certa).not.toBe(solucao.revisao.errada)
  await game.press(linha(certa), `linha ${certa}`)
  expect(game.fala()).toBe(falaCerta)
  expect(game.passou()).toBe(false)
  expect(linha(certa)?.classList).toContain('fg-wrong')
  expect(linha(certa)?.getAttribute('aria-pressed')).toBe('true')
  expect(cartao(0)).toBeUndefined()
  // A linha com o erro: fica riscada e aparecem os 3 cartões de correção.
  const errada = solucao.revisao.errada
  await game.press(linha(errada), `linha errada ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(painel()?.textContent).toContain(revisao.pergunta)
  expect(linha(errada)?.innerHTML).toContain('line-through')
  expect(linha(errada)?.disabled).toBe(true)
  expect([0, 1, 2].every((i) => cartao(i) !== undefined)).toBe(true)
  // A correção errada: fica marcada, e o Zappy diz o porquê.
  expect(errado).not.toBe(solucao.revisao.certo)
  await game.press(cartao(errado), `correção ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(cartao(solucao.revisao.certo), 'correção certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.revisao.certo)?.disabled).toBe(true)
}

/** Deixa o tempo passar dentro do `act` (a volta do ponteiro no relógio de restos). */
const espera = (ms: number) => act(async () => new Promise((fim) => setTimeout(fim, ms)))
/** Espera o ponteiro parar depois da fala `desde` (cada `act` deixa a volta andar um passo). */
async function ateParar(game: Jogo, desde: number) {
  const parou = () => game.said.slice(desde).some((fala) => fala?.startsWith('Parou!'))
  for (let k = 0; k < 80 && !parou(); k++) await espera(150)
}

test('A01 M1: prevê “Não passa”; o 3 na centena volta; 430; 7 volta; a revisão', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cartão 3')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 4')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 3')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(7)
  expect(game.fala()).toBe('4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.')
  await game.digita(430)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: a centena é a casa que vale mais.',
    1,
    'Muda: 403 é menor que 430. O zero na dezena desperdiça a casa.',
  )
  await game.close()
})

test('A01 M2: prevê “Fica maior”; 504 volta; 540; a revisão', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica maior')
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 4')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
  )
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: o 5 rende mais na centena.',
    0,
    'Na unidade o 5 vale só 5. Na centena vale 500.',
  )
  await game.close()
})

test('A02 M1: prevê “Mais que 6”; metade; o terço do resto; 4 volta; sobram 4; a revisão', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 6')
  await game.tap('Cortar depois da peça 6')
  await game.tap('Parte de 6 peças', 1)
  await game.digita(6)
  await game.tap('Cortar depois da peça 2')
  await game.tap('Cortar depois da peça 4')
  await game.tap('Parte de 2 peças')
  await game.digita(4)
  expect(game.fala()).toBe('4 é o terço de 12. O inteiro agora é o resto: 6.')
  await game.digita(2)
  await game.digita(4)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: metade de 12 é 6, e as outras 6 ficam.',
    0,
    'A conta está certa, mas o terço é do que restou: 6, e não 12.',
  )
  await game.close()
})

test('A02 M2: prevê “Sim, o dobro”; ÷ 2 e ÷ 3; 4 volta; 8; a revisão', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim, o dobro')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 12 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 4 peças')
  await game.digita(4)
  expect(game.fala()).toBe('O terço é do resto, 12 peças, não das 24.')
  await game.digita(8)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: usou 12 e ficaram 12.',
    1,
    'O terço é do resto, 12, e não das 24. E a metade usada também sai.',
  )
  await game.close()
})

test('A03 M1: prevê “Meio”; o bloco; 7 blocos; 3 volta; 2; o círculo; a revisão', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Meio')
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
  for (let k = 0; k < 7; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 24.')
  await game.digita(2)
  await game.tap('estrela')
  expect(game.fala()).toBe('Sobra 2: é o 2º do bloco.')
  await game.tap('círculo')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: o bloco que se repete tem 3 símbolos.',
    0,
    'A pergunta é a posição 23. Passar dela muda a pergunta.',
  )
  await game.close()
})

test('A03 M2: prevê “Não”; 10 blocos; o círculo volta; o quadrado; a revisão', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
  for (let k = 0; k < 10; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('círculo')
  expect(game.fala()).toBe('Círculo fica no meio do bloco.')
  await game.tap('quadrado')
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 10 blocos de 3 chegam ao 30, sem sobra.',
    0,
    'Meio é sobra 2, como no 23. Sobra zero não é o meio.',
  )
  await game.close()
})

test('A04 M1: prevê “Mais de 7”; a linha enche; 9 volta; 10 e 9; a revisão', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 7')
  await game.tap('Símbolo estrela: testar cada moldura')
  await game.tap('Símbolo lua: testar cada moldura')
  await game.digita(9)
  expect(game.fala()).toBe(
    '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(10)
  await game.digita(9)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: cada linha da tabela tem 5 casas.',
    0,
    'Somar conta as peças. Os pares são símbolo com moldura: 2 × 5.',
  )
  await game.close()
})

test('A04 M2: prevê “Não passa”; a tabela 4 × 4; 8 volta; 15; a revisão', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(8)
  expect(game.fala()).toBe('4 mais 4 conta as peças, não os pares.')
  await game.digita(15)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: a tabela 4 por 4 tem 16 casas.',
    1,
    'O coração em outra moldura é permitido. Só um par é proibido.',
  )
  await game.close()
})

test('A05 M1: prevê “Bastam”; o pior caso, 3 + 3; mais uma; 6 volta; 7; a revisão', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 1')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 2')
  expect(game.fala()).toBe('3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?')
  await game.digita(6)
  await game.tap('Caixa 1')
  await game.digita(6)
  expect(game.fala()).toBe('Com 6 dá para não ter 4. Conte a peça a mais.')
  await game.digita(7)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: é isso que a pergunta pede.',
    0,
    '8 dá 4 em cada uma. Basta uma caixa com 4: antes disso já garante.',
  )
  await game.close()
})

test('A05 M2: prevê “Menos de 14”; 12 no pior caso; a 13ª; 12 volta; 13; a revisão', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos de 14')
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4']) await game.tap(caixa)
  await game.tap('Caixa 3')
  await game.digita(12)
  expect(game.fala()).toBe('Com 12 todas ficam com 3.')
  await game.digita(13)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: com 3 em cada, ainda não há 4 juntas.',
    0,
    'Testar mais não basta: 3, 3, 3 e 3 já mostra que 12 não garante.',
  )
  await game.close()
})

test('A06 M1: prevê “Antes”; 12, 24; 36; os toques de B; 216 volta; 36; a revisão', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  await game.tap('Sino A: mais 12 segundos')
  await game.tap('Sino A: mais 12 segundos')
  await game.digita(36)
  await game.tap('Apito B: mais 18 segundos')
  await game.tap('Apito B: mais 18 segundos')
  await game.digita(216)
  expect(game.fala()).toBe('12 × 18 também é um encontro, mas não o primeiro.')
  await game.digita(36)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os múltiplos de 12.',
    1,
    'Aos 6 s nenhum sinal toca. 6 divide os dois; o encontro é múltiplo.',
  )
  await game.close()
})

test('A06 M2: prevê “Só em 16 × 24”; dois de A e dois de B; 96 volta; 48; a revisão', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Só em 16 × 24')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.digita(96)
  expect(game.fala()).toBe('Também é encontro, mas antes já tocaram juntos.')
  await game.digita(48)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados do problema.',
    0,
    'Ser o maior não basta: A toca aos 16, 32, 48. Não toca aos 24.',
  )
  await game.close()
})

test('A07 M1: prevê “Sobra”; cinco grupos de 3; a sobra; 4 volta; 5 e 1; a revisão', async () => {
  const item = momento(7, 1)
  const config = item.config as Parameters<typeof invRestosFala.grupo>[0]
  const game = await mount(item)
  await preve(game, item, 'Sobra')
  for (let k = 0; k < 5; k++) await game.tap('Mais um grupo de 3')
  await game.tap('Mais um grupo de 3')
  expect(game.fala()).toBe(invRestosFala.sobra(config))
  await game.digita(4)
  expect(game.fala()).toBe('Com 4 sobrando, ainda cabe um grupo de 3.')
  await game.digita(5)
  await game.digita(1)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: dividir por 3 é fazer grupos de 3.',
    0,
    'Com 4 sobrando ainda cabe um grupo de 3. O resto é menor que 3.',
  )
  await game.close()
})

test('A07 M2: prevê “Depende do número”; 7 → 22; 12 → 37; resto sempre 2; a revisão', async () => {
  const item = momento(7, 2)
  const game = await mount(item)
  await preve(game, item, 'Depende do número')
  let desde = game.said.length
  await game.tap('Cartão 7')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(22))
  await game.digita(7)
  expect(game.fala()).toBe('O resto por 5 vai de 0 a 4.')
  await game.digita(2)
  desde = game.said.length
  await game.tap('Cartão 12')
  expect(game.fala()).toBe('12 × 3 + 1 = 37. Veja as 37 peças dando voltas no relógio de 5.')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(37))
  await game.digita(2)
  expect(game.fala()).toBe('De novo resto 2! Conclua: o resto é sempre quanto?')
  await game.digita(2)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: é o dado do problema.',
    0,
    'Dois testes não provam para todos. A conta com o resto prova.',
  )
  await game.close()
}, 20_000)

test('A08 M1: prevê “Não pode”; junta 3, 5 e 7; 8 volta; 15, ímpar; outro trio; a revisão', async () => {
  const item = momento(8, 1)
  const config = item.config as Parameters<typeof invParidadeFala.outroTrio>[0]
  const game = await mount(item)
  await preve(game, item, 'Não pode')
  await game.tap('Cartão 3')
  await game.tap('Cartão 5')
  await game.tap('Cartão 3 + 5 = 8')
  await game.tap('Cartão 7')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma de só dois cartões. Falta o terceiro.')
  await game.digita(15)
  await game.tap('ímpar')
  await game.tap('Teste outro trio')
  expect(game.said.at(-1)).toBe(invParidadeFala.outroTrio(config))
  await game.tap('ímpar')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: é isso que faz o número ser ímpar.',
    0,
    'Um teste não prova para todos. A bolinha sozinha explica.',
  )
  await game.close()
})

test('A08 M2: prevê “Dá”; três dominós; contar; 0 volta; sobra 1; a revisão', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  await game.tap('Casa 1, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 3, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 11, livre')
  await game.tap('Contar as casas')
  await game.digita(0)
  expect(game.fala()).toBe('25 é ímpar: de 2 em 2, não fecha. Olhe a casa 25.')
  await game.digita(1)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 5 × 5 = 25.',
    1,
    'Não conseguir não prova. A conta das casas prova.',
  )
  await game.close()
})

test('A09 M1: prevê “Passa”; tira o pedaço; 10 volta; 4, 2; devolve; 5; a revisão', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Pedaço da diferença, 3, na barra do maior')
  await game.digita(10)
  expect(game.fala()).toBe('Tire o pedaço: 7 menos 3, não mais.')
  await game.digita(4)
  await game.digita(2)
  await game.tap('Devolver o pedaço')
  await game.digita(5)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: a diferença 3 é o pedaço a mais do maior.',
    0,
    'Tirar o pedaço é menos, não mais: 7 − 3.',
  )
  await game.close()
})

test('A09 M2: prevê “Diferentes”; diferença 0; 8 volta; 4; a revisão', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Diferentes')
  await game.tap('Comparar barras')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois.')
  await game.digita(4)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são as duas condições.',
    0,
    'Só com diferença 0. Com soma 7 e diferença 3, deu 5.',
  )
  await game.close()
})

test('A11 M1: prevê “Volta a 200”; 40, 240; nova barra; 50 volta; 60, 180; a revisão', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, 'Volta a 200')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(40)
  await game.digita(240)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(50)
  expect(game.fala()).toBe('Os 25% são do novo valor, 240.')
  await game.digita(60)
  await game.digita(180)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 20% são 2 colunas de 20.',
    1,
    'Não se juntam taxas: cada uma tem a sua base, 200 e depois 240.',
  )
  await game.close()
})

test('A11 M2: prevê “Sim”; aumenta, nova barra, um quarto; 380 volta; 360; a revisão', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(380)
  expect(game.fala()).toBe('Os 25% são do novo valor, 480, não de 400.')
  await game.digita(360)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os dados, nessa ordem.',
    0,
    'Somar taxas não serve: a 2ª taxa é de outra base.',
  )
  await game.close()
})

test('A12 M1: prevê “Menos de 100 m”; a régua; 3 cm; 6000 cm; 600 volta; 60; a revisão', async () => {
  const item = momento(12, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 100 m')
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(6000)
  await game.digita(600)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(60)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: é o que a escala diz.',
    0,
    'Tirar um zero divide por 10. Para metros, divida por 100.',
  )
  await game.close()
})

test('A12 M2: prevê “Cai pela metade”; 1 : 4000; 12000 volta; 120; a revisão', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Cai pela metade')
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(12000)
  expect(game.fala()).toBe('Isso está em centímetros. A pergunta pede metros.')
  await game.digita(120)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: foi o caso de antes.',
    1,
    'O segmento é o mesmo, mas cada cm agora vale mais.',
  )
  await game.close()
})
