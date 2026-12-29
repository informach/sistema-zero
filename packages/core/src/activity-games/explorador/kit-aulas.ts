import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import {
  xint,
  xnotYet,
  xok,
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
 * - O passo do Arquiteto, também desligado por padrão: `revisao`, revisar a solução de um colega
 *   (no lugar do `porque`). A config traz o título, as 3 ou 4 linhas da solução, a pergunta da
 *   correção e os 3 cartões de correção; a solução privada traz a linha errada, a fala de cada
 *   linha certa, a correção certa e a fala de cada correção (a do certo é a festa). A jogada traz
 *   a linha tocada (`revisaoLinha`) e a correção escolhida (`revisaoCorrecao`).
 * - O passo do Visionário, também desligado por padrão: `fronteira`, testar se uma afirmação vale
 *   sempre (no lugar do `porque` e da `revisao`). A config traz a afirmação, os 3 casos, a pergunta
 *   da condição e as 3 condições; a solução privada traz o caso que testa de verdade (o de
 *   fronteira ou o contraexemplo), a fala de cada caso, a condição certa e a fala de cada condição
 *   (a da certa é a festa). A jogada traz o caso tocado (`fronteiraCaso`) e a condição escolhida
 *   (`fronteiraCondicao`).
 * - O passo do Realizador, também desligado por padrão: `situacao`, levar a ideia para uma situação
 *   nova do dia a dia adulto (no lugar do `porque`, da `revisao` e da `fronteira`). A config traz a
 *   situação (`contexto`), os 3 caminhos possíveis, a pergunta da razão e as 3 razões; a solução
 *   privada traz o caminho que usa a mesma matemática da aula, a fala de cada caminho (a dos outros
 *   separa “parece com a vida” de “é a mesma matemática”), a razão certa e a fala de cada razão (a
 *   da certa é a festa). A jogada traz o caminho tocado (`situacaoMetodo`) e a razão escolhida
 *   (`situacaoRazao`).
 *
 * `kAvalia` embrulha a conferência do brinquedo: pede a previsão antes de tudo; com o brinquedo
 * certo, pede o porquê (marca `porque`, mais `previsao-certa` ou `previsao-diferente`); o porquê
 * certo passa; o errado devolve a fala dele (marcas `porque` e `porque-<i>`). Com `revisao`, depois
 * do brinquedo certo pede a linha errada (marca `revisao`); uma linha certa devolve a fala dela
 * (`revisao-linha-<i>`); a linha errada pede a correção (`revisao-corrigir`); a correção errada
 * devolve o porquê dela (`revisao-correcao-<i>`); a certa passa. A comparação da previsão
 * (`previsao-certa`/`previsao-diferente`) vai junto em todas essas marcas. Com `fronteira`, depois
 * do brinquedo certo pede o caso (marca `fronteira`); um caso que não testa devolve a fala dele
 * (`fronteira-caso-<i>`); o caso certo devolve a fala dele e pede a condição
 * (`fronteira-condicao`); a condição errada devolve o porquê dela (`fronteira-condicao-<i>`); a
 * certa passa. A comparação da previsão vai junto, como na revisão. Com `situacao`, do mesmo
 * jeito: pede o caminho (marca `situacao`); um caminho que não usa a mesma matemática devolve a fala
 * dele (`situacao-metodo-<i>`); o certo devolve a fala dele e pede a razão (`situacao-razao`); a
 * razão errada devolve o porquê dela (`situacao-razao-<i>`); a certa passa.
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

/**
 * A revisão do Arquiteto (pública): a solução de um colega em 3 ou 4 linhas, uma delas com um
 * passo errado, e os 3 cartões de correção. `pedido` é a fala que abre a revisão.
 */
export const krevisao = z
  .strictObject({
    titulo: z.string().trim().min(1).max(80),
    pedido: z.string().trim().min(1).max(140).optional(),
    linhas: z.array(z.string().trim().min(1).max(120)).min(3).max(4).refine(xunique).readonly(),
    pergunta: z.string().trim().min(1).max(140),
    itens: z.array(z.string().trim().min(1).max(140)).length(3).refine(xunique).readonly(),
  })
  .readonly()
/** Na solução (privada): a linha errada, a fala de cada linha, a correção certa e a de cada cartão. */
export const krevisaoSolucao = z
  .strictObject({
    errada: xint(0, 3),
    /** A fala de cada linha: a das certas diz por que estão certas; a da errada pode ser vazia. */
    falasLinhas: z.array(z.string().trim().max(300)).min(3).max(4).readonly(),
    certo: xint(0, 2),
    /** A fala de cada correção: a do certo é a comemoração; a dos outros, o porquê de não ser. */
    falas: z.array(z.string().trim().min(1).max(300)).length(3).readonly(),
  })
  .readonly()
/**
 * A fronteira do Visionário (pública): uma afirmação que parece valer sempre, 3 casos para testar
 * e as 3 condições que podem deixá-la verdadeira. `pedido` é a fala que abre a fronteira.
 */
export const kfronteira = z
  .strictObject({
    afirmacao: z.string().trim().min(1).max(140),
    pedido: z.string().trim().min(1).max(160).optional(),
    casos: z.array(z.string().trim().min(1).max(60)).length(3).refine(xunique).readonly(),
    pergunta: z.string().trim().min(1).max(140),
    condicoes: z.array(z.string().trim().min(1).max(140)).length(3).refine(xunique).readonly(),
  })
  .readonly()
/**
 * Na solução (privada): o caso que testa de verdade, a fala de cada caso (a do certo diz por que a
 * afirmação cai), a condição certa e a fala de cada condição (a da certa é a comemoração).
 */
export const kfronteiraSolucao = z
  .strictObject({
    caso: xint(0, 2),
    falasCasos: z.array(z.string().trim().min(1).max(300)).length(3).readonly(),
    certa: xint(0, 2),
    falas: z.array(z.string().trim().min(1).max(300)).length(3).readonly(),
  })
  .readonly()
/**
 * A situação nova do Realizador (pública): um caso do dia a dia adulto, 3 caminhos possíveis (um
 * usa a mesma matemática da aula) e as 3 razões para a escolha. `pedido` é a fala que abre a
 * situação.
 */
export const ksituacao = z
  .strictObject({
    contexto: z.string().trim().min(1).max(140),
    pedido: z.string().trim().min(1).max(160).optional(),
    metodos: z.array(z.string().trim().min(1).max(60)).length(3).refine(xunique).readonly(),
    pergunta: z.string().trim().min(1).max(140),
    razoes: z.array(z.string().trim().min(1).max(140)).length(3).refine(xunique).readonly(),
  })
  .readonly()
/**
 * Na solução (privada): o caminho que usa a mesma matemática, a fala de cada caminho, a razão certa
 * e a fala de cada razão (a da certa é a comemoração).
 */
export const ksituacaoSolucao = z
  .strictObject({
    metodo: xint(0, 2),
    falasMetodos: z.array(z.string().trim().min(1).max(300)).length(3).readonly(),
    certa: xint(0, 2),
    falas: z.array(z.string().trim().min(1).max(300)).length(3).readonly(),
  })
  .readonly()
/** A fala que abre a situação quando a config não traz `pedido`. */
export const K_SITUACAO_PEDIDO =
  'Agora uma situação do dia a dia: toque no caminho que usa a mesma matemática da aula.'

/** A fala que abre a fronteira quando a config não traz `pedido`. */
export const K_FRONTEIRA_PEDIDO =
  'Isso vale sempre? Toque no caso que testa a afirmação de verdade.'

/** A fala que abre a revisão quando a config não traz `pedido`. */
export const K_REVISAO_PEDIDO = 'Agora revise a solução de um colega: toque na linha com o erro.'

/** Os campos do kit que toda config de aula pode ter. Espalhe no `strictObject` da mecânica. */
export const KIT_CONFIG = {
  apoio: z
    .strictObject({
      estrategias: z.array(z.string().max(300)).min(1).max(4),
      sondagem: z.tuple([z.string().max(200), z.string().max(200)]).optional(),
    })
    .optional(),
  plano: kplano.optional(),
  tema: ktema.optional(),
  previsao: kprevisao.optional(),
  porque: xporque.optional(),
  revisao: krevisao.optional(),
  fronteira: kfronteira.optional(),
  situacao: ksituacao.optional(),
} as const
/** Os campos do kit na solução. */
export const KIT_SOLUCAO = {
  direta: xint(0, 999999).optional(),
  previsao: kprevisaoCerta.optional(),
  porque: xporqueSolucao.optional(),
  revisao: krevisaoSolucao.optional(),
  fronteira: kfronteiraSolucao.optional(),
  situacao: ksituacaoSolucao.optional(),
} as const
/** Os campos do kit na jogada. */
export const KIT_JOGADA = {
  direta: xint(0, 999999).nullable().optional(),
  previsao: kprevisaoEscolha.optional(),
  porque: xporqueEscolha.optional(),
  revisaoLinha: xint(0, 3).nullable().optional(),
  revisaoCorrecao: xint(0, 2).nullable().optional(),
  fronteiraCaso: xint(0, 2).nullable().optional(),
  fronteiraCondicao: xint(0, 2).nullable().optional(),
  situacaoMetodo: xint(0, 2).nullable().optional(),
  situacaoRazao: xint(0, 2).nullable().optional(),
} as const

export type KitConfig = Readonly<{
  apoio?: z.infer<typeof KIT_CONFIG.apoio>
  plano?: readonly string[]
  tema?: string
  previsao?: z.infer<typeof kprevisao>
  porque?: z.infer<typeof xporque>
  revisao?: z.infer<typeof krevisao>
  fronteira?: z.infer<typeof kfronteira>
  situacao?: z.infer<typeof ksituacao>
}>
export type KitSolucao = Readonly<{
  direta?: number
  previsao?: number
  porque?: z.infer<typeof xporqueSolucao>
  revisao?: z.infer<typeof krevisaoSolucao>
  fronteira?: z.infer<typeof kfronteiraSolucao>
  situacao?: z.infer<typeof ksituacaoSolucao>
}>
export type KitJogada = Readonly<{
  direta?: number | null
  previsao?: number | null
  porque?: number | null
  revisaoLinha?: number | null
  revisaoCorrecao?: number | null
  fronteiraCaso?: number | null
  fronteiraCondicao?: number | null
  situacaoMetodo?: number | null
  situacaoRazao?: number | null
}>

/** A jogada inicial do kit (espalhe na `initialPlay` da mecânica). */
export const kitJogadaInicial = (config: KitConfig): KitJogada => ({
  ...(config.previsao ? { previsao: null } : {}),
  ...(config.porque ? { porque: null } : {}),
  ...(config.revisao ? { revisaoLinha: null, revisaoCorrecao: null } : {}),
  ...(config.fronteira ? { fronteiraCaso: null, fronteiraCondicao: null } : {}),
  ...(config.situacao ? { situacaoMetodo: null, situacaoRazao: null } : {}),
})

/** Erros editoriais do kit, entre a config e a solução (use no `solutionIssue`). */
export function kitIssue(config: KitConfig, solution: KitSolucao): string | null {
  if (Boolean(config.apoio?.sondagem) !== (solution.direta !== undefined))
    return 'A sondagem precisa de uma resposta no servidor.'
  if (Boolean(config.porque) !== Boolean(solution.porque))
    return 'O porquê precisa estar na config e na solução.'
  if (Boolean(config.previsao) !== (solution.previsao !== undefined))
    return 'A previsão precisa estar na config e na solução.'
  if (config.previsao && solution.previsao !== undefined) {
    if (solution.previsao >= config.previsao.opcoes.length)
      return 'A previsão certa é uma das opções.'
    if (!config.porque && !config.revisao && !config.fronteira && !config.situacao)
      return 'Quem prevê também explica: a previsão vem com o porquê, a revisão, a fronteira ou a situação.'
  }
  if (Boolean(config.revisao) !== Boolean(solution.revisao))
    return 'A revisão precisa estar na config e na solução.'
  if (config.revisao && solution.revisao) {
    if (config.porque) return 'Uma aula tem o porquê ou a revisão, não os dois.'
    if (solution.revisao.errada >= config.revisao.linhas.length)
      return 'A linha errada é uma das linhas da revisão.'
    if (solution.revisao.falasLinhas.length !== config.revisao.linhas.length)
      return 'A revisão precisa de uma fala por linha.'
    if (solution.revisao.falasLinhas.some((f, i) => i !== solution.revisao?.errada && !f))
      return 'Cada linha certa precisa da fala que diz por que está certa.'
  }
  if (Boolean(config.fronteira) !== Boolean(solution.fronteira))
    return 'A fronteira precisa estar na config e na solução.'
  if (config.fronteira && (config.porque || config.revisao))
    return 'Uma aula tem o porquê, a revisão ou a fronteira, só um deles.'
  if (Boolean(config.situacao) !== Boolean(solution.situacao))
    return 'A situação precisa estar na config e na solução.'
  if (config.situacao && (config.porque || config.revisao || config.fronteira))
    return 'Uma aula tem o porquê, a revisão, a fronteira ou a situação, só um deles.'
  return null
}

/** A jogada tem campos do kit que a config não pede. */
export function kitPlayIssue(config: KitConfig, play: KitJogada): string | null {
  if (play.direta != null && !config.apoio?.sondagem) return 'Esta aula não tem sondagem.'
  if (!config.previsao && play.previsao != null) return 'Esta aula não tem previsão.'
  if (config.previsao && play.previsao != null && play.previsao >= config.previsao.opcoes.length)
    return 'Previsão fora das opções.'
  if (!config.porque && play.porque != null) return 'Esta aula não tem porquê.'
  if (!config.revisao && (play.revisaoLinha != null || play.revisaoCorrecao != null))
    return 'Esta aula não tem revisão.'
  if (
    config.revisao &&
    play.revisaoLinha != null &&
    play.revisaoLinha >= config.revisao.linhas.length
  )
    return 'Linha fora da revisão.'
  if (!config.fronteira && (play.fronteiraCaso != null || play.fronteiraCondicao != null))
    return 'Esta aula não tem fronteira.'
  if (!config.situacao && (play.situacaoMetodo != null || play.situacaoRazao != null))
    return 'Esta aula não tem situação.'
  return null
}

/** A criança acabou de tocar numa linha ou num cartão de correção da revisão: decide na hora. */
export const kEscolheuRevisao = (before: KitJogada, after: KitJogada) =>
  (after.revisaoLinha != null && after.revisaoLinha !== before.revisaoLinha) ||
  (after.revisaoCorrecao != null && after.revisaoCorrecao !== before.revisaoCorrecao)

/** A pessoa acabou de tocar num caso ou numa condição da fronteira: decide na hora. */
export const kEscolheuFronteira = (before: KitJogada, after: KitJogada) =>
  (after.fronteiraCaso != null && after.fronteiraCaso !== before.fronteiraCaso) ||
  (after.fronteiraCondicao != null && after.fronteiraCondicao !== before.fronteiraCondicao)

/** A pessoa acabou de tocar num caminho ou numa razão da situação: decide na hora. */
export const kEscolheuSituacao = (before: KitJogada, after: KitJogada) =>
  (after.situacaoMetodo != null && after.situacaoMetodo !== before.situacaoMetodo) ||
  (after.situacaoRazao != null && after.situacaoRazao !== before.situacaoRazao)

/**
 * A criança acabou de tocar num cartão do “Por quê?” (ou numa linha ou correção da revisão, ou num
 * caso ou condição da fronteira): decide na hora. Sem revisão nem fronteira na jogada, é só o
 * porquê, como antes.
 */
export const kEscolheuPorque = (before: KitJogada, after: KitJogada) =>
  (after.direta != null && after.direta !== before.direta) ||
  (after.porque != null && after.porque !== before.porque) ||
  kEscolheuRevisao(before, after) ||
  kEscolheuFronteira(before, after) ||
  kEscolheuSituacao(before, after)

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
  if (config.apoio?.sondagem && play.direta != null) {
    if (play.direta !== solution.direta)
      return xnotYet(config.apoio.sondagem[1], 'Reveja a estratégia ou use a prática guiada.', [
        'direta',
      ])
    jogo = xok(
      'Você resolveu o desafio de entrada. Agora revise o raciocínio.',
      'Solução direta conferida.',
    )
  }
  if (jogo.result !== 'passed') return jogo
  if (config.revisao && solution.revisao) return kAvaliaRevisao(config, solution, play, jogo)
  if (config.fronteira && solution.fronteira) return kAvaliaFronteira(config, solution, play, jogo)
  if (config.situacao && solution.situacao) return kAvaliaSituacao(config, solution, play, jogo)
  if (!config.porque) return jogo
  const avaliado = xporqueAvalia(config, solution, play.porque, jogo)
  if (avaliado.result === 'passed') return avaliado
  const marca = kMarcaPrevisao(config, solution, play)
  return marca ? { ...avaliado, marks: [...(avaliado.marks ?? []), marca] } : avaliado
}

