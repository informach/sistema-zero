import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_computacao')
const cena = z.enum([
  'jardim',
  'noite',
  'bichos',
  'voo',
  'semente',
  'suco',
  'abelha',
  'borboleta',
  'pedra',
  'desvio',
  'chuva',
  'sol',
  'luz',
  'vento',
  'cartao',
  'selo',
  'foto',
  'aviso',
])
const config = z
  .strictObject({
    mechanic,
    cena,
    historia: xexplanation,
    titulo: xshortText,
    depois: xshortText.optional(),
    card: card.optional(),
  })
  .readonly()
const play = z
  .strictObject({ mechanic, cena, passos: z.array(xint(-1, 2)).min(2).max(3).readonly() })
  .readonly()
const solution = z
  .strictObject({
    mechanic,
    cena,
    planos: z
      .array(z.array(xint(0, 2)).min(2).max(3).readonly())
      .min(1)
      .max(3)
      .refine(xunique)
      .readonly(),
    ajuste: xshortText,
    tente: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type Cena = z.infer<typeof cena>
export function rotaComputacao(c: Cena, passos: readonly number[], n: number) {
  const volta = c === 'borboleta' || c === 'desvio'
  const inicio = volta ? 5 : 3
  const meta = volta ? 0 : 1
  const pedra = c === 'pedra' ? 4 : c === 'desvio' ? 2 : -1
  let pos = inicio
  const trilha = [pos]
  let parou = false
  for (const v of passos.slice(0, n)) {
    const destino = v === 1 ? pos - 3 : pos + (volta ? -1 : 1)
    if (
      destino === pedra ||
      destino < 0 ||
      destino > 5 ||
      (v === 0 && Math.floor(pos / 3) !== Math.floor(destino / 3))
    ) {
      parou = true
      break
    }
    pos = destino
    trilha.push(pos)
  }
  return { volta, meta, pedra, pos, trilha, parou }
}

// O tabuleiro e a autoria devem concordar inclusive quando há mais de uma rota.
function rotasValidas(c: Cena, planos: readonly (readonly number[])[]) {
  if (!['abelha', 'borboleta', 'pedra', 'desvio'].includes(c)) return true
  const n = base(c).length
  for (let i = 0; i < 2 ** n; i++) {
    const passos = i.toString(2).padStart(n, '0').split('').map(Number)
    const { pos, meta, parou } = rotaComputacao(c, passos, n)
    if ((pos === meta && !parou) !== planos.some((p) => p.every((v, j) => v === passos[j])))
      return false
  }
  return true
}
function base(c: Cena) {
  if (c === 'pedra') return [0, 1]
  if (c === 'desvio') return [1, 0, 0]
  return ['semente', 'suco', 'borboleta'].includes(c) ? [-1, -1, -1] : [-1, -1]
}
function porEtapas(c: Cena) {
  return ['chuva', 'sol', 'luz', 'vento', 'cartao', 'selo', 'foto', 'aviso'].includes(c)
}
function possivel(c: Cena, p: readonly number[]) {
  if (p.length !== base(c).length) return false
  if (c === 'semente' || c === 'suco') return xunique(p.filter((x) => x >= 0))
  if (p.includes(2)) return false
  return !porEtapas(c) || p[0] !== -1 || p[1] === -1
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Computação · Faísca · O jardim das ideias',
    guide: {
      skill: 'Montar, testar e rever uma ideia por vez.',
      home: 'Usem figuras ou gestos. Deixe a criança mostrar onde mudaria o plano e testar de novo.',
    },
    configIssue(c) {
      if (c.card) return [['card'], 'A aula não usa cartão de prova.']
      return porEtapas(c.cena) !== !!c.depois
        ? [['depois'], 'Confira a segunda instrução da cena.']
        : null
    },
    solutionIssue(c, s) {
      return s.card ||
        s.cena !== c.cena ||
        !rotasValidas(c.cena, s.planos) ||
        !s.planos.every((p) => possivel(c.cena, p))
        ? 'Confira as peças, os passos e a cena.'
        : null
    },
    initialPlay: (c) => ({ mechanic: 'aula_computacao', cena: c.cena, passos: base(c.cena) }),
    playIssue: (c, p) =>
      c.cena !== p.cena || !possivel(c.cena, p.passos) ? 'Esse plano não pertence à cena.' : null,
    hasCheckButton: () => false,
    answered: (c, p) => (c.depois ? p.passos[0] !== -1 : !p.passos.includes(-1)),
    evaluate(c, s, p) {
      const { passos } = p
      const opcoes = s.planos.filter((a) => a[0] === passos[0])
      if (!opcoes.length)
        return xnotYet(s.ajuste, 'Observe o início e tente outra vez.', ['ajustar', 'passo-0'])
      if (c.depois && passos[1] === -1)
        return xnotYet(c.depois, 'Primeira ação realizada.', ['etapa-2'])
      if (!opcoes.some((a) => a.every((v, i) => v === passos[i]))) {
        const erro = opcoes.some((a) => a[1] === passos[1]) ? 2 : 1
        return xnotYet(s.tente, 'Revise a ação em destaque.', [
          ...(c.depois ? ['etapa-2'] : []),
          'ajustar',
          'passo-' + erro,
        ])
      }
      return xok(s.explanation, 'Realizou o plano em ' + passos.length + ' ações.')
    },
  },
)

export { config as pcConfig, logica as pcLogica, play as pcPlay, solution as pcSolution }
