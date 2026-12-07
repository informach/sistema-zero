import { CENA_BLOCKS, cenaFieldParts, isCenaName } from './catalog'

/**
 * Os dados do palco da Cena Viva: o que a criança arruma no palco e não está nos blocos. Ficam no
 * estado salvo do Blockly (serializador `szCenaViva`) e viajam na IR (`cv:scene.stage`).
 *
 * O palco tem 6 casas de largura e 4 de altura, nos dois palcos (2D e 3D): o mesmo programa anda
 * igual nos dois. A coluna 0 é a da esquerda e a linha 0 é a de cima.
 */
export const CENA_COLUMNS = 6
export const CENA_ROWS = 4
/** Teto defensivo de personagens em cena (bem acima do que uma criança da faixa usa). */
export const CENA_MAX_CAST = 12

export type CenaStageKind = '2d' | '3d'

export interface CenaCastMember {
  /** O ator: `pronta:<id>` ou o nome de um desenho do projeto. */
  quem: string
  coluna: number
  linha: number
}

/** O palco como o programa o recebe (IR e código). */
export interface CenaStage {
  palco: CenaStageKind
  /** A cena em que o programa começa. */
  inicio: string
  /** Quem está em cena e onde começa, na ordem da fileira de personagens. */
  elenco: CenaCastMember[]
  /** O personagem escolhido na fileira do palco: é o que nasce nos "Quando" da paleta. */
  escolhido?: string
}

/** Uma casa guardada: a que a criança escolheu, ou a que o Estúdio deu (`auto`). */
export interface CenaStoredMember extends CenaCastMember {
  /**
   * O ator entrou em cena sozinho, porque um bloco o citou: a casa fica guardada (reorganizar o
   * canvas não troca ninguém de lugar), e ele sai da cena quando nenhum bloco o citar mais.
   */
  auto?: true
}

/** O que o serializador guarda: só o que a criança arrumou (o resto se deduz dos blocos). */
export interface CenaStageData {
  palco: CenaStageKind
  inicio: string
  /** As casas guardadas, por ator, na ordem da fileira. */
  casas: CenaStoredMember[]
  /** O personagem escolhido na fileira do palco: é o que nasce nos "Quando" da paleta. */
  escolhido?: string
}

export const CENA_DEFAULT_SCENE = 'pronta:praia'

export function defaultCenaStageData(): CenaStageData {
  return { palco: '2d', inicio: CENA_DEFAULT_SCENE, casas: [] }
}

function isCell(member: { coluna?: unknown; linha?: unknown }): boolean {
  return (
    Number.isInteger(member.coluna) &&
    Number.isInteger(member.linha) &&
    (member.coluna as number) >= 0 &&
    (member.coluna as number) < CENA_COLUMNS &&
    (member.linha as number) >= 0 &&
    (member.linha as number) < CENA_ROWS
  )
}

/**
 * Lê dados de palco de qualquer origem (estado salvo, IR, código da Ponte) sem confiar neles:
 * campos fora do formato caem no padrão, atores repetidos ficam com a primeira casa.
 */
export function normalizeCenaStageData(raw: unknown): CenaStageData {
  const fallback = defaultCenaStageData()
  if (!raw || typeof raw !== 'object') return fallback
  const record = raw as Record<string, unknown>
  const palco = record.palco === '3d' ? '3d' : '2d'
  const inicio = isCenaName(record.inicio) ? record.inicio : fallback.inicio
  const seen = new Set<string>()
  const casas: CenaStoredMember[] = []
  const list = Array.isArray(record.casas)
    ? record.casas
    : Array.isArray(record.elenco)
      ? record.elenco
      : []
  for (const item of list) {
    if (casas.length >= CENA_MAX_CAST || !item || typeof item !== 'object') continue
    const member = item as Record<string, unknown>
    if (!isCenaName(member.quem) || seen.has(member.quem) || !isCell(member)) continue
    seen.add(member.quem)
    casas.push({
      quem: member.quem,
      coluna: member.coluna as number,
      linha: member.linha as number,
      ...(member.auto === true ? { auto: true as const } : {}),
    })
  }
  const escolhido = isCenaName(record.escolhido) ? record.escolhido : undefined
  return { palco, inicio, casas, ...(escolhido ? { escolhido } : {}) }
}

