import { isCenaName } from './catalog'
import {
  CENA_COLUMNS,
  CENA_MAX_CAST,
  CENA_ROWS,
  type CenaStageData,
  cenaLayers,
  firstFreeCenaCell,
  normalizeCenaStageData,
} from './stage'

/**
 * Os pedidos que o palco faz ao Estúdio (pelo aviso `__szCenaVivaReport` da prévia): o que a
 * criança arruma no palco e é do projeto. Módulo puro: o editor confere a mensagem, aplica aos
 * dados do palco e grava pelo serializador da extensão.
 */
export type CenaStageRequest =
  | { acao: 'casa'; quem: string; coluna: number; linha: number }
  | { acao: 'escolhido'; quem: string }
  | { acao: 'inicio'; cena: string }
  /** O Rodar do palco: as edições seguintes voltam a rodar sozinhas (no Explorador, não). */
  | { acao: 'rodar' }
  /**
   * O Parar (e o Começo) do palco: o Estúdio mostra "Parado" e as edições seguintes abrem paradas,
   * até o próximo Rodar (F2 da proposta do canvas da Faísca, 15/12/2026).
   */
  | { acao: 'parar' }

export interface CenaStageMessage {
  type: 'sz:cena-viva'
  projectId: string | null
  request: CenaStageRequest
}

/**
 * Lê a mensagem do palco SEM confiar nela: o código da criança roda no mesmo documento e pode
 * mandar qualquer coisa. Devolve null para o que não for exatamente um pedido válido.
 */
export function readCenaStageMessage(value: unknown): CenaStageMessage | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (data.type !== 'sz:cena-viva') return null
  const projectId = typeof data.projectId === 'string' ? data.projectId : null
  const cell = (n: unknown, max: number): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < max
  switch (data.acao) {
    case 'casa':
      return isCenaName(data.quem) && cell(data.coluna, CENA_COLUMNS) && cell(data.linha, CENA_ROWS)
        ? {
            type: 'sz:cena-viva',
            projectId,
            request: { acao: 'casa', quem: data.quem, coluna: data.coluna, linha: data.linha },
          }
        : null
    case 'escolhido':
      return isCenaName(data.quem)
        ? { type: 'sz:cena-viva', projectId, request: { acao: 'escolhido', quem: data.quem } }
        : null
    case 'inicio':
      return isCenaName(data.cena)
        ? { type: 'sz:cena-viva', projectId, request: { acao: 'inicio', cena: data.cena } }
        : null
    case 'rodar':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'rodar' } }
    case 'parar':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'parar' } }
    default:
      return null
  }
}

/** O pedido muda o palco arrumado (os dados do serializador); `rodar`/`parar` não mudam nada aqui. */
export function applyCenaStageRequest(raw: unknown, request: CenaStageRequest): CenaStageData {
  const data = normalizeCenaStageData(raw)
  // Só quem está em cena (o palco assentado lista todos) muda de casa ou vira o escolhido.
  const onStage = (quem: string) => data.casas.some((m) => m.quem === quem)
  switch (request.acao) {
    case 'casa': {
      const { quem, coluna, linha } = request
      const current = data.casas.find((m) => m.quem === quem)
      if (!current || (current.coluna === coluna && current.linha === linha)) return data
      if (data.palco === '3d' && data.casas.some((m) => m.coluna === coluna && m.linha === linha))
        return data
      const casas = data.casas.map((m) => (m === current ? { quem, coluna, linha } : m))
      return moveCenaLayer({ ...data, casas }, quem, 'frente')
    }
    case 'escolhido':
      return onStage(request.quem) ? { ...data, escolhido: request.quem } : data
    case 'inicio':
      // Escolher como começo um cenário tirado o devolve à fileira (o `fora` nunca tem o começo).
      return normalizeCenaStageData({ ...data, inicio: request.cena })
    default:
      return data
  }
}

/** O maior número de linhas que um aviso do palco acende (uma por programa rodando). */
export const CENA_MAX_RUNNING_LINES = 8

/**
 * O aviso das linhas que rodam (jeito do Explorador, `__szCenaVivaPassos` da prévia): só números
 * inteiros de linha do script.js, no máximo `CENA_MAX_RUNNING_LINES`. Como os pedidos do palco,
 * não confia em nada: o que não for exatamente isso é null (e uma linha que não é de bloco
 * nenhum simplesmente não acende nada).
 */
export function readCenaRunningLines(
  value: unknown,
): { projectId: string | null; linhas: number[] } | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (data.type !== 'sz:cena-viva-passos' || !Array.isArray(data.linhas)) return null
  if (data.linhas.length > CENA_MAX_RUNNING_LINES) return null
  const linhas: number[] = []
  for (const line of data.linhas) {
    if (typeof line !== 'number' || !Number.isInteger(line) || line < 1 || line > 10_000_000)
      return null
    if (!linhas.includes(line)) linhas.push(line)
  }
  return { projectId: typeof data.projectId === 'string' ? data.projectId : null, linhas }
}

/**
 * A arrumação do palco feita pelo ESTÚDIO (o painel embaixo da prévia, L2 da proposta do canvas
 * da Faísca, 15/12/2026): pôr um personagem em cena e tirar. Nunca vem do documento do jogo
 * (`readCenaStageMessage` não conhece estes pedidos), só da fila `uiStore.cenaArrumacao`.
 */
