import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'
import { canonicalJson } from '../../core/src/creations/content-fingerprint'
import { MULTIPLAYER_LIMITS_V1 as limits } from '../../core/src/multiplayer/limits'
import type { RuleWireSchema } from '../../core/src/multiplayer/rule-wire'

const root = resolve(import.meta.dir, '..')
const scalar = z.union([z.string(), z.number().finite(), z.boolean(), z.null()])
const node: z.ZodType<RuleWireSchema> = z.lazy(() =>
  z.strictObject({
    $ref: z.string().optional(),
    type: z.enum(['object', 'array', 'number', 'integer', 'string', 'boolean', 'null']).optional(),
    const: scalar.optional(),
    enum: z.array(scalar).min(1).optional(),
    anyOf: z.array(node).min(2).optional(),
    properties: z.record(z.string(), node).optional(),
    required: z.array(z.string()).optional(),
    additionalProperties: z.literal(false).optional(),
    items: node.optional(),
    minItems: z.number().int().nonnegative().optional(),
    maxItems: z.number().int().positive().optional(),
    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().positive().optional(),
    minimum: z.number().finite().optional(),
    maximum: z.number().finite().optional(),
    pattern: z.string().optional(),
  }),
)
const abiSchema = z.strictObject({
  version: z.literal(1),
  endianness: z.literal('little'),
  memoryBytes: z.literal(limits.kernelMemoryBytes),
  bufferBytes: z.literal(limits.maxCheckpointBytes),
  exports: z.array(
    z.tuple([
      z.string().regex(/^sz_[a-z_]+$/),
      z.array(z.enum(['u32', 'i32'])),
      z.enum(['u32', 'i32']),
    ]),
  ),
})
const documentSchema = z.strictObject({
  $schema: z.literal('https://json-schema.org/draft/2020-12/schema'),
  $id: z.string().url(),
  $ref: z.string(),
  $defs: z.record(z.string().regex(/^[A-Z][A-Za-z0-9]*$/), node),
  'x-kernel-abi': abiSchema.optional(),
})
const patterns = new Set(['^[a-z][a-z0-9_-]*$', '^[0-9][A-Za-z0-9.!+_-]*$'])
const definitions: Record<string, RuleWireSchema> = {}
const parseRoots = {
  RulesArtifact: limits.maxRulesBytes,
  PublicState: limits.maxCheckpointBytes,
  PrivateState: limits.maxCheckpointBytes,
  SharedValue: limits.maxControlEnvelopeBytes,
  KernelInit: limits.maxCheckpointBytes,
  KernelFrame: limits.maxKernelStepBytes,
  KernelStepResult: limits.maxCheckpointBytes,
  PredictionInit: limits.maxCheckpointBytes,
  PredictionFrame: limits.maxKernelStepBytes,
  PredictionRender: limits.maxCheckpointBytes,
  ConfirmedSnapshot: limits.maxCheckpointBytes,
}
function normalize(schema: RuleWireSchema): RuleWireSchema {
  const forms = [
    schema.$ref !== undefined,
    Object.hasOwn(schema, 'const'),
    !!schema.enum,
    !!schema.anyOf,
    !!schema.type,
  ].filter(Boolean).length
  if (forms !== 1) throw new Error('Forma de schema ambígua ou vazia.')
  const keywords = schema.$ref
    ? ['$ref']
    : Object.hasOwn(schema, 'const')
      ? ['const']
      : schema.enum
        ? ['enum']
        : schema.anyOf
          ? ['anyOf']
          : schema.type === 'object'
            ? ['type', 'properties', 'required', 'additionalProperties']
            : schema.type === 'array'
              ? ['type', 'items', 'minItems', 'maxItems']
              : schema.type === 'string'
                ? ['type', 'minLength', 'maxLength', 'pattern']
                : schema.type === 'number' || schema.type === 'integer'
                  ? ['type', 'minimum', 'maximum']
                  : ['type']
  if (Object.keys(schema).some((key) => !keywords.includes(key)))
    throw new Error('Keyword sem implementação qualificada para esta forma.')
  if (schema.$ref) {
    const match = /^(?:rules\.json)?#\/\$defs\/([A-Z][A-Za-z0-9]*)$/.exec(schema.$ref)
    if (!match?.[1]) throw new Error('Referência externa não permitida.')
    return { $ref: `#/$defs/${match[1]}` }
  }
  if (schema.pattern && !patterns.has(schema.pattern))
    throw new Error('Pattern não qualificado para os três hosts.')
  if (
    schema.type === 'object' &&
    (!schema.properties ||
      !schema.required ||
      schema.additionalProperties !== false ||
      Object.keys(schema.properties).length !== schema.required.length ||
      new Set(schema.required).size !== schema.required.length ||
      !schema.required.every((key) => Object.hasOwn(schema.properties ?? {}, key)))
  )
    throw new Error('Objeto de contrato precisa de campos explícitos e obrigatórios.')
  if (
    schema.type === 'array' &&
    (!schema.items ||
      schema.maxItems === undefined ||
      schema.minItems === undefined ||
      schema.minItems > schema.maxItems)
  )
    throw new Error('Coleção sem teto.')
  return {
    ...schema,
    ...(schema.anyOf ? { anyOf: schema.anyOf.map(normalize) } : {}),
    ...(schema.properties
      ? {
          properties: Object.fromEntries(
            Object.entries(schema.properties).map(([key, value]) => [key, normalize(value)]),
          ),
        }
      : {}),
    ...(schema.items ? { items: normalize(schema.items) } : {}),
  }
}
const documents = []
for (const name of ['rules', 'abi']) {
  const document = documentSchema.parse(
    JSON.parse(await readFile(resolve(root, `schema/${name}.json`), 'utf8')),
  )
  if (document.$ref !== `#/$defs/${name === 'rules' ? 'RulesArtifact' : 'PublicState'}`)
    throw new Error('Raiz do documento divergente.')
  documents.push(document)
  for (const [name, schema] of Object.entries(document.$defs)) {
    if (Object.hasOwn(definitions, name)) throw new Error('Definição duplicada.')
    definitions[name] = normalize(schema)
  }
}
function verifyRefs(schema: RuleWireSchema, visiting: Set<string>) {
  if (schema.$ref) {
    const name = schema.$ref.slice(8),
      target = definitions[name]
    if (!target || visiting.has(name))
      throw new Error('Referência ausente ou ciclo de aliases sem consumir um nó JSON.')
    verifyRefs(target, new Set([...visiting, name]))
  } else if (schema.anyOf) for (const branch of schema.anyOf) verifyRefs(branch, visiting)
  // Objetos e listas consomem profundidade JSON; o preflight limita a recursão de dados.
}
for (const schema of Object.values(definitions)) {
  verifyRefs(schema, new Set())
  const pending = [schema]
  while (pending.length) {
    const current = pending.pop()
    if (!current) continue
    if (current.$ref && !definitions[current.$ref.slice(8)])
      throw new Error('Referência de campo ausente.')
    pending.push(
      ...Object.values(current.properties ?? {}),
      ...(current.anyOf ?? []),
      ...(current.items ? [current.items] : []),
    )
  }
}
const abi = documents.find((document) => document['x-kernel-abi'])?.['x-kernel-abi']
if (!abi) throw new Error('ABI ausente.')
// Estes tetos são cópias geradas para wire; a origem operacional continua em Core/limits.
const artifact = definitions.RulesArtifact?.properties
for (const [field, cap] of Object.entries({
  phases: limits.maxRulePhases,
  entities: limits.maxEntities,
  globals: limits.maxGlobalSharedFields,
  teams: limits.maxRuleTeams,
  objectives: limits.maxRuleObjectives,
  actions: limits.maxRuleActions,
  assets: limits.maxColliders,
}))
  if (artifact?.[field]?.maxItems !== cap) throw new Error(`Limite de schema divergente: ${field}`)
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const schemaHash = hash(canonicalJson(documents)),
  generatorHash = hash((await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'))
const names = Object.keys(definitions).sort()
const snake = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replaceAll('-', '_')
    .toLowerCase()
const pascal = (name: string) => {
  const value = name
    .split(/[^A-Za-z0-9]+/)
    .map((part) => (/^[A-Z0-9]+$/.test(part) ? part.toLowerCase() : part))
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join('')
  return /^[0-9]/.test(value) ? `V${value}` : value
}
function tsType(s: RuleWireSchema): string {
  if (s.$ref) return s.$ref.slice(8)
  if (Object.hasOwn(s, 'const') && s.const !== undefined) return JSON.stringify(s.const)
  if (s.enum) return s.enum.map((value) => JSON.stringify(value)).join(' | ')
  if (s.anyOf) return s.anyOf.map(tsType).join(' | ')
  if (s.type === 'array' && s.items)
    return s.minItems === s.maxItems
      ? `readonly [${Array(s.maxItems).fill(tsType(s.items)).join(', ')}]`
      : `ReadonlyArray<${tsType(s.items)}>`
  if (s.type === 'number' || s.type === 'integer') return 'number'
  if (s.type === 'boolean' || s.type === 'string' || s.type === 'null') return s.type
  if (s.type === 'object' && s.properties)
    return `{ ${Object.entries(s.properties)
      .map(([key, value]) => `readonly ${key}: ${tsType(value)}`)
      .join('; ')} }`
  throw new Error('Tipo TS não suportado.')
}
const banner = `Gerado por gen-bindings.ts. Schema ${schemaHash}; gerador ${generatorHash}. Não editar.`
let ts = `// ${banner}\nimport { copyRuleWireJson, inspectRuleWireShape, type RuleShapeContext, type RuleShapeResult, type RuleWireSchema } from './rule-wire'\nexport const RULES_SCHEMA_HASH = ${JSON.stringify(schemaHash)}\nexport const RULES_GENERATOR_HASH = ${JSON.stringify(generatorHash)}\nexport const KERNEL_ABI = ${JSON.stringify(abi)} as const\n`
const status = {
  OK: 0,
  ...Object.fromEntries(
    (definitions.KernelErrorCode?.enum ?? []).map((code, i) => [String(code), i + 1]),
  ),
}
ts += `export const KERNEL_STATUS = ${JSON.stringify(status)} as const\n`
for (const name of names) {
  const s = definitions[name]
  if (!s) throw new Error('Definição perdida.')
  ts += `export type ${name} = ${tsType(s)}\n`
  if (s.enum)
    ts += `export const ${snake(name).toUpperCase()}_VALUES = ${JSON.stringify(s.enum)} as const\n`
}
ts += `const definitions: Readonly<Record<string,RuleWireSchema>> = ${JSON.stringify(definitions)}\n`
for (const [name, bytes] of Object.entries(parseRoots)) {
  ts += `function is${name}(value:unknown, context:RuleShapeContext): value is ${name} { context.issue=inspectRuleWireShape(definitions,${JSON.stringify(name)},value); return context.issue===null }\nexport function parse${name}Shape(input:unknown):RuleShapeResult<${name}> { const copied=copyRuleWireJson(input,${bytes}); if(!copied.ok)return copied; const context:RuleShapeContext={issue:null}; if(is${name}(copied.value,context))return {ok:true,value:copied.value}; if(context.issue)return {ok:false,issue:context.issue}; throw new Error('Validador gerado sem diagnóstico.'); }\n`
}
// Rust recebe structs/enums reais. Toda entrada passa pelo validador do schema antes do serde.
const extraEnums = new Map<string, readonly (string | number | boolean | null)[]>()
function rsType(s: RuleWireSchema, hint: string): string {
  if (s.$ref) return `Box<${s.$ref.slice(8)}>`
  if (Object.hasOwn(s, 'const')) {
    if (typeof s.const === 'number') return `super::wire::ConstU32<${s.const}>`
    extraEnums.set(hint, [s.const ?? null])
    return hint
  }
  if (s.enum) {
    extraEnums.set(hint, s.enum)
    return hint
  }
  if (s.anyOf) {
    if (s.anyOf.length === 2 && s.anyOf[0]?.type === 'null' && s.anyOf[1])
      return `super::wire::Nullable<${rsType(s.anyOf[1], `${hint}Value`)}>`
    return hint
  }
  if (s.type === 'array' && s.items) {
    const child = rsType(s.items, `${hint}Item`)
    return s.minItems === s.maxItems ? `[${child}; ${s.maxItems}]` : `Vec<${child}>`
  }
  if (s.type === 'number') return 'f64'
  if (s.type === 'integer') return (s.minimum ?? 0) >= 0 ? 'u32' : 'i64'
  if (s.type === 'string') return 'String'
  if (s.type === 'boolean') return 'bool'
  if (s.type === 'null') return '()'
  throw new Error('Tipo Rust não suportado.')
}
let rs = `// ${banner}\nuse serde::{Deserialize, Serialize};\npub const SCHEMA_HASH: &str = ${JSON.stringify(schemaHash)};\npub const GENERATOR_HASH: &str = ${JSON.stringify(generatorHash)};\npub const ABI_VERSION: u32 = ${abi.version};\npub const ABI_BUFFER_BYTES: usize = ${abi.bufferBytes};\npub const ABI_MEMORY_BYTES: usize = ${abi.memoryBytes};\npub const MAX_JSON_NODES: usize = ${limits.maxRulesJsonNodes};\npub const MAX_JSON_DEPTH: usize = ${limits.maxRulesJsonDepth};\npub const MAX_RULES_BYTES: usize = ${limits.maxRulesBytes};\n`
rs += `pub mod limits {\n${Object.entries(limits)
  .map(([name, value]) => `pub const ${snake(name).toUpperCase()}: usize = ${value};`)
  .join('\n')}\n}\n`
rs += Object.entries(status)
  .map(([name, value]) => `pub const STATUS_${name}: i32 = ${value};\n`)
  .join('')
for (const name of names) {
  const s = definitions[name]
  if (!s) throw new Error('Definição perdida.')
  if (s.type === 'object' && s.properties)
    rs += `#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]\n#[serde(deny_unknown_fields)]\npub struct ${name} {\n${Object.entries(
      s.properties,
    )
      .map(
        ([key, value]) =>
          `    #[serde(rename=${JSON.stringify(key)})]\n    pub ${snake(key)}: ${rsType(value, `${name}${pascal(key)}`)},`,
      )
      .join('\n')}\n}\n`
  else if (s.anyOf)
    rs += `#[derive(Debug,Clone,PartialEq,Serialize,Deserialize)]\n#[serde(untagged)]\npub enum ${name} {\n${s.anyOf.map((branch, i) => `    ${branch.$ref ? branch.$ref.slice(8) : pascal(branch.type ?? `v${i}`)}(${rsType(branch, `${name}V${i}`)}),`).join('\n')}\n}\n`
  else if (s.enum) extraEnums.set(name, s.enum)
  else rs += `pub type ${name} = ${rsType(s, name)};\n`
}
for (const [name, values] of extraEnums) {
  if (values.every((value) => typeof value === 'string'))
    rs += `#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]\npub enum ${name} {\n${values.map((value) => `    #[serde(rename=${JSON.stringify(value)})]\n    ${pascal(String(value))},`).join('\n')}\n}\n`
  else if (values.every((value) => typeof value === 'number'))
    rs += `#[derive(Debug,Clone,Copy,PartialEq,Serialize,Deserialize)]\n#[serde(try_from="u32",into="u32")]\npub struct ${name}(pub u32);\nimpl TryFrom<u32> for ${name} { type Error=String; fn try_from(value:u32)->Result<Self,String>{if [${values.join(',')}].contains(&value){Ok(Self(value))}else{Err("Enum inválido".into())}}}\nimpl From<${name}> for u32 {fn from(value:${name})->u32{value.0}}\n`
  else throw new Error('Enum Rust heterogêneo não suportado.')
}
for (const name of Object.keys(parseRoots))
  rs += `pub fn parse_${snake(name)}(value:&serde_json::Value)->Result<${name},super::wire::ShapeError>{super::wire::parse(${JSON.stringify(name)},value)}\n`
