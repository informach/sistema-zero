import { parse as parseBabel } from '@babel/parser'
import type { BehaviorIR, HTMLNode, HTMLShell, JSStatement, SZIRV2 } from '#ir'
import {
  BEHAVIOR_SECTION_MARKERS,
  behaviorStatements,
  countAdvancedCSS,
  countAdvancedHTML,
  countAdvancedJS,
  SZIRV2Schema,
  splitLegacyBehavior,
} from '#ir'
import { requiredRuntimeExtensions } from '../ir/runtimeDependencies'
import { MULTIPLAYER_TOP_LEVEL_MARKER } from '../official-extensions/multiplayer/classicCodec'
import { routeBehaviorSections } from './behaviorSections'
import { parseCSS } from './css'
import { extractInlineAssets } from './html'
import { parseJSWithDiagnostics } from './js'

export interface ParseProjectInput {
  'index.html': string
  'style.css': string
  'script.js': string
}

/**
 * Como {@link ParseProjectInput}, mas com o HTML JÁ parseado (`html` + `htmlShell`)
 * e as fontes de CSS/JS JÁ RESOLVIDAS (de arquivo externo ou inline, via
 * {@link extractInlineAssets}). Usado quando o parse de HTML precisa rodar fora
 * deste módulo — ex.: na main thread do Studio, onde o `DOMParser` nativo existe,
 * antes de enviar ao Web Worker que faz o trabalho pesado (Babel/JS). Todos os
 * campos são planos e serializáveis via `postMessage`.
 */
export interface ParseProjectParts {
  html: HTMLNode[]
  htmlShell?: HTMLShell
  /** Fonte de CSS a parsear (já resolvida: `style.css` ou `<style>` inline). */
  cssSource: string
  /** Fonte de JS a parsear (já resolvida: `script.js` ou `<script>` inline). */
  jsSource: string
}

export type ParsedFileName = keyof ParseProjectInput

export interface ParseProjectDiagnostic {
  kind: 'advanced' | 'syntaxError' | 'semanticError'
  file: ParsedFileName
  message: string
  count?: number
}

export interface ParseProjectResult {
  ir: SZIRV2
  diagnostics: ParseProjectDiagnostic[]
}

export function hasBlockingParseDiagnostics(
  diagnostics: readonly ParseProjectDiagnostic[],
): boolean {
  return diagnostics.some(
    (diagnostic) => diagnostic.kind === 'syntaxError' || diagnostic.kind === 'semanticError',
  )
}

export function parseProjectFiles(input: ParseProjectInput): SZIRV2 {
  return parseProjectFilesWithDiagnostics(input).ir
}

export function parseProjectFilesWithDiagnostics(input: ParseProjectInput): ParseProjectResult {
  const assets = extractInlineAssets(input['index.html'], input['style.css'], input['script.js'])
  return buildParseResult(assets.html, assets.htmlShell, assets.cssSource, assets.jsSource)
}

/**
 * Como {@link parseProjectFilesWithDiagnostics}, mas recebe o HTML já parseado e
 * as fontes de CSS/JS já resolvidas. É livre de DOM (CSS via scanner leve, JS via
 * Babel), então roda em qualquer contexto — inclusive Web Workers.
 */
export function parseProjectFilesFromParts(parts: ParseProjectParts): ParseProjectResult {
  return buildParseResult(parts.html, parts.htmlShell, parts.cssSource, parts.jsSource)
}

function buildParseResult(
  html: HTMLNode[],
  htmlShell: HTMLShell | undefined,
  cssSource: string,
  jsSource: string,
): ParseProjectResult {
  const css = parseCSS(cssSource)
  const jsResult = parseBehaviorSource(jsSource)
  const ir: SZIRV2 = {
    version: 2,
    html,
    css,
    behavior: jsResult.behavior,
    extensions: requiredRuntimeExtensions(jsResult.behavior).map((extensionId) => ({
      extensionId,
    })),
    ...(htmlShell ? { htmlShell } : {}),
  }
  const diagnostics: ParseProjectDiagnostic[] = []

  pushAdvancedDiagnostic(diagnostics, 'index.html', countAdvancedHTML(html))
  pushAdvancedDiagnostic(diagnostics, 'style.css', countAdvancedCSS(css))
  pushAdvancedDiagnostic(diagnostics, 'script.js', countAdvancedJS(behaviorStatements(ir)))

  for (const diagnostic of jsResult.diagnostics) {
    diagnostics.push({
      kind: diagnostic.kind,
      file: 'script.js',
      message: diagnostic.message,
    })
  }

  const validated = SZIRV2Schema.safeParse(ir)
  if (!validated.success) {
    for (const issue of validated.error.issues) {
      diagnostics.push({ kind: 'semanticError', file: 'script.js', message: issue.message })
    }
  }

  return { ir: validated.success ? validated.data : ir, diagnostics }
}

