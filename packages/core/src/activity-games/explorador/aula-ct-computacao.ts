import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_ct_computacao')
const cena = z.enum([
  'grade',
  'ficha',
  'lista',
  'rede',
  'viveiro',
  'limite',
  'e',
  'ou',
  'rega',
  'reparo',
  'bits',
  'cores',
  'som',
  'sistema',
  'local',
  'versao',
  'cartaz',
  'telas',
  'fontes',
  'palpite',
  'dados',
  'credito',
  'antes',
  'relato',
  'campo',
  'equipe',
  'filtro',
  'boletim',
])
const tamanhos: Record<z.infer<typeof cena>, readonly number[]> = {
  grade: [9, 9],
  ficha: [2, 3],
  lista: [4, 4, 4],
  rede: [3, 2],
  viveiro: [3, 4],
  limite: [3, 3],
  e: [2, 2, 2],
  ou: [2, 2, 2, 2],
  rega: [2, 2, 2],
  reparo: [2, 2, 2],
  bits: [2, 2, 2, 2, 2, 2],
  cores: [4, 4, 4, 4],
  som: [5, 5, 5, 5],
  sistema: [3, 3],
  local: [3, 2],
  versao: [2, 3],
  cartaz: [3, 3, 3],
  telas: [2, 2],
  fontes: [3, 2],
  palpite: [3, 3, 2],
  dados: [3, 2, 2],
  credito: [3, 3],
  antes: [2, 2, 2],
  relato: [2, 2, 2],
  campo: [3, 3],
  equipe: [3, 3],
  filtro: [2, 2, 2, 2],
  boletim: [2, 2, 2],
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
    grupos: z.array(grupo).min(2).max(6).readonly(),
    /**
     * O plano do "Ver exemplo": mostra o gesto de montar sem passar pela resposta. Em cada grupo
     * em que alguma opção não é aceita, o exemplo usa uma dessas (`solutionIssue` confere). Sem ele,
     * o componente monta o exemplo a partir do plano da criança, como antes.
     */
    exemplo: z.array(xint(0, 8)).min(2).max(6).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const play = z
  .strictObject({ mechanic, cena, passos: z.array(xint(-1, 8)).max(6).readonly() })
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
  switch (c.cena) {
    case 'lista':
      return [0, 1, 2]
    case 'bits':
      return [0, 0, 0, 0, 0, 0]
    case 'reparo':
      return [0, 1, 0]
    default:
      return c.grupos.map(() => -1)
  }
}
function possivel(c: C, p: readonly number[]) {
  if (c.cena === 'lista') return p.length <= 4 && xunique(p) && p.every((v) => v >= 0 && v < 4)
  if (p.length !== c.grupos.length || p.some((v, i) => v >= c.grupos[i]!.opcoes.length))
    return false
  if ((c.cena === 'bits' || c.cena === 'reparo') && p.includes(-1)) return false
  return !['grade', 'som'].includes(c.cena) || xunique(p.filter((v) => v !== -1))
}
// As soluções alternativas devem continuar aceitas mesmo após uma reimportação.
function alternativas(c: C, planos: readonly (readonly number[])[]) {
  switch (c.cena) {
    case 'cartaz':
    case 'telas':
      return planos.length === c.grupos.reduce((t, g) => t * g.opcoes.length, 1)
    case 'rede':
      return planos.length === 2 && planos.every(([ponte, parada]) => ponte === 2 * parada!)
    case 'campo':
    case 'credito':
      return planos.length === 2 && planos.every(([a, b]) => a! + b! === 1)
    case 'relato':
      return planos.length === 2 && planos.every((p) => p[1] === 0 && p[2] === 0)
    default:
      return planos.length === 1
  }
}
/**
 * O exemplo ensina o gesto, nunca a resposta: não é um plano aceito (a não ser quando toda combinação
 * é aceita, como no cartaz) e, em todo grupo com alguma opção recusada, usa uma opção que nenhum
 * plano aceito usa naquela posição.
 */
function exemploSemResposta(c: C, planos: readonly (readonly number[])[]) {
  const exemplo = c.exemplo
  if (!exemplo) return true
  const livre = planos.length === c.grupos.reduce((t, g) => t * g.opcoes.length, 1)
  if (!livre && planos.some((p) => p.join() === exemplo.join())) return false
  return c.grupos.every((g, i) => {
    const aceitas = new Set(planos.map((p) => p[i]))
    return aceitas.size >= g.opcoes.length || !aceitas.has(exemplo[i])
  })
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Computação · Construtor · Estação da Mata',
    guide: {
      skill: 'Montar, simular e revisar um projeto com evidências.',
      home: 'Prevejam o resultado em dupla. Troquem uma parte e expliquem o que mudou.',
    },
    configIssue(c) {
      const forma = tamanhos[c.cena]
      if (
        c.card ||
        forma.length !== c.grupos.length ||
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
    initialPlay: (c) => ({ mechanic: 'aula_ct_computacao', cena: c.cena, passos: inicial(c) }),
    playIssue: (c, p) =>
      c.cena !== p.cena || !possivel(c, p.passos) ? 'Plano incompatível com a cena.' : null,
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

export { config as ctPcConfig, logica as ctPcLogica, play as ctPcPlay, solution as ctPcSolution }