/** A revisão, depois do brinquedo certo (veja `kAvalia`). */
function kAvaliaRevisao(
  config: KitConfig,
  solution: KitSolucao,
  play: KitJogada,
  jogo: FaiscaGameEvaluation,
): FaiscaGameEvaluation {
  const revisao = config.revisao
  const resposta = solution.revisao
  if (!revisao || !resposta) return jogo
  const marca = kMarcaPrevisao(config, solution, play)
  const comMarca = (marks: string[]) => (marca ? [...marks, marca] : marks)
  const linha = play.revisaoLinha
  if (linha == null)
    return xnotYet(
      revisao.pedido ?? K_REVISAO_PEDIDO,
      'Acertou o brinquedo; falta revisar.',
      comMarca(['revisao']),
    )
  if (linha !== resposta.errada)
    return xnotYet(
      resposta.falasLinhas[linha] || 'Esta linha está certa. Procure a que tem o erro.',
      `Linha ${linha + 1}.`,
      comMarca(['revisao', `revisao-linha-${linha}`]),
    )
  const correcao = play.revisaoCorrecao
  if (correcao == null)
    return xnotYet(
      revisao.pergunta,
      `Achou a linha ${linha + 1}; falta a correção.`,
      comMarca(['revisao', 'revisao-corrigir']),
    )
  if (correcao === resposta.certo)
    return xok(resposta.falas[correcao] ?? jogo.feedback, `Correção ${correcao + 1}.`)
  return xnotYet(
    resposta.falas[correcao] ?? 'Essa correção não resolve.',
    `Correção ${correcao + 1}.`,
    comMarca(['revisao', 'revisao-corrigir', `revisao-correcao-${correcao}`]),
  )
}

