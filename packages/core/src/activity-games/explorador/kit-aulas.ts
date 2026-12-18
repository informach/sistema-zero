import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import {
  xint,
  xnotYet,
  xporque,
  xporqueAvalia,
  xporqueEscolha,
  xporqueSolucao,
  xunique,
} from './base'

/**
 * O kit comum das experiências das aulas do Construtor (`aula_con_*`, grupos `k1…k5`) e do Inventor
 * (`aula_inv_*`, grupos `n1…n3`), canvas de 18/12/2026. Cada mecânica continua dona do seu
 * brinquedo; daqui ela só pega as peças que se repetem:
 *
 * - `kplano`: os 2 a 4 passos curtos no alto do quadro (“Usar a metade · Terço do resto · …”). O
 *   passo atual é a tela que calcula, pela jogada.
 * - `ktema`: a cor principal do tema da aula (`#rrggbb`); a tela tira dela as outras.
 * - `kregistro`: as lacunas do registro parcial, preenchidas pelo teclado de toque (só algarismos,
 *   nada de teclado do aparelho). Cada lacuna é um número ou `null`; a fração tem duas.
 * - O passo do Inventor, desligado por padrão (o Construtor não usa):
 *   - `kprevisao` (config, pública) + `previsao` na solução (qual opção acontece) + `previsao` na
 *     jogada (o que a criança previu). A previsão não é corrigida: só volta no “Por quê?”, para
 *     comparar (“Deu certo!” / “Deu diferente: prever também é testar”).
 *   - `porque`: o “Por quê?” com três cartões, o mesmo `xporque` do Explorador Avançado (os textos
 *     na config; o certo e a fala de cada um na solução; a escolha na jogada).
 *
 * `kAvalia` embrulha a conferência do brinquedo: pede a previsão antes de tudo; com o brinquedo
 * certo, pede o porquê (marca `porque`, mais `previsao-certa` ou `previsao-diferente`); o porquê
 * certo passa; o errado devolve a fala dele (marcas `porque` e `porque-<i>`).
 */

