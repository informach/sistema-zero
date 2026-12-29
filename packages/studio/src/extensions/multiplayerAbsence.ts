/**
 * A prova de ausência de uso do Multiplayer (MP-44, ponto aberto do MP-02): antes, a retirada do
 * complemento era recusada sempre que o projeto tinha código manual (código à frente dos blocos,
 * `rawJS`, arquivos extras executáveis, o Pro). Agora a retirada passa quando a análise SEMÂNTICA
 * de cada fonte que roda prova que nada usa o Multiplayer; qualquer ambiguidade continua recusada,
 * com o lugar, e nada é apagado.
 *
 * O que conta como uso (a prova falha):
 * - blocos `multiplayer_*` no espaço de trabalho e nós `mp:` na IR (a IR gera o código de novo);
 * - uma referência aos nomes `mp` ou `SZMultiplayer`, em qualquer escopo (um nome local com o mesmo
 *   nome também recusa: a análise não tenta adivinhar sombra), e `.mp`/`.SZMultiplayer` lidos do
 *   objeto global (`window`, `globalThis`, `self`, `this`).
 *
 * O que é ambíguo (a prova também falha, com o motivo):
 * - o objeto global como valor (`const w = window`, `f(globalThis)`, `window[chave]`,
 *   `document.defaultView`), `with`, `eval`, `Function`, `import()` com caminho calculado, e
 *   `setTimeout`/`setInterval` com algo que não é uma função escrita ali;
 * - HTML montado em tempo de execução que pode trazer código (`innerHTML`, `outerHTML`,
 *   `insertAdjacentHTML`, `document.write` com valor calculado, ou com `<script` ou `on…=` no
 *   texto), `srcdoc`, `javascript:` e `setAttribute` de evento;
 * - fonte que não analisa (erro de escrita) e qualquer passo além do orçamento da análise.
 *
 * Não é uso: a declaração da extensão (a linha `SZMultiplayer.attachRun(__szProjectRunContext)` que o
 * gerador escreve, só ela e só no topo), as cópias da plataforma conferidas pelos bytes no Pro (o
 * motor e o Multiplayer, que definem o próprio global) e os arquivos de tipos `.d.ts`. Nunca uma
 * busca por texto: cada fonte é lida pelo parser do JavaScript (e o HTML, pelo parser do HTML).
 *
 * Módulo pesado (Babel e parse5): só é baixado quando a criança pede para retirar o Multiplayer.
 */
import { parse as parseJavaScript } from '@babel/parser'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import { STUDIO_PROJECT_JSON_LIMITS } from '@sistemazero/core/studio/project-json'
import type { DefaultTreeAdapterMap } from 'parse5'
import { parse as parseHtml } from 'parse5'
import type { Project } from '#core'
import { projectBlockTypes } from '../core/projectDocument'
import {
  PRO_MULTIPLAYER_COPIES,
  PRO_MULTIPLAYER_ENGINE_IDS,
  proMultiplayerCopyPaths,
} from '../modes/pro/multiplayerDescriptor'
import { isIntactProSceneLoader, PRO_SCENE_LOADER_PATH } from '../modes/pro/proSceneLoader'
import { isIntactProSupportScript } from '../modes/pro/proSupportScripts'
import { recordMultiplayerAbsence } from './multiplayerReferences'

export interface MultiplayerAbsenceFinding {
  /** O arquivo (ou `blocos`, `IR`, `index.html`) e a linha, quando há. */
  readonly where: string
  readonly line?: number
  readonly reason: string
}

export type MultiplayerAbsenceProof =
  | { readonly ok: true }
  | { readonly ok: false; readonly findings: readonly MultiplayerAbsenceFinding[] }

const NAMES = new Set(['mp', 'SZMultiplayer'])
/** Os nomes do objeto global (um nome declarado no próprio arquivo deixa de ser o global). */
const GLOBALS = new Set(['window', 'globalThis', 'self', 'frames'])
/** O envelope que o gerador escreve: a declaração da extensão, não um uso. */
const ATTACH_ARGUMENT = /^__szProjectRunContext(?:_\d+)?$/
const HTML_CODE = /<script\b|\son[a-z]+\s*=|javascript:/i
const TYPED = /\.(?:m|c)?tsx?$/
const SCRIPT_FILE = /\.(?:m|c)?[jt]sx?$/
const MODULE_SOURCE = /^\s*(?:import|export)\b/m

