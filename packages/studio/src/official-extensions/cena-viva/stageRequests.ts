import { isCenaName } from './catalog'
import {
  CENA_COLUMNS,
  CENA_MAX_CAST,
  CENA_ROWS,
  type CenaStageData,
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
  | { acao: 'trazer' }
  /** O + do palco 3D: trazer uma peça do Molda. */
  | { acao: 'trazer-molda' }
  /** O Rodar do palco: as edições seguintes voltam a rodar sozinhas. */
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
    case 'trazer':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'trazer' } }
    case 'trazer-molda':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'trazer-molda' } }
    case 'rodar':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'rodar' } }
    case 'parar':
      return { type: 'sz:cena-viva', projectId, request: { acao: 'parar' } }
    default:
      return null
  }
}

/** O pedido muda o palco arrumado (os dados do serializador); `trazer` não muda nada aqui. */
export function applyCenaStageRequest(raw: unknown, request: CenaStageRequest): CenaStageData {
  const data = normalizeCenaStageData(raw)
  // Só quem está em cena (o palco assentado lista todos) muda de casa ou vira o escolhido.
  const onStage = (quem: string) => data.casas.some((m) => m.quem === quem)
  switch (request.acao) {
    case 'casa': {
      if (!onStage(request.quem)) return data
      // Duas pessoas na mesma casa não: quem já estava lá fica, e o pedido é recusado.
      const occupied = data.casas.some(
        (m) => m.quem !== request.quem && m.coluna === request.coluna && m.linha === request.linha,
      )
      if (occupied) return data
      const others = data.casas.filter((m) => m.quem !== request.quem)
      const index = data.casas.findIndex((m) => m.quem === request.quem)
      const member = { quem: request.quem, coluna: request.coluna, linha: request.linha }
      if (index < 0 && data.casas.length >= CENA_MAX_CAST) return data
      const casas =
        index < 0 ? [...others, member] : data.casas.map((m, i) => (i === index ? member : m))
      return { ...data, casas }
    }
    case 'escolhido':
      return onStage(request.quem) ? { ...data, escolhido: request.quem } : data
    case 'inicio':
      return { ...data, inicio: request.cena }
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
