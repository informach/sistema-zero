import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { SimConfig, SimSolution } from '../src/activity-games/explorador/simulador'
import {
  combinadoDaOficina,
  compraPedida,
  conferirOficina,
  desafio,
  diaDaOficina,
  escreverEscolhas,
  eventoDaVez,
  falaDaOficina,
  frutas,
  inicioDaOficina,
  leitura,
  lerEscolhas,
  praticaDaOficina,
  pronta,
  prontaParaConferir,
  quantasFrutas,
  resolveuNoDia,
  resolveuOficina,
  simular,
  type Tarefa,
} from '../src/activity-games/oficina'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { ActivityInteractionDefinitionSchema } from '../src/activity-interactions/schemas'
import { AGE_BANDS, type AgeBand } from '../src/age-bands/vocabulary'

test('o valor exato e o limite têm instruções distintas na quitanda', () => {
  expect(compraPedida(5).texto).toContain('exatamente 3 moedas')
  expect(resolveuOficina('explorador', 2, 'maçã', 1)).toBe(false)
  expect(resolveuOficina('explorador', 2, 'uva', 1)).toBe(true)
  expect(compraPedida(21).texto).toContain('até ')
})

test('o balanço distingue atingir a procura de cumprir a meta de impacto', () => {
  const dia = 12
  const evento = eventoDaVez(dia)
  const r = simular(true, dia, { quantidade: evento.base, preco: 5, divulgar: false }, 400)
  expect(r.meta).toBe(false)
  expect(leitura(true, r)).toContain('divulgar')
})

test('pedidos e propostas mostram as parcelas das contas nas três rodadas de cada situação', () => {
  for (let dia = 0; dia < 57; dia++) {
    const pedido = desafio('arquiteto', dia)
    const proposta = desafio('realizador', dia)
    expect(proposta.pedido).not.toContain('até 0%')
    const numero = (n: string) => Number(n.replace('R$ ', '').replaceAll('.', ''))
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const producao = Object.fromEntries(pedido.testar(a, b).dados)
        expect(producao['Prazo total']).not.toBe('1 dias')
        expect(numero(producao.Material!) + numero(producao.Equipe!)).toBe(
          numero(producao['Custo total']!),
        )
        const venda = Object.fromEntries(proposta.testar(a, b).dados)
        expect(numero(venda.Entrada!) + numero(venda['A receber na entrega']!)).toBe(
          numero(proposta.opcoes[0]![a]!),
        )
      }
  }
})

/** Todas as escolhas que a tela deixa fazer num pedido. */
function todas(faixa: AgeBand, dia: number): string[] {
  const t = praticaDaOficina(faixa, dia)
  if (t) return exemplos(t)
  if (faixa === 'faisca' || faixa === 'explorador') {
    const cheias = [['']]
    for (let n = 0; n < quantasFrutas(faixa, dia); n++)
      cheias.push(
        (cheias.at(-1) ?? []).flatMap((c) => frutas.map((t) => (c === '' ? t : `${c},${t}`))),
      )
    return cheias.flat()
  }
  if (faixa === 'construtor')
    return Array.from({ length: 120 }, (_, i) => `${1 + Math.floor(i / 6)},${1 + (i % 6)},0`)
  if (faixa === 'visionario')
    return Array.from(
      { length: 216 },
      (_, i) => `${10 * (1 + Math.floor(i / 12))},${3 + (Math.floor(i / 2) % 6)},${i % 2}`,
    )
  return ['', '0', '1', '2'].flatMap((a) => ['', '0', '1', '2'].map((b) => `${a},${b}`))
}
const dias = (faixa: AgeBand) => [
  ...(faixa === 'arquiteto' ? [-2, -1] : []),
  ...Array.from({ length: 57 }, (_, dia) => dia),
]

