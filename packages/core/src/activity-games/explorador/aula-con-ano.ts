import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'
import { regraDoCon, respostaInventada } from './con-ano-regras'
import { conQuadro, numeroDoCon } from './con-ano-schemas'
import { kplano, ktema } from './kit-aulas'

/**
 * Construtor · o conteúdo do ano (as 45 aulas de matemática de 27/12/2026). Uma mecânica só, com um
 * `quadro` por material (`con-ano-schemas.ts`) e, em volta dele, o jeito do Construtor: o plano à
 * vista, o registro que se completa com o teclado de toque e a pergunta que fecha.
 *
 * O momento anda em etapas, uma por passo do plano, sempre nesta ordem: `antes` (pensar antes: escolher
 * uma estimativa), o quadro (com o Conferir), `lacunas` (o registro, um número de cada vez, conferido
 * no ✓) e `depois` (a pergunta com cartas). Só o quadro é obrigatório, e todo momento tem pelo menos
 * mais uma etapa: a criança mexe e depois escreve ou explica.
 *
 * As marcas do servidor dizem em que etapa a criança está: `etapa-2` (o quadro está certo),
 * `etapa-registro`, `etapa-cartas`, `avancou` (a etapa de agora passou) e `ajustar` (engano).
 */

const mechanic = z.literal('aula_con_ano')
const carta = z.string().trim().min(1).max(70)
const cartas = z.array(carta).min(2).max(4).refine(xunique).readonly()
const pergunta = z.strictObject({ pergunta: xshortText, cartas }).readonly()
/** O lugar de cada lacuna no texto do painel. */
export const LACUNA_DO_CON = '[]'

const lacuna = z
  .strictObject({
    /** Quantos algarismos cabem (sem contar a vírgula). */
    max: xint(1, 8),
    /** Casas depois da vírgula: 7,25 com `decimais: 2`. O valor anda inteiro (725). */
    decimais: z.union([z.literal(1), z.literal(2)]).optional(),
    /** A resposta sai da história que a criança inventou. */
    daConta: z.literal(true).optional(),
  })
  .readonly()

const config = z
  .strictObject({
    mechanic,
    quadro: conQuadro,
    /** A história, os dados ou o registro, sempre à vista. `[]` é uma lacuna. */
    painel: z
      .strictObject({
        titulo: z.string().trim().min(1).max(24),
        linhas: z.array(z.string().trim().min(1).max(110)).min(1).max(7).readonly(),
      })
      .readonly(),
    antes: pergunta.optional(),
    lacunas: z.array(lacuna).min(1).max(6).readonly().optional(),
    /** O que o Zappy pede quando abre o registro. */
    pede: xshortText.optional(),
    depois: pergunta.optional(),
    plano: kplano,
    tema: ktema,
    card: z.never().optional(),
  })
  .readonly()

const valor = xint(0, 99_999_999)
const play = z
  .strictObject({
    mechanic,
    antes: xint(0, 3).nullable(),
    valores: z.array(xint(-1, 100_000)).max(64).readonly(),
    registro: z.array(valor.nullable()).max(6).readonly(),
    resposta: xint(0, 3).nullable(),
  })
  .readonly()

