import { parse } from '@babel/parser'
import { normalizeIdentifier } from '../generators/identifier'

/**
 * Objetivos que RODAM o jogo (etapa 3, 18/10/2026): o teste precisa LER as variáveis e chamar as
 * funções da criança, e no jogo clássico elas moram dentro da função da partida
 * (`function __szProjectRun() { … }`, ver `generators/js.ts`), fora do alcance da página.
 *
 * Esta função devolve o `script.js` com um leitor injetado no começo de cada escopo que importa (o
 * topo do arquivo e o corpo de cada `__szProjectRun`). O leitor fica numa propriedade não
 * enumerável de `globalThis` com um nome sorteado por teste (`scope`), então o jogo não o
 * encontra por acaso. Ele lê pela CLOSURE, depois de o código rodar: variáveis declaradas mais
 * abaixo já existem quando o teste pergunta. Variável ainda não criada (`let` antes da linha) volta
 * como "não existe", nunca derruba o jogo.
 *
 * Código que não analisa (a criança digitou algo quebrado na Ponte) volta como veio: o jogo roda
 * do mesmo jeito e o objetivo que lê variável não encontra o que procura.
 */
export const CHECK_SCOPE_PATTERN = /^__sz[a-f0-9]{24}$/

/** Um nome de leitor novo (`__sz` + 24 hex), no formato de `CHECK_SCOPE_PATTERN`. */
export function createCheckScope(): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return `__sz${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

const RUN_FUNCTION = '__szProjectRun'

type Node = { type: string; start?: number | null; end?: number | null; [key: string]: unknown }

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as Node).type === 'string'

function patternNames(pattern: unknown, into: string[]) {
  if (!isNode(pattern)) return
  switch (pattern.type) {
    case 'Identifier':
      into.push(String(pattern.name))
      return
    case 'ObjectPattern':
      for (const property of (pattern.properties as unknown[]) ?? [])
        if (isNode(property))
          patternNames(property.type === 'RestElement' ? property.argument : property.value, into)
      return
    case 'ArrayPattern':
      for (const element of (pattern.elements as unknown[]) ?? []) patternNames(element, into)
      return
    case 'RestElement':
      patternNames(pattern.argument, into)
      return
    case 'AssignmentPattern':
      patternNames(pattern.left, into)
  }
}

/** Os nomes que um bloco de comandos declara DIRETAMENTE (não os de dentro de outras funções). */
function declaredNames(statements: unknown[]): string[] {
  const names: string[] = []
  for (const statement of statements) {
    if (!isNode(statement)) continue
    const declaration =
      (statement.type === 'ExportNamedDeclaration' ||
        statement.type === 'ExportDefaultDeclaration') &&
      isNode(statement.declaration)
        ? statement.declaration
        : statement
    if (declaration.type === 'VariableDeclaration')
      for (const item of (declaration.declarations as unknown[]) ?? [])
        if (isNode(item)) patternNames(item.id, names)
    if (
      (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') &&
      isNode(declaration.id)
    )
      names.push(String(declaration.id.name))
  }
  // Os nomes internos do motor (`__szProjectRunContext`…) não são da criança.
  return [...new Set(names)].filter(
    (name) => normalizeIdentifier(name) === name && !name.startsWith('__sz'),
  )
}

function reader(scope: string, names: string[]): string {
  const cases = names
    .map((name) => `case ${JSON.stringify(name)}:try{return{v:${name}}}catch(__szE){return null}`)
    .join(';')
  // Uma linha só, sem quebras: as linhas do código da criança continuam nos mesmos números para as
  // mensagens de erro do console. ⚠️ Todo nome interno começa com `__sz`: um `var g` aqui
  // esconderia a variável `g` (gravidade) da criança dentro do `switch`, e o teste leria o
  // `globalThis` no lugar dela (achado do review da etapa 3). `declaredNames` já descarta `__sz*`.
  // O leitor é congelado e a propriedade não é gravável: o jogo não troca o `get` por um que
  // aprove tudo. Não é cofre (a página é da criança), é para o atalho não existir.
  return `;(function(){var __szG=globalThis,__szK=${JSON.stringify(scope)},__szR=__szG[__szK];if(!__szR){var __szS=[],__szL=[];__szR=Object.freeze({get:function(__szN){for(var __szI=__szS.length-1;__szI>=0;__szI--){var __szF=__szS[__szI](__szN);if(__szF)return __szF}return null},names:function(){var __szO=[];for(var __szI=0;__szI<__szL.length;__szI++)for(var __szJ=0;__szJ<__szL[__szI].length;__szJ++)if(__szO.indexOf(__szL[__szI][__szJ])<0)__szO.push(__szL[__szI][__szJ]);return __szO},add:function(__szF,__szN){if(typeof __szF==='function'){__szS.push(__szF);__szL.push(Array.isArray(__szN)?__szN.slice():[])}}});try{Object.defineProperty(__szG,__szK,{value:__szR})}catch(__szE){return}}__szR.add(function(__szN){switch(__szN){${cases}}return null},${JSON.stringify(names)})})();`
}

function parseProgram(source: string): Node | null {
  try {
    return parse(source, {
      sourceType: 'unambiguous',
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
      errorRecovery: false,
    }).program as unknown as Node
  } catch {
    return null
  }
}

/** As funções da partida (`__szProjectRun`), em qualquer lugar do programa. */
function runFunctions(program: Node): Node[] {
  const found: Node[] = []
  const stack: unknown[] = [program]
  while (stack.length) {
    const node = stack.pop()
    if (Array.isArray(node)) {
      stack.push(...node)
      continue
    }
    if (!isNode(node)) continue
    if (
      (node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration') &&
      isNode(node.id) &&
      node.id.name === RUN_FUNCTION &&
      isNode(node.body) &&
      typeof node.body.start === 'number'
    )
      found.push(node)
    for (const [key, value] of Object.entries(node))
      if (key !== 'loc' && key !== 'start' && key !== 'end' && typeof value === 'object')
        stack.push(value)
  }
  return found
}

/**
 * Os nomes que o leitor das variáveis consegue ler neste script (os do topo e os da função da
 * partida), na ordem em que aparecem: é a lista que a aba "Meus testes" oferece. Script que não
 * analisa não tem nome nenhum.
 */
/** The exact lexical bodies observed by the runtime reader. Consumers supply
 * the already parsed program so scope-aware analysis does not parse it again. */
export function checkScriptObservedScopes(program: unknown): readonly {
  node: object
  names: readonly string[]
}[] {
  if (!isNode(program) || program.type !== 'Program') return []
  const bodies = [
    program,
    ...runFunctions(program)
      .reverse()
      .map((run) => run.body),
  ]
  return bodies.filter(isNode).map((node) => ({
    node,
    names: declaredNames(Array.isArray(node.body) ? node.body : []),
  }))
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
    const directives = (node.directives as Node[] | undefined) ?? []
    const last = directives.at(-1)
    return typeof last?.end === 'number' ? last.end : fallback
  }
  const topNames = declaredNames((program.body as unknown[]) ?? [])
  if (topNames.length)
    insertions.push({ at: directiveEnd(program, 0), text: reader(scope, topNames) })
  // A função da partida pode estar em qualquer lugar (embrulhada pelo motor da extensão).
  for (const run of runFunctions(program)) {
    const body = run.body as Node
    const names = declaredNames((body.body as unknown[]) ?? [])
    if (names.length)
      insertions.push({
        at: directiveEnd(body, (body.start as number) + 1),
        text: reader(scope, names),
      })
  }
  let out = source
  for (const insertion of insertions.sort((a, b) => b.at - a.at))
    out = out.slice(0, insertion.at) + insertion.text + out.slice(insertion.at)
  return out
}
