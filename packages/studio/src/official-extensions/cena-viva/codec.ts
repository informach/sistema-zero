import type * as Blockly from 'blockly/core'
import type { SerializedBlocklyBlock } from '../../codecs/types'
import type { JSStatement } from '../../ir/schema'
import {
  CENA_GLOBAL,
  cenaBlockType,
  cenaCommand,
  cenaEntryOfBlock,
  cenaFieldParts,
  cenaHat,
  cenaHatArgParts,
} from './catalog'
import {
  type CenaCommand,
  type CenaScene,
  type CenaScript,
  type CenaStatement,
  isCenaCommand,
  isCenaScene,
  isCenaStatement,
  onlyCenaCommands,
  validCenaCommand,
  validCenaScript,
} from './ir'
import { type CenaCastMember, normalizeCenaStageData, resolveCenaStage } from './stage'

/**
 * O codec da Cena Viva: o bloco vira IR, a IR vira código (`SZCenaViva.cena({…})`), o código volta
 * à IR (a Ponte) e a IR volta aos blocos. As fachadas do Estúdio só chamam estas funções.
 *
 * Código gerado:
 *
 *     SZCenaViva.cena({
 *       palco: "2d",
 *       inicio: "pronta:praia",
 *       elenco: [
 *         { quem: "pronta:gato", coluna: 1, linha: 2 },
 *         { quem: "pronta:estrela", coluna: 4, linha: 1, auto: true },
 *       ],
 *       roteiros: [
 *         {
 *           quando: "comecar",
 *           quem: "pronta:gato",
 *           com: [],
 *           fazer: function (eu) {
 *             eu.irAte("pronta:estrela");
 *           },
 *         },
 *       ],
 *     });
 *
 * `auto: true` marca quem entrou em cena sozinho, porque um bloco o citou (sem a marca, a casa é
 * escolha da criança): a ida e volta pela Ponte preserva quem sai da cena quando sai dos blocos.
 */

/** O parâmetro da função de cada programa: o personagem do chapéu. */
const SELF = 'eu'

// ---------------------------------------------------------------- dentro de um chapéu

/**
 * Um comando só vira bloco (IR → blocos) ou nó da Cena Viva (código → IR) dentro de um chapéu:
 * fora dele, `eu.andar(…)` é um método qualquer de um objeto qualquer, e o comando fica como
 * código avançado em vez de um bloco que não encaixa em lugar nenhum.
 */
let insideScript = 0

export function inCenaScript<T>(run: () => T): T {
  insideScript += 1
  try {
    return run()
  } finally {
    insideScript -= 1
  }
}

// ---------------------------------------------------------------- bloco → IR

export interface CenaBlockTools {
  field(block: Blockly.Block, name: string): string
  statements(block: Blockly.Block, name: string): JSStatement[]
}

/** Um comando da Cena Viva; undefined quando o bloco não é da extensão (ou é um chapéu). */
export function cenaBlockToIR(
  block: Blockly.Block,
  tools: CenaBlockTools,
): CenaCommand | undefined {
  const entry = cenaEntryOfBlock(block.type)
  if (!entry || entry.hat) return undefined
  const node: CenaCommand = {
    type: 'cv:command',
    method: entry.method,
    args: cenaFieldParts(entry).map((part) => tools.field(block, part.name)),
    ...(entry.body ? { body: tools.statements(block, 'FAZER') } : {}),
  }
  return validCenaCommand(node) ? node : undefined
}

/** Os campos de um chapéu viram um programa (`undefined` quando o chapéu não fecha). */
export function cenaScriptFromHat(
  frame: string,
  fields: Readonly<Record<string, string>>,
  body: JSStatement[],
  id?: string,
): CenaScript | undefined {
  const entry = cenaEntryOfBlock(frame)
  if (!entry?.hat) return undefined
  const script: CenaScript = {
    ...(id ? { __id: id } : {}),
    quando: entry.method,
    quem: fields.QUEM ?? '',
    com: cenaHatArgParts(entry).map((part) => fields[part.name] ?? ''),
    body,
  }
  return validCenaScript(script) ? script : undefined
}

