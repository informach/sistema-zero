import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

const mechanic = z.literal('aula_iv_computacao')
const cena = z.enum([
  'tipos',
  'contrato',
  'trilha',
  'ciclo',
  'contar',
  'depurar',
  'dobro',
  'custo',
  'ficha',
  'vetor',
  'modulos',
  'reuso',
  'rota',
  'grau',
  'pacotes',
  'protocolo',
  'versoes',
  'compactar',
  'sinal',
  'acesso',
  'forum',
  'ajuda',
  'vida',
  'coleta',
  'medir',
  'modelo',
  'jogo',
  'ajustar',
  'pagina',
  'publicar',
])
const tamanhos: Record<z.infer<typeof cena>, readonly number[]> = {
  tipos: [3, 3, 3],
  contrato: [3, 3],
  trilha: [2, 2, 2, 2],
  ciclo: [3, 3],
  contar: [3, 3],
  depurar: [3, 3],
  dobro: [2, 3],
  custo: [3, 2],
  ficha: [3, 3],
  vetor: [3, 3],
  modulos: [3, 3, 3],
  reuso: [3, 3],
  rota: [3, 2],
  grau: [4, 3],
  pacotes: [3, 3, 3],
  protocolo: [2, 3, 2],
  versoes: [3, 2],
  compactar: [3, 3, 3],
  sinal: [3, 3],
  acesso: [3, 2, 2],
  forum: [3, 3],
  ajuda: [2, 2, 2],
  vida: [2, 2, 2],
  coleta: [2, 3],
  medir: [3, 3],
  modelo: [3, 2, 2],
  jogo: [3, 2, 3],
  ajustar: [3, 2, 3],
  pagina: [2, 2, 2],
  publicar: [2, 2, 2],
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
     * em que alguma opção não é aceita, o exemplo usa uma dessas (`solutionIssue` confere). Sem ele,
     * o componente monta o exemplo a partir do plano da criança, como antes.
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
  if (c.cena === 'depurar') return [2, 0]
  if (c.cena === 'ajustar') return [0, 0, 1]
  return c.grupos.map(() => -1)
}
function possivel(c: C, p: readonly number[]) {
  if (p.length !== c.grupos.length || p.some((v, i) => v >= c.grupos[i]!.opcoes.length))
    return false
  if (['pacotes', 'modulos'].includes(c.cena) && !xunique(p.filter((v) => v !== -1))) return false
  return true
}
// Em problemas com mais de uma solução, proteger as alternativas na reimportação.
function alternativas(c: C, planos: readonly (readonly number[])[]) {
  switch (c.cena) {
    case 'pagina':
      return planos.length === c.grupos.reduce((n, g) => n * g.opcoes.length, 1)
    case 'trilha':
      return (
        planos.length === 2 && planos.every((p) => p[0] === p[1] && p[2] === p[3] && p[1] !== p[2])
      )
    case 'rota':
      return planos.length === 2 && planos.every(([a, b]) => a === 2 * b!)
    case 'reuso':
      return planos.length === 2 && planos.every(([a, b]) => a! + b! === 1)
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
    label: 'Computação · Inventor · Missão Aurora',
    guide: {
      skill: 'Programar, comparar execuções e justificar escolhas.',
      home: 'Prevejam o resultado em dupla. Troquem uma parte e expliquem o que mudou.',
    },
    configIssue(c) {
      const forma = tamanhos[c.cena]
      if (
        c.card ||
        (c.previsao && c.previsao.opcoes.length > 3) ||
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
    initialPlay: (c) => ({
      mechanic: 'aula_iv_computacao',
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

export { config as ivPcConfig, logica as ivPcLogica, play as ivPcPlay, solution as ivPcSolution }
