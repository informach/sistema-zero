import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_exp_financas')
const cena = xint(1, 47)
const nomes = z.array(xshortText).min(2).max(3).refine(xunique).readonly()
const par = z.tuple([xshortText, xshortText]).readonly()
const linha = z.array(xshortText).min(3).max(4).readonly()
const figura = z.string().regex(/^[a-zA-Z]{1,30}$/)
const novaFigura = z.strictObject({ consulta: xshortText, figura }).optional()
const painel = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('moedas'),
    total: xint(2, 10),
    lados: par,
    /** A pergunta muda, mas as fichas continuam onde a criança as deixou. */
    contagemFinal: z.strictObject({ consulta: xshortText, lado: xint(0, 1) }).optional(),
    mudanca: novaFigura,
  }),
  z.strictObject({
    tipo: z.literal('pares'),
    itens: z.array(xshortText).min(2).max(4).refine(xunique).readonly(),
    destinos: nomes,
    mudanca: novaFigura,
    /** Desenho de cada cartão, na ordem de `itens`. */
    figuras: z.array(figura).min(2).max(4).optional(),
  }),
  z.strictObject({
    tipo: z.literal('quadro'),
    colunas: nomes,
    figurasLinhas: z.tuple([figura, figura]).readonly().optional(),
    figurasColunas: z.array(figura).min(2).max(3).readonly().optional(),
    narracao: z.array(xexplanation).min(2).max(3).readonly(),
    linhas: z.tuple([linha, linha]).readonly(),
    /** A segunda pergunta pode mudar os dados sem revelar a resposta. */
    mudanca: z
      .strictObject({
        consulta: xshortText,
        linhas: z.tuple([linha, linha]).readonly(),
      })
      .optional(),
    /** Ao trocar de assunto, retire o quadro e mostre a nova cena. */
    cenaFinal: novaFigura,
    pergunta: xshortText,
    opcoes: nomes,
  }),
])
const config = z
  .strictObject({
    mechanic,
    cena,
    painel,
    figura,
    consulta: xshortText,
    leituras: par,
    depois: xshortText,
    respostas: nomes,
    card: card.optional(),
  })
  .readonly()
const inicio = z.array(xint(0, 10)).min(1).max(4).readonly()
const fim = xint(0, 2)
const solution = z
  .strictObject({
    mechanic,
    cena,
    inicio,
    fim,
    ajuste: xshortText,
    tente: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
// As peças guardam os índices das fichas transferidas ou o grupo de cada cartão (-1 = solto).
const play = z
  .strictObject({
    mechanic,
    cena,
    pecas: z.array(xint(-1, 9)).max(10).readonly(),
    coluna: xint(0, 2),
    inicio: inicio.nullable(),
    fim: fim.nullable(),
  })
  .readonly()
function cabe(t: z.infer<typeof painel>, v: readonly number[]) {
  if (t.tipo === 'pares')
    return v.length === t.itens.length && v.every((i) => i >= 0 && i < t.destinos.length)
  return (
    v.length === 1 &&
    v[0] !== undefined &&
    (t.tipo === 'moedas' ? v[0] <= t.total : v[0] < t.opcoes.length)
  )
}
function igual(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i])
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Explorador · Descobrindo o dinheiro',
    guide: {
      skill: 'Ler registros de uma escolha e prever o que muda.',
      home: 'Peça para apontar os dados que ajudaram. Mude uma condição e comparem o resultado.',
    },
    configIssue({ card, painel: t }) {
      if (card) return [['card'], 'A prática não usa cartão de prova.']
      if (
        t.tipo === 'quadro' &&
        (t.narracao.length !== t.colunas.length ||
          [...t.linhas, ...(t.mudanca?.linhas ?? [])].some(
            (l) => l.length !== 1 + t.colunas.length,
          ))
      )
        return [['painel'], 'Cada coluna precisa de dois registros.']
      if (t.tipo === 'quadro' && t.figurasColunas && t.figurasColunas.length !== t.colunas.length)
        return [['painel'], 'Cada coluna precisa de uma figura.']
      if (t.tipo === 'quadro' && t.cenaFinal && t.mudanca)
        return [['painel'], 'Escolha entre trocar o quadro e atualizar os dados.']
      if (t.tipo === 'moedas' && t.contagemFinal && t.mudanca)
        return [['painel'], 'Escolha entre manter as fichas e mostrar outra cena.']
      if (t.tipo === 'pares' && t.figuras && t.figuras.length !== t.itens.length)
        return [['painel'], 'Cada cartão precisa de um desenho.']
      return null
    },
    solutionIssue(c, s) {
      return s.cena !== c.cena || s.card || !cabe(c.painel, s.inicio) || s.fim >= c.respostas.length
        ? 'A solução não cabe neste painel.'
        : null
    },
    initialPlay: ({ cena, painel: t }) => ({
      mechanic: 'aula_exp_financas',
      cena,
      pecas: t.tipo === 'pares' ? t.itens.map(() => -1) : [],
      coluna: 0,
      inicio: null,
      fim: null,
    }),
    playIssue({ cena, painel: t, respostas }, p) {
      const { pecas, coluna, inicio, fim } = p
      if (
        cena !== p.cena ||
        (inicio && !cabe(t, inicio)) ||
        (fim !== null && (!inicio || fim >= respostas.length))
      )
        return 'Escolha fora desta cena.'
      if (t.tipo === 'quadro')
        return pecas.length ||
          coluna >= t.colunas.length ||
          (inicio && coluna !== t.colunas.length - 1)
          ? 'Complete o quadro.'
          : null
      if (coluna) return 'Coluna inesperada.'
      if (t.tipo === 'moedas')
        return !xunique(pecas) ||
          pecas.some((i) => i < 0 || i >= t.total) ||
          (inicio && inicio[0] !== pecas.length)
          ? 'Confira as fichas.'
          : null
      return pecas.length !== t.itens.length ||
        pecas.some((i) => i >= t.destinos.length) ||
        (inicio && !igual(inicio, pecas))
        ? 'Confira os cartões.'
        : null
    },
    answered: (_, p) => p.inicio !== null,
    hasCheckButton: () => false,
    evaluate(c, s, p) {
      if (!p.inicio) return xnotYet('Experimente no quadro.', 'Sem escolha.')
      if (!igual(s.inicio, p.inicio))
        return xnotYet(s.ajuste, 'Rever a montagem.', [
          'ajustar',
          // Diz qual cartão rever, sem dizer o grupo certo.
          ...(c.painel.tipo === 'pares'
            ? p.inicio.flatMap((v, i) => (v === s.inicio[i] ? [] : [`cartao-${i}`]))
            : []),
        ])
      if (p.fim === null) return xnotYet(c.depois, 'Quadro pronto.', ['etapa-2'])
      if (p.fim !== s.fim) return xnotYet(s.tente, 'Rever a previsão.', ['etapa-2', 'ajustar'])
      return xok(s.explanation, 'Interpretou o quadro e aplicou a ideia.')
    },
  },
)

export {
  config as expFinConfig,
  logica as expFinLogica,
  play as expFinPlay,
  solution as expFinSolution,
}
