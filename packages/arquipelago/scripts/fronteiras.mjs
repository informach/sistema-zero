// Uma aresta de tipo participa do desenho de dependências mas não antecipa código no navegador.
import { readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import ts from 'typescript'

export function dependencias(nome, codigo) {
  const fonte = ts.createSourceFile(nome, codigo, ts.ScriptTarget.Latest)
  const arestas = []
  function adicionar(no, tipo) {
    if (!no || !ts.isStringLiteralLike(no))
      throw Error('Dependência sem caminho literal em ' + nome)
    arestas.push({ id: no.text, tipo })
  }
  function ler(no) {
    if (ts.isImportDeclaration(no) || ts.isExportDeclaration(no)) {
      if (!no.moduleSpecifier) return
      const clausula = ts.isImportDeclaration(no) ? no.importClause : no
      const lista = ts.isImportDeclaration(no) ? clausula?.namedBindings : no.exportClause
      const soTipos =
        clausula?.isTypeOnly ||
        (!clausula?.name && lista?.elements?.length && lista.elements.every((e) => e.isTypeOnly))
      adicionar(no.moduleSpecifier, soTipos ? 'tipo' : 'valor')
    } else if (ts.isImportTypeNode(no)) adicionar(no.argument.literal, 'tipo')
    else if (ts.isCallExpression(no) && no.expression.kind === ts.SyntaxKind.ImportKeyword)
      adicionar(no.arguments[0], 'dinamico')
    ts.forEachChild(no, ler)
  }
  ler(fonte)
  return arestas
}
export function verificarFronteiras(grafo) {
  const worker = 'aventura/recursos/decodificador.worker'
  const ilhas = 'aventura/ilhas'
  const inspecao = 'aventura/inspecao'
  // O clássico já tem referências circulares de tipo. Nenhuma pode se tornar
  // executável nem envolver as novas fronteiras.
  const tiposClassicos = [
    ['sistemas/construcao/grade', 'sistemas/construcao/lote'],
    ['sistemas/construcao/obra', 'sistemas/construcao/moveis', 'sistemas/construcao/projeto-azul'],
    ['estado/contexto', 'mundo/interativos', 'sistemas/gestos', 'estado/loja'],
    ['sistemas/composicao-faisca', 'sistemas/vila-catalogo-faisca'],
    ['mundo/morada', 'mundo/morada-previa'],
    ['mundo/ilha-completa', 'mundo/plataformas-das-nuvens'],
  ]
  for (const raiz of grafo.keys()) {
    const legado = tiposClassicos.find((grupo) => grupo.includes(raiz))
    const vistos = new Set()
    function ciclos(id, caminho, soExecucao) {
      if (vistos.has(id)) return
      vistos.add(id)
      for (const a of grafo.get(id) ?? []) {
        if (soExecucao && a.tipo === 'tipo') continue
        if (a.id === raiz && (soExecucao || !legado || caminho.some((m) => !legado.includes(m))))
          throw Error('Ciclo de módulos ' + [...caminho, raiz].join(' → '))
        if (grafo.has(a.id) && !vistos.has(a.id)) ciclos(a.id, [...caminho, a.id], soExecucao)
      }
    }
    ciclos(raiz, [raiz], false)
    if (legado) {
      vistos.clear()
      ciclos(raiz, [raiz], true)
    }
  }
  function proteger(raiz, proibido, estatico) {
    const fila = [raiz],
      caminho = new Map([[raiz, raiz]])
    if (!grafo.has(raiz)) throw Error('Entrada ausente ' + raiz)
    for (const id of fila) {
      for (const a of grafo.get(id) ?? []) {
        if (a.tipo === 'tipo' || (estatico && a.tipo === 'dinamico') || caminho.has(a.id)) continue
        const via = caminho.get(id) + ' → ' + a.id
        if (proibido(a.id)) throw Error('Fronteira de execução ' + via)
        caminho.set(a.id, via)
        fila.push(a.id)
      }
    }
  }
  const motor = (id) => /^(?:three|react(?:-dom)?|@dimforge|@react-three)(?:\/|$)/.test(id)
  proteger(worker, (id) => motor(id) || !id.startsWith('aventura/recursos/'), false)
  for (const raiz of ['entrada', 'jogo', 'aventura/index'])
    proteger(raiz, (id) => [ilhas, inspecao, worker, 'classico'].includes(id), true)
  proteger('classico', (id) => [ilhas, inspecao, worker].includes(id), true)
  proteger(ilhas, (id) => ['classico', inspecao, worker].includes(id), true)
  proteger(inspecao, (id) => [ilhas, 'classico', worker].includes(id), false)
  for (const id of grafo.keys()) {
    if (
      /^aventura\/(interacoes|simulacao|escorregador|aguas|faixas|fisica\/(remar|casco|nado|intencao)|passeios|jornada|sessao|sessao\/(passo|progresso)|regras\/(atividades|entorno)|apresentacao\/quadro)$/.test(
        id,
      )
    )
      proteger(id, motor, false)
  }
}
export function verificarFontes(pacote, arquivos) {
  const raiz = join(pacote, 'src')
  const idDe = (f) =>
    relative(raiz, f)
      .split(sep)
      .join('/')
      .replace(/\.[jt]sx?$/, '')
  const fontes = new Map(
    [...arquivos]
      .filter((f) => f.startsWith(raiz + sep) && !f.endsWith('.d.ts'))
      .map((f) => [idDe(f), f]),
  )
  const grafo = new Map()
  for (const [nome, f] of fontes) {
    const deps = dependencias(f, readFileSync(f, 'utf8'))
    for (const a of deps) {
      if (
        nome.startsWith('aventura/') &&
        /(?:^|\/)(?:estudio|studio|playground|scripts|tests|modelos\.json)(?:\/|$)/.test(a.id)
      )
        throw Error('Origem proibida ' + a.id)
      if (!a.id.startsWith('.')) continue
      const id = idDe(join(dirname(f), a.id))
      a.id = fontes.has(id + '/index') && !fontes.has(id) ? id + '/index' : id
    }
    grafo.set(nome, deps)
  }
  verificarFronteiras(grafo)
}