function parseBehaviorSource(source: string): {
  behavior: BehaviorIR
  diagnostics: ReturnType<typeof parseJSWithDiagnostics>['diagnostics']
} {
  const envelope = stripGeneratedLifecycleEnvelope(source.split(/\r?\n/))
  const lines = envelope.lines
  // As seções que estavam DENTRO do envelope da partida não são o nível principal do arquivo:
  // uma regra do Multiplayer escrita ali continua dentro da função (o compilador a recusa).
  // O que estava fora (antes da abertura ou colado depois do fechamento) continua sendo.
  const sectionOptions = envelope.stripped ? { multiplayerTopLevel: 'none' as const } : {}
  // The boundary must not collide with a comment already written by the student. Its
  // identity is internal to this parse, and positions are still read from the same AST.
  const occupied = new Set(source.match(/__szMultiplayerNivelPrincipal(?:_\d+)?/g) ?? [])
  let boundary = MULTIPLAYER_TOP_LEVEL_MARKER
  for (let suffix = 1; occupied.has(boundary); suffix++)
    boundary = `${MULTIPLAYER_TOP_LEVEL_MARKER}_${suffix}`
  const marker = `// ${boundary}`
  // Analisa com a linha de fronteira e garante que ela não sobra em lugar nenhum: se a unidade
  // tem erro de sintaxe, ela inteira vira código avançado, e o marcador sai dali também.
  const parseWithBoundary = (text: string[], side: 'before' | 'after') => {
    const scope = side === 'before' ? { before: boundary } : { after: boundary }
    const result = parseJSWithDiagnostics(text.join('\n'), { multiplayerTopLevel: scope })
    const statements = result.statements.map((statement) =>
      statement.type === 'rawJS'
        ? {
            ...statement,
            code: statement.code
              .split('\n')
              .filter((line) => line.trim() !== marker)
              .join('\n'),
          }
        : statement,
    )
    return { ...result, statements }
  }
  const loopsSection = (loopsIndex: number) => {
    const after = envelope.afterEnvelope
    if (after === undefined || after <= loopsIndex) {
      return parseJSWithDiagnostics(lines.slice(loopsIndex + 1).join('\n'), sectionOptions)
    }
    return parseWithBoundary(
      [...lines.slice(loopsIndex + 1, after), marker, ...lines.slice(after)],
      'after',
    )
  }
  const moldsIndex = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.molds)
  const startIndex = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.start)
  const eventsIndex = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.events)
  const loopsIndex = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.loops)
  if (!(startIndex >= 0 && eventsIndex > startIndex && loopsIndex > eventsIndex)) {
    const legacy = parseJSWithDiagnostics(source)
    return { behavior: splitLegacyBehavior(legacy.statements), diagnostics: legacy.diagnostics }
  }

  // O marcador de moldes é semântico para statements que cabem em DUAS áreas
  // (`var`, `declareVar` e `funcDecl`): sem ele, o parser não teria como saber a
  // escolha feita pela criança e os devolveria ao Ao iniciar no round-trip.
  // Statements de área estrita continuam sendo classificados pelo contrato —
  // inclusive no preâmbulo e no trecho de início — para organizar código antigo
  // ou escrito à mão.
  if (moldsIndex >= 0 && moldsIndex < startIndex) {
    const preamble = parseJSWithDiagnostics(lines.slice(0, moldsIndex).join('\n'))
    const section = (from: number, to?: number) =>
      parseJSWithDiagnostics(lines.slice(from, to).join('\n'), sectionOptions)
    const molds = section(moldsIndex + 1, startIndex)
    const start = section(startIndex + 1, eventsIndex)
    const events = section(eventsIndex + 1, loopsIndex)
    const loops = loopsSection(loopsIndex)
    return {
      behavior: routeBehaviorSections({
        preamble: preamble.statements,
        molds: molds.statements,
        start: start.statements,
        events: events.statements,
        loops: unwrapGeneratedPeriodicLoops(loops.statements),
      }),
      diagnostics: [
        ...preamble.diagnostics,
        ...molds.diagnostics,
        ...start.diagnostics,
        ...events.diagnostics,
        ...loops.diagnostics,
      ],
    }
  }

  // Sem marcador de moldes, mantém a recuperação legada por tipo.
  // Só o preâmbulo (antes do marcador de Ao iniciar) estava fora do envelope.
  const start = envelope.stripped
    ? parseWithBoundary(
        [...lines.slice(0, startIndex), marker, ...lines.slice(startIndex + 1, eventsIndex)],
        'before',
      )
    : parseJSWithDiagnostics(
        [...lines.slice(0, startIndex), ...lines.slice(startIndex + 1, eventsIndex)].join('\n'),
      )
  const events = parseJSWithDiagnostics(
    lines.slice(eventsIndex + 1, loopsIndex).join('\n'),
    sectionOptions,
  )
  const loops = loopsSection(loopsIndex)
  return {
    behavior: routeBehaviorSections({
      start: start.statements,
      events: events.statements,
      loops: unwrapGeneratedPeriodicLoops(loops.statements),
    }),
    diagnostics: [...start.diagnostics, ...events.diagnostics, ...loops.diagnostics],
  }
}

