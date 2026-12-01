import { createRequire } from 'node:module'
const ts = createRequire(new URL('./code/packages/core/package.json', import.meta.url))('typescript')
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// One-shot source edit in GitHub. No runtime alias, fallback, flags or data writes.
const root = process.cwd()
const policy = JSON.parse(readFileSync(join(root, 'docs/qa/scene-cleanup-20261201/usage-policy.json')))
const retired = new Set(policy.removedScenes)
const kept = new Set([...policy.manifestScenes, 'copy-vs-original', 'lives'])
const quiz = new Set(policy.removedQuizScenes)
const report = []
const files = []
function scan(dir) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir + '/' + entry.name
    if (entry.isDirectory()) scan(path)
    else if (/\.tsx?$/.test(path)) files.push(path)
  }
}
scan('packages/core/src/learning/scene')
scan('packages/core/tests/fixtures')
scan('packages/member-shell/src/components/scene-livre')
for (const name of ['consertos-onda-b-nucleo.test.tsx', 'scene-atelie.test.tsx', 'scene-camera-3d.test.tsx', 'scene-copies-skins.test.tsx', 'scene-motor-3d-consertos-5b.test.tsx', 'scene-motor-3d.test.tsx', 'scene-nucleo.test.tsx', 'scene-despacho.test.tsx', 'scene-figures.test.tsx', 'scene-livre-meu-jeito-e.test.tsx']) {
  const path = 'packages/member-shell/tests/' + name
  if (existsSync(join(root, path))) files.push(path)
}
for (const name of readdirSync(join(root, 'packages/member-shell/src/components')))
  if (/^(scene-|experience-scene|exploration-stage|prediction-quiz|quiz-jardim)/.test(name) && /\.tsx?$/.test(name)) files.push('packages/member-shell/src/components/' + name)
files.push('packages/core/src/learning/manifest-quiz.ts', 'packages/core/src/learning/index.ts', 'packages/admin/src/components/editor/scene-action-editor.tsx', 'packages/members/src/interfaces/http/learning.dtos.ts', 'packages/member-shell/src/components/use-scene-clock.ts')

