/** A conferência de uma missão do computador: os dados, as regras e o caminho do exemplo. */
import {
  confere,
  fatos,
  type Machine,
  reproduzir,
  type SimConfig,
  type SimSolution,
  simConfig,
  simLogica,
  simSolution,
} from '@sistemazero/core/activity-games/simulador'
import { exemploEmPalavras, regraEmPalavras } from './em-palavras'

export interface RegraConferida {
  chave: string
  texto: string
  dica: string
  certa: boolean
  /** Com a regra por cumprir, o que o exemplo deixou no lugar. */
  noExemplo?: string
}
export interface Conferencia {
  config: SimConfig
  solution: SimSolution
  pronta: boolean
  /** Por que a missão ainda não pode ir para a aula. */
  problema?: string
  regras: RegraConferida[]
  exemplo: string[]
}

/** Cada regra da missão diante do que o computador mostra agora. */
export function regrasAgora(
  config: SimConfig,
  solution: SimSolution,
  agora: Machine | null,
  /** O computador no fim do exemplo, de onde saem os nomes que a missão pede para criar. */
  fim: Machine | null = agora,
): RegraConferida[] {
  const v: Record<string, string> = agora ? fatos(config, agora) : {}
  return solution.rules.map((r) => {
    const certa = !!agora && r.accept.some((vale) => confere(r.key, vale, v[r.key]))
    const tem = v[r.key]
    return {
      chave: r.key,
      texto: regraEmPalavras(config, r, fim),
      dica: r.hint,
      certa,
      ...(certa || !agora
        ? {}
        : {
            noExemplo:
              tem === undefined || tem === 'sim'
                ? 'No exemplo, isso ainda não acontece.'
                : `No exemplo, ficou “${tem.slice(0, 80)}”.`,
          }),
    }
  })
}

const contar = (n: number) => (n === 1 ? 'a regra' : `as ${n} regras`)

/** `null` quando os dados nem formam uma missão. */
export function conferirMissao(config: unknown, solution: unknown): Conferencia | null {
  const c = simConfig.safeParse(config)
  const s = simSolution.safeParse(solution)
  if (!c.success || !s.success) return null
  const fim = reproduzir(c.data, s.data.example)
  const regras = regrasAgora(c.data, s.data, fim)
  const faltam = regras.flatMap((r, i) => (r.certa ? [] : [i + 1]))
  const dados = simLogica.configIssue?.(c.data)?.[1]
  const problema =
    dados ??
    (!fim
      ? 'O caminho do exemplo para no meio: uma das ações não existe nesta missão.'
      : faltam.length
        ? `O caminho do exemplo não cumpre ${faltam.length === 1 ? 'a regra' : 'as regras'} ${faltam.join(', ')}.`
        : simLogica.solutionIssue?.(c.data, s.data)) ??
    undefined
  return {
    config: c.data,
    solution: s.data,
    pronta: !problema,
    ...(problema ? { problema } : {}),
    regras: fim ? regras : regras.map(({ noExemplo: _, ...r }) => r),
    exemplo: exemploEmPalavras(c.data, s.data.example),
  }
}

/** O recado de quando está tudo certo: quantas regras o exemplo cumpre. */
export const recadoDaMissaoPronta = (c: Conferencia) =>
  `Os dados estão completos e o caminho do exemplo cumpre ${contar(c.regras.length)}.`
