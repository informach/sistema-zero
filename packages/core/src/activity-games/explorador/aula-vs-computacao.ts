import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_vs_computacao')
const cena = z.enum([
  'limiar',
  'fluxo',
  'custos',
  'versao',
  'gerador',
  'depurar',
  'tanque',
  'limite',
  'rota',
  'sensor',
  'pedido',
  'carga',
  'coleta',
  'aviso',
  'consulta',
  'serie',
  'modelo',
  'vies',
  'escala',
  'errata',
  'plantao',
  'oficio',
  'equipe',
  'respeito',
  'licenca',
  'midia',
  'escopo',
  'defesa',
  'balanco',
  'painel',
])
const tamanhos: Record<z.infer<typeof cena>, readonly number[]> = {
  limiar: [3, 2, 2],
  fluxo: [4, 4, 4, 4],
  custos: [2, 3],
  versao: [2, 2, 2],
  gerador: [2, 3],
  depurar: [2, 2, 2],
  tanque: [2, 3],
  limite: [2, 2],
  rota: [2, 2, 2, 2],
  sensor: [2, 2],
  pedido: [4, 4, 4, 4],
  carga: [2, 2],
  coleta: [2, 2],
  aviso: [2, 2, 2],
  consulta: [2, 2, 3],
  serie: [2, 2, 3],
  modelo: [2, 2, 2],
  vies: [2, 3, 2],
  escala: [2, 2, 2],
  errata: [2, 2, 2],
  plantao: [2, 2],
  oficio: [2, 2, 3],
  equipe: [2, 2, 2],
  respeito: [2, 2, 2],
  licenca: [3, 3],
  midia: [2, 2, 2],
  escopo: [2, 2, 2],
  defesa: [2, 2, 2],
  balanco: [3, 3],
  painel: [3, 3, 2],
}
const grupo = z
  .strictObject({
    nome: xshortText,
    opcoes: z.array(xshortText).min(2).max(9).refine(xunique).readonly(),
  })
  .readonly()