for (const path of files) {
  const source = readFileSync(join(root, path), 'utf8')
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const edits = []
  const sceneVariables = new Set(['scene'])
  const sceneName = n => ts.isIdentifier(n) && sceneVariables.has(n.text) || ts.isPropertyAccessExpression(n) && n.name.text === 'scene'
  const string = n => n && (ts.isAsExpression(n) || ts.isParenthesizedExpression(n)) ? string(n.expression) : n && ts.isStringLiteral(n) ? n.text : undefined
  const text = n => n.getText(tree)
  const sceneTypeNames = new Set(['SceneId', 'SCENE_FRAME_RATE'])
  function sceneType(type) { return type && [...sceneTypeNames].some(name => new RegExp('\\b' + name + '\\b').test(text(type))) }
  function findSceneTypes(n) {
    if (ts.isTypeAliasDeclaration(n) && sceneType(n.type)) sceneTypeNames.add(n.name.text)
    ts.forEachChild(n, findSceneTypes)
  }
  findSceneTypes(tree)
  function bindingScene(identifier) {
    if (!ts.isIdentifier(identifier)) return undefined
    for (let scope = identifier.parent; scope; scope = scope.parent) {
      if (ts.isFunctionLike(scope) && scope.parameters.some(p => ts.isIdentifier(p.name) && p.name.text === identifier.text)) return undefined
      if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue
      for (const statement of scope.statements) {
        if (!ts.isVariableStatement(statement)) continue
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name) || declaration.name.text !== identifier.text) continue
          let value = declaration.initializer
          while (value && (ts.isAsExpression(value) || ts.isParenthesizedExpression(value))) value = value.expression
          if (!value) return undefined
          if (ts.isObjectLiteralExpression(value)) {
            const property = value.properties.find(p => ts.isPropertyAssignment(p) && text(p.name) === 'scene')
            return property ? string(property.initializer) : undefined
          }
          return string(value)
        }
      }
    }
  }
  function aliases(n) {
    if ((ts.isVariableDeclaration(n) || ts.isParameter(n)) && ts.isIdentifier(n.name) && (n.type && /\bSceneId\b/.test(text(n.type)) || n.initializer && sceneName(n.initializer))) sceneVariables.add(n.name.text)
    ts.forEachChild(n, aliases)
  }
  aliases(tree)
  const edit = (n, replacement, kind) => edits.push({ start: n.getStart(tree), end: n.end, replacement, kind })
  function expr(n) {
    if (ts.isParenthesizedExpression(n)) {
      const r = expr(n.expression)
      return r.changed ? { ...r, code: '(' + r.code + ')' } : { code: text(n) }
    }
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.kind
      if ([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(op)) {
        const id = sceneName(n.left) ? string(n.right) : sceneName(n.right) ? string(n.left) : undefined
        if (retired.has(id)) {
          const value = op === ts.SyntaxKind.ExclamationEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsToken
          return { code: String(value), value, changed: true }
        }
      }
      if ([ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken].includes(op)) {
        const a = expr(n.left), b = expr(n.right), and = op === ts.SyntaxKind.AmpersandAmpersandToken
        if (a.value !== undefined) {
          if (and && !a.value || !and && a.value) return { code: String(a.value), value: a.value, changed: true }
          return { ...b, changed: true }
        }
        if (b.value !== undefined) {
          // Conditions in these source locations are pure queries; keep evaluating a when
          // the right side alone cannot determine the value.
          if (and && b.value || !and && !b.value) return { ...a, changed: true }
          return { code: String(b.value), value: b.value, changed: true }
        }
        if (a.changed || b.changed) return { code: '(' + a.code + (and ? ' && ' : ' || ') + b.code + ')', changed: true }
      }
    }
    return { code: text(n) }
  }
  function visit(n) {
    if (ts.isCallExpression(n) && /(?:^|\.)test$|(?:^|\.)describe$/.test(text(n.expression)) && ts.isExpressionStatement(n.parent)) {
      const title = n.arguments[0]
      const byTitle = title && ts.isStringLiteral(title) && [...retired].some(id => title.text.startsWith(id + ':'))
      const subjects = new Set()
      function collect(c) {
        if (ts.isIdentifier(c) && c.text === 'SCENE_IDS') subjects.add('__current_catalog__')
        if (ts.isPropertyAssignment(c) && text(c.name) === 'scene' && string(c.initializer)) subjects.add(string(c.initializer))
        if (ts.isShorthandPropertyAssignment(c) && c.name.text === 'scene' && bindingScene(c.name)) subjects.add(bindingScene(c.name))
        if (ts.isCallExpression(c) && ts.isIdentifier(c.expression)) {
          for (const arg of c.arguments) {
            const id = bindingScene(arg)
            if (retired.has(id) || kept.has(id)) subjects.add(id)
          }
          if (c.expression.text === 'isSceneAction' && c.arguments[1] && string(c.arguments[1])) subjects.add(string(c.arguments[1]))
        }
        if (ts.isCallExpression(c) && ts.isIdentifier(c.expression) && c.arguments[0] && ts.isStringLiteral(c.arguments[0]) && (retired.has(c.arguments[0].text) || kept.has(c.arguments[0].text))) subjects.add(c.arguments[0].text)
        if (ts.isArrayLiteralExpression(c) && c.elements.length && c.elements.every(e => ts.isStringLiteral(e) && (retired.has(e.text) || kept.has(e.text)))) for (const element of c.elements) subjects.add(element.text)
        ts.forEachChild(c, collect)
      }
      for (const arg of n.arguments.slice(1)) collect(arg)
      const isTest = /(?:^|\.)test$/.test(text(n.expression))
      if (byTitle || isTest && subjects.size > 0 && [...subjects].every(id => retired.has(id))) {
        edit(n.parent, '', 'retired-scene-test')
        return
      }
    }
    if (ts.isIfStatement(n)) {
      const result = expr(n.expression)
      if (result.value !== undefined) {
        edit(n, result.value ? text(n.thenStatement) : n.elseStatement ? text(n.elseStatement) : '', 'retired-scene-branch')
        return
      }
      if (result.changed) edit(n.expression, result.code, 'condition')
    }
    if (ts.isConditionalExpression(n)) {
      const result = expr(n.condition)
      if (result.value !== undefined) {
        edit(n, text(result.value ? n.whenTrue : n.whenFalse), 'conditional')
        return
      }
      if (result.changed) edit(n.condition, result.code, 'condition')
    }
    if (ts.isSwitchStatement(n) && sceneName(n.expression)) {
      for (const clause of n.caseBlock.clauses)
        if (ts.isCaseClause(clause) && retired.has(string(clause.expression))) edit(clause, '', 'scene-switch-case')
    }
    if (ts.isObjectLiteralExpression(n)) {
      let parent = n.parent
      let typedSceneMap = false
      while (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent) || ts.isSatisfiesExpression(parent)) {
        if (sceneType(parent.type)) typedSceneMap = true
        parent = parent.parent
      }
      typedSceneMap ||= ts.isVariableDeclaration(parent) && sceneType(parent.type)
      if (typedSceneMap) {
        for (const prop of n.properties) {
          const id = prop.name && (ts.isStringLiteral(prop.name) || ts.isIdentifier(prop.name)) ? prop.name.text : undefined
          if (retired.has(id)) {
            let end = prop.end
            while (source[end] === ' ' || source[end] === '\r' || source[end] === '\n') end++
            if (source[end] === ',') end++
            edits.push({ start: prop.getStart(tree), end, replacement: '', kind: 'scene-map-entry' })
          }
        }
      }
    }
    if (ts.isJsxExpression(n) && n.expression) {
      const result = expr(n.expression)
      if (result.changed && result.value === false) { edit(n, '', 'retired-scene-jsx'); return }
    }
    if (path.endsWith('/scene-lesson-controls.tsx') && ts.isJsxSelfClosingElement(n) && ['NucleoSceneControls', 'MotorSceneControls', 'AtelieSceneControls'].includes(text(n.tagName))) {
      edit(n, '', 'retired-control-family'); return
    }
    if (ts.isArrayLiteralExpression(n)) {
      let parent = n.parent, typedScenes = false
      while (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent) || ts.isSatisfiesExpression(parent)) {
        if (parent.type && /\bSceneId\b/.test(text(parent.type))) typedScenes = true
        parent = parent.parent
      }
      typedScenes ||= ts.isVariableDeclaration(parent) && parent.type && /\bSceneId\b/.test(text(parent.type))
      typedScenes ||= n.elements.length && n.elements.every(e => ts.isStringLiteral(e) && (retired.has(e.text) || kept.has(e.text)))
      if (typedScenes) for (const element of n.elements) if (retired.has(string(element)) || ts.isArrayLiteralExpression(element) && retired.has(string(element.elements[0]))) {
        let end = element.end
        while (/\s/.test(source[end] ?? '')) end++
        if (source[end] === ',') end++
        edits.push({ start: element.getStart(tree), end, replacement: '', kind: 'scene-array-entry' })
      }
    }
    if (ts.isBinaryExpression(n)) {
      const result = expr(n)
      if (result.changed) { edit(n, result.code, 'scene-expression'); return }
    }
    if (ts.isLiteralTypeNode(n) && quiz.has(string(n.literal))) {
      let start = n.getStart(tree), end = n.end
      if (ts.isUnionTypeNode(n.parent)) {
        let i = start - 1
        while (/\s/.test(source[i] ?? '')) i--
        if (source[i] === '|') start = i
        else { let j = end; while (/\s/.test(source[j] ?? '')) j++; if (source[j] === '|') end = j + 1 }
        edits.push({ start, end, replacement: '', kind: 'retired-quiz-union' })
      }
    }
    if (ts.isReturnStatement(n) && n.expression) {
      const result = expr(n.expression)
      if (result.changed) { edit(n.expression, result.code, 'action-condition'); return }
    }
    ts.forEachChild(n, visit)
  }
  visit(tree)
  // The outermost edit owns its children. No partial overlapping edits are accepted.
  edits.sort((a, b) => a.start - b.start || b.end - a.end)
  const selected = []
  for (const e of edits) {
    const previous = selected.at(-1)
    if (previous && e.start >= previous.start && e.end <= previous.end) continue
    if (previous && e.start < previous.end) throw Error('Overlapping edits in ' + path)
    selected.push(e)
  }
  let result = source
  for (const e of selected.toReversed()) result = result.slice(0, e.start) + e.replacement + result.slice(e.end)
  if (result !== source) {
    const parsed = ts.createSourceFile(path, result, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    if (parsed.parseDiagnostics.length) {
      writeFileSync('../prune-invalid-source.tsx', result)
      writeFileSync('../prune-syntax-errors.json', JSON.stringify({ path, diagnostics: parsed.parseDiagnostics.map(d => ({ start: d.start, message: ts.flattenDiagnosticMessageText(d.messageText, '\n') })) }, null, 2))
      throw Error('Invalid syntax after edits: ' + path)
    }
    writeFileSync(join(root, path), result)
    report.push({ path, edits: selected.length, removedBytes: source.length - result.length })
  }
}

