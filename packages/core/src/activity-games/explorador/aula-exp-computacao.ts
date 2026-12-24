import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_exp_computacao')
const cena = z.enum([
  'ponte',
  'flor',
  'entrega',
  'obra',
  'faixa',
  'selo',
  'parada',
  'partida',
  'dentro',
  'fora',
  'mar',
  'ceu',
  'pintar',
  'gravar',
  'letra',
  'som',
  'folhas',
  'canto',
  'capa',
  'edicao',
  'busca',
  'sugestao',
  'mural',
  'segredo',
  'maquinas',
  'formatos',
  'sites',
  'grupos',
  'torres',
  'aparelhos',
  'computador',
  'formas',
  'sair',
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
  .strictObject({
    mechanic,
    cena,
    cartaz: xint(0, 3).optional(),
    passos: z.array(xint(-1, 3)).min(2).max(3).readonly(),
  })
  .readonly()
const solution = z
  .strictObject({
    mechanic,
    cena,
    planos: z
      .array(z.array(xint(0, 3)).min(2).max(3).readonly())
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

function rota(c: Cena) {
  return c === 'entrega' || c === 'obra'
}
function mapa(c: Cena) {
  return c === 'ponte' || c === 'flor'
}
function porEtapas(c: Cena) {
  return !mapa(c) && !rota(c) && !['faixa', 'selo', 'parada', 'partida', 'formatos'].includes(c)
}
function base(c: Cena) {
  return c === 'obra' ? [0, 0, 1] : rota(c) || c === 'formatos' ? [-1, -1, -1] : [-1, -1]
}
function possivel(c: Cena, p: readonly number[]) {
  if (p.length !== base(c).length) return false
  if (c === 'parada' || c === 'partida') return (p[0] ?? -1) < 2
  // Cada lugar do convite pede um programa, e o mesmo programa não fica em dois lugares.
  if (c === 'formatos') return xunique(p.filter((v) => v !== -1))
  if (p.includes(3)) return false
  if (mapa(c)) return p[0] === -1 || p[0] !== p[1]
  if (c === 'faixa' || c === 'selo') return p[0] !== 2
  return !p.includes(2) && (!porEtapas(c) || p[0] !== -1 || p[1] === -1)
}
function planosCompletos(c: Cena, planos: readonly (readonly number[])[]) {
  if (mapa(c)) {
    const destino = c === 'ponte' ? 1 : 2
    return planos.length === 2 && planos.every((p) => p.includes(0) && p.includes(destino))
  }
  if (rota(c))
    return (
      planos.length === (c === 'obra' ? 1 : 3) &&
      planos.every((p) => p.filter((x) => x === 1).length === 1 && (c !== 'obra' || p[0] === 1))
    )
  if (c === 'capa' || c === 'edicao')
    return planos.length === 2 && planos.every((p) => p[1] === (c === 'capa' ? 1 - p[0]! : 1))
  if (planos.length !== 1) return false
  const [a, b] = planos[0]!
  if (c === 'fora' || c === 'dentro') return a === (c === 'fora' ? 1 : 0) && b !== a
  if (c === 'parada' || c === 'partida') return a === 1 && b === (c === 'partida' ? 0 : 2)
  if (c === 'faixa' || c === 'selo') return a === (c === 'faixa' ? 0 : 1) && b === 1 - a!
  // Para ler, o texto; para ouvir, o gravador; para ver mexer, a animação.
  if (c === 'formatos') return planos[0]!.join() === '2,1,3'
  if (['maquinas', 'sites', 'grupos', 'torres', 'formas'].includes(c)) return a === 1 && b === 0
  if (c === 'aparelhos') return a === 0 && b === 1
  if (c === 'computador' || c === 'sair') return a === 1 && b === 1
  return true
}
const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Computação · Explorador · O clube das invenções',
    guide: {
      skill: 'Prever um resultado, testar um plano e explicar o que mudou.',
      home: 'Monte um caminho ou uma regra. Mude uma pista e compare os resultados.',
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
        !planosCompletos(c.cena, s.planos) ||
        !s.planos.every((p) => possivel(c.cena, p))
        ? 'Confira as peças, os passos e a cena.'
        : null
    },
    initialPlay: (c) => ({ mechanic: 'aula_exp_computacao', cena: c.cena, passos: base(c.cena) }),
    playIssue: (c, p) =>
      c.cena !== p.cena ||
      (p.cartaz !== undefined && c.cena !== 'capa' && c.cena !== 'formatos') ||
      !possivel(c.cena, p.passos)
        ? 'Esse plano não pertence à cena.'
        : null,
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

export { config as pxConfig, logica as pxLogica, play as pxPlay, solution as pxSolution }
