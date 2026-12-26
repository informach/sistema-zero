import { existsSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { Glob } from 'bun'
import ts from 'typescript'

/**
 * O que o servidor não pode mandar para uma peça do navegador (`'use client'`): função, ícone solto e
 * componente. O React só recusa quando a página abre: os tipos, os testes e o build passam. Também acha o
 * módulo que usa estado ou efeito e chegou ao servidor sem o `'use client'`: aí é o build que para.
 */

const RAIZ = join(import.meta.dir, '../../../..')
const APP = join(RAIZ, 'packages/community-kids')
const OPCOES: ts.CompilerOptions = {
  baseUrl: APP,
  paths: { '@/*': ['./src/*'] },
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.Preserve,
  allowJs: false,
}

interface Modulo {
  arquivo: string
  fonte: ts.SourceFile
  doNavegador: boolean
  /** Nome usado no arquivo → de onde vem e com que nome saiu de lá. */
  importados: Map<string, { de: string; nome: string }>
  /** `export { X } from './y'` e `export * from './y'`. */
  repassados: { nome: string | null; original: string; de: string }[]
  /** Módulos carregados em tempo de execução. */
  usados: string[]
}

const modulos = new Map<string, Modulo | null>()
const cache = ts.createModuleResolutionCache(RAIZ, (nome) => nome, OPCOES)

function resolver(nome: string, de: string): string {
  const achado = ts.resolveModuleName(nome, de, OPCOES, ts.sys, cache).resolvedModule
  const arquivo = achado?.resolvedFileName
  // Pacote de fora: basta o nome, para reconhecer os ícones do `lucide-react`.
  if (!arquivo || arquivo.endsWith('.d.ts') || arquivo.includes('/node_modules/.bun/')) return nome
  return arquivo
}

function ler(arquivo: string): Modulo | null {
  const pronto = modulos.get(arquivo)
  if (pronto !== undefined) return pronto
  if (!/\.tsx?$/.test(arquivo) || !existsSync(arquivo)) {
    modulos.set(arquivo, null)
    return null
  }
  const fonte = ts.createSourceFile(
    arquivo,
    readFileSync(arquivo, 'utf8'),
    ts.ScriptTarget.ESNext,
    true,
    arquivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const primeiro = fonte.statements[0]
  const modulo: Modulo = {
    arquivo,
    fonte,
    doNavegador:
      primeiro !== undefined &&
      ts.isExpressionStatement(primeiro) &&
      ts.isStringLiteral(primeiro.expression) &&
      primeiro.expression.text === 'use client',
    importados: new Map(),
    repassados: [],
    usados: [],
  }
  modulos.set(arquivo, modulo)
  for (const parte of fonte.statements) {
    if (
      ts.isImportDeclaration(parte) &&
      ts.isStringLiteral(parte.moduleSpecifier) &&
      !parte.importClause?.isTypeOnly
    ) {
      const de = resolver(parte.moduleSpecifier.text, arquivo)
      modulo.usados.push(de)
      const clausula = parte.importClause
      if (clausula?.name) modulo.importados.set(clausula.name.text, { de, nome: 'default' })
      const nomes = clausula?.namedBindings
      if (nomes && ts.isNamedImports(nomes))
        for (const item of nomes.elements)
          if (!item.isTypeOnly)
            modulo.importados.set(item.name.text, {
              de,
              nome: (item.propertyName ?? item.name).text,
            })
    }
    if (
      ts.isExportDeclaration(parte) &&
      parte.moduleSpecifier &&
      ts.isStringLiteral(parte.moduleSpecifier) &&
      !parte.isTypeOnly
    ) {
      const de = resolver(parte.moduleSpecifier.text, arquivo)
      modulo.usados.push(de)
      if (parte.exportClause && ts.isNamedExports(parte.exportClause)) {
        for (const item of parte.exportClause.elements)
          if (!item.isTypeOnly)
            modulo.repassados.push({
              nome: item.name.text,
              original: (item.propertyName ?? item.name).text,
              de,
            })
      } else if (!parte.exportClause) modulo.repassados.push({ nome: null, original: '', de })
    }
  }
  return modulo
}

function declara(modulo: Modulo, nome: string): boolean {
  return modulo.fonte.statements.some((parte) => {
    if (ts.isExportDeclaration(parte) && !parte.moduleSpecifier)
      return (
        parte.exportClause !== undefined &&
        ts.isNamedExports(parte.exportClause) &&
        parte.exportClause.elements.some((item) => item.name.text === nome)
      )
    if (ts.isExportAssignment(parte)) return nome === 'default'
    if (!ts.canHaveModifiers(parte)) return false
    const marcas = ts.getModifiers(parte) ?? []
    if (!marcas.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return false
    if (nome === 'default') return marcas.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
    if (ts.isVariableStatement(parte))
      return parte.declarationList.declarations.some(
        (d) => ts.isIdentifier(d.name) && d.name.text === nome,
      )
    return (
      (ts.isFunctionDeclaration(parte) || ts.isClassDeclaration(parte)) && parte.name?.text === nome
    )
  })
}

/** O módulo onde o nome nasce, seguindo os `export … from`. Para na porta do navegador. */
function nascimento(de: string, nome: string, vistos = new Set<string>()): Modulo | string | null {
  if (vistos.has(`${de}#${nome}`)) return null
  vistos.add(`${de}#${nome}`)
  const modulo = ler(de)
  if (!modulo) return de
  if (declara(modulo, nome)) return modulo
  for (const passo of modulo.repassados) {
    if (passo.nome !== null && passo.nome !== nome) continue
    const achado = nascimento(passo.de, passo.nome === null ? nome : passo.original, vistos)
    // Quem passa pela porta do navegador já é peça do navegador, mesmo vindo de um arquivo comum.
    if (achado && typeof achado !== 'string') return modulo.doNavegador ? modulo : achado
  }
  return null
}

/** O motivo, quando o valor não atravessa do servidor para o navegador. */
function naoAtravessa(valor: ts.Expression, modulo: Modulo): string | null {
  if (ts.isParenthesizedExpression(valor) || ts.isAsExpression(valor))
    return naoAtravessa(valor.expression, modulo)
  if (ts.isArrowFunction(valor) || ts.isFunctionExpression(valor)) return 'função'
  if (ts.isConditionalExpression(valor))
    return naoAtravessa(valor.whenTrue, modulo) ?? naoAtravessa(valor.whenFalse, modulo)
  if (ts.isBinaryExpression(valor))
    return naoAtravessa(valor.left, modulo) ?? naoAtravessa(valor.right, modulo)
  if (ts.isArrayLiteralExpression(valor)) {
    for (const item of valor.elements) {
      const motivo = naoAtravessa(item, modulo)
      if (motivo) return motivo
    }
    return null
  }
  if (ts.isObjectLiteralExpression(valor)) {
    for (const item of valor.properties) {
      if (ts.isMethodDeclaration(item)) return 'função'
      const dentro = ts.isPropertyAssignment(item)
        ? item.initializer
        : ts.isShorthandPropertyAssignment(item)
          ? item.name
          : null
      const motivo = dentro ? naoAtravessa(dentro, modulo) : null
      if (motivo) return motivo
    }
    return null
  }
  if (!ts.isIdentifier(valor)) return null
  const importado = modulo.importados.get(valor.text)
  if (importado?.de === 'lucide-react') return `ícone ${valor.text}`
  if (importado) {
    const origem = nascimento(importado.de, importado.nome)
    // Peça do navegador passada como valor atravessa: vira uma referência.
    if (origem && typeof origem !== 'string' && origem.doNavegador) return null
    return /^[A-Z][a-z]/.test(valor.text) ? `componente ${valor.text}` : null
  }
  const local = modulo.fonte.statements.some(
    (parte) => ts.isFunctionDeclaration(parte) && parte.name?.text === valor.text,
  )
  if (local) return `função ${valor.text}`
  const constante = constantes(modulo.fonte).get(valor.text)
  return constante && constante !== valor ? naoAtravessa(constante, modulo) : null
}

const guardadas = new WeakMap<ts.SourceFile, Map<string, ts.Expression>>()
function constantes(fonte: ts.SourceFile): Map<string, ts.Expression> {
  let mapa = guardadas.get(fonte)
  if (mapa) return mapa
  mapa = new Map()
  guardadas.set(fonte, mapa)
  for (const parte of fonte.statements)
    if (ts.isVariableStatement(parte))
      for (const d of parte.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.initializer) mapa.set(d.name.text, d.initializer)
  return mapa
}

function conferir(modulo: Modulo, achados: string[]) {
  const olhar = (no: ts.Node) => {
    if (ts.isJsxOpeningElement(no) || ts.isJsxSelfClosingElement(no)) {
      const peca = ts.isIdentifier(no.tagName) ? modulo.importados.get(no.tagName.text) : undefined
      const origem = peca ? nascimento(peca.de, peca.nome) : null
      if (origem && typeof origem !== 'string' && origem.doNavegador)
        for (const atributo of no.attributes.properties) {
          const valor =
            ts.isJsxAttribute(atributo) &&
            atributo.initializer &&
            ts.isJsxExpression(atributo.initializer)
              ? atributo.initializer.expression
              : undefined
          const motivo = valor ? naoAtravessa(valor, modulo) : null
          if (motivo && ts.isJsxAttribute(atributo)) {
            const linha = modulo.fonte.getLineAndCharacterOfPosition(no.getStart()).line + 1
            const onde = relative(RAIZ, modulo.arquivo).replaceAll('\\', '/')
            achados.push(
              `${onde}:${linha} <${no.tagName.getText()} ${atributo.name.getText()}>: ${motivo}`,
            )
          }
        }
    }
    ts.forEachChild(no, olhar)
  }
  olhar(modulo.fonte)
}

/** O que o React do servidor não tem: o build para quando um módulo sem `'use client'` importa. */
const SO_DO_NAVEGADOR =
  /^(?:use(?:State|Effect|LayoutEffect|InsertionEffect|Ref|Reducer|Context|SyncExternalStore|ImperativeHandle|Transition|DeferredValue|Optimistic|ActionState)|createContext|Component|PureComponent)$/

function faltaUseClient(modulo: Modulo, achados: string[]) {
  const onde = relative(RAIZ, modulo.arquivo).replaceAll('\\', '/')
  for (const { de, nome } of modulo.importados.values())
    if (de === 'react' && SO_DO_NAVEGADOR.test(nome))
      achados.push(`${onde}:1 falta 'use client': ${nome}`)
}

/** Anda das páginas pelos módulos do servidor e devolve o que o servidor não aceita. */
export function doServidorParaONavegador(
  paginas = 'src/app/**/{page,layout,template,not-found,loading,default}.tsx',
): { achados: string[]; modulos: number } {
  const fila = [...new Glob(paginas).scanSync({ cwd: APP, absolute: true })].map((a) =>
    a.replaceAll('\\', '/'),
  )
  const vistos = new Set<string>()
  const achados: string[] = []
  while (fila.length) {
    const arquivo = fila.pop() as string
    if (vistos.has(arquivo)) continue
    vistos.add(arquivo)
    const modulo = ler(arquivo)
    if (!modulo || modulo.doNavegador) continue
    faltaUseClient(modulo, achados)
    conferir(modulo, achados)
    fila.push(...modulo.usados)
  }
  return { achados: achados.toSorted(), modulos: vistos.size }
}