// Explicit module boundaries: these exports only serve the retired scenes. The paper
// component used by the three current Jeito scenes, and the persisted copy scene, survive.
for (const [path, entries] of [
  ['packages/member-shell/src/components/scene-atelie-stages.tsx', ['FolhaDaNave']],
  ['packages/member-shell/src/components/scene-copies.tsx', ['CopyVsOriginalStage', 'CopyVsOriginalControls']],
]) {
  const source = readFileSync(join(root, path), 'utf8')
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const declarations = new Map()
  function nameOf(statement) {
    if (statement.name && ts.isIdentifier(statement.name)) return [statement.name.text]
    if (ts.isVariableStatement(statement)) return statement.declarationList.declarations.flatMap(d => ts.isIdentifier(d.name) ? [d.name.text] : [])
    return []
  }
  for (const statement of tree.statements) for (const name of nameOf(statement)) declarations.set(name, statement)
  const live = new Set(), queue = entries.map(name => {
    const statement = declarations.get(name)
    if (!statement) throw Error('Missing retained export: ' + name)
    return statement
  })
  while (queue.length) {
    const statement = queue.pop()
    if (live.has(statement)) continue
    live.add(statement)
    function references(node) {
      if (ts.isIdentifier(node) && declarations.has(node.text)) queue.push(declarations.get(node.text))
      ts.forEachChild(node, references)
    }
    references(statement)
  }
  let result = source
  const dead = tree.statements.filter(statement => nameOf(statement).length && !live.has(statement))
  for (const statement of dead.toReversed()) result = result.slice(0, statement.getFullStart()) + result.slice(statement.end)
  writeFileSync(join(root, path), result)
  report.push({ path, removedDeclarations: dead.flatMap(nameOf), retainedExports: entries })
}