/** Desfaz apenas o adaptador automático emitido para raízes “A cada N”. */
function unwrapGeneratedPeriodicLoops(statements: JSStatement[]): JSStatement[] {
  return statements.flatMap((statement) => {
    if (
      statement.type === 'g2d:updateEachFrame' &&
      statement.body.length === 1 &&
      (statement.body[0]?.type === 'g2d:everyFrames' ||
        statement.body[0]?.type === 'g2d:everySeconds' ||
        statement.body[0]?.type === 'g2d:afterSeconds')
    ) {
      return [statement.body[0]]
    }
    if (
      statement.type === 'gk:onUpdate' &&
      statement.body.length === 1 &&
      statement.body[0]?.type === 'gk:everySeconds'
    ) {
      return [statement.body[0]]
    }
    return [statement]
  })
}

const GENERATED_LIFECYCLE_OPENERS = new Set([
  '(function __szProjectRun() {',
  'SZGame2D.onStart(function __szProjectRun() {',
  'SZGameKit.runProject(function __szProjectRun() {',
  'SZGame3D.runProject(function __szProjectRun() {',
  'SZGameKit3D.runProject(function __szProjectRun() {',
  'SZWorld3D.runProject(function __szProjectRun() {',
  'SZTreino.runProject(function __szProjectRun() {',
  'SZCenaViva.runProject(function __szProjectRun() {',
])

const GENERATED_ENGINE_BOOTS = new Set([
  'SZGameKit.start();',
  'SZGameKit3D.start();',
  'SZWorld3D.start();',
])

const GENERATED_PROJECT_RUN_CONTEXT =
  /^const (__szProjectRunContext(?:_\d+)?) = window\.__SZProjectLifecycle\.begin\((?:\(\) => (?:SZGame2D\.restart|SZGameKit\.restartGame|SZGame3D\.restart|SZWorld3D\.restart|SZTreino\.restart|SZCenaViva\.restart)\(\))?\);$/
const GENERATED_MULTIPLAYER_ATTACH =
  /^SZMultiplayer\.attachRun\((__szProjectRunContext(?:_\d+)?)\);$/

/** Remove somente a casca exata emitida pelo gerador; código do aluno fica intacto. */
interface StrippedEnvelope {
  lines: string[]
  /** O envelope gerado foi removido: as seções estavam DENTRO da função da partida. */
  stripped: boolean
  /** Índice (em `lines`) do código que o aluno colou DEPOIS do fechamento, no nível principal. */
  afterEnvelope?: number
}

