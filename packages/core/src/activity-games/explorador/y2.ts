import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'
import { conDuracaoHora, conDuracaoPasso, conDuracaoTrechos } from './k1'
import {
  type CaminhosPonto,
  caminhosChegou,
  caminhosConta,
  caminhosEntradas,
  caminhosIgual,
  caminhosSoma,
  caminhosTemNumero,
} from './k2'
import {
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
  type KitRegistroConferido,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kEscolheuPorque,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  kRegistroPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Realizador · as mecânicas NOVAS das aulas do curso “Matemática olímpica para retomar e avançar”
 * (canvas de 19/12/2026), grupo y2: R06 e R10 (caminhos na malha, o mapa de somas) e R14 (a
 * duração na linha do tempo). Arquivo do agente deste grupo: só ele mexe aqui, em `y2-aulas.ts` e
 * nos `y2-*.tsx` do player.
 *
 * Os brinquedos partem dos do Construtor (C10 `aula_con_caminhos` e C02 `aula_con_duracao`, em
 * `./k2` e `./k1`), que não mudam: daqui só se usam as contas públicas deles (a soma das entradas,
 * os trechos da linha do tempo). O que o Realizador pede a mais:
 *
 * - `aula_rea_caminhos`: o mapa de somas, como o C10 (R10 e o momento 2 da R06), e o modo
 *   `passaPor` (R06, momento 1, como na Parte 6 do vídeo): quantos caminhos passam por um ponto e
 *   quantos o evitam. Marca o ponto; conta os caminhos até ele e dele até a estrela (o ponto vira
 *   o novo início, com 1); escolhe a conta (a soma a tela recusa, com a fala `somar` da config);
 *   registra “passam: 2 × 2 = ☐”, o total na estrela e “evitam: 6 − 4 = ☐”.
 * - `aula_rea_duracao`: a linha do tempo do C02 (+10 min, +1 hora, os trechos até a hora cheia, as
 *   horas inteiras e o que falta), com os erros do Realizador (a hora lida como 100, 1h50 lido
 *   como 150, a hora inteira esquecida, o caso anterior).
 *
 * Ambas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro pelo teclado de toque e o
 * passo do Realizador (a previsão antes; depois do acerto, a situação nova). Referência de falas,
 * números e porquês: os protótipos `R06-Caminhos`, `R10-Caminhos` e `R14-Duracao`
 * (`gen-aulas-rea/r06.py`, `r10.py`, `r14.py`). Nenhuma tem botão Conferir: o número que entra numa
 * lacuna (o ✓ do teclado) e a situação decidem. Quando a lacuna está certa e falta o passo
 * seguinte, o avaliador devolve `not_yet` com a fala do passo e a marca `etapa-N` (N = o passo do
 * plano); o número errado devolve o porquê da solução e as marcas `lacuna`, `lacuna-<i>`, mais as do
 * material (`entradas`: as duas entradas do ponto piscam; na duração, o `realce`). Andar na linha,
 * desenhar o caminho, marcar o ponto e escolher a conta a tela guia sozinha, como no protótipo.
 */

const momento = z.union([z.literal(1), z.literal(2)])
type Registro = readonly (number | null)[]

const preenchidas = (registro: Registro) => registro.filter((valor) => valor !== null).length
const resumo = (registro: Registro) =>
  `Registro: ${registro.map((valor) => (valor === null ? '_' : String(valor))).join(', ') || '_'}.`

/** As lacunas da solução casam com as da config, e cada número certo (e cada erro) cabe nela. */
function lacunasIssue(
  algarismos: readonly number[],
  lacunas: readonly KitLacunaSolucao[],
  certos: readonly number[],
): string | null {
  if (lacunas.length !== algarismos.length)
    return 'Uma lacuna da solução para cada lacuna da config.'
  for (const [i, lacuna] of lacunas.entries()) {
    const max = algarismos[i] ?? 0
    if (lacuna.certo !== certos[i]) return `A lacuna ${i + 1} não fecha com o material.`
    if (String(lacuna.certo).length > max) return `O número certo não cabe na lacuna ${i + 1}.`
    if (lacuna.erros?.some((erro) => String(erro.valor).length > max))
      return `Os erros previstos cabem na lacuna ${i + 1}.`
  }
  return null
}

/** O registro da jogada cabe nas lacunas da config (quantas e quantos algarismos em cada). */
function registroIssue(registro: Registro, algarismos: readonly number[]): string | null {
  const issue = kRegistroPlayIssue(registro, algarismos.length)
  if (issue) return issue
  for (const [i, valor] of registro.entries())
    if (valor !== null && String(valor).length > (algarismos[i] ?? 0))
      return 'Algarismos demais numa lacuna.'
  return null
}

/** Confere só a lacuna `i` (a fala do erro, ou `outro`), com as marcas do material. */
const confereLacuna = (
  lacunas: readonly KitLacunaSolucao[],
  registro: Registro,
  i: number,
  extras: readonly string[] = [],
): KitRegistroConferido => kConfereRegistro(lacunas, registro, { desde: i, ate: i + 1, extras })

// ── R06 e R10 · O mapa dos caminhos ──────────────────────────────────────────────────────────

/**
 * A malha de pontos (x para a direita, y para cima) da partida (0, 0) até a estrela (`direita`,
 * `cima`); só valem passos → e ↑.
 *
 * O mapa de somas (sem `passaPor`), como o C10: com `caminho` (R10, momento 1), primeiro UM
 * caminho, tocando os pontos vizinhos ou arrastando o lápis (a tela recusa o resto). Depois, a
 * linha de baixo e a coluna da esquerda já têm 1; os `dados` já vêm somados; os de `toque` somam
 * sozinhos com um toque; os `pontos` a pessoa toca e digita (a última lacuna é a estrela). Cada
 * ponto = a entrada de baixo + a da esquerda.
 *
 * `passaPor` (R06, momento 1): o ponto do meio. 1º tocar nele (outro ponto a tela recusa, dizendo
 * a coordenada dele). 2º, pelo teclado: os caminhos até ele (lacuna 0) e dele até a estrela
 * (lacuna 1; ele vira o novo início, com 1); escolher a conta, `a + b` ou `a × b` (a soma a tela
 * recusa, com a fala `somar`), e “passam: a × b = ☐” (lacuna 2). 3º tocar na estrela (o mapa já
 * vem somado) e digitar o total (lacuna 3); depois “evitam: total − passam = ☐” (lacuna 4).
 */
const ponto = z.tuple([xint(0, 6), xint(0, 3)]).readonly()
const listaDePontos = (max: number) => z.array(ponto).max(max).readonly()
/** Quantos algarismos cabem em cada lacuna, na ordem em que o teclado as abre. */
const algarismos = z.array(xint(1, 3)).min(1).max(8).readonly()

const caminhosConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_caminhos'),
    momento,
    /** Quantos passos para a direita até a estrela. */
    direita: xint(2, 6),
    /** Quantos passos para cima até a estrela. */
    cima: xint(1, 3),
    /** R10, momento 1: primeiro um caminho, depois o mapa. */
    caminho: z.literal(true).optional(),
    /** O ponto por onde os caminhos passam ou não (R06, momento 1). */
    passaPor: ponto.optional(),
    /** Com `passaPor`: a fala de quem soma os trechos (a tela recusa a soma com ela). */
    somar: xshortText.optional(),
    /** Os pontos que já vêm somados (fora das bordas). */
    dados: listaDePontos(12),
    /** Os pontos que somam sozinhos com um toque. */
    toque: listaDePontos(12),
    /** Os pontos que a pessoa digita (uma lacuna cada; a estrela é a última). */
    pontos: listaDePontos(8),
    /** Os algarismos de cada lacuna (com `passaPor`: até, depois, passam, total, evitam). */
    registro: algarismos,
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const caminhosPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_caminhos'),
    /** Momento com `caminho`: o caminho desenhado (`R` direita, `U` cima). */
    caminho: z.string().regex(/^[RU]{0,9}$/),
    /** Os pontos de `toque` já somados (índices), na ordem. */
    tocados: z.array(xint(0, 11)).max(12).refine(xunique).readonly(),
    /** Com `passaPor`: tocou no ponto. */
    marcou: z.boolean(),
    /** Com `passaPor`: escolheu a conta certa (multiplicar os trechos). */
    multiplicou: z.boolean(),
    /** O número digitado em cada lacuna. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const caminhosSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_caminhos'),
    lacunas: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type CaminhosConfig = z.infer<typeof caminhosConfig>
type CaminhosMalha = Pick<CaminhosConfig, 'direita' | 'cima'>

/** As lacunas do modo `passaPor`, na ordem. */
export const REA_PASSA_LACUNAS = ['ate', 'depois', 'passam', 'total', 'evitam'] as const

/** Os números do modo `passaPor` (públicos: o mapa mostra tudo). */
export function reaPassaNumeros(config: CaminhosMalha, p: CaminhosPonto) {
  const ate = caminhosSoma(p[0], p[1])
  const depois = caminhosSoma(config.direita - p[0], config.cima - p[1])
  const total = caminhosSoma(config.direita, config.cima)
  return { ate, depois, passam: ate * depois, total, evitam: total - ate * depois }
}
/** Os números certos de cada lacuna, na ordem (o mapa e as contas são públicos). */
export function reaCaminhosCertos(config: CaminhosConfig): number[] {
  if (!config.passaPor) return config.pontos.map(([x, y]) => caminhosSoma(x, y))
  const n = reaPassaNumeros(config, config.passaPor)
  return REA_PASSA_LACUNAS.map((chave) => n[chave])
}
const nomePonto = (p: CaminhosPonto) => `(${p[0]},${p[1]})`

/** As falas do protótipo que a tela também diz (modo `passaPor`). */
export const reaPassaFala = {
  comeco: (config: CaminhosMalha, p: CaminhosPonto) =>
    `Caminhos de (0,0) a ${nomePonto([config.direita, config.cima])}, só → ou ↑. Primeiro, toque no ponto ${nomePonto(p)}.`,
  /** Tocou noutro ponto na hora de marcar. */
  outroPonto: (p: CaminhosPonto, tocado: CaminhosPonto) =>
    `Esse é o ponto ${nomePonto(tocado)}. O ${nomePonto(p)} fica ${p[0]} para a direita e ${p[1]} para cima da partida.`,
  marcou: (p: CaminhosPonto) =>
    `Isso, ${nomePonto(p)}. Quantos caminhos vão da partida até ele? Some as entradas.`,
  depois: (p: CaminhosPonto, ate: number) =>
    `${ate} até ${nomePonto(p)}. Agora ${nomePonto(p)} é o novo início: quantos caminhos dele até a estrela?`,
  conta: (p: CaminhosPonto, ate: number, depois: number) =>
    `${ate} trechos até ${nomePonto(p)} e ${depois} depois. Quantos caminhos passam por ${nomePonto(p)}?`,
  escolha: (ate: number, depois: number) =>
    `Escolha a conta: ${ate} + ${depois} ou ${ate} × ${depois}.`,
  /** Sem a conta pronta (revisão do Faça você de 22/12/2026): o produto é de quem joga. */
  multiplicou: (p: CaminhosPonto, _ate: number, _depois: number) =>
    `Isso: cada trecho até ${nomePonto(p)} segue por cada trecho depois. Quantos caminhos passam por ele?`,
  total: (p: CaminhosPonto, passam: number) =>
    `Passam ${passam} por ${nomePonto(p)}. E ao todo? O mapa já está somado: toque na estrela.`,
  /** Tocou noutro ponto na hora do total. */
  naEstrela: (config: CaminhosMalha) =>
    `O mapa já está somado. Toque na estrela, o ${nomePonto([config.direita, config.cima])}.`,
  estrela: 'Quantos caminhos chegam à estrela? Some as entradas: a de baixo e a da esquerda.',
  evitam: (p: CaminhosPonto, total: number, passam: number) =>
    `${total} ao todo e ${passam} passam por ${nomePonto(p)}. Quantos evitam esse ponto?`,
  teclado: 'Registre pelo teclado.',
}
/** As falas do protótipo do mapa de somas que a tela também diz. */
export const reaMapaFala = {
  /** O começo do mapa sem caminho (momento 2): as bordas e os pontos da linha 1 que somam. */
  comeco: (config: Pick<CaminhosConfig, 'direita' | 'cima' | 'dados' | 'toque'>) =>
    `Agora ${config.direita} para a direita e ${config.cima} para cima.${config.dados.length ? '' : ' Só as bordas têm 1.'} ${config.toque.length ? 'Toque nos pontos da linha 1 para somar.' : 'Toque num ponto vazio.'}`,
  caminho: 'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
  somar: 'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.',
  /** Um número certo entrou num ponto (`v`, quando se sabe qual). */
  certo: (v: number | null, soEstrela: boolean) =>
    `Isso${v === null ? '' : `, ${v}`}! ${soEstrela ? 'Agora a estrela.' : 'Toque noutro ponto vazio.'}`,
}

/**
 * O número que acabou de entrar: o do único ponto digitado que ainda não é entrada de outro ponto
 * digitado (havendo dois assim, não se sabe qual veio por último: `null`).
 */
function ultimoDigitado(config: CaminhosConfig, registro: Registro): number | null {
  const feitos = config.pontos.flatMap((p, k) => (registro[k] == null ? [] : [{ p, k }]))
  const usado = (p: CaminhosPonto) =>
    config.pontos.some(
      (q, k) => registro[k] != null && caminhosEntradas(q).some((e) => caminhosIgual(e, p)),
    )
  const pontas = feitos.filter(({ p }) => !usado(p))
  const unica = pontas.length === 1 ? pontas[0] : undefined
  return unica ? (registro[unica.k] ?? null) : null
}

type CaminhosSolucao = z.infer<typeof caminhosSolution>
type CaminhosJogada = z.infer<typeof caminhosPlay>

/** O mapa de somas (R10 e o momento 2 da R06), como o C10. */
function avaliaMapa(
  config: CaminhosConfig,
  solution: CaminhosSolucao,
  play: CaminhosJogada,
): FaiscaGameEvaluation {
  const reg = play.registro
  const texto = `Caminho ${play.caminho || '_'}; ${play.tocados.length} tocados. ${resumo(reg)}`
  const antes = config.caminho ? 1 : 0
  const estrela: CaminhosPonto = [config.direita, config.cima]
  if (config.caminho && !caminhosChegou(config, play.caminho))
    return xnotYet(reaMapaFala.caminho, texto, ['etapa-1'])
  for (const [k, p] of config.pontos.entries()) {
    if (reg[k] == null) continue
    const etapa = `etapa-${antes + (caminhosIgual(p, estrela) ? 2 : 1)}`
    const conferida = confereLacuna(solution.lacunas, reg, k, ['entradas', etapa])
    if (conferida.tipo === 'errado') return conferida.avaliacao
  }
  const faltam = [
    ...config.toque.filter((_, t) => !play.tocados.includes(t)),
    ...config.pontos.filter((_, k) => reg[k] == null),
  ]
  if (!faltam.length) return xok(solution.explanation, texto)
  const soEstrela = faltam.length === 1 && caminhosIgual(faltam[0] ?? [0, 0], estrela)
  if (!preenchidas(reg) && !play.tocados.length)
    return xnotYet(config.caminho ? reaMapaFala.somar : reaMapaFala.comeco(config), texto, [
      `etapa-${antes + 1}`,
    ])
  return xnotYet(reaMapaFala.certo(ultimoDigitado(config, reg), soEstrela), texto, [
    `etapa-${antes + (soEstrela ? 2 : 1)}`,
  ])
}

/** Quantos passam pelo ponto e quantos o evitam (R06, momento 1). */
function avaliaPassa(
  config: CaminhosConfig,
  solution: CaminhosSolucao,
  play: CaminhosJogada,
  p: CaminhosPonto,
): FaiscaGameEvaluation {
  const reg = play.registro
  const n = reaPassaNumeros(config, p)
  const texto = `Ponto ${play.marcou ? 'marcado' : 'por marcar'}; ${play.multiplicou ? 'multiplicou' : 'sem conta'}. ${resumo(reg)}`
  if (!play.marcou) return xnotYet(reaPassaFala.comeco(config, p), texto, ['etapa-1'])
  // Cada lacuna: a fala de quando ela falta, a etapa do plano e se as entradas de um ponto piscam.
  const passos: readonly Readonly<{ falta: string; etapa: number; entradas: boolean }>[] = [
    { falta: reaPassaFala.marcou(p), etapa: 2, entradas: true },
    { falta: reaPassaFala.depois(p, n.ate), etapa: 2, entradas: true },
    { falta: reaPassaFala.multiplicou(p, n.ate, n.depois), etapa: 2, entradas: false },
    { falta: reaPassaFala.total(p, n.passam), etapa: 3, entradas: true },
    { falta: reaPassaFala.evitam(p, n.total, n.passam), etapa: 3, entradas: false },
  ]
  for (const [i, passo] of passos.entries()) {
    const etapa = `etapa-${passo.etapa}`
    if (i === 2 && !play.multiplicou)
      return xnotYet(reaPassaFala.conta(p, n.ate, n.depois), texto, ['conta', etapa])
    const conferida = confereLacuna(solution.lacunas, reg, i, [
      ...(passo.entradas ? ['entradas'] : []),
      etapa,
    ])
    if (conferida.tipo === 'falta') return xnotYet(passo.falta, texto, [etapa])
    if (conferida.tipo === 'errado') return conferida.avaliacao
  }
  return xok(solution.explanation, texto)
}

const caminhos = defineExplorador(
  { config: caminhosConfig, play: caminhosPlay, solution: caminhosSolution },
  {
    label: 'Realizador · Aulas 6 e 10 · O mapa dos caminhos',
    guide: {
      skill:
        'Contar caminhos curtos somando as entradas de cada ponto (o mapa de somas) e contar os que passam por um ponto: os trechos se multiplicam, e os que evitam são o total menos os que passam',
      home: 'Desenhem uma malha de 3 por 3 pontos e contem os caminhos de um canto ao outro, só para a direita ou para cima: em cada ponto, o número de baixo mais o da esquerda. Depois escolham o ponto do meio: quantos caminhos passam por ele (2 × 2) e quantos o evitam (6 − 4)?',
    },
    configIssue(config) {
      const fora = (p: CaminhosPonto) =>
        p[0] < 1 || p[1] < 1 || p[0] > config.direita || p[1] > config.cima
      const todos = [...config.dados, ...config.toque, ...config.pontos]
      if (config.passaPor) {
        const [x, y] = config.passaPor
        if (x < 1 || y < 1 || x >= config.direita || y >= config.cima)
          return [['passaPor'], 'O ponto fica dentro da malha, fora das bordas e da estrela.']
        if (config.caminho) return [['caminho'], 'Quem conta os que passam não desenha caminho.']
        if (todos.length) return [['pontos'], 'Com o ponto, o mapa é o das contas: sem pontos.']
        if (!config.somar) return [['somar'], 'A tela recusa a soma dos trechos com uma fala.']
        if (config.registro.length !== REA_PASSA_LACUNAS.length)
          return [['registro'], 'Até, depois, passam, total e evitam: cinco lacunas.']
        return null
      }
      if (config.somar) return [['somar'], 'Só quem conta os que passam escolhe a conta.']
      if (todos.some(fora)) return [['pontos'], 'Os pontos ficam dentro da malha, fora das bordas.']
      if (!xunique(todos)) return [['pontos'], 'Cada ponto entra uma vez só.']
      if (todos.length !== config.direita * config.cima)
        return [['pontos'], 'Todos os pontos de dentro têm número: dado, por toque ou digitado.']
      const ultimo = config.pontos.at(-1)
      if (!ultimo || !caminhosIgual(ultimo, [config.direita, config.cima]))
        return [['pontos'], 'A estrela é a última lacuna.']
      if (config.registro.length !== config.pontos.length)
        return [['registro'], 'Uma lacuna para cada ponto digitado.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return lacunasIssue(config.registro, solution.lacunas, reaCaminhosCertos(config))
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_caminhos',
      caminho: '',
      tocados: [],
      marcou: false,
      multiplicou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      if (config.passaPor) {
        if (play.caminho || play.tocados.length) return 'Este momento não desenha nem toca o mapa.'
        const reg = play.registro
        if (preenchidas(reg) && !play.marcou) return 'Primeiro marque o ponto.'
        if (reg.some((v, i) => v !== null && i > 0 && reg[i - 1] == null))
          return 'Uma lacuna de cada vez.'
        if (play.multiplicou && reg[1] == null) return 'Primeiro os dois trechos.'
        if (reg[2] != null && !play.multiplicou) return 'Primeiro escolha a conta.'
        return null
      }
      if (play.marcou || play.multiplicou) return 'Este momento não marca ponto.'
      const conta = caminhosConta(play.caminho)
      if (!config.caminho && play.caminho) return 'Este momento não desenha caminho.'
      if (conta.direita > config.direita || conta.cima > config.cima)
        return 'O caminho sai da malha.'
      const somando = play.tocados.length > 0 || preenchidas(play.registro) > 0
      if (somando && config.caminho && !caminhosChegou(config, play.caminho))
        return 'Primeiro o caminho.'
      if (play.tocados.some((t) => t >= config.toque.length)) return 'Ponto desconhecido.'
      const tem = (p: CaminhosPonto) => caminhosTemNumero(config, play.tocados, play.registro, p)
      const semEntrada = (p: CaminhosPonto) => !caminhosEntradas(p).every(tem)
      if (play.tocados.some((t) => semEntrada(config.toque[t] ?? [0, 0])))
        return 'Falta número numa entrada.'
      if (config.pontos.some((p, k) => play.registro[k] != null && semEntrada(p)))
        return 'Falta número numa entrada.'
      return null
    },
    answered: (_config, play) =>
      play.tocados.length > 0 || preenchidas(play.registro) > 0 || play.marcou,
    evaluate(config, solution, play) {
      const jogo = config.passaPor
        ? avaliaPassa(config, solution, play, config.passaPor)
        : avaliaMapa(config, solution, play)
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número digitado decide; o caminho, os toques que somam, o ponto e a conta a tela guia.
    decides: (_config, before, after) =>
      kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after),
  },
)

// ── R14 · Quanto dura? ───────────────────────────────────────────────────────────────────────

/** Quantos algarismos cabem na lacuna dos minutos. */
export const REA_DURACAO_ALGARISMOS = 3
/** O que acende no material no número errado: o trecho da hora, o começo ou os trechos. */
export const REA_DURACAO_REALCES = ['hora', 'inicio', 'trechos'] as const

/**
 * A linha do tempo de `hora` (a hora cheia do começo) até `ate` minutos depois, marcas a cada
 * 10 min. O marcador começa no `inicio` (minutos depois de `hora`) e a bandeira fica no `fim`.
 * Botões “+10 min” e “+1 hora” (este só de hora cheia em hora cheia); a tela recusa passar da
 * bandeira. Cada trecho vira um arco: até a hora cheia, as horas inteiras e o que falta. Com
 * `trechos` (momento 1), o número de cada arco aparece e o registro é “40 + 60 + 10 = ☐☐☐”; sem
 * (momento 2), só “total: ☐☐☐”. Na bandeira, o registro: uma lacuna, os minutos.
 */
const duracaoConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_duracao'),
    momento,
    /** A hora cheia em que a linha começa. */
    hora: xint(0, 21),
    /** O começo, em minutos depois de `hora`. */
    inicio: xint(0, 170),
    /** O fim (a bandeira), em minutos depois de `hora`. */
    fim: xint(10, 180),
    /** O fim da linha, em minutos depois de `hora`. */
    ate: xint(30, 180),
    /** Mostra o número de cada trecho (o registro “40 + 60 + 10”). */
    trechos: z.boolean(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const duracaoPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_duracao'),
    /** Onde o marcador chegou (minutos depois de `hora`). */
    chegou: xint(0, 180),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const realce = z
  .array(
    z
      .strictObject({
        /** Sem `valor`: qualquer outro número errado. */
        valor: xint(0, 999).optional(),
        marca: z.enum(REA_DURACAO_REALCES),
      })
      .readonly(),
  )
  .max(8)
  .readonly()
const duracaoSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_duracao'),
    /** Quantos minutos dura. */
    minutos: xint(10, 180),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()

/** A hora falada de um ponto da linha (“8h20”, “9h”). */
export const reaDuracaoHora = conDuracaoHora
/** Os trechos andados: do começo até a hora cheia, de hora em hora, e o que passou da última. */
export const reaDuracaoTrechos = conDuracaoTrechos
/** O passo do plano em que o marcador está (até a hora cheia, horas inteiras, o que falta). */
export const reaDuracaoPasso = conDuracaoPasso

/** As falas do protótipo que a tela também diz. */
export const reaDuracaoFala = {
  /** O começo: no momento 1, a sessão toda; no 2, o outro começo. */
  comeco: (config: Readonly<{ hora: number; inicio: number; fim: number; momento: 1 | 2 }>) =>
    config.momento === 1
      ? `A sessão começa às ${conDuracaoHora(config, config.inicio)} e termina às ${conDuracaoHora(config, config.fim)}. Ande pela linha do tempo até a bandeira.`
      : `Agora começa às ${conDuracaoHora(config, config.inicio)} e termina às ${conDuracaoHora(config, config.fim)}. Ande e depois digite o total.`,
  chegou: 'Você já chegou à bandeira. Agora complete o registro.',
  /** O +1 hora fora da hora cheia (`proxima`: a hora cheia seguinte). */
  horaCheia: (config: Readonly<{ hora: number }>, proxima: number) =>
    `Primeiro chegue à hora cheia. O +1 hora anda de ${conDuracaoHora(config, proxima)} para ${conDuracaoHora(config, proxima + 60)}.`,
  passou: (config: Readonly<{ hora: number; fim: number }>) =>
    `Passou das ${conDuracaoHora(config, config.fim)}. Volte a andar de 10 em 10.`,
  /** Chegou à primeira hora cheia (`minutos` desde o começo, quando o momento mostra os trechos). */
  cheia: (config: Readonly<{ hora: number }>, agora: number, minutos: number | null) =>
    `Chegou à hora cheia: ${conDuracaoHora(config, agora)}.${minutos === null ? '' : ` Foram ${minutos} minutos.`} Agora as horas inteiras.`,
  ultima: (config: Readonly<{ hora: number }>, agora: number) =>
    `${conDuracaoHora(config, agora)}! Uma hora inteira: 60 minutos. Faltam só alguns minutos.`,
  rapido: 'Na hora cheia, o +1 hora anda mais rápido.',
  agora: (config: Readonly<{ hora: number }>, agora: number) =>
    `Agora são ${conDuracaoHora(config, agora)}.`,
}

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis']

const duracao = defineExplorador(
  { config: duracaoConfig, play: duracaoPlay, solution: duracaoSolution },
  {
    label: 'Realizador · Aula 14 · Quanto dura?',
    guide: {
      skill:
        'Calcular uma duração em minutos: até a hora cheia, as horas inteiras e os minutos que faltam (uma hora tem 60 minutos, não 100)',
      home: 'Uma sessão começa às 8h20 e termina às 10h10. Contem juntos: 40 minutos até as 9h, mais a hora inteira (60), mais 10 minutos: 110. Depois tentem horários do dia de vocês, como a saída e a chegada de um ônibus.',
    },
    configIssue(config) {
      const { inicio, fim, ate } = config
      if ([inicio, fim, ate].some((m) => m % 10)) return [['inicio'], 'A linha anda de 10 em 10.']
      if (!(inicio < fim && fim <= ate)) return [['fim'], 'A bandeira fica depois do começo.']
      if (inicio % 60 === 0) return [['inicio'], 'O começo fica antes de uma hora cheia.']
      if (config.hora + Math.ceil(ate / 60) > 24) return [['hora'], 'A linha passa da meia-noite.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.minutos !== config.fim - config.inicio)
        return 'A duração é do começo até a bandeira.'
      const [lacuna, ...outras] = solution.registro
      if (!lacuna || outras.length || lacuna.certo !== solution.minutos)
        return 'O registro é a duração: uma lacuna.'
      if (lacuna.erros?.some((erro) => String(erro.valor).length > REA_DURACAO_ALGARISMOS))
        return 'Os erros previstos cabem na lacuna.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_duracao',
      chegou: config.inicio,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.chegou < config.inicio || play.chegou > config.fim || play.chegou % 10)
        return 'O marcador fica entre o começo e a bandeira.'
      if (preenchidas(play.registro) && play.chegou !== config.fim)
        return 'Primeiro chegue à bandeira.'
      return kRegistroPlayIssue(play.registro, 1, REA_DURACAO_ALGARISMOS)
    },
    answered: (config, play) => play.chegou !== config.inicio || preenchidas(play.registro) > 0,
    evaluate(config, solution, play) {
      const trechos = conDuracaoTrechos(config.inicio, play.chegou)
      const hora = (m: number) => conDuracaoHora(config, m)
      const summary = `Chegou às ${hora(play.chegou)}; ${trechos.map(([a, b]) => b - a).join(' + ') || 'nada'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.chegou < config.fim)
          return xnotYet(
            play.chegou === config.inicio
              ? reaDuracaoFala.comeco(config)
              : `Ande pela linha do tempo até a bandeira: ${hora(config.fim)}.`,
            summary,
            [`etapa-${conDuracaoPasso(config, play.chegou) + 1}`],
          )
        const conferido = kConfereRegistro(solution.registro, play.registro, {
          extras: ['etapa-3'],
        })
        if (conferido.tipo === 'falta')
          return xnotYet(
            `Chegou às ${hora(config.fim)}! ${
              config.trechos
                ? `Complete o registro: some os ${PALAVRAS[trechos.length] ?? trechos.length} trechos.`
                : 'Quantos minutos durou, ao todo?'
            }`,
            summary,
            ['etapa-3'],
          )
        if (conferido.tipo === 'errado') {
          const valor = play.registro[0] ?? null
          const previsto = solution.registro[0]?.erros?.some((erro) => erro.valor === valor)
          const marca = solution.realce?.find((item) =>
            previsto ? item.valor === valor : item.valor === undefined,
          )?.marca
          const avaliacao = conferido.avaliacao
          return marca ? { ...avaliacao, marks: [...(avaliacao.marks ?? []), marca] } : avaliacao
        }
        return xok(solution.explanation, `${summary} ${solution.minutos} minutos.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Chegar à bandeira decide (abre o registro); andar, a tela guia. O total digitado decide.
    decides: (config, before, after) =>
      (after.chegou === config.fim && before.chegou !== config.fim) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const Y2_MECHANICS = ['aula_rea_caminhos', 'aula_rea_duracao'] as const
export const Y2_CONFIGS = [caminhosConfig, duracaoConfig] as const
export const Y2_PLAYS = [caminhosPlay, duracaoPlay] as const
export const Y2_SOLUTIONS = [caminhosSolution, duracaoSolution] as const
export const Y2_LOGICA = { aula_rea_caminhos: caminhos, aula_rea_duracao: duracao } as const