const removedModules = [
  'scene-3d-stages.tsx', 'scene-motor-stages.tsx', 'scene-nucleo-stages.tsx',
  'scene-motion-amount.tsx', 'scene-same-rules.tsx', 'scene-two-clocks.tsx',
  'scene-unique-names.tsx', 'scene-nucleo-controls.tsx', 'scene-motor-controls.tsx',
  'scene-atelie-controls.tsx',
]
for (const name of removedModules) {
  const path = 'packages/member-shell/src/components/' + name
  if (existsSync(join(root, path))) unlinkSync(join(root, path))
  report.push({ path, removedModule: true })
}

// Remove imports of the retired renderers, and unused imports left by removed test cases.
// Imported side effects are preserved; only unused bindings from these closed source files go.
for (const path of files.filter(p => !removedModules.some(name => p.endsWith('/' + name)))) {
  if (path.endsWith('quiz-jardim-scene.tsx')) continue
  const source = readFileSync(join(root, path), 'utf8')
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  let testCalls = 0
  const used = new Set()
  function references(node) {
    if (ts.isImportDeclaration(node)) return
    if (ts.isIdentifier(node)) used.add(node.text)
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['test', 'it'].includes(node.expression.text)) testCalls++
    ts.forEachChild(node, references)
  }
  references(tree)
  if (/\.test\.tsx?$/.test(path) && testCalls === 0 && !source.includes('test.each(') && !source.includes('it.each(')) {
    unlinkSync(join(root, path)); report.push({ path, removedEmptyRetiredTest: true }); continue
  }
  const edits = []
  for (const statement of tree.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause || statement.attributes) continue
    const clause = statement.importClause
    const main = clause.name && used.has(clause.name.text) ? clause.name.text : ''
    let bindings = ''
    if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
      if (used.has(clause.namedBindings.name.text)) bindings = clause.namedBindings.getText(tree)
    } else if (clause.namedBindings) {
      const kept = clause.namedBindings.elements.filter(element => used.has(element.name.text))
      if (kept.length) bindings = '{ ' + kept.map(element => element.getText(tree)).join(', ') + ' }'
    }
    const combined = [main, bindings].filter(Boolean).join(', ')
    const replacement = combined ? 'import ' + (clause.isTypeOnly ? 'type ' : '') + combined + ' from ' + statement.moduleSpecifier.getText(tree) : ''
    if (replacement !== statement.getText(tree)) edits.push({ start: statement.getStart(tree), end: statement.end, replacement })
  }
  let result = source
  for (const edit of edits.toReversed()) result = result.slice(0, edit.start) + edit.replacement + result.slice(edit.end)
  if (result !== source) writeFileSync(join(root, path), result)
}
writeFileSync('../scene-pruning-report.json', JSON.stringify(report, null, 2))
console.log(JSON.stringify({ files: report.length, edits: report.reduce((n, f) => n + (f.edits ?? 0), 0), removedBytes: report.reduce((n, f) => n + (f.removedBytes ?? 0), 0) }))
