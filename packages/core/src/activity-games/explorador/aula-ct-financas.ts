import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_ct_financas')
const cena = xint(1, 26)
const itens = z.array(xshortText).min(2).max(5).refine(xunique).readonly()
const painel = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('extrato'),
    base: xint(0, 100000),
    itens,
    valores: z.array(xint(-100000, 100000)).min(2).max(5).readonly(),
  }),
  z.strictObject({ tipo: z.enum(['ligar', 'etapas']), itens, alvos: itens }),
])
const config = z
  .strictObject({
    mechanic,
    cena,
    painel,
    titulo: xshortText,
    consulta: xshortText,
    leituras: z.tuple([xexplanation, xexplanation]).readonly(),
    depois: xshortText,
    respostas: itens,
    card: card.optional(),
  })
  .readonly()
const fim = xint(0, 4)
const resposta = z.array(fim).min(1).max(5).refine(xunique).readonly()
const solution = z
  .strictObject({
    mechanic,
    cena,
    inicio: z.array(resposta).min(1).max(4).refine(xunique).readonly(),
    fim,
    ajuste: xshortText,
    tente: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const play = z
  .strictObject({
    mechanic,
    cena,
    pecas: z.array(xint(-1, 4)).max(5).readonly(),
    confirmou: z.boolean(),
    fim: fim.nullable(),
  })
  .readonly()
type Painel = z.infer<typeof painel>
// No extrato, a ordem dos lançamentos não importa. Nos outros quadros cada posição tem significado.
function cabe(t: Painel, v: readonly number[], completo: boolean) {
  if (v.some((i) => i >= t.itens.length) || !xunique(v.filter((i) => i >= 0))) return false
  if (t.tipo === 'extrato') return !v.includes(-1) && (!completo || v.length > 0)
  return v.length === t.alvos.length && (!completo || !v.includes(-1))
}
function confere(t: Painel, a: readonly number[], b: readonly number[]) {
  return (
    a.length === b.length && a.every((v, i) => (t.tipo === 'extrato' ? b.includes(v) : b[i] === v))
  )
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Construtor · Planejar, comparar e cuidar',
    guide: {
      skill: 'Selecionar dados, conferir um registro e justificar uma revisão.',
      home: 'Altere um preço ou prazo e peça para mostrar o que muda na conta.',
    },
    configIssue({ card, painel: t }) {
      if (card) return [['card'], 'A prática não usa prova.']
      if (
        t.tipo === 'extrato' ? t.itens.length !== t.valores.length : t.alvos.length > t.itens.length
      )
        return [['painel'], 'Confira o número de peças.']
      return null
    },
    solutionIssue(c, s) {
      return s.cena !== c.cena ||
        s.card ||
        s.inicio.some(
          (v, i) =>
            !cabe(c.painel, v, true) || s.inicio.slice(0, i).some((w) => confere(c.painel, v, w)),
        ) ||
        s.fim >= c.respostas.length
        ? 'Solução inválida para o quadro.'
        : null
    },
    initialPlay: ({ cena, painel: t }) => ({
      mechanic: 'aula_ct_financas',
      cena,
      pecas: t.tipo === 'extrato' ? [] : t.alvos.map(() => -1),
      confirmou: false,
      fim: null,
    }),
    playIssue({ cena, painel: t, respostas }, p) {
      return cena !== p.cena ||
        !cabe(t, p.pecas, p.confirmou) ||
        (p.fim !== null && (!p.confirmou || p.fim >= respostas.length))
        ? 'Registro incompatível.'
        : null
    },
    answered: (_, p) => p.confirmou,
    hasCheckButton: () => false,
    evaluate(c, s, p) {
      if (!p.confirmou) return xnotYet('Complete e confira seu registro.', 'Sem confirmação.')
      if (!s.inicio.some((v) => confere(c.painel, v, p.pecas)))
        return xnotYet(s.ajuste, 'Revise o registro.', ['ajustar'])
      if (p.fim === null) return xnotYet(c.depois, 'Registro conferido.', ['etapa-2'])
      if (p.fim !== s.fim)
        return xnotYet(s.tente, 'Compare a nova condição.', ['etapa-2', 'ajustar'])
      return xok(s.explanation, 'Registro e revisão concluídos.')
    },
  },
)

export { config as ctConfig, logica as ctLogica, play as ctPlay, solution as ctSolution }