const fala = z.string().trim().min(1).max(300)
const porques = z.array(z.string().trim().max(300)).min(2).max(4).readonly()
const respostaDasCartas = z.strictObject({ certa: xint(0, 3), porques }).readonly()
const solution = z
  .strictObject({
    mechanic,
    /** `ligar`: a resposta de cada história. Nos quadros do Explorador, o mesmo de lá. */
    certo: z.array(xint(0, 7)).min(2).max(8).readonly().optional(),
    porItem: z.array(z.string().trim().max(300)).max(8).readonly().optional(),
    aceita: z
      .array(z.array(xint(0, 3)).min(1).max(4).readonly())
      .min(1)
      .max(8)
      .readonly()
      .optional(),
    outroJeito: z
      .array(z.array(xint(0, 3)).min(1).max(4).readonly())
      .min(1)
      .max(8)
      .readonly()
      .optional(),
    /** O que o Zappy diz quando o quadro fica certo, antes de pedir a etapa seguinte. */
    acerto: fala,
    /** O que diz de cada carta da estimativa: a boa também tem a sua. */
    antes: respostaDasCartas.optional(),
    registro: z
      .array(
        z
          .strictObject({
            certo: valor.optional(),
            erros: z.array(z.strictObject({ valor, fala }).readonly()).max(4).readonly().optional(),
            /** Para qualquer outro número. */
            outro: fala,
          })
          .readonly(),
      )
      .min(1)
      .max(6)
      .readonly()
      .optional(),
    depois: respostaDasCartas.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()

export type ConfigDoCon = z.infer<typeof config>
export type SolucaoDoCon = z.infer<typeof solution>
export type JogadaDoCon = z.infer<typeof play>
export type LacunaDoCon = z.infer<typeof lacuna>
export type EtapaDoCon = 'antes' | 'quadro' | 'registro' | 'cartas'

const inicial = (c: ConfigDoCon) => regraDoCon(c.quadro).inicial(c.quadro)
const mesma = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((x, i) => x === b[i])
/** As etapas do momento, uma para cada passo do plano. */
export const etapasDoCon = (c: ConfigDoCon): readonly EtapaDoCon[] => [
  ...(c.antes ? (['antes'] as const) : []),
  'quadro',
  ...(c.lacunas ? (['registro'] as const) : []),
  ...(c.depois ? (['cartas'] as const) : []),
]
/**
 * A etapa em que a criança está, pelo que o servidor já conferiu (`marks`) e pela jogada. A
 * estimativa só fica para trás depois de conferida (`quadro` nas marcas) ou quando o quadro já saiu
 * do começo: enquanto a resposta não volta, a tela continua nas cartas.
 */
export function etapaDoCon(
  c: ConfigDoCon,
  p: JogadaDoCon,
  marks: Readonly<{ has(mark: string): boolean }>,
): EtapaDoCon {
  if (marks.has('etapa-cartas')) return 'cartas'
  if (marks.has('etapa-registro')) return 'registro'
  if (!c.antes || marks.has('quadro')) return 'quadro'
  return p.antes === null || marks.has('antes') || mesma(p.valores, inicial(c)) ? 'antes' : 'quadro'
}
/** As marcas que dizem a etapa: valem enquanto o quadro não muda, mesmo depois da dica. */
export const MARCAS_DE_ETAPA: ReadonlySet<string> = new Set([
  'quadro',
  'etapa-2',
  'etapa-registro',
  'etapa-cartas',
])
/** A dica fora do quadro (as do momento falam do quadro, e quem erra ouve a fala do próprio erro). */
export const dicaDaEtapa = (etapa: EtapaDoCon): string | null =>
  etapa === 'antes'
    ? 'Não precisa ser exato. Leia cada carta e pense em qual faz mais sentido.'
    : etapa === 'registro'
      ? 'Olhe o quadro que você montou e conte de novo. A resposta sai dele.'
      : etapa === 'cartas'
        ? 'Volte ao quadro com os olhos e confira uma carta de cada vez.'
        : null
/** O que o Zappy pergunta em cada etapa (o enunciado do momento vale para o quadro). */
export const perguntaDoCon = (c: ConfigDoCon, etapa: EtapaDoCon): string | null =>
  etapa === 'antes'
    ? (c.antes?.pergunta ?? null)
    : etapa === 'registro'
      ? (c.pede ?? null)
      : etapa === 'cartas'
        ? (c.depois?.pergunta ?? null)
        : null
/** O número da lacuna, com a vírgula no lugar. */
export const valorNaLacuna = (l: LacunaDoCon, n: number) => numeroDoCon(n, l.decimais ?? 0)
/** O número certo de uma lacuna; o da história inventada sai do que a criança escolheu. */
export function certoNaLacuna(
  c: ConfigDoCon,
  s: SolucaoDoCon,
  valores: readonly number[],
  i: number,
): number | null {
  if (!c.lacunas?.[i]?.daConta) return s.registro?.[i]?.certo ?? null
  return c.quadro.tipo === 'inventar' ? respostaInventada(c.quadro, valores) : null
}
/** Uma jogada certa inteira, para a equipe e os testes. */
export function jogadaCertaDoCon(c: ConfigDoCon, s: SolucaoDoCon): JogadaDoCon | null {
  const valores = regraDoCon(c.quadro).certa(c.quadro, s)
  if (!valores) return null
  return {
    mechanic: 'aula_con_ano',
    antes: s.antes?.certa ?? null,
    valores,
    registro: (c.lacunas ?? []).map((_, i) => certoNaLacuna(c, s, valores, i)),
    resposta: s.depois?.certa ?? null,
  }
}

const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Construtor · o conteúdo do ano',
    guide: {
      skill: 'O conteúdo do 4º e do 5º ano: mexer no material, registrar e explicar',
      home: 'Peça para contar o plano em voz alta antes de começar: o que faço primeiro, o que faço depois e como confiro?',
    },
    configIssue(c) {
      const doQuadro = regraDoCon(c.quadro).issue?.(c.quadro)
      if (doQuadro) return [['quadro'], doQuadro]
      const buracos = c.painel.linhas.join('').split(LACUNA_DO_CON).length - 1
      if (buracos !== (c.lacunas?.length ?? 0))
        return [['painel', 'linhas'], 'Um [] no painel para cada lacuna.']
      if (Boolean(c.lacunas) !== Boolean(c.pede)) return [['pede'], 'O registro pede uma pergunta.']
      if (c.lacunas?.some((l) => l.daConta) && c.quadro.tipo !== 'inventar')
        return [['lacunas'], 'Só a história inventada calcula a própria lacuna.']
      const etapas = etapasDoCon(c).length
      if (etapas < 2) return [['quadro'], 'Depois do quadro vem o registro ou a pergunta.']
      return c.plano.length === etapas ? null : [['plano'], 'Um passo do plano para cada etapa.']
    },
    solutionIssue(c, s) {
      const r = regraDoCon(c.quadro)
      const daSolucao = r.issueDaSolucao?.(c.quadro, s)
      if (daSolucao) return daSolucao
      if (s.certo && c.quadro.tipo !== 'ligar' && c.quadro.tipo !== 'ano')
        return 'Este quadro calcula a própria resposta.'
      for (const [nome, daConfig, daSolucao] of [
        ['A estimativa', c.antes, s.antes],
        ['A pergunta', c.depois, s.depois],
      ] as const) {
        if (Boolean(daConfig) !== Boolean(daSolucao)) return `${nome} e a resposta dela vêm juntas.`
        if (daConfig && daSolucao?.porques.length !== daConfig.cartas.length)
          return `${nome}: um recado para cada carta.`
        if (daConfig && daSolucao?.porques.some((p, i) => !p && i !== daSolucao.certa))
          return `${nome}: falta o recado de uma carta errada.`
        if (daConfig && (daSolucao?.certa ?? 9) >= daConfig.cartas.length)
          return `${nome}: a carta certa não existe.`
      }
      if ((s.registro?.length ?? 0) !== (c.lacunas?.length ?? 0)) return 'Uma solução por lacuna.'
      for (const [i, l] of (c.lacunas ?? []).entries()) {
        const certo = s.registro?.[i]?.certo
        if (Boolean(l.daConta) !== (certo === undefined))
          return `Lacuna ${i + 1}: diga o número certo.`
        if (certo !== undefined && String(certo).length > l.max)
          return `Lacuna ${i + 1}: o número certo não cabe.`
        if (s.registro?.[i]?.erros?.some((e) => e.valor === certo))
          return `Lacuna ${i + 1}: o número certo está entre os erros.`
      }
      const certa = r.certa(c.quadro, s)
      if (!certa || r.fora(c.quadro, certa) || r.falta(c.quadro, certa, s))
        return 'O quadro não tem solução.'
      if (!r.falta(c.quadro, r.inicial(c.quadro), s)) return 'O quadro já começa resolvido.'
      return null
    },
    initialPlay: (c) => ({
      mechanic: 'aula_con_ano',
      antes: null,
      valores: inicial(c),
      registro: (c.lacunas ?? []).map(() => null),
      resposta: null,
    }),
    playIssue(c, p) {
      if (regraDoCon(c.quadro).fora(c.quadro, p.valores)) return 'Jogada fora do quadro.'
      if (p.registro.length !== (c.lacunas?.length ?? 0)) return 'Registro de outro momento.'
      if (p.registro.some((n, i) => n !== null && String(n).length > (c.lacunas?.[i]?.max ?? 0)))
        return 'O número não cabe na lacuna.'
      if (p.antes !== null && p.antes >= (c.antes?.cartas.length ?? 0)) return 'Carta desconhecida.'
      if (p.resposta !== null && p.resposta >= (c.depois?.cartas.length ?? 0))
        return 'Carta desconhecida.'
      return null
    },
    answered: (c, p) =>
      p.antes !== null ||
      p.resposta !== null ||
      p.registro.some((n) => n !== null) ||
      !mesma(p.valores, inicial(c)),
    hasCheckButton: () => true,
    decides: (_, antes, agora) =>
      (agora.antes !== null && agora.antes !== antes.antes) ||
      (agora.resposta !== null && agora.resposta !== antes.resposta) ||
      agora.registro.some((n, i) => n !== null && n !== antes.registro[i]),
    evaluate(c, s, p): FaiscaGameEvaluation {
      const resumo = `Quadro ${p.valores.join(', ') || 'parado'}.`
      if (c.antes && s.antes) {
        if (p.antes === null) return xnotYet(c.antes.pergunta, 'Falta a estimativa.', ['antes'])
        if (p.antes !== s.antes.certa)
          return xnotYet(s.antes.porques[p.antes] || 'Pense de novo.', `Carta ${p.antes + 1}.`, [
            'ajustar',
            'antes',
            `antes-${p.antes}`,
          ])
        if (mesma(p.valores, inicial(c)))
          return xnotYet(
            s.antes.porques[p.antes] || 'Boa estimativa. Agora confira no quadro.',
            'Estimativa certa.',
            ['avancou', 'quadro'],
          )
      }
      const pendente = regraDoCon(c.quadro).falta(c.quadro, p.valores, s)
      if (pendente) return xnotYet(pendente.fala, resumo, ['ajustar', ...(pendente.marks ?? [])])
      let acerto = `${s.acerto} `
      for (const [i, l] of (c.lacunas ?? []).entries()) {
        const n = p.registro[i] ?? null
        const marks = ['etapa-2', 'etapa-registro']
        if (n === null)
          return xnotYet(
            i === 0 ? `${acerto}${c.pede ?? ''}`.trim() : 'Isso. Agora complete o próximo.',
            `${resumo} Falta o registro ${i + 1}.`,
            ['avancou', ...marks],
          )
        if (n === certoNaLacuna(c, s, p.valores, i)) continue
        const daqui = s.registro?.[i]
        return xnotYet(
          daqui?.erros?.find((e) => e.valor === n)?.fala ?? daqui?.outro ?? 'Confira essa conta.',
          `${resumo} Registro ${i + 1}: ${valorNaLacuna(l, n)}.`,
          ['ajustar', ...marks, `lacuna-${i}`],
        )
      }
      if (c.depois && s.depois) {
        const marks = ['etapa-2', 'etapa-cartas']
        if (c.lacunas) acerto = 'Registro certo. '
        if (p.resposta === null)
          return xnotYet(`${acerto}${c.depois.pergunta}`, `${resumo} Falta a pergunta.`, [
            'avancou',
            ...marks,
          ])
        if (p.resposta !== s.depois.certa)
          return xnotYet(
            s.depois.porques[p.resposta] || 'Olhe o quadro de novo, com calma.',
            `${resumo} Carta ${p.resposta + 1}.`,
            ['ajustar', ...marks, `carta-${p.resposta}`],
          )
      }
      return xok(s.explanation, resumo)
    },
  },
)

export {
  config as conAnoConfig,
  logica as conAnoLogica,
  play as conAnoPlay,
  solution as conAnoSolution,
}