// Native instances use immutable compiled metadata, not a JSON schema parsed at room startup.
// References remain names, so recursive IR schemas never expand an unbounded static tree.
const rsFloat = (value: number) => (Number.isInteger(value) ? `${value}.0` : String(value))
function rsLiteral(value: string | number | boolean | null): string {
  return value === null
    ? 'WireLiteral::Null'
    : typeof value === 'string'
      ? `WireLiteral::Text(${JSON.stringify(value)})`
      : typeof value === 'boolean'
        ? `WireLiteral::Boolean(${value})`
        : `WireLiteral::Number(${rsFloat(value)})`
}
function rsSchema(s: RuleWireSchema): string {
  const option = (value: number | undefined, float = false) =>
    value === undefined ? 'None' : `Some(${float ? rsFloat(value) : value})`
  if (s.$ref) return `WireSchema::Ref(${JSON.stringify(s.$ref.slice(8))})`
  if (Object.hasOwn(s, 'const') && s.const !== undefined)
    return `WireSchema::Const(${rsLiteral(s.const)})`
  if (s.enum) return `WireSchema::Enum(&[${s.enum.map(rsLiteral).join(',')}])`
  if (s.anyOf) return `WireSchema::AnyOf(&[${s.anyOf.map(rsSchema).join(',')}])`
  switch (s.type) {
    case 'null':
      return 'WireSchema::Null'
    case 'boolean':
      return 'WireSchema::Boolean'
    case 'number':
    case 'integer':
      return `WireSchema::Number{integer:${s.type === 'integer'},minimum:${option(s.minimum, true)},maximum:${option(s.maximum, true)}}`
    case 'string':
      return `WireSchema::Text{minimum:${option(s.minLength)},maximum:${option(s.maxLength)},pattern:${s.pattern === undefined ? 'None' : `Some(${JSON.stringify(s.pattern)})`}}`
    case 'array':
      if (!s.items || s.minItems === undefined || s.maxItems === undefined)
        throw new Error('Array nativo sem limites.')
      return `WireSchema::Array{minimum:${s.minItems},maximum:${s.maxItems},items:&${rsSchema(s.items)}}`
    case 'object':
      if (!s.properties) throw new Error('Objeto nativo sem campos.')
      return `WireSchema::Object(&[${Object.entries(s.properties)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, child]) => `(${JSON.stringify(key)},${rsSchema(child)})`)
        .join(',')}])`
    default:
      throw new Error('Forma nativa sem compilação.')
  }
}
rs += `use super::wire::{Schema as WireSchema,Literal as WireLiteral};\npub fn compiled_schema(name:&str)->Option<&'static WireSchema>{match name{\n${names.map((name) => `${JSON.stringify(name)}=>Some(&${rsSchema(definitions[name]!)}),`).join('\n')}\n_=>None,}}\n`
function pyLiteral(value: string | number | boolean | null | undefined): string {
  if (value === undefined) throw new Error('Literal ausente.')
  return value === null
    ? 'None'
    : value === true
      ? 'True'
      : value === false
        ? 'False'
        : JSON.stringify(value)
}
function pyType(s: RuleWireSchema): string {
  if (s.$ref) return s.$ref.slice(8)
  if (Object.hasOwn(s, 'const')) return `Literal[${pyLiteral(s.const)}]`
  if (s.enum) return `Literal[${s.enum.map(pyLiteral).join(', ')}]`
  if (s.anyOf) return `Union[${s.anyOf.map(pyType).join(', ')}]`
  if (s.type === 'array' && s.items) return `list[${pyType(s.items)}]`
  switch (s.type) {
    case 'number':
      return 'float'
    case 'integer':
      return 'int'
    case 'boolean':
      return 'bool'
    case 'string':
      return 'str'
    case 'null':
      return 'None'
  }
  throw new Error('Tipo Python não suportado.')
}
let py = `# ${banner}\nfrom __future__ import annotations\nimport json\nfrom typing import Literal, TypedDict, TypeAlias, TypeGuard, Union\nfrom .wire import copy_json, validate_shape, ShapeError\nSCHEMA_HASH = ${JSON.stringify(schemaHash)}\nGENERATOR_HASH = ${JSON.stringify(generatorHash)}\nABI = json.loads(${JSON.stringify(JSON.stringify(abi))})\n`
for (const name of names) {
  const s = definitions[name]
  if (s?.type === 'object' && s.properties)
    py += `class ${name}(TypedDict):\n${Object.entries(s.properties)
      .map(([key, value]) => `    ${key}: ${pyType(value)}`)
      .join('\n')}\n`
}
// Aliases não-objeto podem depender uns dos outros: a ordem topológica é explícita.
const aliases = names.filter((name) => definitions[name]?.type !== 'object'),
  emitted = new Set(names.filter((name) => definitions[name]?.type === 'object'))