const config = z
  .strictObject({
    mechanic,
    cena,
    historia: xexplanation,
    titulo: xshortText,
    quadro: xshortText,
    previsao: grupo.optional(),
    grupos: z.array(grupo).min(2).max(6).readonly(),
    /**
     * O plano do "Ver exemplo": mostra o gesto de montar sem passar pela resposta. Em cada grupo
     * em que alguma opção não é aceita, o exemplo usa uma dessas (`solutionIssue` confere).
     */
    exemplo: z.array(xint(0, 8)).min(2).max(6).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const play = z
  .strictObject({
    mechanic,
    cena,
    palpite: xint(-1, 2),
    passos: z.array(xint(-1, 8)).max(6).readonly(),
  })
  .readonly()
const solution = z
  .strictObject({
    mechanic,
    cena,
    planos: z
      .array(z.array(xint(0, 8)).min(2).max(6).readonly())
      .min(1)
      .max(27)
      .refine(xunique)
      .readonly(),
    ajuste: xshortText,
    tente: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type C = z.infer<typeof config>
function inicial(c: C) {
  return c.grupos.map(() => -1)
}
function fila(c: C) {
  return c.cena === 'fluxo' || c.cena === 'pedido'
}
function possivel(c: C, p: readonly number[]) {
  return (
    p.length === c.grupos.length &&
    p.every((v, i) => v < c.grupos[i]!.opcoes.length) &&
    (!fila(c) || xunique(p.filter((v) => v >= 0)))
  )
}
function alternativas(c: C, planos: readonly (readonly number[])[]) {
  switch (c.cena) {
    case 'rota':
      return planos.length === 2 && planos.every((p) => ['0011', '1100'].includes(p.join('')))
    case 'licenca':
      return planos.length === 2 && planos.every(([a, b]) => a === b! + 1)
    case 'carga':
      return planos.length === 2 && planos.every(([a, b]) => a !== b)
    case 'painel':
      return (
        planos.length === 3 &&
        planos.every(([a, b, d]) => b! >= 1 && [5, 6, 8][a!]! - 2 * (b! + 1) >= 2 && d === 1)
      )
    default:
      return planos.length === 1
  }
}
/**
 * O exemplo ensina o gesto, nunca a resposta: em todo grupo com alguma opção recusada, ele usa uma
 * opção que nenhum plano aceito usa naquela posição (num grupo em que tudo é aceito, qualquer uma),
 * e nunca é, inteiro, um plano aceito (as cenas com rotas alternativas aceitam tudo em cada grupo).
 */
function exemploSemResposta(c: C, planos: readonly (readonly number[])[]) {
  const exemplo = c.exemplo
  if (!exemplo) return true
  if (planos.some((p) => p.join() === exemplo.join())) return false
  return c.grupos.every((g, i) => {
    const aceitas = new Set(planos.map((p) => p[i]))
    return aceitas.size >= g.opcoes.length || !aceitas.has(exemplo[i])
  })
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Computação · Visionário · Pulso Verde',
    guide: {
      skill: 'Construir modelos, testar hipóteses e comunicar decisões com evidências.',
      home: 'Comparem resultados sob as mesmas condições e registrem os limites do que podem concluir.',
    },
    configIssue(c) {
      const forma = tamanhos[c.cena]
      if (
        c.card ||
        (c.previsao && c.previsao.opcoes.length > 3) ||
        forma.length !== c.grupos.length ||
        !xunique(c.grupos.map((g) => g.nome)) ||
        (fila(c) && c.grupos.some((g) => g.opcoes.some((v, i) => v !== c.grupos[0]!.opcoes[i]))) ||
        c.grupos.some((g, i) => g.opcoes.length !== forma[i])
      )
        return [['grupos'], 'Confira os controles previstos para esta cena.']
      if (c.exemplo && !possivel(c, c.exemplo))
        return [['exemplo'], 'O exemplo precisa de uma opção possível em cada grupo.']
      return null
    },
    solutionIssue(c, s) {
      if (
        s.card ||
        c.cena !== s.cena ||
        !s.planos.every((p) => p.length === c.grupos.length && possivel(c, p)) ||
        !alternativas(c, s.planos)
      )
        return 'Confira os planos possíveis e as alternativas da cena.'
      if (c.exemplo && !exemploSemResposta(c, s.planos))
        return 'O exemplo não pode usar uma escolha aceita onde há escolha errada.'
      return null
    },
    initialPlay: (c) => ({
      mechanic: 'aula_vs_computacao',
      cena: c.cena,
      palpite: -1,
      passos: inicial(c),
    }),
    playIssue: (c, p) =>
      c.cena !== p.cena || p.palpite >= (c.previsao?.opcoes.length ?? 0) || !possivel(c, p.passos)
        ? 'Plano incompatível com a cena.'
        : null,
    hasCheckButton: () => false,
    answered: (c, p) => p.passos.length === c.grupos.length && !p.passos.includes(-1),
    evaluate(c, s, p) {
      if (p.passos.length !== c.grupos.length || p.passos.includes(-1))
        return xnotYet('Complete o plano antes de testar.', 'Plano incompleto.', ['ajustar'])
      let candidatos = s.planos
      for (const [i, v] of p.passos.entries()) {
        candidatos = candidatos.filter((plano) => plano[i] === v)
        if (!candidatos.length)
          return xnotYet(i === 0 ? s.ajuste : s.tente, 'Rever a escolha ' + (i + 1) + '.', [
            'ajustar',
            'passo-' + i,
          ])
      }
      return xok(s.explanation, 'Projeto testado em ' + c.titulo + '.')
    },
  },
)

export { config as vsPcConfig, logica as vsPcLogica, play as vsPcPlay, solution as vsPcSolution }
