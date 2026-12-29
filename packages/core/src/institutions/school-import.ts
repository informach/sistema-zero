/**
 * Sistema Zero Escola, lote E3 (04/12/2026): a leitura da planilha da secretaria (CSV), a chave
 * estável de cada aluno, o nome da turma comparado sem acento nem "ano", e a planilha que a escola
 * baixa (exportação). Funções puras, sem zod e sem nada de servidor: rodam no navegador (a prévia
 * do app) e no serviço (a prévia e o salvar, que é quem decide).
 *
 * A planilha: texto UTF-8, separado por `;` ou `,`, com a primeira linha de títulos em português.
 * Colunas que valem: nome, turma, nascimento (dd/mm/aaaa), e-mail do responsável (opcional) e
 * matrícula (opcional, o número da secretaria), cada uma por um dos títulos de
 * `SCHOOL_IMPORT_HEADER_NAMES` (o título inteiro, sem acento). As outras colunas são ignoradas: o
 * Sistema Zero guarda só o mínimo.
 *
 * Os tamanhos contam caracteres (code points), como o `char_length` dos CHECKs do banco: um nome com
 * letras fora do plano básico (ideogramas raros, por exemplo) conta cada letra uma vez.
 */

import { isSchoolDay } from './school'
import { SCHOOL_IMPORT_MAX_CHARS, SCHOOL_IMPORT_MAX_ROWS } from './school-students'

// ── As réguas de cada campo ─────────────────────────────────────────────────────────────────

export const SCHOOL_LEARNER_NAME_MIN = 3
export const SCHOOL_LEARNER_NAME_MAX = 120
/** O nome do aluno tem pelo menos 2 letras (de qualquer alfabeto) depois de tirar os acentos. */
export const SCHOOL_LEARNER_NAME_MIN_LETTERS = 2
/** O nome da turma como veio na planilha (o mesmo teto do nome da turma no banco). */
export const SCHOOL_IMPORT_CLASS_NAME_MAX = 40
/** O número de matrícula da secretaria (só letras e números depois de limpo). */
export const SCHOOL_REGISTRATION_NUMBER_MAX = 30
/** A idade que faz sentido para um aluno (anos completos no dia da planilha). */
export const SCHOOL_LEARNER_AGE_MIN = 2
export const SCHOOL_LEARNER_AGE_MAX = 25

/** Quantos caracteres o texto tem, contados como o `char_length` do Postgres (code points). */
function charLength(text: string): number {
  return [...text].length
}

/** Os primeiros `max` caracteres (code points), sem partir uma letra fora do plano básico. */
function sliceChars(text: string, max: number): string {
  return charLength(text) <= max ? text : [...text].slice(0, max).join('')
}

/**
 * Minúsculo, sem acento (NFD e sem as marcas combinantes, depois recomposto em NFC) e só letras e
 * números de qualquer alfabeto, separados por um espaço. "Ana-Clara Ferreira" vira `ana clara
 * ferreira`; "Łukasz Øster" vira `łukasz øster` (as letras sem decomposição continuam); "김민준" e
 * "Иван" continuam letras.
 */
function fold(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Quantas letras o nome tem depois de tirar os acentos (as marcas sozinhas não contam). */
function letterCount(name: string): number {
  return fold(name).match(/\p{L}/gu)?.length ?? 0
}

/** O nome aparado, em NFC e com os espaços juntados (ainda sem as réguas). */
function cleanLearnerName(raw: string): string {
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim()
}

/**
 * O nome do aluno: aparado, espaços juntados, de 3 a 120 caracteres (code points, como o CHECK do
 * banco) e com pelo menos 2 letras depois de tirar os acentos; senão `null`.
 */
export function normalizeSchoolLearnerName(raw: string): string | null {
  const name = cleanLearnerName(raw)
  const length = charLength(name)
  if (length < SCHOOL_LEARNER_NAME_MIN || length > SCHOOL_LEARNER_NAME_MAX) return null
  return letterCount(name) >= SCHOOL_LEARNER_NAME_MIN_LETTERS ? name : null
}

/** A frase do nome que não serve (`null`: o nome serve). */
function learnerNameIssue(raw: string): string | null {
  const name = cleanLearnerName(raw)
  if (!name) return 'Falta o nome do aluno.'
  const length = charLength(name)
  if (length < SCHOOL_LEARNER_NAME_MIN || length > SCHOOL_LEARNER_NAME_MAX)
    return `O nome precisa ter de ${SCHOOL_LEARNER_NAME_MIN} a ${SCHOOL_LEARNER_NAME_MAX} caracteres.`
  if (letterCount(name) < SCHOOL_LEARNER_NAME_MIN_LETTERS)
    return `O nome precisa ter pelo menos ${SCHOOL_LEARNER_NAME_MIN_LETTERS} letras.`
  return null
}

/**
 * O número de matrícula da secretaria: só letras e números, em maiúsculas, sem zeros à esquerda
 * (`00123` e `123` são o mesmo aluno). Vazio vira `null`; o que sobra fora da régua, `undefined`.
 */
export function normalizeSchoolRegistrationNumber(raw: string): string | null | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const clean = trimmed.toUpperCase().replace(/[\s.\-/]/g, '')
  if (!/^[0-9A-Z]+$/.test(clean)) return undefined
  const number = clean.replace(/^0+(?=.)/, '')
  return number.length <= SCHOOL_REGISTRATION_NUMBER_MAX ? number : undefined
}

