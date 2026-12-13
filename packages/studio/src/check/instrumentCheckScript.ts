import { parse } from '@babel/parser'
import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { CODE_IDEAS_MAX_CHARS } from '../blockly/codeIdeas'
import { CHECK_SCOPE_PATTERN } from './checkScope'
import { type JavaScriptSyntaxNode, javaScriptNode } from './checkScriptScopes'
import { collectJavaScriptProgramBindings } from './javaScriptBindingConcepts'

/**
 * Objetivos que RODAM o jogo (etapa 3, 18/10/2026): o teste precisa LER as variáveis e chamar as
 * funções da criança, e no jogo clássico elas moram dentro da função da partida
 * (`function __szProjectRun() { … }`, ver `generators/js.ts`), fora do alcance da página.
 *
 * Esta função registra closures no começo de cada escopo que importa (o
 * topo do arquivo e o corpo de cada `__szProjectRun`). O bootstrap confiável cria previamente o leitor numa propriedade não
 * enumerável de `globalThis` com um nome sorteado por teste (`scope`), então o jogo não o
 * encontra por acaso. Ele lê pela CLOSURE, depois de o código rodar: variáveis declaradas mais
 * abaixo já existem quando o teste pergunta. Variável ainda não criada (`let` antes da linha) volta
 * como "não existe", nunca derruba o jogo.
 *
 * Código que não analisa (a criança digitou algo quebrado na Ponte) volta como veio: o jogo roda
 * do mesmo jeito e o objetivo que lê variável não encontra o que procura.
 */
export { CHECK_SCOPE_PATTERN, createCheckScope } from './checkScope'

type Node = JavaScriptSyntaxNode
const isNode = javaScriptNode

function reader(scope: string, names: string[]): string {
  const cases = names
    .map((name) => `case ${JSON.stringify(name)}:try{return{v:${name}}}catch(__szE){return null}`)
    .join(';')
  // Only the reserved, random observer binding is read in learner scope. Builtins
  // belong to the trusted bootstrap, initialized before any learner script. No
  // wrapper, eval, import, or new lexical bindings alter classic/module semantics.
  return `;${scope}.add(function(__szN){switch(__szN){${cases}}return null},${JSON.stringify(names)});`
}

function parseProgram(source: string): Node | null {
  if (source.length > CODE_IDEAS_MAX_CHARS) throw new ProjectStructureAnalysisLimitError()
  try {
    const program = parse(source, {
      sourceType: 'unambiguous',
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
      errorRecovery: false,
    }).program
    if (!isNode(program)) throw new ProjectStructureAnalysisLimitError()
    return program
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw new ProjectStructureAnalysisLimitError()
    return null
  }
}

/** The exact lexical scopes shared by static analysis and the injected reader. */
export function checkScriptObservedScopes(program: unknown): readonly {
  node: Node
  names: readonly string[]
}[] {
  return collectJavaScriptProgramBindings(program).scopes
}

export function checkScriptNames(source: string): string[] {
  const program = parseProgram(source)
  if (!program) return []
  return [...new Set(checkScriptObservedScopes(program).flatMap(({ names }) => names))]
}

export function instrumentCheckScript(source: string, scope: string): string {
  if (!CHECK_SCOPE_PATTERN.test(scope)) throw new Error('Nome de escopo de teste inválido.')
  const program = parseProgram(source)
  if (!program) return source
  const insertions: { at: number; text: string }[] = []
  const directiveEnd = (node: Node, fallback: number) => {
    const directives = Array.isArray(node.directives) ? node.directives.filter(isNode) : []
    const last = directives.at(-1)
    return typeof last?.end === 'number' ? last.end : fallback
  }
  for (const entry of checkScriptObservedScopes(program)) {
    if (!entry.names.length) continue
    const node = entry.node
    const at =
      node.type === 'Program' ? 0 : typeof node.start === 'number' ? node.start + 1 : undefined
    if (at === undefined) throw new ProjectStructureAnalysisLimitError()
    insertions.push({ at: directiveEnd(node, at), text: reader(scope, [...entry.names]) })
  }
  let out = source
  for (const insertion of insertions.sort((a, b) => b.at - a.at))
    out = out.slice(0, insertion.at) + insertion.text + out.slice(insertion.at)
  return out
}
