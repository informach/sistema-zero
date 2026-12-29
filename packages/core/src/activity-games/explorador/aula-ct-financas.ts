import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

import { kMarcaPrevisao, kprevisao, kprevisaoCerta, kprevisaoEscolha } from './kit-aulas'

// O Inventor registra uma hipótese antes de montar o mesmo tipo de quadro do Construtor.
// A previsão não pontua. O servidor só compara depois de conferir os dados.
const mechanic = z.literal('aula_ct_financas')
const cena = xint(1, 28)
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
// O Arquiteto compara alternativas. No Visionário e no Realizador, o número é registrado em
// centésimos da unidade exibida, sem comparar valores em ponto flutuante.
const calculo = z
  .strictObject({
    pergunta: xshortText,
    unidade: z.enum(['R$', '%', 'sessões', 'mil R$']),
    modelo: xshortText,
  })
  .readonly()
const valorRevisao = xint(0, 99_999_999)
function valorValido(r: z.infer<typeof calculo> | z.infer<typeof kprevisao>, v: number) {
  return 'opcoes' in r ? v < r.opcoes.length : r.unidade !== 'sessões' || v % 100 === 0
}
const config = z
  .strictObject({
    mechanic,
    cena,
    painel,
    previsao: kprevisao.optional(),
    revisao: z.union([kprevisao, calculo]).optional(),
    titulo: xshortText,
    consulta: xshortText,
    apoio: xexplanation.optional(),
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
    previsao: kprevisaoCerta.optional(),
    revisao: valorRevisao.optional(),
    inicio: z.array(resposta).min(1).max(4).refine(xunique).readonly(),
    fim,
    ajuste: xshortText,
    tente: xshortText,
    variacao: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const play = z
  .strictObject({
    mechanic,
    cena,
    previsao: kprevisaoEscolha.optional(),
    revisao: valorRevisao.nullable().optional(),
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
    label: 'Educação financeira · Planejar, comparar e cuidar',
    guide: {
      skill: 'Selecionar dados, conferir um registro e justificar uma revisão.',
      home: 'Altere um preço ou prazo e peça para mostrar o que muda na conta.',
    },
    configIssue({ card, painel: t, previsao, revisao, respostas }) {
      if (revisao && !previsao) return [['revisao'], 'A mudança exige uma previsão inicial.']
      if (previsao && respostas.length !== 3) return [['respostas'], 'Ofereça três justificativas.']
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
        (c.previsao
          ? s.previsao === undefined || s.previsao >= c.previsao.opcoes.length
          : s.previsao !== undefined) ||
        (c.revisao
          ? s.revisao === undefined || !valorValido(c.revisao, s.revisao)
          : s.revisao !== undefined) ||
        s.inicio.some(
          (v, i) =>
            !cabe(c.painel, v, true) || s.inicio.slice(0, i).some((w) => confere(c.painel, v, w)),
        ) ||
        s.fim >= c.respostas.length
        ? 'Solução inválida para o quadro.'
        : null
    },
    initialPlay: ({ cena, painel: t, previsao, revisao }) => ({
      ...(revisao ? { revisao: null } : {}),
      ...(previsao ? { previsao: null } : {}),
      mechanic: 'aula_ct_financas',
      cena,
      pecas: t.tipo === 'extrato' ? [] : t.alvos.map(() => -1),
      confirmou: false,
      fim: null,
    }),
    playIssue({ cena, painel: t, respostas, previsao, revisao }, p) {
      if (revisao) {
        if (
          p.revisao === undefined ||
          (p.revisao === null ? p.fim !== null : !p.confirmou || !valorValido(revisao, p.revisao))
        )
          return 'Revisão incompatível.'
      } else if (p.revisao !== undefined) return 'Quadro sem mudança.'
      if (previsao) {
        if (
          p.previsao == null
            ? p.confirmou || p.pecas.some((v) => v !== -1)
            : p.previsao >= previsao.opcoes.length
        )
          return 'Previsão incompatível.'
      } else if (p.previsao !== undefined) return 'Quadro sem previsão.'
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
      const marca = kMarcaPrevisao({ previsao: c.previsao }, { previsao: s.previsao }, p)
      const marcas = marca ? ['etapa-2', marca, `observado-${s.previsao}`] : ['etapa-2']
      if (c.revisao) {
        if (p.revisao == null)
          return xnotYet(c.revisao.pergunta, 'Teste a nova condição.', [...marcas, 'revisar'])
        if (p.revisao !== s.revisao)
          return xnotYet(s.variacao ?? s.tente, 'Reveja a mudança.', [
            ...marcas,
            'revisar',
            'ajustar',
          ])
        marcas.push('revisada')
      }
      if (p.fim === null) return xnotYet(c.depois, 'Registro conferido.', marcas)
      if (p.fim !== s.fim)
        return xnotYet(s.tente, 'Compare a nova condição.', [...marcas, 'ajustar'])
      const resultado = xok(s.explanation, 'Registro e revisão concluídos.')
      return marca ? { ...resultado, marks: [marca, `observado-${s.previsao}`] } : resultado
    },
  },
)

export { config as ctConfig, logica as ctLogica, play as ctPlay, solution as ctSolution }