for (const faixa of AGE_BANDS)
  test(`${faixa}: a resposta, o combinado e a fala concordam em toda escolha de todo pedido`, () => {
    const erros: string[] = []
    for (const dia of dias(faixa)) {
      const inicio = inicioDaOficina(faixa, dia)
      if (resolveuNoDia(faixa, dia, inicio)) erros.push(`${dia}: abre resolvida`)
      let certas = 0
      for (const valor of todas(faixa, dia)) {
        const onde = `${dia} [${valor}]`
        const lidas = lerEscolhas(faixa, dia, valor)
        if (!lidas || escreverEscolhas(lidas) !== valor) erros.push(`${onde}: não volta igual`)
        const vale = resolveuNoDia(faixa, dia, valor)
        const { certo, fala } = conferirOficina(faixa, dia, valor)
        if (certo !== vale) erros.push(`${onde}: a fala diz ${certo} e a regra, ${vale}`)
        const linhas = combinadoDaOficina(faixa, dia, valor)
        if (linhas.length && linhas.every((l) => l.certo) !== vale)
          erros.push(`${onde}: o combinado não concorda com a regra`)
        if (vale) certas++
        if (vale && !prontaParaConferir(faixa, dia, valor)) erros.push(`${onde}: não confere`)
        for (const t of [
          ...fala,
          ...falaDaOficina(faixa, dia, valor),
          ...linhas.map((l) => l.texto),
        ])
          if (
            !t ||
            t.length > 84 ||
            /undefined|NaN|—|\b1 (pessoas|copos|moedas|dias|frutas)|\.\.| {2}|−/.test(t)
          )
            erros.push(`${onde}: "${t}"`)
      }
      if (!certas) erros.push(`${dia}: não tem saída`)
    }
    expect(erros.slice(0, 12)).toEqual([])
  })

test('o valor de outra faixa ou fora do teto não é uma escolha', () => {
  for (const [faixa, valor] of [
    ['faisca', 'maçã,maçã,maçã'],
    ['faisca', 'pera'],
    ['construtor', '8,3,1'],
    ['construtor', '21,3,0'],
    ['visionario', '65,5,0'],
    ['inventor', '3,0'],
    ['inventor', ''],
  ] as const)
    expect(lerEscolhas(faixa, 0, valor)).toBeNull()
})

/** As rodadas publicadas do primeiro nível: a definição que o servidor confere. */
const publicadas = (faixa: AgeBand) => {
  const arquivo = resolve(
    import.meta.dir,
    `../../../docs/aulas-interativas/${faixa}/bibliotecas/empreendedorismo/basico.json`,
  )
  const achadas: { config: SimConfig; solution: SimSolution }[] = []
  const procurar = (no: unknown): void => {
    if (!no || typeof no !== 'object') return
    const { config, solution } = no as { config?: SimConfig; solution?: SimSolution }
    if (config?.mechanic === 'simulador' && solution) achadas.push({ config, solution })
    else for (const filho of Object.values(no)) procurar(filho)
  }
  procurar(JSON.parse(readFileSync(arquivo, 'utf8')))
  return achadas
}

for (const faixa of AGE_BANDS)
  test(`${faixa}: o servidor explica a escolha errada e aceita a certa que vem depois dela`, () => {
    const rodadas = publicadas(faixa)
    expect(rodadas.length).toBeGreaterThan(0)
    for (const { config, solution } of rodadas) {
      if (typeof config.workshop !== 'object') throw Error('A rodada não é da Oficina.')
      const dia = diaDaOficina(config.workshop)
      const definicao = ActivityInteractionDefinitionSchema.parse({
        version: 1,
        kind: 'faisca_game',
        prompt: config.goal,
        hints: [config.help],
        config,
        solution,
      })
      const jogar = (valores: readonly string[]) =>
        evaluateActivityInteraction(definicao, {
          kind: 'faisca_game',
          play: {
            mechanic: 'simulador',
            id: solution.id,
            steps: valores.map((v) => ['oficina', v] as [string, string]),
          },
        })
      const escolhas = todas(faixa, dia).filter((v) => prontaParaConferir(faixa, dia, v))
      const certa = escolhas.find((v) => resolveuNoDia(faixa, dia, v)) ?? ''
      const errada = escolhas.find((v) => !resolveuNoDia(faixa, dia, v)) ?? ''
      const naoAinda = jogar([errada])
      expect(naoAinda.result).toBe('not_yet')
      expect(naoAinda.feedback).toContain(conferirOficina(faixa, dia, errada).fala[0] ?? '?')
      expect(jogar([]).result).toBe('not_yet')
      expect(jogar([errada, certa]).result).toBe('passed')
      expect(jogar([certa, errada]).result).toBe('not_yet')
    }
  })

function exemplos(t: Tarefa) {
  const certa = t.meta.join()
  const falhas: string[] = []
  for (let i = 0; i < t.meta.length; i++) {
    const copia = t.meta.slice()
    if (t.tipo === 'ordenar') [copia[0], copia[1]] = [copia[1]!, copia[0]!]
    else copia[i] = t.tipo === 'medir' ? copia[i]! + 1 : (copia[i]! + 1) % t.pecas.length
    if (pronta(t, copia.join())) falhas.push(copia.join())
  }
  return [certa, ...falhas]
}