function stripGeneratedLifecycleEnvelope(sourceLines: string[]): StrippedEnvelope {
  const lines = [...sourceLines]
  // ⚠️ A âncora é a PRIMEIRA seção do envelope, não a de Ao iniciar: desde que
  // 🧩 Meus moldes existe, ela é que abre o corpo quando o projeto tem moldes, e
  // contar para trás a partir de "Ao iniciar" cairia no meio das definições —
  // o envelope não seria removido e a Ponte o re-embrulharia a cada volta.
  const moldMarker = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.molds)
  const startMarker = lines.findIndex((line) => line.trim() === BEHAVIOR_SECTION_MARKERS.start)
  const firstMarker = moldMarker >= 0 ? moldMarker : startMarker
  if (firstMarker < 1) return { lines, stripped: false }
  const companion = GENERATED_MULTIPLAYER_ATTACH.exec(lines[firstMarker - 1]?.trim() ?? '')
  const managedRun = GENERATED_PROJECT_RUN_CONTEXT.exec(
    lines[firstMarker - (companion ? 2 : 1)]?.trim() ?? '',
  )
  // Só a sequência exata do gerador é infraestrutura. Um attach escrito pelo aluno fica intacto.
  if (companion && (!managedRun || companion[1] !== managedRun[1]))
    return { lines, stripped: false }
  const prefixLength = 1 + (managedRun ? 1 : 0) + (companion ? 1 : 0)
  const openerIndex = firstMarker - prefixLength
  if (openerIndex < 0) return { lines, stripped: false }
  const opener = lines[openerIndex]?.trim() ?? ''
  if (!GENERATED_LIFECYCLE_OPENERS.has(opener)) return { lines, stripped: false }

  const expectedClose = opener.startsWith('SZGame2D.')
    ? '}, "__sz-project");'
    : opener.startsWith('(function')
      ? '})();'
      : '});'

  // Caminho de sempre (fixpoint do gerador): o envelope FECHA o arquivo —
  // sequência antiga, byte-estável para todo projeto que a Ponte emitiu.
  {
    const tail = [...lines]
    tail.splice(openerIndex, prefixLength)
    while (tail.length > 0 && tail.at(-1)?.trim() === '') tail.pop()
    if (GENERATED_ENGINE_BOOTS.has(tail.at(-1)?.trim() ?? '')) tail.pop()
    while (tail.length > 0 && tail.at(-1)?.trim() === '') tail.pop()
    if (tail.at(-1)?.trim() === expectedClose) {
      tail.pop()
      return { lines: tail, stripped: true }
    }
  }

  // Aluno COLOU código DEPOIS do envelope: o fechamento não é mais a última
  // linha. Achar o fechamento REAL pela AST (a posição de fim do statement do
  // wrapper) — remover só ele preserva o código colado como top-level. Sem isso,
  // o fechamento ficava ÓRFÃO no meio do arquivo (erro de sintaxe → o resto
  // virava UM rawJS contendo o próprio fechamento, que se re-embrulhava e
  // DUPLICAVA os blocos a cada ida e volta da Ponte — bug 25/07).
  const closerIndex = envelopeCloserIndexViaAst(lines, openerIndex, expectedClose)
  if (closerIndex === null) return { lines, stripped: false }
  lines.splice(closerIndex, 1)
  // O boot do motor (quando existir) vem logo após o fechamento — some junto.
  let bootProbe = closerIndex
  while (bootProbe < lines.length && lines[bootProbe]?.trim() === '') bootProbe += 1
  if (GENERATED_ENGINE_BOOTS.has(lines[bootProbe]?.trim() ?? '')) lines.splice(bootProbe, 1)
  lines.splice(openerIndex, prefixLength)
  return { lines, stripped: true, afterEnvelope: closerIndex - prefixLength }
}

/**
 * Linha (0-based) do fechamento do wrapper de ciclo de vida, localizada pela AST
 * do arquivo INTEIRO: o statement top-level que COMEÇA na linha do opener termina
 * exatamente na linha do fechamento. Falha (arquivo não parseia / linha não bate
 * com o texto esperado) → `null`, e o chamador não mexe em nada (fail-safe).
 */
function envelopeCloserIndexViaAst(
  lines: string[],
  openerIndex: number,
  expectedClose: string,
): number | null {
  try {
    const ast = parseBabel(lines.join('\n'), { sourceType: 'script' })
    for (const statement of ast.program.body) {
      if (statement.loc?.start.line !== openerIndex + 1) continue
      const closerIndex = statement.loc.end.line - 1
      return lines[closerIndex]?.trim() === expectedClose ? closerIndex : null
    }
  } catch {
    // Arquivo no meio de uma edição (sintaxe quebrada): sem AST, sem cirurgia.
  }
  return null
}

function pushAdvancedDiagnostic(
  diagnostics: ParseProjectDiagnostic[],
  file: ParsedFileName,
  count: number,
): void {
  if (count === 0) return
  diagnostics.push({
    kind: 'advanced',
    file,
    count,
    message: `${count} trecho(s) em ${file} ficaram como Código avançado.`,
  })
}