/** O e-mail do responsável: aparado, minúsculo e com a forma de um e-mail; senão `null`. */
export function normalizeSchoolGuardianEmail(raw: string): string | null {
  const email = raw.normalize('NFC').trim().toLowerCase()
  if (charLength(email) > 254) return null
  return /^[^\s@;,]+@[^\s@;,]+\.[^\s@;,]+$/.test(email) ? email : null
}

/** Anos completos em `today` de quem nasceu em `birthDate` (os dois `AAAA-MM-DD`). */
function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years
}

/**
 * O nascimento da planilha: `dd/mm/aaaa` (também com `-` ou `.`, e dia ou mês com um dígito) ou
 * `aaaa-mm-dd`. Devolve `AAAA-MM-DD`, ou a frase do problema.
 */
export function parseSchoolBirthDate(
  raw: string,
  today: string,
): { ok: true; day: string } | { ok: false; issue: string } {
  const text = raw.trim()
  if (!text) return { ok: false, issue: 'Falta a data de nascimento.' }
  let day: string | null = null
  // A célula de data do Excel pode vir com a hora zerada ("14/03/2016 00:00:00").
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.exec(text)
  if (br) day = `${br[3]}-${br[2]?.padStart(2, '0')}-${br[1]?.padStart(2, '0')}`
  else if (/^\d{4}-\d{2}-\d{2}$/.test(text)) day = text
  if (!day || !isSchoolDay(day))
    return { ok: false, issue: 'Data de nascimento inválida. Use dd/mm/aaaa.' }
  if (day > today) return { ok: false, issue: 'A data de nascimento está no futuro.' }
  const age = ageOn(day, today)
  if (age < SCHOOL_LEARNER_AGE_MIN || age > SCHOOL_LEARNER_AGE_MAX)
    return { ok: false, issue: 'Confira a data de nascimento: a idade não parece de um aluno.' }
  return { ok: true, day }
}

// ── A chave estável ─────────────────────────────────────────────────────────────────────────

/**
 * A chave pelo nome e o nascimento: o nome sem acento, minúsculo e com os espaços juntados, mais o
 * dia (`nome:ana clara ferreira|2016-03-14`). Sem a turma de propósito: o aluno que muda de turma
 * (ou de ano) continua o mesmo.
 */
export function schoolLearnerNameKey(fullName: string, birthDate: string): string {
  return `nome:${fold(fullName)}|${birthDate}`
}

/**
 * A chave estável do aluno na escola: o número de matrícula da secretaria quando a planilha traz
 * (`ra:12345`); sem ele, o nome e o nascimento (`schoolLearnerNameKey`). Mandar a mesma planilha
 * (ou a corrigida) de novo acha o mesmo aluno e não duplica ninguém.
 */
export function schoolLearnerStableKey(input: {
  fullName: string
  birthDate: string
  registrationNumber: string | null
}): string {
  return input.registrationNumber
    ? `ra:${input.registrationNumber}`
    : schoolLearnerNameKey(input.fullName, input.birthDate)
}

/**
 * O nome da turma para comparar: sem acento, sem `º`/`ª`, sem as palavras "ano", "série" e
 * "turma", com número e letra separados. "5º ano B", "5º B", "5o B" e "5B" viram `5 b`; "1ª série
 * A" vira `1 a`.
 */