type Node = { type: string; [key: string]: unknown }
type HtmlNode = DefaultTreeAdapterMap['node']

function isNode(value: unknown): value is Node {
  return Boolean(value) && typeof value === 'object' && typeof (value as Node).type === 'string'
}

function lineOf(node: Node): number | undefined {
  const loc = node.loc as { start?: { line?: number } } | undefined
  return loc?.start?.line
}

class Analysis {
  readonly findings: MultiplayerAbsenceFinding[] = []
  budget = STUDIO_PROJECT_JSON_LIMITS.nodes * 4
  /** Os nomes do objeto global que a fonte de agora declara para si (`const self = this`). */
  declared = new Set<string>()

  add(where: string, reason: string, line?: number) {
    if (this.findings.length < 20)
      this.findings.push(line === undefined ? { where, reason } : { where, reason, line })
  }

  /** Uma fonte JavaScript ou TypeScript. `handler`: o valor de um atributo `on…=`. */
  source(where: string, code: string, kind: 'script' | 'module' | 'handler', typed = false) {
    let ast: unknown
    try {
      ast = parseJavaScript(kind === 'handler' ? `(function(event){${code}\n})` : code, {
        sourceType: kind === 'module' ? 'module' : 'script',
        allowReturnOutsideFunction: kind !== 'module',
        createImportExpressions: true,
        errorRecovery: false,
        plugins: [
          ...(typed ? (['typescript'] as const) : []),
          ...(/x$/.test(where) ? (['jsx'] as const) : []),
        ],
      })
    } catch (error) {
      this.add(
        where,
        `o código não pôde ser lido (${error instanceof Error ? error.message : error})`,
      )
      return
    }
    const program = (ast as { program: Node }).program
    const body = (program.body as Node[]) ?? []
    this.declared = declaredGlobalNames(program)
    for (const statement of body) {
      // A declaração da extensão escrita pelo gerador, no topo: não é uso.
      if (isExtensionDeclaration(statement)) continue
      this.visit(where, statement, null, false)
    }
  }

  visit(where: string, node: Node, parent: Node | null, inClass: boolean) {
    if (--this.budget < 0) {
      if (this.budget === -1) this.add(where, 'o código passa do tamanho que a análise lê')
      return
    }
    const line = lineOf(node)
    switch (node.type) {
      case 'Identifier': {
        const name = node.name as string
        const position = isBindingPosition(node, parent)
        if (position) {
          if (position === 'declaration' && NAMES.has(name))
            this.add(where, `um nome local chamado ${name}`, line)
          break
        }
        if (NAMES.has(name)) this.add(where, `usa ${name}`, line)
        else if (
          GLOBALS.has(name) &&
          !this.declared.has(name) &&
          !isPlainMemberObject(node, parent)
        )
          this.add(where, `usa ${name} como valor (o objeto global)`, line)
        else if (name === 'eval' || name === 'Function')
          this.add(where, `usa ${name}, que roda texto como código`, line)
        break
      }
      case 'WithStatement':
        this.add(where, 'usa with', line)
        break
      case 'ThisExpression':
        if (!inClass && parent?.type === 'MemberExpression' && parent.object === node) {
          const property = parent.property as Node
          if (parent.computed) this.add(where, 'lê this[...] fora de uma classe', line)
          else if (property.type === 'Identifier' && NAMES.has(property.name as string))
            this.add(where, `usa this.${property.name as string}`, line)
        }
        break
      case 'MemberExpression':
      case 'OptionalMemberExpression': {
        const object = node.object as Node
        const property = node.property as Node
        if (
          object.type === 'Identifier' &&
          GLOBALS.has(object.name as string) &&
          !node.computed &&
          property.type === 'Identifier' &&
          (NAMES.has(property.name as string) ||
            property.name === 'eval' ||
            property.name === 'Function')
        )
          this.add(where, `usa ${object.name as string}.${property.name as string}`, line)
        if (!node.computed && property.type === 'Identifier' && property.name === 'defaultView')
          this.add(where, 'lê defaultView (o objeto global)', line)
        if (
          !node.computed &&
          property.type === 'Identifier' &&
          ['srcdoc', 'innerHTML', 'outerHTML'].includes(property.name as string) &&
          parent?.type === 'AssignmentExpression' &&
          parent.left === node
        )
          this.htmlValue(where, parent.right as Node, property.name as string, line)
        break
      }
      case 'CallExpression':
      case 'OptionalCallExpression':
      case 'NewExpression':
        this.call(where, node, line)
        break
      case 'ImportExpression': {
        const source = node.source as Node
        if (source.type !== 'StringLiteral')
          this.add(where, 'importa um módulo com o caminho calculado', line)
        break
      }
      case 'ClassDeclaration':
      case 'ClassExpression':
        for (const [key, child] of Object.entries(node))
          if (key !== 'loc' && key !== 'start' && key !== 'end')
            this.children(where, child, node, true)
        return
      default:
        break
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra') continue
      this.children(where, child, node, inClass)
    }
  }

