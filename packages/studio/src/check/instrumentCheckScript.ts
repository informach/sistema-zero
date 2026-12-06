import { parse } from '@babel/parser'
import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { CODE_IDEAS_MAX_CHARS } from '../blockly/codeIdeas'
import { type JavaScriptSyntaxNode, javaScriptNode } from './checkScriptScopes'
import { collectJavaScriptProgramBindings } from './javaScriptBindingConcepts'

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

type Node = JavaScriptSyntaxNode
const isNode = javaScriptNode

function reader(scope: string, names: string[]): string {
  const cases = names
    .map((name) => `case ${JSON.stringify(name)}:try{return{v:${name}}}catch(__szE){return null}`)
    .join(';')
  // Uma linha só, sem quebras: as linhas do código da criança continuam nos mesmos números para as
  // mensagens de erro do console. ⚠️ Todo nome interno começa com `__sz`: um `var g` aqui
  // esconderia a variável `g` (gravidade) da criança dentro do `switch`, e o teste leria o
  // `globalThis` no lugar dela (achado do review da etapa 3). o índice léxico já descarta `__sz*`.
  // O leitor é congelado e a propriedade não é gravável: o jogo não troca o `get` por um que
  // aprove tudo. Não é cofre (a página é da criança), é para o atalho não existir.
  return `;(function(){var __szG=globalThis,__szK=${JSON.stringify(scope)},__szR=__szG[__szK];if(!__szR){var __szS=[],__szL=[];__szR=Object.freeze({get:function(__szN){for(var __szI=__szS.length-1;__szI>=0;__szI--){var __szF=__szS[__szI](__szN);if(__szF)return __szF}return null},names:function(){var __szO=[];for(var __szI=0;__szI<__szL.length;__szI++)for(var __szJ=0;__szJ<__szL[__szI].length;__szJ++)if(__szO.indexOf(__szL[__szI][__szJ])<0)__szO.push(__szL[__szI][__szJ]);return __szO},add:function(__szF,__szN){if(typeof __szF==='function'){__szS.push(__szF);__szL.push(Array.isArray(__szN)?__szN.slice():[])}}});try{Object.defineProperty(__szG,__szK,{value:__szR})}catch(__szE){return}}__szR.add(function(__szN){switch(__szN){${cases}}return null},${JSON.stringify(names)})})();`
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
