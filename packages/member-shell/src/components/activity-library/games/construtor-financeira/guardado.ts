import { PERCURSOS } from './percursos'
import type { FinanceEdition } from './screen'

/**
 * O que Educação financeira guarda só nesta aba do navegador, fora da conta: o registro da
 * biblioteca (Visionário e Realizador) e o caderno de cada tentativa. As chaves moram aqui porque o
 * jogo escreve e o mapa lê.
 */
const REGISTRO: Partial<Record<FinanceEdition, string>> = {
  visionario: 'zero.visionario.projeto.',
  'visionario-intermediario': 'zero.visionario.intermediario.',
  'visionario-avancado': 'zero.visionario.avancado.',
  realizador: 'zero.realizador.basico.',
  'realizador-intermediario': 'zero.realizador.intermediario.',
  'realizador-avancado': 'zero.realizador.avancado.',
}
const CADERNO: Partial<Record<FinanceEdition, string>> = {
  inventor: 'zero.inventor.',
  'inventor-intermediario': 'zero.inventor.',
  'inventor-avancado': 'zero.inventor.',
  arquiteto: 'zero.arquiteto.',
  'arquiteto-intermediario': 'zero.arquiteto.intermediario.',
  'arquiteto-avancado': 'zero.arquiteto.avancado.',
  visionario: 'zero.visionario.',
  'visionario-intermediario': 'zero.visionario.intermediario.rodada.',
  'visionario-avancado': 'zero.visionario.avancado.rodada.',
}

/** O projeto, a revisão e, do Visionário Intermediário em diante, os registros. */
export const chaveDoRegistro = (tier: FinanceEdition, projectKey: string | undefined) =>
  projectKey && REGISTRO[tier] ? REGISTRO[tier] + projectKey : null

/** O texto livre de uma rodada (`jogo-rodada`). */
export const chaveDoCaderno = (tier: FinanceEdition, attemptId: string, rodada: string) =>
  `${CADERNO[tier]}${attemptId}.${rodada}`

/** Os dois últimos testes de hipótese do Visionário Básico, um conjunto por tentativa. */
export const chaveDosTestes = (attemptId: string) => `zero.visionario.testes.${attemptId}`

type Registro = { completed?: unknown; route?: unknown; returnGoal?: unknown }

function ler(chave: string | null): Record<string, unknown> {
  try {
    const lido: unknown = chave && JSON.parse(sessionStorage.getItem(chave) ?? '{}')
    return lido && typeof lido === 'object' ? (lido as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}
function mudar(tier: FinanceEdition, projectKey: string | undefined, novo: Registro) {
  const chave = chaveDoRegistro(tier, projectKey)
  if (!chave) return
  try {
    sessionStorage.setItem(chave, JSON.stringify({ ...ler(chave), ...novo }))
  } catch {}
}

/**
 * A tentativa só conhece as estrelas do jogo aberto. Quem tem todas é o mapa: ele as deixa aqui para
 * o jogo do Realizador contar o percurso.
 */
export const guardarEstrelas = (
  tier: FinanceEdition,
  projectKey: string | undefined,
  prontas: readonly string[],
) => mudar(tier, projectKey, { completed: prontas })

/** O percurso de "Por objetivo" em uso, e se a pessoa acabou de fechar um jogo dele. */
export function percursoEmUso(tier: FinanceEdition, projectKey: string | undefined) {
  const { route, returnGoal } = ler(chaveDoRegistro(tier, projectKey))
  const jogos = PERCURSOS[tier]?.[Number(route)]?.[3]
  return typeof route === 'number' && jogos
    ? { numero: route, jogos, terminou: returnGoal === true }
    : null
}
/** O mapa já mostrou o objetivo de quem terminou o percurso. */
export const objetivoMostrado = (tier: FinanceEdition, projectKey: string | undefined) =>
  mudar(tier, projectKey, { returnGoal: undefined })
export const sairDoPercurso = (tier: FinanceEdition, projectKey: string | undefined) =>
  mudar(tier, projectKey, { route: undefined })

/** O próximo jogo do percurso, a partir do último aberto; `null` se ele não é do percurso. */
export function proximoDoPercurso(
  jogos: readonly number[],
  ultimo: number | null,
  falta: (jogo: number) => boolean,
): number | null {
  const onde = ultimo === null ? -1 : jogos.indexOf(ultimo)
  if (onde < 0) return null
  return [...jogos.slice(onde), ...jogos.slice(0, onde)].find(falta) ?? null
}

/** Uma anotação guardada na aba. `rodada` conta de 0; sem ela, vale o jogo inteiro. */
export interface Anotacao {
  rodada: number | null
  texto: string
}

/** O que ficou escrito nesta tentativa. Os testes e a previsão vêm da conta, com a tentativa. */
export function anotacoesDaAba(
  tier: FinanceEdition,
  attemptId: string,
  jogo: number,
): readonly Anotacao[] {
  if (!CADERNO[tier]) return []
  const escritas: Anotacao[] = []
  const anotar = (rodada: number | null, texto: unknown) => {
    if (typeof texto === 'string' && texto.trim()) escritas.push({ rodada, texto: texto.trim() })
  }
  for (const rodada of [0, 1, 2]) {
    const chave = chaveDoCaderno(tier, attemptId, `${jogo}-${rodada}`)
    try {
      anotar(rodada, sessionStorage.getItem(chave))
    } catch {}
    anotar(rodada, ler(`${chave}.testes`).savedCase)
  }
  const { proof } = tier === 'visionario' ? ler(chaveDosTestes(attemptId)) : {}
  if (Array.isArray(proof)) anotar(null, proof.at(-1))
  return escritas
}