/** O plano curto (2 a 4 passos de até 30 letras). */
export const kplano = z.array(z.string().trim().min(1).max(30)).min(2).max(4).readonly()
/** A cor principal do tema da aula. */
export const ktema = z.string().regex(/^#[0-9a-f]{6}$/)
/** Uma lacuna do registro: o número digitado, ou ainda nada. */
export const klacuna = xint(0, 99_999).nullable()

/** A previsão do Inventor: a pergunta e 2 ou 3 botões curtos. */
export const kprevisao = z
  .strictObject({
    pergunta: z.string().trim().min(1).max(140),
    opcoes: z.array(z.string().trim().min(1).max(32)).min(2).max(3).refine(xunique).readonly(),
  })
  .readonly()
/** Na solução: qual opção da previsão acontece de fato (para comparar no fim). */
export const kprevisaoCerta = xint(0, 2)
/** Na jogada: o que a criança previu, ou ainda nada. */
export const kprevisaoEscolha = xint(0, 2).nullable()

/** Os campos do kit que toda config de aula pode ter. Espalhe no `strictObject` da mecânica. */
export const KIT_CONFIG = {
  plano: kplano.optional(),
  tema: ktema.optional(),
  previsao: kprevisao.optional(),
  porque: xporque.optional(),
} as const
/** Os campos do kit na solução. */
export const KIT_SOLUCAO = {
  previsao: kprevisaoCerta.optional(),
  porque: xporqueSolucao.optional(),
} as const
/** Os campos do kit na jogada. */
export const KIT_JOGADA = {
  previsao: kprevisaoEscolha.optional(),
  porque: xporqueEscolha.optional(),
} as const

export type KitConfig = Readonly<{
  plano?: readonly string[]
  tema?: string
  previsao?: z.infer<typeof kprevisao>
  porque?: z.infer<typeof xporque>
}>
export type KitSolucao = Readonly<{
  previsao?: number
  porque?: z.infer<typeof xporqueSolucao>
}>
export type KitJogada = Readonly<{
  previsao?: number | null
  porque?: number | null
}>

/** A jogada inicial do kit (espalhe na `initialPlay` da mecânica). */
export const kitJogadaInicial = (config: KitConfig): KitJogada => ({
  ...(config.previsao ? { previsao: null } : {}),
  ...(config.porque ? { porque: null } : {}),
})

/** Erros editoriais do kit, entre a config e a solução (use no `solutionIssue`). */
export function kitIssue(config: KitConfig, solution: KitSolucao): string | null {
  if (Boolean(config.porque) !== Boolean(solution.porque))
    return 'O porquê precisa estar na config e na solução.'
  if (Boolean(config.previsao) !== (solution.previsao !== undefined))
    return 'A previsão precisa estar na config e na solução.'
  if (config.previsao && solution.previsao !== undefined) {
    if (solution.previsao >= config.previsao.opcoes.length)
      return 'A previsão certa é uma das opções.'
    if (!config.porque) return 'Quem prevê também explica: a previsão vem com o porquê.'
  }
  return null
}

/** A jogada tem campos do kit que a config não pede. */
export function kitPlayIssue(config: KitConfig, play: KitJogada): string | null {
  if (!config.previsao && play.previsao != null) return 'Esta aula não tem previsão.'
  if (config.previsao && play.previsao != null && play.previsao >= config.previsao.opcoes.length)
    return 'Previsão fora das opções.'
  if (!config.porque && play.porque != null) return 'Esta aula não tem porquê.'
  return null
}

/** A criança acabou de tocar num cartão do “Por quê?”: decide na hora. */
export const kEscolheuPorque = (before: KitJogada, after: KitJogada) =>
  after.porque != null && after.porque !== before.porque

/** A marca que compara a previsão com o que aconteceu (para o “Por quê?”). */
export function kMarcaPrevisao(
  config: KitConfig,
  solution: KitSolucao,
  play: KitJogada,
): string | null {
  if (!config.previsao || solution.previsao === undefined || play.previsao == null) return null
  return play.previsao === solution.previsao ? 'previsao-certa' : 'previsao-diferente'
}

/**
 * A conferência com o kit em volta da do brinquedo (`jogo`, já calculada pela mecânica).
 * Sem previsão nem porquê na config, devolve `jogo` como está: o Construtor não muda.
 */
export function kAvalia(
  config: KitConfig,
  solution: KitSolucao,
  play: KitJogada,
  jogo: FaiscaGameEvaluation,
): FaiscaGameEvaluation {
  if (config.previsao && play.previsao == null)
    return xnotYet(config.previsao.pergunta, 'Falta a previsão.', ['previsao'])
  if (jogo.result !== 'passed' || !config.porque) return jogo
  const avaliado = xporqueAvalia(config, solution, play.porque, jogo)
  if (avaliado.result === 'passed') return avaliado
  const marca = kMarcaPrevisao(config, solution, play)
  return marca ? { ...avaliado, marks: [...(avaliado.marks ?? []), marca] } : avaliado
}

// ── O registro parcial: lacunas preenchidas pelo teclado de toque ──────────────────────────────
/**
 * Uma lacuna do registro na solução (privada): o número certo, os porquês dos erros prováveis e
 * um porquê para qualquer outro número (que aponta o material, sem dar a resposta).
 */
export const klacunaSolucao = z
  .strictObject({
    certo: xint(0, 99_999),
    erros: z
      .array(
        z
          .strictObject({
            valor: xint(0, 99_999),
            fala: z.string().trim().min(1).max(300),
          })
          .readonly(),
      )
      .max(6)
      .refine((itens) => xunique(itens.map((item) => item.valor)))
      .readonly()
      .optional(),
    outro: z.string().trim().min(1).max(300).optional(),
  })
  .readonly()
  .refine((lacuna) => !lacuna.erros?.some((erro) => erro.valor === lacuna.certo), {
    message: 'O número certo não é um erro.',
  })
export type KitLacunaSolucao = z.infer<typeof klacunaSolucao>
/** As lacunas do registro, na ordem em que o teclado as abre (solução). */
export const kregistroSolucao = z.array(klacunaSolucao).min(1).max(8).readonly()
/** O que a criança digitou em cada lacuna (jogada): o número, ou ainda nada. */
export const kregistro = z.array(klacuna).max(8).readonly()

/** A fala padrão de um número errado numa lacuna (quando a solução não tem uma própria). */
export const K_LACUNA_OUTRO = 'Confira no material e tente de novo.'

/** O resultado de conferir o registro: tudo certo, a lacuna que falta, ou a errada (com a fala). */
export type KitRegistroConferido =
  | Readonly<{ tipo: 'certo' }>
  | Readonly<{ tipo: 'falta'; indice: number }>
  | Readonly<{ tipo: 'errado'; indice: number; avaliacao: FaiscaGameEvaluation }>

/**
 * Confere as lacunas `desde`…`ate - 1` na ordem: a primeira vazia é a que `falta`; a primeira
 * errada devolve `not_yet` com a fala do erro (ou `outro`, ou `K_LACUNA_OUTRO`) e as marcas
 * `lacuna` e `lacuna-<índice>` (a lacuna treme e a tela a limpa no toque seguinte), mais `extras`.
 */
export function kConfereRegistro(
  solucao: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  opcoes: Readonly<{ desde?: number; ate?: number; extras?: readonly string[] }> = {},
): KitRegistroConferido {
  const ate = Math.min(opcoes.ate ?? solucao.length, solucao.length)
  for (let indice = opcoes.desde ?? 0; indice < ate; indice++) {
    const lacuna = solucao[indice]
    const valor = valores?.[indice] ?? null
    if (!lacuna) break
    if (valor === null) return { tipo: 'falta', indice }
    if (valor === lacuna.certo) continue
    const fala =
      lacuna.erros?.find((erro) => erro.valor === valor)?.fala ?? lacuna.outro ?? K_LACUNA_OUTRO
    return {
      tipo: 'errado',
      indice,
      avaliacao: xnotYet(fala, `Lacuna ${indice + 1}: ${valor}.`, [
        'lacuna',
        `lacuna-${indice}`,
        ...(opcoes.extras ?? []),
      ]),
    }
  }
  return { tipo: 'certo' }
}

/** O registro da jogada cabe nas lacunas da config (`quantas`) e cada número em `max` algarismos. */
export function kRegistroPlayIssue(
  valores: readonly (number | null)[] | undefined,
  quantas: number,
  max = 5,
): string | null {
  if (!valores) return null
  if (valores.length > quantas) return 'Lacunas demais no registro.'
  if (valores.some((valor) => valor !== null && String(valor).length > max))
    return 'Algarismos demais numa lacuna.'
  return null
}

/** Um número acabou de entrar numa lacuna (o ✓ do teclado): decide na hora. */
export const kDigitou = (
  before: readonly (number | null)[] | undefined,
  after: readonly (number | null)[] | undefined,
) => (after ?? []).some((valor, i) => valor !== null && valor !== (before?.[i] ?? null))

/** O passo do plano como texto curto, para quem lê o código (o Admin mostra a lista). */
export const kplanoTexto = (plano: readonly string[] | undefined) => plano?.join(' · ') ?? ''