export function schoolClassMatchKey(name: string): string {
  return name
    .replace(/[º°ª]/g, ' ')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\b(\d+)o\b/g, '$1')
    .replace(/\b(\d+)a(?=\s+(?:serie|ano)\b)/g, '$1')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((word) => word && word !== 'ano' && word !== 'serie' && word !== 'turma')
    .join(' ')
}

// ── A leitura da planilha ───────────────────────────────────────────────────────────────────

export const SCHOOL_IMPORT_COLUMNS = ['nome', 'turma', 'nascimento', 'email', 'matricula'] as const
export type SchoolImportColumn = (typeof SCHOOL_IMPORT_COLUMNS)[number]

export const SCHOOL_IMPORT_COLUMN_LABELS: Readonly<Record<SchoolImportColumn, string>> = {
  nome: 'nome',
  turma: 'turma',
  nascimento: 'nascimento',
  email: 'e-mail do responsável',
  matricula: 'matrícula',
}

const REQUIRED_COLUMNS: readonly SchoolImportColumn[] = ['nome', 'turma', 'nascimento']

/**
 * Os títulos aceitos de cada coluna, na forma comparada: minúsculo, sem acento, sem `º`/`ª` e com a
 * pontuação virando espaço ("E-mail do responsável" vira `e mail do responsavel`; "Nº de matrícula",
 * `n de matricula`). Vale só o título INTEIRO: "Data da matrícula", "Situação da matrícula", "Local
 * de nascimento", "Professor da turma", "Nome do responsável" e "E-mail do aluno" são colunas
 * ignoradas. Dois títulos da mesma coluna na planilha recusam a planilha.
 */
export const SCHOOL_IMPORT_HEADER_NAMES: Readonly<Record<SchoolImportColumn, readonly string[]>> = {
  nome: [
    'nome',
    'nome do aluno',
    'nome da aluna',
    'nome do estudante',
    'nome completo',
    'nome completo do aluno',
    'nome completo da aluna',
    'aluno',
    'aluna',
    'estudante',
  ],
  turma: ['turma', 'turma do aluno', 'turma da aluna', 'classe', 'sala'],
  nascimento: [
    'nascimento',
    'data de nascimento',
    'data do nascimento',
    'data nascimento',
    'data de nasc',
    'data nasc',
    'dt de nascimento',
    'dt nascimento',
    'dt nasc',
    'nasc',
  ],
  email: [
    'email',
    'e mail',
    'email do responsavel',
    'e mail do responsavel',
    'email da responsavel',
    'e mail da responsavel',
    'email dos responsaveis',
    'e mail dos responsaveis',
    'email responsavel',
    'e mail responsavel',
    'email da familia',
    'e mail da familia',
  ],
  matricula: [
    'matricula',
    'matricula do aluno',
    'numero de matricula',
    'numero da matricula',
    'n de matricula',
    'n da matricula',
    'no de matricula',
    'no da matricula',
    'ra',
    'ra do aluno',
    'registro',
    'registro do aluno',
    'codigo do aluno',
  ],
}

/** O título na forma comparada (`º`, `°` e `ª` saem antes: "Nº" vira `n`). */
function headerKey(header: string): string {
  return fold(header.replace(/[º°ª]/g, ' '))
}

const COLUMN_BY_HEADER: ReadonlyMap<string, SchoolImportColumn> = new Map(
  SCHOOL_IMPORT_COLUMNS.flatMap((column) =>
    SCHOOL_IMPORT_HEADER_NAMES[column].map((name) => [name, column] as const),
  ),
)

/** A coluna que o título quer dizer (só o título inteiro, da lista), ou `null` (ignorada). */
function columnOf(header: string): SchoolImportColumn | null {
  return COLUMN_BY_HEADER.get(headerKey(header)) ?? null
}

export interface SchoolImportParsedRow {
  /** A linha do arquivo onde o aluno começa (a dos títulos é a 1). */
  line: number
  fullName: string
  className: string
  /** O nascimento `AAAA-MM-DD`, quando a data existe. */
  birthDate: string | null
  /** O nascimento como veio. */
  birthDateText: string
  guardianEmail: string | null
  registrationNumber: string | null
  /** O que está errado na linha (vazio: a linha está boa). */
  issues: string[]
  /** A chave pelo nome e o nascimento (só na linha boa). */
  nameKey: string | null
  /** A chave estável (só na linha boa). */
  stableKey: string | null
  /** A primeira linha da planilha com o mesmo aluno (só na repetida). */
  duplicateOf: number | null
}

