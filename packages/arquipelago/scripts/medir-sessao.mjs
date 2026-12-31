// Medição para revisão. Abrir um nível de cada objeto expõe agrupamentos
// artificiais sem percorrer recursivamente o DOM e o grafo do Three.
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const config = ts.getParsedCommandLineOfConfigFile(
  resolve(raiz, 'tsconfig.json'),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(d) {
      throw Error(String(d.messageText))
    },
  },
)
const programa = ts.createProgram(config.fileNames, config.options)
const tipos = programa.getTypeChecker()
const pasta = resolve(raiz, 'src/aventura/sessao')
const contratos = []
const arestas = new Set()
for (const fonte of programa.getSourceFiles()) {
  const nome = relative(pasta, fonte.fileName)
  if (nome.startsWith('..') || !nome.endsWith('.ts')) continue
  const objetos = fonte.statements.flatMap((item) =>
    ts.isFunctionDeclaration(item)
      ? item.parameters.filter((p) => p.type && ts.isTypeLiteralNode(p.type)).map((p) => p.type)
      : [],
  )
  for (const item of [...fonte.statements, ...objetos]) {
    if (ts.isImportDeclaration(item)) {
      const modulo = item.moduleSpecifier.text
      if (modulo.startsWith('../')) arestas.add(nome + ' → ' + modulo)
    }
    if (!ts.isInterfaceDeclaration(item) && !ts.isTypeLiteralNode(item)) continue
    const campos = tipos.getPropertiesOfType(tipos.getTypeAtLocation(item))
    let expostos = 0
    for (const campo of campos) {
      const tipo = tipos.getNonNullableType(tipos.getTypeOfSymbolAtLocation(campo, item))
      if (
        tipo.flags &
          (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike) ||
        tipo.getCallSignatures().length ||
        tipos.isArrayType(tipo) ||
        tipos.isTupleType(tipo)
      )
        continue
      expostos += tipo.getProperties().length
    }
    contratos.push({
      nome: nome + '#' + (item.name?.text ?? item.parent.parent.name.text),
      diretos: campos.length,
      aninhados: expostos,
    })
  }
}
const revisao = contratos.filter((c) => c.diretos > 12)
console.log(
  JSON.stringify(
    {
      importacoesExternasDaSessao: arestas.size,
      interfaces: contratos.length,
      vinteOuMais: contratos.filter((c) => c.diretos >= 20).length,
      acimaDeDoze: revisao.length,
      contratos: contratos.sort((a, b) => b.diretos - a.diretos),
    },
    null,
    2,
  ),
)