/**
 * As casas de quem entra em cena sem a criança ter escolhido: o primeiro no meio de baixo, depois
 * espalhados (nunca dois na mesma casa), e então qualquer casa livre da esquerda para a direita.
 */
const DEFAULT_CELLS: readonly [number, number][] = [
  [1, 2],
  [4, 1],
  [3, 0],
  [0, 3],
  [5, 3],
  [2, 1],
  [5, 0],
  [0, 0],
]

/** Os atores que os blocos citam (quem faz, com quem encosta, até quem vai), em ordem. */
export function actorsReferenced(
  fieldsInOrder: readonly Readonly<Record<string, string>>[],
): string[] {
  const actorFields = new Set(
    CENA_BLOCKS.flatMap((entry) =>
      cenaFieldParts(entry)
        .filter((part) => part.kind === 'actor')
        .map((part) => part.name),
    ),
  )
  const out: string[] = []
  for (const fields of fieldsInOrder)
    for (const [name, value] of Object.entries(fields))
      if (actorFields.has(name) && isCenaName(value) && !out.includes(value)) out.push(value)
  return out
}

/**
 * O palco completo: quem a criança pôs em cena, mais quem os blocos citam, cada um numa casa.
 * Determinístico: a mesma entrada dá sempre o mesmo palco (no editor, na prévia e na conferência).
 */
export function resolveCenaStage(data: CenaStageData, referenced: readonly string[]): CenaStage {
  const elenco: CenaCastMember[] = data.casas
    .slice(0, CENA_MAX_CAST)
    .map((m) => ({ quem: m.quem, coluna: m.coluna, linha: m.linha }))
  const taken = new Set(elenco.map((m) => `${m.coluna},${m.linha}`))
  const free = (): [number, number] | null => {
    for (const cell of DEFAULT_CELLS) if (!taken.has(cell.join(','))) return cell
    for (let linha = 0; linha < CENA_ROWS; linha++)
      for (let coluna = 0; coluna < CENA_COLUMNS; coluna++)
        if (!taken.has(`${coluna},${linha}`)) return [coluna, linha]
    return null
  }
  for (const quem of referenced) {
    if (elenco.length >= CENA_MAX_CAST || elenco.some((m) => m.quem === quem)) continue
    const cell = free()
    if (!cell) break
    taken.add(cell.join(','))
    elenco.push({ quem, coluna: cell[0], linha: cell[1] })
  }
  return {
    palco: data.palco,
    inicio: data.inicio,
    elenco,
    ...(data.escolhido ? { escolhido: data.escolhido } : {}),
  }
}

/** O palco completo volta a ser só dados (todos os que estão em cena com a casa que têm). */
export function cenaStageToData(stage: CenaStage): CenaStageData {
  return normalizeCenaStageData({
    palco: stage.palco,
    inicio: stage.inicio,
    casas: stage.elenco,
    escolhido: stage.escolhido,
  })
}

/**
 * Assenta o palco depois de ler os blocos: quem um bloco cita e ainda não tinha casa ganha uma
 * (guardada como `auto`), e quem entrou sozinho e não é mais citado sai. As casas que a criança
 * escolheu ficam. Devolve undefined quando nada muda (e quando não há cena nenhuma).
 */
export function settleCenaStageData(
  raw: unknown,
  referenced: readonly string[],
): CenaStageData | undefined {
  if (raw === undefined && referenced.length === 0) return undefined
  const data = normalizeCenaStageData(raw)
  const kept = data.casas.filter((m) => !m.auto || referenced.includes(m.quem))
  const stage = resolveCenaStage({ ...data, casas: kept }, referenced)
  const explicit = new Set(kept.filter((m) => !m.auto).map((m) => m.quem))
  const casas: CenaStoredMember[] = stage.elenco.map((m) =>
    explicit.has(m.quem) ? { ...m } : { ...m, auto: true },
  )
  const settled: CenaStageData = { ...data, casas }
  return raw !== undefined &&
    JSON.stringify(normalizeCenaStageData(raw)) === JSON.stringify(settled)
    ? undefined
    : settled
}