export type SchoolImportParse =
  | {
      ok: true
      separator: ';' | ','
      columns: SchoolImportColumn[]
      /** Os títulos das colunas que não são guardadas. */
      ignoredColumns: string[]
      rows: SchoolImportParsedRow[]
    }
  | { ok: false; error: string }

/** O separador da linha dos títulos: o que mais aparece fora das aspas (`;` no empate). */
function separatorOf(headerLine: string): ';' | ',' | null {
  let semicolons = 0
  let commas = 0
  let quoted = false
  for (const ch of headerLine) {
    if (ch === '"') quoted = !quoted
    else if (!quoted && ch === ';') semicolons += 1
    else if (!quoted && ch === ',') commas += 1
  }
  if (!semicolons && !commas) return null
  return semicolons >= commas ? ';' : ','
}

/** Os registros do CSV (RFC 4180: aspas, `""` dentro delas, quebra de linha dentro das aspas). */
function records(
  text: string,
  separator: string,
): { ok: true; rows: { line: number; fields: string[] }[] } | { ok: false; line: number } {
  const rows: { line: number; fields: string[] }[] = []
  let fields: string[] = []
  let field = ''
  let quoted = false
  let line = 1
  let start = 1
  let i = 0
  const pushRow = () => {
    fields.push(field)
    rows.push({ line: start, fields })
    fields = []
    field = ''
  }
  while (i < text.length) {
    const ch = text[i] as string
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        quoted = false
      } else {
        if (ch === '\n') line += 1
        field += ch
      }
      i += 1
      continue
    }
    if (ch === '"' && field.trim() === '') {
      quoted = true
      field = ''
    } else if (ch === separator) {
      fields.push(field)
      field = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      pushRow()
      line += 1
      start = line
    } else field += ch
    i += 1
  }
  if (quoted) return { ok: false, line: start }
  if (field !== '' || fields.length) pushRow()
  return { ok: true, rows }
}

/**
 * Lê a planilha. A planilha inteira é recusada (com a frase) quando não dá para ler: vazia, sem as
 * colunas, coluna repetida, aspas sem fechar, mais de 500 alunos, ou texto que não é UTF-8. Cada
 * linha boa ganha as chaves; a linha com problema leva as frases em `issues`; a que repete outra
 * leva `duplicateOf`. Linhas em branco são puladas.
 */