/** A fronteira, depois do brinquedo certo (veja `kAvalia`). */
function kAvaliaFronteira(
  config: KitConfig,
  solution: KitSolucao,
  play: KitJogada,
  jogo: FaiscaGameEvaluation,
): FaiscaGameEvaluation {
  const fronteira = config.fronteira
  const resposta = solution.fronteira
  if (!fronteira || !resposta) return jogo
  const marca = kMarcaPrevisao(config, solution, play)
  const comMarca = (marks: string[]) => (marca ? [...marks, marca] : marks)
  const caso = play.fronteiraCaso
  if (caso == null)
    return xnotYet(
      fronteira.pedido ?? K_FRONTEIRA_PEDIDO,
      'Acertou o brinquedo; falta testar a afirmação.',
      comMarca(['fronteira']),
    )
  if (caso !== resposta.caso)
    return xnotYet(
      resposta.falasCasos[caso] ?? 'Este caso não testa a afirmação.',
      `Caso ${caso + 1}.`,
      comMarca(['fronteira', `fronteira-caso-${caso}`]),
    )
  const condicao = play.fronteiraCondicao
  if (condicao == null)
    return xnotYet(
      resposta.falasCasos[caso] ?? fronteira.pergunta,
      `Achou o caso ${caso + 1}; falta a condição.`,
      comMarca(['fronteira', 'fronteira-condicao']),
    )
  if (condicao === resposta.certa)
    return xok(resposta.falas[condicao] ?? jogo.feedback, `Condição ${condicao + 1}.`)
  return xnotYet(
    resposta.falas[condicao] ?? 'Essa condição não basta.',
    `Condição ${condicao + 1}.`,
    comMarca(['fronteira', 'fronteira-condicao', `fronteira-condicao-${condicao}`]),
  )
}

