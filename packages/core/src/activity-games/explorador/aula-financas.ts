import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

// Cada cena guarda os dois gestos. Os índices das fichas são estáveis, inclusive ao desfazer.
const mechanic = z.literal('aula_financas')
const cena = z.enum([
  'loja',
  'celular',
  'desenho',
  'sobrou',
  'precos',
  'caminho',
  'guardar',
  'prazo',
  'devolver',
  'governo',
  'valor',
  'feira',
])
const config = z
  .strictObject({
    mechanic,
    cena,
    depois: xshortText,
    // Sem versão, a aula publicada pergunta pela origem da ficha e aceita ambas as caixas.
    versaoCaixas: z.literal(2).optional(),
    card: card.optional(),
  })
  .readonly()
const play = z
  .strictObject({
    mechanic,
    cena,
    movidas: z.array(xint(0, 4)).max(5).refine(xunique).readonly(),
    inicio: xint(1, 5).nullable(),
    fim: xint(0, 4).nullable(),
  })
  .readonly()
const solution = z
  .strictObject({
    mechanic,
    cena,
    inicio: xint(1, 5),
    fim: z.array(xint(1, 4)).min(1).max(2).refine(xunique).readonly(),
    ajuste: xshortText,
    excesso: xshortText.optional(),
    tente: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

// As transferências começam com fichas soltas. Nos outros quadros, cada gesto é uma escolha.
const soltas = { loja: 5, celular: 5, sobrou: 5, caminho: 2, guardar: 1 } as const
function quantidade(c: z.infer<typeof cena>) {
  return c in soltas ? soltas[c as keyof typeof soltas] : 0
}
function opcoes({ cena: c, versaoCaixas }: z.infer<typeof config>) {
  if (c === 'celular') return [1, 2, 3]
  return c === 'loja' || c === 'caminho' || (c === 'guardar' && versaoCaixas === 2)
    ? [2, 3, 4]
    : [1, 2]
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Faísca · Dinheiro nas pequenas escolhas',
    guide: {
      skill: 'Observar o que muda depois de uma escolha.',
      home: 'Brinquem com tampinhas. Peça para apontar o que mudou e o que ficou igual.',
    },
    configIssue(c) {
      if (c.card) return [['card'], 'A prática não usa cartão de prova.']
      if (c.versaoCaixas && c.cena !== 'guardar' && c.cena !== 'prazo')
        return [['versaoCaixas'], 'Versão exclusiva da aula de caixas.']
      return null
    },
    solutionIssue(c, s) {
      const n = quantidade(c.cena)
      if (
        s.cena !== c.cena ||
        s.card ||
        (s.fim.length > 1 && (c.cena !== 'prazo' || c.versaoCaixas === 2)) ||
        s.inicio > (n || 2) ||
        s.fim.some((v) => !opcoes(c).includes(v))
      )
        return 'Confira os gestos possíveis nesta cena.'
      return null
    },
    initialPlay: (c) => ({
      mechanic: 'aula_financas',
      cena: c.cena,
      movidas: [],
      inicio: null,
      fim: null,
    }),
    playIssue(c, p) {
      const n = quantidade(c.cena)
      if (p.cena !== c.cena || p.movidas.some((v) => v >= n)) return 'Ficha ou cena desconhecida.'
      if (p.inicio !== null && (n ? p.inicio !== p.movidas.length : ![1, 2].includes(p.inicio)))
        return 'A escolha não corresponde à cena.'
      if (p.fim !== null && (p.inicio === null || !opcoes(c).includes(p.fim)))
        return 'Confira primeiro a primeira parte.'
      return null
    },
    answered: (_, p) => p.inicio !== null,
    hasCheckButton: () => false,
    evaluate(c, s, p) {
      if (p.inicio === null) return xnotYet('Mostre sua ideia no desenho.', 'Sem escolha.')
      if (p.inicio !== s.inicio)
        return xnotYet(
          p.inicio > s.inicio && s.excesso ? s.excesso : s.ajuste,
          'Rever o primeiro gesto.',
          ['ajustar'],
        )
      if (p.fim === null) return xnotYet(c.depois, 'Primeiro gesto concluído.', ['etapa-2'])
      if (!s.fim.includes(p.fim))
        return xnotYet(s.tente, 'Rever o segundo gesto.', ['etapa-2', 'ajustar'])
      return xok(s.explanation, `Concluiu os dois gestos em ${c.cena}.`)
    },
  },
)

export { config as finConfig, logica as finLogica, play as finPlay, solution as finSolution }