while (aliases.length) {
  const index = aliases.findIndex((name) => {
    const s = definitions[name]
    if (!s) return false
    const references = pyType(s).match(/\b[A-Z][A-Za-z0-9]*\b/g) ?? []
    return references.every(
      (ref) => ['Union', 'Literal', 'None', 'True', 'False'].includes(ref) || emitted.has(ref),
    )
  })
  if (index < 0) throw new Error('Ciclo de aliases Python não suportado.')
  const name = aliases.splice(index, 1)[0]
  if (!name || !definitions[name]) throw new Error('Alias perdido.')
  py += `${name}: TypeAlias = ${pyType(definitions[name])}\n`
  emitted.add(name)
}
py += `_SCHEMAS = json.loads(${JSON.stringify(JSON.stringify(definitions))})\n`
for (const [name, bytes] of Object.entries(parseRoots))
  py += `def _is_${snake(name)}(value:object)->TypeGuard[${name}]:\n    return validate_shape(_SCHEMAS, ${JSON.stringify(name)}, value) is None\ndef parse_${snake(name)}(value:object)->${name}:\n    copied=copy_json(value,${bytes},${bytes === limits.maxCheckpointBytes ? limits.maxStateJsonNodes : limits.maxRulesJsonNodes},${limits.maxRulesJsonDepth})\n    if _is_${snake(name)}(copied):\n        return copied\n    raise ShapeError(validate_shape(_SCHEMAS,${JSON.stringify(name)},copied) or "$", "shape")\n`
