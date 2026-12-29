import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_rl_computacao')
const cena = z.enum([
  'arquivo',
  'versao',
  'criterio',
  'sequencia',
  'saldo',
  'limite',
  'lista',
  'ficha',
  'custo',
  'retomada',
  'rede',
  'falha',
  'minimo',
  'apoio',
  'ocupacao',
  'pico',
  'fonte',
  'ia',
  'gerar',
  'parada',
  'trajeto',
  'sensor',
  'turno',
  'acesso',
  'moderacao',
  'pausa',
  'autoria',
  'boletim',
  'acordo',
  'agenda',
])
const tamanhos: Record<z.infer<typeof cena>, readonly number[]> = {
  arquivo: [2, 2],
  versao: [3, 2],
  criterio: [2, 2],
  sequencia: [4, 4, 4, 4],
  saldo: [2, 2],
  limite: [2, 2],
  lista: [2, 2, 3],
  ficha: [2, 2],
  custo: [2, 3],
  retomada: [2, 2],
  rede: [4, 4, 4, 4],
  falha: [2, 2],
  minimo: [2, 2],
  apoio: [2, 2],
  ocupacao: [2, 3, 2],
  pico: [2, 3, 2],
  fonte: [2, 3],
  ia: [2, 3, 2],
  gerar: [2, 3],
  parada: [2, 2, 2],
  trajeto: [2, 2, 2],
  sensor: [2, 3],
  turno: [2, 2, 3],
  acesso: [2, 2, 2],
  moderacao: [2, 2, 2],
  pausa: [2, 2, 2],
  autoria: [3, 3],
  boletim: [2, 2, 2],
  acordo: [3, 3],
  agenda: [4, 2, 2],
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
  return c.cena === 'sequencia' || c.cena === 'rede'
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
    case 'sensor':
      return planos.length === 2 && planos.every(([a, b]) => a === 1 && b !== 0)
    case 'autoria':
      return planos.length === 2 && planos.every(([a, b]) => a === b! + 1)
    case 'agenda':
      return planos.length === 2 && planos.every((p) => ['101', '201'].includes(p.join('')))
    default:
      return planos.length === 1
  }
}
/**
 * O exemplo ensina o gesto, nunca a resposta: em todo grupo com alguma opção recusada, ele usa uma
 * opção que nenhum plano aceito usa naquela posição (num grupo em que tudo é aceito, qualquer uma),
 * e nunca é, inteiro, um plano aceito.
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
    label: 'Computação · Realizador · Oficina do Bairro',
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
      mechanic: 'aula_rl_computacao',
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
        // Com a primeira escolha aceita, o erro numa escolha seguinte é avanço, não engano: a
        // marca `avancou` deixa a tela mostrar isso (o `tente` já começa pelo que está certo).
        if (!candidatos.length)
          return xnotYet(
            i === 0 ? s.ajuste : s.tente,
            'Rever a escolha ' + (i + 1) + '.',
            i === 0 ? ['ajustar', 'passo-0'] : ['ajustar', 'passo-' + i, 'avancou'],
          )
      }
      return xok(s.explanation, 'Projeto testado em ' + c.titulo + '.')
    },
  },
)

export { config as rlPcConfig, logica as rlPcLogica, play as rlPcPlay, solution as rlPcSolution }