  children(where: string, value: unknown, parent: Node, inClass: boolean) {
    if (Array.isArray(value)) {
      for (const item of value) if (isNode(item)) this.visit(where, item, parent, inClass)
    } else if (isNode(value)) this.visit(where, value, parent, inClass)
  }

  call(where: string, node: Node, line: number | undefined) {
    const callee = node.callee as Node
    const args = (node.arguments as Node[]) ?? []
    const name =
      callee.type === 'Identifier'
        ? (callee.name as string)
        : (callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') &&
            !callee.computed &&
            (callee.property as Node).type === 'Identifier'
          ? ((callee.property as Node).name as string)
          : null
    if (name === 'setTimeout' || name === 'setInterval') {
      const first = args[0]
      if (
        first &&
        first.type !== 'FunctionExpression' &&
        first.type !== 'ArrowFunctionExpression' &&
        first.type !== 'Identifier' &&
        first.type !== 'MemberExpression'
      )
        this.add(where, `${name} recebe algo que pode ser texto de código`, line)
      if (first?.type === 'StringLiteral' || first?.type === 'TemplateLiteral')
        this.add(where, `${name} recebe texto de código`, line)
    }
    if (name === 'insertAdjacentHTML') this.htmlValue(where, args[1], name, line)
    if (
      (name === 'write' || name === 'writeln') &&
      callee.type === 'MemberExpression' &&
      (callee.object as Node).type === 'Identifier' &&
      (callee.object as Node).name === 'document'
    )
      for (const arg of args) this.htmlValue(where, arg, `document.${name}`, line)
    if (name === 'setAttribute') {
      const attribute = args[0]
      if (attribute?.type !== 'StringLiteral')
        this.add(where, 'setAttribute com o nome calculado', line)
      else if (/^on|^srcdoc$/i.test(attribute.value as string))
        this.add(where, `setAttribute de ${attribute.value as string}`, line)
    }
    if (name === 'createElement') {
      const tag = args[0]
      if (tag?.type !== 'StringLiteral')
        this.add(where, 'createElement com a etiqueta calculada', line)
      else if (/^(?:script|iframe)$/i.test(tag.value as string))
        this.add(where, `cria um elemento ${tag.value as string}`, line)
    }
  }

  /** O HTML escrito em tempo de execução: só texto fixo sem código passa. */
  htmlValue(where: string, value: Node | undefined, what: string, line: number | undefined) {
    if (!value) return
    if (value.type === 'StringLiteral') {
      if (HTML_CODE.test(value.value as string))
        this.add(where, `${what} com código no texto`, line)
      return
    }
    if (value.type === 'TemplateLiteral') {
      const quasis = (value.quasis as Node[]).map(
        (quasi) => (quasi.value as { cooked?: string; raw: string }).raw,
      )
      if (quasis.some((text) => HTML_CODE.test(text)))
        this.add(where, `${what} com código no texto`, line)
      // As expressões entre \${} são código e são lidas como o resto.
      return
    }
    this.add(where, `${what} com um valor calculado`, line)
  }

  /** Uma página HTML (o index.html, um extra ou o valor de \`rawHTML\`). */
  html(where: string, text: string, scriptFile: (src: string) => void) {
    const document = parseHtml(text, { sourceCodeLocationInfo: true })
    const visit = (node: HtmlNode) => {
      if ('tagName' in node) {
        const line = node.sourceCodeLocation?.startLine
        for (const attribute of node.attrs) {
          if (/^on[a-z]+$/i.test(attribute.name))
            this.source(`${where} (${node.tagName} ${attribute.name})`, attribute.value, 'handler')
          else if (/^\s*javascript:/i.test(attribute.value))
            this.add(where, `${attribute.name} com javascript:`, line)
          else if (attribute.name === 'srcdoc') this.add(where, 'srcdoc no HTML', line)
        }
        if (node.tagName === 'script') {
          const type = (node.attrs.find((item) => item.name === 'type')?.value ?? '').trim()
          const src = node.attrs.find((item) => item.name === 'src')?.value
          const executable = ['', 'module', 'text/javascript', 'application/javascript'].includes(
            type.toLowerCase(),
          )
          if (type.toLowerCase() === 'importmap') this.add(where, 'mapa de importação', line)
          else if (src !== undefined && executable) scriptFile(src)
          else if (executable) {
            const code = node.childNodes
              .map((child) => ('value' in child ? String(child.value) : ''))
              .join('')
            this.source(`${where} (script)`, code, type === 'module' ? 'module' : 'script')
          }
        }
        if (node.tagName === 'iframe' || node.tagName === 'object' || node.tagName === 'embed')
          this.add(where, `um elemento ${node.tagName}`, line)
      }
      if ('childNodes' in node) for (const child of node.childNodes) visit(child)
      if (node.nodeName === 'template' && 'content' in node) visit(node.content as HtmlNode)
    }
    visit(document)
  }
}

/** Os nomes de `GLOBALS` declarados na fonte (variável, parâmetro, função, classe, importação). */
function declaredGlobalNames(program: Node): Set<string> {
  const found = new Set<string>()
  const pending: unknown[] = [program]
  let budget = STUDIO_PROJECT_JSON_LIMITS.nodes * 4
  while (pending.length && --budget > 0) {
    const value = pending.pop()
    if (Array.isArray(value)) {
      for (const item of value) pending.push(item)
      continue
    }
    if (!isNode(value)) continue
    const binding = (target: unknown) => {
      if (isNode(target) && target.type === 'Identifier' && GLOBALS.has(target.name as string))
        found.add(target.name as string)
    }
    if (value.type === 'VariableDeclarator') binding(value.id)
    if (
      value.type === 'FunctionDeclaration' ||
      value.type === 'FunctionExpression' ||
      value.type === 'ArrowFunctionExpression'
    ) {
      binding(value.id)
      for (const param of (value.params as unknown[]) ?? []) binding(param)
    }
    if (value.type === 'ClassDeclaration') binding(value.id)
    if (value.type === 'CatchClause') binding(value.param)
    if (value.type === 'ImportSpecifier' || value.type === 'ImportDefaultSpecifier')
      binding(value.local)
    for (const [key, child] of Object.entries(value))
      if (key !== 'loc' && key !== 'start' && key !== 'end' && key !== 'extra') pending.push(child)
  }
  return found
}

function isExtensionDeclaration(statement: Node): boolean {
  if (statement.type !== 'ExpressionStatement') return false
  const call = statement.expression as Node
  if (call.type !== 'CallExpression') return false
  const callee = call.callee as Node
  const args = call.arguments as Node[]
  return (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    (callee.object as Node).type === 'Identifier' &&
    (callee.object as Node).name === 'SZMultiplayer' &&
    (callee.property as Node).type === 'Identifier' &&
    (callee.property as Node).name === 'attachRun' &&
    args.length === 1 &&
    args[0]?.type === 'Identifier' &&
    ATTACH_ARGUMENT.test(args[0].name as string)
  )
}

/** A posição em que o nome é declarado ou é só o nome de uma propriedade (não uma leitura). */
function isBindingPosition(node: Node, parent: Node | null): 'declaration' | 'name' | null {
  if (!parent) return null
  switch (parent.type) {
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return parent.property === node && !parent.computed ? 'name' : null
    case 'ObjectProperty':
    case 'ObjectMethod':
    case 'ClassProperty':
    case 'ClassMethod':
    case 'ClassPrivateProperty':
      return parent.key === node && !parent.computed && parent.value !== node ? 'name' : null
    case 'VariableDeclarator':
      return parent.id === node ? 'declaration' : null
    case 'FunctionDeclaration':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
    case 'ClassDeclaration':
    case 'ClassExpression':
      return parent.id === node || (parent.params as unknown[] | undefined)?.includes(node)
        ? 'declaration'
        : null
    case 'CatchClause':
      return parent.param === node ? 'declaration' : null
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return 'name'
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
      return parent.local === node ? 'declaration' : 'name'
    case 'ExportSpecifier':
      return 'name'
    case 'TSPropertySignature':
    case 'TSMethodSignature':
    case 'TSEnumMember':
      return parent.key === node || parent.id === node ? 'name' : null
    case 'TSTypeReference':
    case 'TSQualifiedName':
    case 'TSInterfaceDeclaration':
    case 'TSTypeAliasDeclaration':
      return 'name'
    default:
      return null
  }
}

/** `window.algo` (sem colchetes), o único jeito de ler o objeto global que a prova aceita. */
function isPlainMemberObject(node: Node, parent: Node | null): boolean {
  return (
    !!parent &&
    (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') &&
    parent.object === node &&
    !parent.computed
  )
}

function localPath(src: string): string | null {
  const trimmed = src.trim()
  if (!trimmed || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(trimmed)) return null
  const parts: string[] = []
  for (const part of trimmed.split(/[?#]/, 1)[0]!.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') return null
    parts.push(part)
  }
  return parts.join('/')
}

/** O nó da IR que ainda leva o Multiplayer, e o código cru (`rawJS`/`rawHTML`) para ler. */
function inspectIr(ir: unknown, analysis: Analysis) {
  const pending: unknown[] = [ir]
  let budget = STUDIO_PROJECT_JSON_LIMITS.nodes
  while (pending.length) {
    if (--budget < 0) {
      analysis.add('IR', 'a IR passa do tamanho que a análise lê')
      return
    }
    const value = pending.pop()
    if (!value || typeof value !== 'object') continue
    if ('type' in value && typeof value.type === 'string') {
      if (value.type.startsWith('mp:')) analysis.add('IR', 'os blocos ainda geram o Multiplayer')
      if (value.type === 'rawJS' && 'code' in value && typeof value.code === 'string')
        analysis.source(
          'IR (código avançado)',
          value.code,
          MODULE_SOURCE.test(value.code) ? 'module' : 'script',
        )
      if (value.type === 'rawHTML' && 'html' in value && typeof value.html === 'string')
        analysis.html('IR (HTML avançado)', value.html, () =>
          analysis.add('IR (HTML avançado)', 'carrega um script de arquivo'),
        )
    }
    for (const child of Object.values(value)) pending.push(child)
  }
}

const utf8 = new TextEncoder()

/** As cópias da plataforma conferidas pelos bytes no Pro (motor e Multiplayer): não são do autor. */
function platformCopies(tree: Record<string, unknown>): Set<string> {
  const skipped = new Set<string>()
  const hashes = new Set<string>([
    ...PRO_MULTIPLAYER_COPIES.sdk,
    ...PRO_MULTIPLAYER_ENGINE_IDS.flatMap((id) => [
      ...PRO_MULTIPLAYER_COPIES.engines[id].qualified.map((copy) => copy.sha256),
      ...PRO_MULTIPLAYER_COPIES.engines[id].scene.map((copy) => copy.sha256),
    ]),
  ])
  for (const id of PRO_MULTIPLAYER_ENGINE_IDS) {
    for (const path of Object.values(proMultiplayerCopyPaths(id))) {
      const node = tree[path] as { kind?: string; content?: unknown } | undefined
      if (node?.kind === 'file' && typeof node.content === 'string')
        if (hashes.has(sha256Hex(utf8.encode(node.content)))) skipped.add(path)
    }
  }
  return skipped
}

/**
 * Prova que nada no projeto usa o Multiplayer. Com a prova, a retirada passa (o projeto exato que
 * foi lido fica registrado em `multiplayerReferences.ts`); sem ela, os achados dizem o lugar.
 */
export async function proveMultiplayerAbsence(
  project: Pick<
    Project,
    'ir' | 'blocksState' | 'files' | 'extraFiles' | 'kind' | 'tree' | 'installedExtensions'
  >,
): Promise<MultiplayerAbsenceProof> {
  const analysis = new Analysis()
  if (projectBlockTypes(project.blocksState).some((type) => type.startsWith('multiplayer_')))
    analysis.add('blocos', 'o projeto ainda tem blocos do Multiplayer')
  if (project.ir) inspectIr(project.ir, analysis)
  if (project.kind === 'pro') {
    const tree = (project.tree ?? {}) as Record<string, unknown>
    const skipped = platformCopies(tree)
    // O carregador do cenário do Molda que a conversão escreve, intacto, é da plataforma.
    const scene = tree[PRO_SCENE_LOADER_PATH] as { kind?: string; content?: unknown } | undefined
    if (
      scene?.kind === 'file' &&
      typeof scene.content === 'string' &&
      isIntactProSceneLoader(scene.content)
    )
      skipped.add(PRO_SCENE_LOADER_PATH)
    for (const [path, node] of Object.entries(tree)) {
      const file = node as { kind?: string; content?: unknown }
      if (file.kind !== 'file' || typeof file.content !== 'string' || skipped.has(path)) continue
      if (path.startsWith('node_modules/') || /\.d\.[cm]?ts$/.test(path)) continue
      // Os arquivos de apoio que a conversão escreve, intactos, são da plataforma.
      if (isIntactProSupportScript(path, file.content)) continue
      if (SCRIPT_FILE.test(path))
        analysis.source(
          path,
          file.content,
          // Os scripts clássicos de `public/` rodam como script; o resto do Vite, como módulo.
          path.startsWith('public/') ? 'script' : 'module',
          TYPED.test(path),
        )
      else if (/\.html?$/.test(path)) analysis.html(path, file.content, () => {})
    }
  } else {
    const scriptFiles = new Set<string>()
    analysis.html('index.html', project.files['index.html'] ?? '', (src) => {
      const path = localPath(src)
      if (path === null) analysis.add('index.html', `carrega um script de fora (${src})`)
      else scriptFiles.add(path)
    })
    const script = project.files['script.js'] ?? ''
    analysis.source('script.js', script, MODULE_SOURCE.test(script) ? 'module' : 'script')
    for (const extra of project.extraFiles ?? []) {
      if (extra.language === 'css') continue
      if (extra.language === 'html')
        analysis.html(extra.name, extra.content, (src) => {
          if (localPath(src) === null)
            analysis.add(extra.name, `carrega um script de fora (${src})`)
        })
      else analysis.source(extra.name, extra.content, 'module', extra.language === 'typescript')
    }
  }
  if (analysis.findings.length) return { ok: false, findings: analysis.findings }
  recordMultiplayerAbsence(project)
  return { ok: true }
}

/** A frase da recusa com o primeiro lugar que impediu a prova. */
export function multiplayerAbsenceMessage(proof: MultiplayerAbsenceProof): string | null {
  if (proof.ok) return null
  const first = proof.findings[0]
  if (!first) return null
  const where = first.line === undefined ? first.where : `${first.where}, linha ${first.line}`
  return `O Multiplayer continua no projeto: ${where} ${first.reason}. Tire essa parte e tente de novo. Seu código foi preservado.`
}