/** Quem os programas citam, inclusive dentro de Se e repetições: quem faz, encosta ou é alvo. */
export function cenaActorsInScripts(scripts: readonly CenaScript[]): string[] {
  const out: string[] = []
  const add = (name: string) => {
    if (!out.includes(name)) out.push(name)
  }
  const visit = (statements: readonly JSStatement[]) => {
    for (const statement of statements) {
      if (statement.type !== 'cv:command') continue
      const command = statement as CenaCommand
      const entry = cenaCommand(command.method)
      if (entry)
        cenaFieldParts(entry).forEach((part, index) => {
          const value = command.args[index]
          if (part.kind === 'actor' && value) add(value)
        })
      if (command.body) visit(command.body)
    }
  }
  for (const script of scripts) {
    add(script.quem)
    const hat = cenaHat(script.quando)
    if (hat)
      cenaHatArgParts(hat).forEach((part, index) => {
        const value = script.com[index]
        if (part.kind === 'actor' && value) add(value)
      })
    visit(script.body)
  }
  return out
}

/** A cena inteira: os programas e o palco (o arrumado pela criança mais quem os blocos citam). */
export function buildCenaScene(scripts: CenaScript[], data: unknown): CenaScene {
  return {
    type: 'cv:scene',
    stage: resolveCenaStage(normalizeCenaStageData(data), cenaActorsInScripts(scripts)),
    scripts,
  }
}

// ---------------------------------------------------------------- IR → código

export interface CenaCodeTools {
  pad: string
  /**
   * Os statements compilados, `extra` níveis abaixo do statement atual. `line` é a linha do
   * corpo contada a partir da primeira linha do statement (0 é ela mesma; sem ela, a seguinte): o
   * mapa de origem precisa dela para cada roteiro da cena, que começa bem abaixo do `cena({`.
   */
  body(statements: JSStatement[], extra: number, line?: number): string
}

const quote = (value: string) => JSON.stringify(value)

function commandArgs(node: CenaCommand): string[] {
  const entry = cenaCommand(node.method)
  return node.args.map((value, index) => {
    const part = entry ? cenaFieldParts(entry)[index] : undefined
    return part?.numeric && /^\d+$/.test(value) ? value : quote(value)
  })
}

export function cenaStatementToCode(node: CenaStatement, tools: CenaCodeTools): string {
  const { pad } = tools
  if (isCenaCommand(node)) {
    const args = commandArgs(node)
    if (node.body) {
      const inner = tools.body(node.body, 1)
      args.push(`function () {\n${inner}${inner ? '\n' : ''}${pad}}`)
    }
    return `${pad}${SELF}.${node.method}(${args.join(', ')});`
  }
  // A IR passou pelo esquema: o que não é comando é a cena. Um nó fora do formato é erro tipado.
  if (!isCenaScene(node)) throw new Error('Nó da Cena Viva fora do formato')
  const cast = node.stage.elenco
    .map(
      (m) =>
        `${pad}    { quem: ${quote(m.quem)}, coluna: ${m.coluna}, linha: ${m.linha}${m.auto ? ', auto: true' : ''} },`,
    )
    .join('\n')
  const head = [
    `${pad}${CENA_GLOBAL}.cena({`,
    `${pad}  palco: ${quote(node.stage.palco)},`,
    `${pad}  inicio: ${quote(node.stage.inicio)},`,
    ...(node.stage.escolhido ? [`${pad}  escolhido: ${quote(node.stage.escolhido)},`] : []),
    ...(node.stage.fora?.length
      ? [`${pad}  fora: [${node.stage.fora.map(quote).join(', ')}],`]
      : []),
    cast ? `${pad}  elenco: [\n${cast}\n${pad}  ],` : `${pad}  elenco: [],`,
  ].join('\n')
  // A linha de cada roteiro conta as anteriores (o corpo de cada "fazer" é compilado na linha em
  // que fica, para o mapa de origem apontar o bloco certo: é o que acende o bloco que roda).
  let line = head.split('\n').length + 1
  const scripts = node.scripts
    .map((script) => {
      const inner = tools.body(script.body, 4, line + 5)
      const lines = [
        `${pad}    {`,
        `${pad}      quando: ${quote(script.quando)},`,
        `${pad}      quem: ${quote(script.quem)},`,
        `${pad}      com: [${script.com.map(quote).join(', ')}],`,
        `${pad}      fazer: function (${SELF}) {`,
        ...(inner ? [inner] : []),
        `${pad}      },`,
        `${pad}    },`,
      ].join('\n')
      line += lines.split('\n').length
      return lines
    })
    .join('\n')
  return [
    head,
    scripts ? `${pad}  roteiros: [\n${scripts}\n${pad}  ],` : `${pad}  roteiros: [],`,
    `${pad}});`,
  ].join('\n')
}

/** Os statements de dentro de um nó da Cena Viva (para quem percorre a IR). */
export function cenaChildStatements(node: JSStatement): JSStatement[] | undefined {
  if (!isCenaStatement(node)) return undefined
  if (isCenaScene(node)) return node.scripts.flatMap((script) => script.body)
  return node.body ?? []
}