export function parseSchoolImportCsv(text: string, opts: { today: string }): SchoolImportParse {
  if (text.length > SCHOOL_IMPORT_MAX_CHARS)
    return { ok: false, error: 'A planilha é grande demais. Divida em partes de até 500 alunos.' }
  const body = text.replace(/^﻿/, '')
  if (body.includes('�'))
    return {
      ok: false,
      error: 'Não deu para ler os acentos. Salve a planilha como "CSV UTF-8" e envie de novo.',
    }
  const firstLine = body.split(/\r\n|\r|\n/, 1)[0] ?? ''
  if (!body.trim()) return { ok: false, error: 'A planilha está vazia.' }
  const separator = separatorOf(firstLine)
  if (!separator)
    return {
      ok: false,
      error: 'A primeira linha precisa ter os títulos das colunas: nome, turma e nascimento.',
    }
  const parsed = records(body, separator)
  if (!parsed.ok) return { ok: false, error: `Há aspas sem fechar perto da linha ${parsed.line}.` }
  const [header, ...data] = parsed.rows
  const columns: (SchoolImportColumn | null)[] = (header?.fields ?? []).map(columnOf)
  const ignoredColumns = (header?.fields ?? [])
    .filter((_, i) => columns[i] === null)
    .map((title) => title.trim())
    .filter(Boolean)
  for (const column of SCHOOL_IMPORT_COLUMNS) {
    if (columns.filter((c) => c === column).length > 1)
      return {
        ok: false,
        error: `A coluna ${SCHOOL_IMPORT_COLUMN_LABELS[column]} aparece mais de uma vez.`,
      }
  }
  const missing = REQUIRED_COLUMNS.filter((column) => !columns.includes(column))
  if (missing.length)
    return {
      ok: false,
      error: `Falta a coluna ${missing.map((c) => SCHOOL_IMPORT_COLUMN_LABELS[c]).join(', ')}.`,
    }
  const cell = (fields: string[], column: SchoolImportColumn) => {
    const index = columns.indexOf(column)
    return index < 0 ? '' : (fields[index] ?? '').trim()
  }
  const filled = data.filter((row) => row.fields.some((value) => value.trim() !== ''))
  if (!filled.length) return { ok: false, error: 'A planilha não tem nenhum aluno.' }
  if (filled.length > SCHOOL_IMPORT_MAX_ROWS)
    return {
      ok: false,
      error: `A planilha tem ${filled.length} alunos. Envie até ${SCHOOL_IMPORT_MAX_ROWS} por vez.`,
    }
  const byStableKey = new Map<string, number>()
  const byNameKey = new Map<string, { line: number; withNumber: boolean }>()
  const rows = filled.map((record): SchoolImportParsedRow => {
    const issues: string[] = []
    const rawName = cell(record.fields, 'nome')
    const fullName = normalizeSchoolLearnerName(rawName)
    const nameIssue = fullName ? null : learnerNameIssue(rawName)
    if (nameIssue) issues.push(nameIssue)
    const className = cell(record.fields, 'turma').replace(/\s+/g, ' ')
    if (!className) issues.push('Falta a turma.')
    else if (charLength(className) > SCHOOL_IMPORT_CLASS_NAME_MAX)
      issues.push(`O nome da turma tem mais de ${SCHOOL_IMPORT_CLASS_NAME_MAX} caracteres.`)
    const birthDateText = cell(record.fields, 'nascimento')
    const birth = parseSchoolBirthDate(birthDateText, opts.today)
    if (!birth.ok) issues.push(birth.issue)
    const rawEmail = cell(record.fields, 'email')
    const guardianEmail = rawEmail ? normalizeSchoolGuardianEmail(rawEmail) : null
    if (rawEmail && !guardianEmail) issues.push('O e-mail do responsável não parece um e-mail.')
    const registrationNumber = normalizeSchoolRegistrationNumber(cell(record.fields, 'matricula'))
    if (registrationNumber === undefined)
      issues.push(
        `O número de matrícula usa só letras e números (até ${SCHOOL_REGISTRATION_NUMBER_MAX}).`,
      )
    const base = {
      line: record.line,
      fullName: fullName ?? sliceChars(rawName.replace(/\s+/g, ' '), SCHOOL_LEARNER_NAME_MAX),
      className: sliceChars(className, SCHOOL_IMPORT_CLASS_NAME_MAX),
      birthDate: birth.ok ? birth.day : null,
      birthDateText: sliceChars(birthDateText, 40),
      guardianEmail,
      registrationNumber: registrationNumber ?? null,
      issues,
    }
    if (issues.length || !fullName || !birth.ok)
      return { ...base, nameKey: null, stableKey: null, duplicateOf: null }
    const nameKey = schoolLearnerNameKey(fullName, birth.day)
    const stableKey = schoolLearnerStableKey({
      fullName,
      birthDate: birth.day,
      registrationNumber: registrationNumber ?? null,
    })
    // A repetida: a mesma chave, ou o mesmo nome e nascimento quando uma das duas não tem número.
    const sameName = byNameKey.get(nameKey)
    const duplicateOf =
      byStableKey.get(stableKey) ??
      (sameName && (!sameName.withNumber || !registrationNumber) ? sameName.line : null)
    if (duplicateOf === null) {
      byStableKey.set(stableKey, record.line)
      if (!sameName) byNameKey.set(nameKey, { line: record.line, withNumber: !!registrationNumber })
    }
    return { ...base, nameKey, stableKey, duplicateOf }
  })
  return {
    ok: true,
    separator,
    columns: columns.filter((c): c is SchoolImportColumn => c !== null),
    ignoredColumns,
    rows,
  }
}

// ── A planilha que a escola baixa ───────────────────────────────────────────────────────────

/**
 * Uma célula da planilha baixada: o que começa com `=`, `+`, `-`, `@` ou tabulação ganha um `'` na
 * frente (a planilha não roda fórmula vinda de um nome digitado), e a célula com `;`, aspas ou
 * quebra de linha vai entre aspas.
 */
export function schoolCsvCell(value: string | number | null): string {
  if (value === null) return ''
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * A planilha baixada (separada por `;`, como o Excel em português abre), com o BOM do UTF-8 e
 * linhas terminadas em CRLF.
 */
export function formatSchoolCsv(
  header: readonly string[],
  rows: readonly (readonly (string | number | null)[])[],
): string {
  const lines = [header, ...rows].map((row) => row.map(schoolCsvCell).join(';'))
  return `﻿${lines.join('\r\n')}\r\n`
}