/** A situação nova, depois do brinquedo certo (veja `kAvalia`). */
function kAvaliaSituacao(
  config: KitConfig,
  solution: KitSolucao,
  play: KitJogada,
  jogo: FaiscaGameEvaluation,
): FaiscaGameEvaluation {
  const situacao = config.situacao
  const resposta = solution.situacao
  if (!situacao || !resposta) return jogo
  const marca = kMarcaPrevisao(config, solution, play)
  const comMarca = (marks: string[]) => (marca ? [...marks, marca] : marks)
  const metodo = play.situacaoMetodo
  if (metodo == null)
    return xnotYet(
      situacao.pedido ?? K_SITUACAO_PEDIDO,
      'Acertou o brinquedo; falta a situação nova.',
      comMarca(['situacao']),
    )
  if (metodo !== resposta.metodo)
    return xnotYet(
      resposta.falasMetodos[metodo] ?? 'Este caminho não usa a mesma matemática.',
      `Caminho ${metodo + 1}.`,
      comMarca(['situacao', `situacao-metodo-${metodo}`]),
    )
  const razao = play.situacaoRazao
  if (razao == null)
    return xnotYet(
      resposta.falasMetodos[metodo] ?? situacao.pergunta,
      `Achou o caminho ${metodo + 1}; falta a razão.`,
      comMarca(['situacao', 'situacao-razao']),
    )
  if (razao === resposta.certa)
    return xok(resposta.falas[razao] ?? jogo.feedback, `Razão ${razao + 1}.`)
  return xnotYet(
    resposta.falas[razao] ?? 'Essa razão não explica a escolha.',
    `Razão ${razao + 1}.`,
    comMarca(['situacao', 'situacao-razao', `situacao-razao-${razao}`]),
  )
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