// ---------------------------------------------------------------- IR → bloco

export interface CenaWorkspaceTools {
  statements(values: JSStatement[]): SerializedBlocklyBlock[]
  /** O bloco de código avançado com o código do statement (nada se perde). */
  raw(statement: JSStatement): SerializedBlocklyBlock
}

function chain(children: SerializedBlocklyBlock[]): SerializedBlocklyBlock | undefined {
  for (let i = 0; i < children.length - 1; i++) {
    const current = children[i]
    const following = children[i + 1]
    if (current && following) current.next = { block: following }
  }
  return children[0]
}

export function cenaStatementToBlock(
  node: JSStatement,
  tools: CenaWorkspaceTools,
): SerializedBlocklyBlock | undefined {
  if (!isCenaStatement(node)) return undefined
  // Uma cena fora do fim do Ao iniciar (dentro de outro código, ou uma segunda cena): os chapéus
  // só existem no topo do canvas, então ela fica como código avançado.
  if (!isCenaCommand(node) || insideScript === 0 || !validCenaCommand(node)) return tools.raw(node)
  const entry = cenaCommand(node.method)
  if (!entry) return tools.raw(node)
  const fields = Object.fromEntries(
    cenaFieldParts(entry).map((part, index) => [part.name, node.args[index] ?? '']),
  )
  const block: SerializedBlocklyBlock = {
    type: cenaBlockType(entry),
    ...(node.__id ? { id: node.__id } : {}),
    fields,
  }
  if (node.body) {
    const first = chain(tools.statements(node.body))
    if (first) block.inputs = { FAZER: { block: first } }
  }
  return block
}

// ---------------------------------------------------------------- código → IR (Ponte)

export interface CenaParserTools {
  isInlineFunction: (node: unknown) => boolean
  bodyOfFn: (node: unknown) => JSStatement[]
}

interface Node {
  type?: string
  name?: string
  value?: unknown
  computed?: boolean
  callee?: Node
  object?: Node
  property?: Node
  arguments?: unknown[]
  elements?: unknown[]
  properties?: unknown[]
  key?: Node
  params?: Node[]
}

function asMemberCall(node: unknown): { object: string; method: string; args: unknown[] } | null {
  const call = node as Node | null
  if (call?.type !== 'CallExpression') return null
  const callee = call.callee
  if (callee?.type !== 'MemberExpression' || callee.computed) return null
  if (callee.object?.type !== 'Identifier' || callee.property?.type !== 'Identifier') return null
  const object = callee.object.name
  const method = callee.property.name
  if (!object || !method) return null
  return { object, method, args: call.arguments ?? [] }
}

/** `true` escrito como literal (a marca `auto` de um membro do elenco). */
function isTrueLiteral(node: unknown): boolean {
  const value = node as Node | null
  return value?.type === 'BooleanLiteral' && value.value === true
}

/** Um literal simples (texto ou número inteiro) como texto; null para qualquer outra coisa. */
function literalText(node: unknown): string | null {
  const value = node as Node | null
  if (value?.type === 'StringLiteral' && typeof value.value === 'string') return value.value
  if (value?.type === 'NumericLiteral' && Number.isInteger(value.value)) return String(value.value)
  return null
}

/** As propriedades de um objeto literal, sem chaves computadas nem repetidas. */
function objectProperties(node: unknown): Map<string, unknown> | null {
  const object = node as Node | null
  if (object?.type !== 'ObjectExpression') return null
  const out = new Map<string, unknown>()
  for (const property of object.properties ?? []) {
    const prop = property as Node & { value?: unknown }
    if (prop.type !== 'ObjectProperty' || prop.computed || prop.key?.type !== 'Identifier')
      return null
    const key = prop.key.name ?? ''
    if (out.has(key)) return null
    out.set(key, prop.value)
  }
  return out
}

function arrayElements(node: unknown): unknown[] | null {
  const array = node as Node | null
  return array?.type === 'ArrayExpression' ? (array.elements ?? []) : null
}

function readScript(node: unknown, tools: CenaParserTools): CenaScript | null {
  const props = objectProperties(node)
  if (props?.size !== 4) return null
  const quando = literalText(props.get('quando'))
  const quem = literalText(props.get('quem'))
  const com = arrayElements(props.get('com'))?.map(literalText)
  const fazer = props.get('fazer') as Node | undefined
  if (quando === null || quem === null || !com || com.some((v) => v === null)) return null
  if (!tools.isInlineFunction(fazer)) return null
  const params = fazer?.params ?? []
  if (params.length !== 1 || params[0]?.type !== 'Identifier' || params[0].name !== SELF)
    return null
  const script: CenaScript = {
    quando,
    quem,
    com: com as string[],
    body: inCenaScript(() => tools.bodyOfFn(fazer)),
  }
  return validCenaScript(script) ? script : null
}

