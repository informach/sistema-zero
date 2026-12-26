// A fala do Zappy nas finanças do Arquiteto, do Visionário e do Realizador: a pergunta não sai do balão, o
// recado fica embaixo, e errar de novo não repete a frase.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  faltaNaMesa,
  montarFala,
  painelDoAcerto,
  parteFeita,
  pistaDaMesa,
} from '../src/components/activity-library/games/construtor-financeira/fala-das-maiores'
import { passarAbertura } from './support/tela-das-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

const mesa = {
  kind: 'lab',
  q: 'O grêmio tem R$ 90.',
  goal: 'Monte um pedido de R$ 90.',
  ask: 'Quanto sobrou?',
  proof: ['R$ 5', 'R$ 10', 'R$ 15'],
  why: 'R$ 10',
  success: 'Pedido certo.',
  init: [0, 0],
  controls: [
    { label: 'Cartazes', values: [0, 1, 2], show: (v: number) => String(v) },
    { label: 'Kits', values: [0, 1, 2], show: (v: number) => String(v) },
  ],
}
const comEstado = (estado: Record<string, unknown>) => {
  const agora = { m: mesa, S: [2, 1], phase: 'work', reason: -1, msg: '', tone: '', ...estado }
  return { agora, fala: montarFala(() => agora as never) }
}
const texto = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

test('a pergunta da rodada fica no balão com dica, erro e aviso embaixo', () => {
  for (const [tone, marca] of [
    ['hinting', 'dica'],
    ['warn', 'quase'],
  ]) {
    const { fala } = comEstado({ msg: 'Some os kits.', tone })
    expect(texto(fala.balao())).toBe('O grêmio tem R$ 90. Some os kits.')
    expect(fala.balao()).toContain(`role="status" aria-live="off" data-resposta="${marca}"`)
    expect(fala.pergunta()).toBe(mesa.q)
  }
})

test('a segunda pergunta mostra a parte feita com ✓ e continua no balão depois do acerto', () => {
  const { agora, fala } = comEstado({ phase: 'why' })
  expect(texto(fala.balao())).toBe('✓ Você montou Cartazes: 2 e Kits: 1. Quanto sobrou?')
  expect(fala.partes()).toEqual(['Você montou Cartazes: 2 e Kits: 1.', 'Quanto sobrou?'])
  Object.assign(agora, { phase: 'win', reason: 1 })
  expect(texto(fala.balao())).toContain('Quanto sobrou? ✓ R$ 10')
  expect(fala.balao()).toContain('data-resposta="certa"')
})

test('rodada sem segunda pergunta mostra o recado do acerto embaixo da frase do caso', () => {
  const agora = { m: { ...mesa, proof: undefined }, S: [2, 1], phase: 'win', reason: -1 }
  const fala = montarFala(() => agora as never)
  expect(texto(fala.balao())).toBe('O grêmio tem R$ 90. ✓ Pedido certo.')
})

test('errar duas vezes não repete a frase: primeiro o engano, depois o próximo passo', () => {
  const { fala } = comEstado({})
  const engano = 'Deu R$ 60.',
    passo = 'Faltam R$ 30.'
  const ditas = [1, 2, 3, 4].map(() => fala.erroNaMesa(engano, passo, ['Some tudo.']))
  expect(ditas[0]).toBe(engano)
  expect(ditas[1]).toBe('Deu R$ 60. Faltam R$ 30.')
  for (const [i, t] of ditas.entries()) if (i) expect(t).not.toBe(ditas[i - 1])
  fala.limpar()
  expect(fala.erroNaMesa(engano, passo)).toBe(engano)
})

test('na segunda pergunta, cada erro tem o seu recado e a resposta testada não volta', () => {
  const { fala } = comEstado({ phase: 'why' })
  expect(fala.erroNaSegunda(0, 'Você somou só um kit.', 'Subtraia de R$ 90.')).toBe(
    'Você somou só um kit.',
  )
  expect(fala.jaTestada(0)).toBe(true)
  expect(fala.jaTestada(1)).toBe(false)
  expect(fala.erroNaSegunda(2, 'Você contou um cartaz a mais.', 'Subtraia de R$ 90.')).toBe(
    'Você contou um cartaz a mais. Subtraia de R$ 90.',
  )
  // Sem recado próprio, a dica serve de recado e não aparece duas vezes.
  fala.limpar()
  const dica = 'Ainda não. Subtraia de R$ 90.'
  expect(fala.erroNaSegunda(0, dica, 'Subtraia de R$ 90.')).toBe(dica)
  expect(fala.erroNaSegunda(2, dica, 'Subtraia de R$ 90.')).toBe(
    'Sobrou uma resposta. Leia por que ela combina com o caso.',
  )
})

test('o botão diz o que falta com o nome da coisa', () => {
  expect(faltaNaMesa(mesa as never, [0, 0])).toBe('Falta ajustar “Cartazes” e “Kits”.')
  expect(faltaNaMesa(mesa as never, [1, 0])).toBe('')
  const par = { kind: 'pair', visual: { rows: ['Emprestar', 'Doar'], cards: [['a', 'Prazo']] } }
  expect(faltaNaMesa(par as never, [0, -1])).toBe('Falta escolher a ficha desta situação: “Doar”')
  expect(faltaNaMesa({ kind: 'review' } as never, [0, 0, 0])).toContain('duas frases')
  expect(faltaNaMesa({ kind: 'review' } as never, [1, 1, 1])).toContain('marcou as três')
  expect(faltaNaMesa({ kind: 'review' } as never, [1, 1, 0])).toBe('')
  expect(faltaNaMesa({ kind: 'link' } as never, [0, -1, 1])).toContain('Falta o bilhete 2')
  expect(parteFeita({ ...par, m: 0 } as never, [0, 0])).toBe(
    'Você escolheu “Prazo” nas duas situações.',
  )
})

