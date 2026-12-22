import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_aq_computacao')
const cena = z.enum([
  'estoque',
  'editar',
  'ordenar',
  'busca',
  'ramos',
  'soma',
  'arvore',
  'grafo',
  'porta',
  'evento',
  'paralelo',
  'concorrencia',
  'rede',
  'replica',
  'convite',
  'incidente',
  'arquivo',
  'canal',
  'dados',
  'termos',
  'amostra',
  'fontes',
  'boato',
  'credito',
  'bairro',
  'acesso',
  'impacto',
  'trabalho',
  'resgate',
  'projeto',
])
const tamanhos: Record<z.infer<typeof cena>, readonly number[]> = {
  estoque: [3, 2],
  editar: [4, 3],
  ordenar: [5, 5, 5, 5, 5],
  busca: [3, 3, 3],
  ramos: [2, 3],
  soma: [3, 2],
  arvore: [3, 3, 3],
  grafo: [3, 3],
  porta: [2, 2],
  evento: [2, 2],
  paralelo: [3, 3],
  concorrencia: [4, 4, 4, 4],
  rede: [4, 4, 4, 4],
  replica: [2, 2],
  convite: [3, 2],
  incidente: [2, 3],
  arquivo: [2, 2],
  canal: [2, 2],
  dados: [2, 2],
  termos: [2, 2, 2],
  amostra: [3, 2, 2],
  fontes: [2, 2, 2],
  boato: [2, 2, 2],
  credito: [3, 3],
  bairro: [2, 3, 2],
  acesso: [2, 2],
  impacto: [2, 2],
  trabalho: [2, 2, 2],
  resgate: [2, 2, 2],
  projeto: [3, 3, 2],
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
  if (c.cena === 'evento') return [1, 1]
  return c.grupos.map(() => -1)
}
function fila(c: C) {
  return ['ordenar', 'concorrencia', 'rede'].includes(c.cena)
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
    case 'grafo':
      return planos.length === 2 && planos.every(([a, b]) => a !== 1 && b === 1)
    case 'credito':
      return planos.length === 2 && planos.every(([a, b]) => a === b! + 1)
    case 'concorrencia':
      return planos.length === 2 && planos.every((p) => ['0213', '1302'].includes(p.join('')))
    case 'resgate':
      return planos.length === 2 && planos.every(([, b, d]) => b === 0 && d === 1)
    case 'projeto':
      return planos.length === 6 && planos.every(([a, b, d]) => a! + b! >= 2 && d === 1)
    default:
      return planos.length === 1
  }
}
/**
 * O exemplo ensina o gesto, nunca a resposta: em todo grupo com alguma opção recusada, ele usa uma
 * opção que nenhum plano aceito usa naquela posição (num grupo em que tudo é aceito, qualquer uma).
 */
function exemploSemResposta(c: C, planos: readonly (readonly number[])[]) {
  const exemplo = c.exemplo
  if (!exemplo) return true
  return c.grupos.every((g, i) => {
    const aceitas = new Set(planos.map((p) => p[i]))
    return aceitas.size >= g.opcoes.length || !aceitas.has(exemplo[i])
  })
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Computação · Arquiteto · Estação Aberta',
    guide: {
      skill: 'Integrar componentes, comparar soluções e revisar decisões com evidências.',
      home: 'Variem uma condição, anotem o efeito e defendam a solução para um segundo caso.',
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
      mechanic: 'aula_aq_computacao',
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

export { config as aqPcConfig, logica as aqPcLogica, play as aqPcPlay, solution as aqPcSolution }