function readScene(args: unknown[], tools: CenaParserTools): CenaScene | null {
  const props = args.length === 1 ? objectProperties(args[0]) : null
  // As chaves opcionais: `escolhido` (o personagem escolhido na fileira do palco) e `fora` (os
  // cenários tirados da fileira, uma lista de nomes literais).
  const chosenNode = props?.get('escolhido')
  const hiddenNode = props?.get('fora')
  const optional = (chosenNode === undefined ? 0 : 1) + (hiddenNode === undefined ? 0 : 1)
  if (!props || props.size !== 4 + optional) return null
  const escolhido = chosenNode === undefined ? undefined : literalText(chosenNode)
  if (escolhido === null) return null
  let fora: string[] | undefined
  if (hiddenNode !== undefined) {
    const items = arrayElements(hiddenNode)
    if (!items) return null
    fora = []
    for (const item of items) {
      const text = literalText(item)
      if (text === null) return null
      fora.push(text)
    }
  }
  const palco = literalText(props.get('palco'))
  const inicio = literalText(props.get('inicio'))
  const cast = arrayElements(props.get('elenco'))
  const scriptNodes = arrayElements(props.get('roteiros'))
  if (palco === null || inicio === null || !cast || !scriptNodes) return null
  // Cada membro do elenco é exatamente { quem, coluna, linha } com literais, mais `auto: true` em
  // quem entrou sozinho: qualquer outra coisa (uma chave a mais, `coluna: x`, `1.5`,
  // `auto: false`) deixa a cena inteira como código avançado.
  const casas: CenaCastMember[] = []
  for (const member of cast) {
    const fields = objectProperties(member)
    const quem = literalText(fields?.get('quem'))
    const coluna = literalText(fields?.get('coluna'))
    const linha = literalText(fields?.get('linha'))
    const autoNode = fields?.get('auto')
    const auto = autoNode !== undefined
    if (
      fields?.size !== (auto ? 4 : 3) ||
      quem === null ||
      coluna === null ||
      linha === null ||
      (auto && !isTrueLiteral(autoNode))
    )
      return null
    casas.push({
      quem,
      coluna: Number(coluna),
      linha: Number(linha),
      ...(auto ? { auto: true as const } : {}),
    })
  }
  const scripts: CenaScript[] = []
  for (const scriptNode of scriptNodes) {
    const script = readScript(scriptNode, tools)
    if (!script) return null
    scripts.push(script)
  }
  const data = normalizeCenaStageData({ palco, inicio, casas, escolhido, fora })
  // O que a Ponte não reconhece inteiro fica como código avançado (nada se perde). Uma lista
  // `fora` vazia, repetida ou com o cenário do começo também.
  if (
    data.palco !== palco ||
    data.inicio !== inicio ||
    data.casas.length !== casas.length ||
    data.escolhido !== escolhido ||
    JSON.stringify(data.fora) !== JSON.stringify(fora)
  )
    return null
  return buildCenaScene(scripts, data)
}

/**
 * `SZCenaViva.cena({…})`, ou `eu.<comando>(…)` dentro de um programa; undefined quando não é.
 * O catálogo também rege Se/Repetir até: condição literal fechada e exatamente um callback,
 * sem aceitar uma expressão JavaScript no lugar da escolha pictórica.
 */
export function cenaCallToIR(
  node: unknown,
  tools: CenaParserTools,
): JSStatement | null | undefined {
  const call = asMemberCall(node)
  if (!call) return undefined
  if (call.object === CENA_GLOBAL)
    return call.method === 'cena' ? readScene(call.args, tools) : null
  if (call.object !== SELF || insideScript === 0) return undefined
  const entry = cenaCommand(call.method)
  if (!entry) return undefined
  const argNodes = entry.body ? call.args.slice(0, -1) : call.args
  const args = argNodes.map(literalText)
  if (args.some((value) => value === null)) return null
  let body: JSStatement[] | undefined
  if (entry.body) {
    const fn = call.args[call.args.length - 1] as Node | undefined
    if (!tools.isInlineFunction(fn) || (fn?.params?.length ?? 0) !== 0) return null
    body = tools.bodyOfFn(fn)
    if (!onlyCenaCommands(body)) return null
  }
  const command: CenaCommand = {
    type: 'cv:command',
    method: entry.method,
    args: args as string[],
    ...(body ? { body } : {}),
  }
  return validCenaCommand(command) ? command : null
}