async function formatSource(source: string, filename: string): Promise<string> {
  const format = Bun.spawn(
    [process.execPath, 'x', '--no-install', 'biome', 'format', '--stdin-file-path', filename],
    { cwd: resolve(root, '../..'), stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' },
  )
  format.stdin.write(source)
  format.stdin.end()
  const formatted = await new Response(format.stdout).text()
  if ((await format.exited) !== 0) throw new Error('Formatação do contrato gerado falhou.')
  return formatted
}
const outputs: Record<string, string> = {
  [resolve(root, '../core/src/multiplayer/rule-bindings.generated.ts')]: await formatSource(
    ts,
    'rule-bindings.generated.ts',
  ),
  [resolve(root, 'native/src/bindings_generated.rs')]: rs,
  [resolve(root, 'native/src/schema_bundle.generated.json')]: await formatSource(
    canonicalJson(definitions),
    'schema_bundle.generated.json',
  ),
  [resolve(root, 'python/bindings_generated.py')]: py,
}
for (const [path, content] of Object.entries(outputs)) {
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== content)
      throw new Error(`Arquivo gerado divergente: ${path}`)
  } else {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content)
  }
}
console.log(
  JSON.stringify({
    schemaHash,
    generatorHash,
    definitions: names.length,
    files: Object.keys(outputs).length,
    checked: process.argv.includes('--check'),
  }),
)