test('a dica das fichas aponta o próximo passo e não lista as fichas', () => {
  const bilhetes = {
    kind: 'link',
    facts: ['Sobrou troco.', 'Tem prazo.'],
    rows: [['a', 'Conta', 'Guarda']],
  }
  expect(pistaDaMesa(bilhetes as never, [0, -1])).toBe(
    'O bilhete 2 diz: “Tem prazo.” Procure a ficha que fala disso.',
  )
  expect(pistaDaMesa(bilhetes as never, [0, 0], ['bilhete-0'])).toContain('O bilhete 1 diz')
  const par = {
    kind: 'pair',
    visual: { rows: ['Emprestar', 'Doar'], cards: [['a', 'Prazo', 'Volta depois']] },
  }
  expect(pistaDaMesa(par as never, [0, -1])).toContain('“Doar”')
  expect(pistaDaMesa(par as never, [0, -1])).not.toContain('Volta depois')
  expect(pistaDaMesa({ kind: 'lab', h: 'Some os preços.' } as never, [0])).toBe('Some os preços.')
})

test('a lição do acerto não repete a resposta que já está no balão', () => {
  const why = 'R$ 10.',
    success = 'As três pistas têm explicação.'
  const painel = (conclusion: string, segunda = true) =>
    painelDoAcerto({ conclusion, why: segunda ? why : '', success }, segunda, 'A ideia do tema.')
  expect(painel('R$ 10. Foram R$ 80 de R$ 90.')).toBe('Foram R$ 80 de R$ 90.')
  expect(painel('Foram R$ 80 de R$ 90.')).toBe('Foram R$ 80 de R$ 90.')
  // Sem segunda pergunta, a lição já está inteira no balão.
  expect(painel('Foram R$ 80 de R$ 90.', false)).toBe('A ideia do tema.')
  expect(painel(why)).toBe('A ideia do tema.')
  expect(painel(success)).toBe('A ideia do tema.')
})

// O "R$" nunca fica numa linha e o valor na outra ("de R$ / 306."), em nenhum lugar da tela. A voz recebe o
// texto de antes, com o espaço comum.
const edicoes = [
  ['arquiteto', arquitetoGames],
  ['arquiteto-intermediario', arquitetoIntermediateGames],
  ['arquiteto-avancado', arquitetoAdvancedGames],
  ['visionario', visionarioGames],
  ['visionario-intermediario', visionarioIntermediateGames],
  ['visionario-avancado', visionarioAdvancedGames],
  ['realizador', realizadorGames],
  ['realizador-intermediario', realizadorIntermediateGames],
  ['realizador-avancado', realizadorAdvancedGames],
] as const
for (const [tier, jogos] of edicoes)
  test(`${tier} · o cifrão fica colado no valor em toda a tela`, async () => {
    const { mountFinance } = await import(
      '../src/components/activity-library/games/construtor-financeira/board.js'
    )
    const falhas: string[] = []
    let valores = 0
    // Um jogo a cada cinco, com as três rodadas: passa por todos os tipos de mesa.
    for (let g = 0; g < jogos.length; g += 5)
      for (const nivel of [0, 1, 2]) {
        const falas: string[] = []
        const element = document.createElement('div')
        document.body.append(element)
        const board = mountFinance(element, {
          tier,
          screen: 'attempt',
          game: g + 1,
          level: nivel,
          progress: { done: {}, draft: {}, last: g + 1, rounds: {} },
          speak: (textos: string[]) => falas.push(...textos),
          stop: () => {},
        })
        const root = element.shadowRoot
        passarAbertura(root)
        const conferir = async (onde: string) => {
          await new Promise((pronto) => setTimeout(pronto, 0))
          const textos: string[] = []
          const andar = (no: Node) => {
            if (no.nodeType === 3) textos.push((no as Text).data)
            else if ((no as Element).localName !== 'style') no.childNodes.forEach(andar)
          }
          if (root) andar(root)
          valores += textos.filter((t) => t.includes('$\u00a0')).length
          for (const t of textos)
            if (/\$ |\d (?:mil|milhão|milhões)(?![a-zà-ú])/.test(t))
              falhas.push(`${g + 1}.${nivel + 1} ${onde}: ${t}`)
        }
        const clicar = (acao: string) =>
          (root?.querySelector(`[data-do="${acao}"]`) as HTMLElement | null)?.click()
        await conferir('mesa')
        clicar('hint')
        await conferir('dica')
        clicar('listen')
        if (!falas.length) falhas.push(`${g + 1}.${nivel + 1}: sem voz`)
        if (falas.some((t) => t.includes('\u00a0')))
          falhas.push(`${g + 1}.${nivel + 1}: a voz recebeu o espaço da tela`)
        clicar('demo')
        await conferir('exemplo')
        board.destroy()
        element.remove()
      }
    expect(falhas).toEqual([])
    expect(valores).toBeGreaterThan(10)
  }, 60_000)