export type CenaArrumacaoRequest =
  | { acao: 'camada'; quem: string; destino: 'frente' | 'tras' }
  | { acao: 'colocar'; quem: string }
  | { acao: 'tirar'; quem: string }
  /**
   * Tira o cenário da fileira (17/12/2026). Tirando o do começo, `inicio` diz qual passa a ser
   * (o painel escolhe o primeiro que sobrou à vista); sem ele, o do começo não sai.
   */
  | { acao: 'tirarCenario'; cena: string; inicio?: string }
  /** Devolve um cenário tirado à fileira, já como o do começo (como o + faz com um novo). */
  | { acao: 'porCenario'; cena: string }

export function readCenaArrumacaoRequest(value: unknown): CenaArrumacaoRequest | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (
    data.acao === 'camada' &&
    isCenaName(data.quem) &&
    (data.destino === 'frente' || data.destino === 'tras')
  )
    return { acao: 'camada', quem: data.quem, destino: data.destino }
  if ((data.acao === 'colocar' || data.acao === 'tirar') && isCenaName(data.quem))
    return { acao: data.acao, quem: data.quem }
  if (data.acao === 'porCenario' && isCenaName(data.cena))
    return { acao: 'porCenario', cena: data.cena }
  if (data.acao === 'tirarCenario' && isCenaName(data.cena)) {
    if (data.inicio === undefined) return { acao: 'tirarCenario', cena: data.cena }
    return isCenaName(data.inicio) && data.inicio !== data.cena
      ? { acao: 'tirarCenario', cena: data.cena, inicio: data.inicio }
      : null
  }
  return null
}

/**
 * Tira o cenário da fileira. O do começo só sai com outro para o seu lugar (`inicio`), que não
 * pode ser um tirado. Já tirado, ou o do começo sem substituto: nada muda.
 */
export function hideCenaScene(raw: unknown, cena: string, inicio?: string): CenaStageData {
  const data = normalizeCenaStageData(raw)
  const fora = data.fora ?? []
  if (fora.includes(cena)) return data
  if (data.inicio === cena && (!inicio || inicio === cena || fora.includes(inicio))) return data
  return normalizeCenaStageData({
    ...data,
    inicio: data.inicio === cena ? inicio : data.inicio,
    fora: [...fora, cena],
  })
}

/** Devolve o cenário tirado à fileira, como o cenário do começo. */
export function showCenaScene(raw: unknown, cena: string): CenaStageData {
  const data = normalizeCenaStageData(raw)
  return normalizeCenaStageData({ ...data, inicio: cena })
}

/**
 * Põe em cena (na primeira casa livre) e escolhe. Quem já está em cena (também quem entrou
 * sozinho) vira escolha da criança e o escolhido, sem trocar de casa. Palco cheio: nada muda.
 */
export function placeCenaActor(raw: unknown, quem: string): CenaStageData {
  const data = normalizeCenaStageData(raw)
  const index = data.casas.findIndex((m) => m.quem === quem)
  if (index >= 0) {
    const { auto: _auto, ...member } = data.casas[index] as CenaStageData['casas'][number]
    const casas = data.casas.map((m, i) => (i === index ? member : m))
    return { ...data, casas, escolhido: quem }
  }
  if (data.casas.length >= CENA_MAX_CAST) return data
  const cell = firstFreeCenaCell(data.casas)
  if (!cell) return data
  return {
    ...data,
    casas: [...data.casas, { quem, coluna: cell[0], linha: cell[1] }],
    escolhido: quem,
  }
}

/** Só permuta os lugares da casa compartilhada na fileira. As outras casas ficam como estavam. */
export function moveCenaLayer(
  raw: unknown,
  quem: string,
  destino: 'frente' | 'tras',
): CenaStageData {
  const data = normalizeCenaStageData(raw)
  const layers = cenaLayers(data, quem)
  const actor = layers.find((m) => m.quem === quem)
  if (!actor || layers.length < 2) return data
  const rest = layers.filter((m) => m !== actor)
  const ordered = destino === 'frente' ? [...rest, actor] : [actor, ...rest]
  const casas = data.casas.slice()
  layers.forEach((m, i) => {
    casas[data.casas.indexOf(m)] = ordered[i] ?? m
  })
  return { ...data, casas }
}

/** Tira de cena; o escolhido passa ao primeiro que ficou (ou a ninguém). */
export function removeCenaActor(raw: unknown, quem: string): CenaStageData {
  const data = normalizeCenaStageData(raw)
  const casas = data.casas.filter((m) => m.quem !== quem)
  const { escolhido: _escolhido, ...rest } = data
  const escolhido = data.escolhido && data.escolhido !== quem ? data.escolhido : casas[0]?.quem
  return { ...rest, casas, ...(escolhido ? { escolhido } : {}) }
}

/**
 * O código sem o que não muda o jogo: quem está escolhido no palco e o comentário do alto, que a
 * primeira edição acrescenta ao projeto da aula.
 */
export const codigoDoJogo = (code: string): string =>
  code.replace(/^(?:\/\/.*\n|\s*\n)+/, '').replace(/^ *escolhido: ".*",\n/m, '')
