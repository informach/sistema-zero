import { createRequire } from 'node:module'
const ts = createRequire(new URL('./code/packages/core/package.json', import.meta.url))('typescript')
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

// One-shot source edit in GitHub. No runtime alias, fallback, flags or data writes.
const root = process.cwd()
const policy = JSON.parse(readFileSync(join(root, 'docs/qa/scene-cleanup-20261201/usage-policy.json')))
const retired = new Set(policy.removedScenes)
const kept = new Set([...policy.manifestScenes, 'copy-vs-original', 'lives'])
const quiz = new Set(policy.removedQuizScenes)
const retiredPorts = new Set(['loop', 'camera', 'aim', 'even', 'recycle', 'copy'])
const report = []
const files = []
// Derive action retirement from the canonical validator after scene branches were removed.
// A group is dead only when every possible return is false, with no other terminal statement.
const actionSource = readFileSync(join(root, 'packages/core/src/learning/scene/actions.ts'), 'utf8')
const actionTree = ts.createSourceFile('actions.ts', actionSource, ts.ScriptTarget.Latest, true)
const retiredActionTypes = new Set()
for (const type of policy.removedActionTypes ?? []) retiredActionTypes.add(type)
function falseOnly(node) {
  if (ts.isReturnStatement(node)) return node.expression?.kind === ts.SyntaxKind.FalseKeyword
  if (ts.isBlock(node)) return node.statements.length > 0 && node.statements.every(falseOnly)
  if (ts.isIfStatement(node)) return falseOnly(node.thenStatement) && (!node.elseStatement || falseOnly(node.elseStatement))
  return false
}
const validator = actionTree.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'isSceneAction')
const actionSwitch = validator?.body?.statements.find(ts.isSwitchStatement)
if (!actionSwitch) throw Error('Canonical action validator switch missing')
let pendingActionTypes = []
for (const clause of actionSwitch.caseBlock.clauses) {
  if (!ts.isCaseClause(clause) || !ts.isStringLiteral(clause.expression)) { pendingActionTypes = []; continue }
  pendingActionTypes.push(clause.expression.text)
  if (!clause.statements.length) continue
  if (clause.statements.every(falseOnly) && ts.isReturnStatement(clause.statements.at(-1))) for (const type of pendingActionTypes) retiredActionTypes.add(type)
  pendingActionTypes = []
}
if (/const ANIMATIONS: readonly SceneId\[\] = \[\]/.test(actionSource)) retiredActionTypes.add('frame')
report.push({ retiredActionTypes: [...retiredActionTypes] })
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
files.push('packages/core/src/learning/manifest-quiz.ts', 'packages/core/src/learning/index.ts', 'packages/admin/src/components/editor/scene-action-editor.tsx', 'packages/admin/src/components/professor/lesson-learning-panel.tsx', 'packages/members/src/interfaces/http/learning.dtos.ts', 'packages/member-shell/src/components/use-scene-clock.ts')
try {
  const callers = execFileSync('git', ['grep', '-l', '-F', 'estadoVistoDaCena', '--', 'packages/member-shell/src', 'packages/member-shell/tests'], { encoding: 'utf8' }).trim().split('\n')
  for (const path of callers) if (/\.tsx?$/.test(path) && !files.includes(path)) files.push(path)
} catch (error) { if (error.status !== 1) throw error }

for (const path of files) {
  const source = readFileSync(join(root, path), 'utf8')
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const edits = []
  const sceneVariables = new Set(['scene'])
  const sceneName = n => ts.isIdentifier(n) && sceneVariables.has(n.text) || ts.isPropertyAccessExpression(n) && n.name.text === 'scene'
  const actionType = n => ts.isPropertyAccessExpression(n) && n.name.text === 'type' && ts.isIdentifier(n.expression) && ['action', 'value', 'acao'].includes(n.expression.text)
  const string = n => n && (ts.isAsExpression(n) || ts.isParenthesizedExpression(n)) ? string(n.expression) : n && ts.isStringLiteral(n) ? n.text : undefined
  const text = n => n.getText(tree)
  const sceneTypeNames = new Set(['SceneId', 'SCENE_FRAME_RATE'])
  function sceneType(type) { return type && [...sceneTypeNames].some(name => new RegExp('\\b' + name + '\\b').test(text(type))) }
  function findSceneTypes(n) {
    if (ts.isTypeAliasDeclaration(n) && sceneType(n.type)) sceneTypeNames.add(n.name.text)
    if (ts.isTypeAliasDeclaration(n) && n.name.text === 'Cena' && ts.isLiteralTypeNode(n.type) && (kept.has(string(n.type.literal)) || retired.has(string(n.type.literal)))) sceneTypeNames.add(n.name.text)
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
        const retiredAction = actionType(n.left) ? string(n.right) : actionType(n.right) ? string(n.left) : undefined
        if (retired.has(id) || retiredActionTypes.has(retiredAction)) {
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
      const byTitle = title && ts.isStringLiteral(title) && [...retired].some(id => title.text.startsWith(id + ':') || title.text.startsWith('em ' + id + ','))
      const subjects = new Set()
      function collect(c) {
        if (ts.isIdentifier(c) && c.text === 'SCENE_IDS') subjects.add('__current_catalog__')
        if (ts.isCallExpression(c) && c.arguments[0] && string(c.arguments[0])) {
          const id = [...retired, ...kept].find(id => string(c.arguments[0]).startsWith(id + '-'))
          if (id) subjects.add(id)
        }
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
    if (ts.isSwitchStatement(n) && actionType(n.expression)) {
      for (const clause of n.caseBlock.clauses)
        if (ts.isCaseClause(clause) && retiredActionTypes.has(string(clause.expression))) edit(clause, '', 'retired-action-handler')
    }
    if (ts.isSwitchStatement(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'port' && ts.isIdentifier(n.expression.expression) && ['action', 'value', 'acao'].includes(n.expression.expression.text)) {
      for (const clause of n.caseBlock.clauses)
        if (ts.isCaseClause(clause) && retiredPorts.has(string(clause.expression))) edit(clause, '', 'retired-port-handler')
    }
    if (ts.isTypeAliasDeclaration(n) && n.name.text === 'SceneAction' && ts.isUnionTypeNode(n.type)) {
      for (const member of n.type.types) {
        if (!ts.isTypeLiteralNode(member)) continue
        const discriminant = member.members.find(m => ts.isPropertySignature(m) && text(m.name) === 'type')
        if (!discriminant?.type || !ts.isLiteralTypeNode(discriminant.type) || !retiredActionTypes.has(string(discriminant.type.literal))) continue
        let start = member.getStart(tree)
        while (/\s/.test(source[start - 1] ?? '')) start--
        if (source[start - 1] !== '|') throw Error('Unexpected action union boundary')
        edits.push({ start: start - 1, end: member.end, replacement: '', kind: 'retired-action-type' })
      }
    }
    if (ts.isObjectLiteralExpression(n)) {
      let parent = n.parent
      let typedSceneMap = false
      while (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent) || ts.isSatisfiesExpression(parent)) {
        if (sceneType(parent.type)) typedSceneMap = true
        parent = parent.parent
      }
      typedSceneMap ||= ts.isVariableDeclaration(parent) && sceneType(parent.type)
      let actionMap = false, actionParent = n.parent
      while (ts.isParenthesizedExpression(actionParent) || ts.isAsExpression(actionParent) || ts.isSatisfiesExpression(actionParent)) {
        if (actionParent.type && /SceneAction\[['"]type['"]\]/.test(text(actionParent.type))) actionMap = true
        actionParent = actionParent.parent
      }
      actionMap ||= ts.isVariableDeclaration(actionParent) && actionParent.type && /SceneAction\[['"]type['"]\]/.test(text(actionParent.type))
      if (typedSceneMap || actionMap) {
        for (const prop of n.properties) {
          const id = prop.name && (ts.isStringLiteral(prop.name) || ts.isIdentifier(prop.name)) ? prop.name.text : undefined
          if (typedSceneMap && retired.has(id) || actionMap && retiredActionTypes.has(id)) {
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
      if (path.endsWith('/learning.dtos.ts') && ts.isCallExpression(n.parent) && text(n.parent.expression) === 't.Union' && ts.isPropertyAssignment(n.parent.parent) && text(n.parent.parent.name) === 'type') {
        for (const element of n.elements) {
          if (!ts.isCallExpression(element) || text(element.expression) !== 't.Literal' || !retiredActionTypes.has(string(element.arguments[0]))) continue
          let end = element.end
          while (/\s/.test(source[end] ?? '')) end++
          if (source[end] === ',') end++
          edits.push({ start: element.getFullStart(), end, replacement: '', kind: 'retired-http-action-in-mixed-discriminant' })
        }
      }
      if (path.endsWith('/learning.dtos.ts') && ts.isCallExpression(n.parent) && text(n.parent.expression) === 't.Union' && ts.isVariableDeclaration(n.parent.parent) && n.parent.parent.name.getText(tree) === 'SceneActionSchema') {
        for (const element of n.elements) {
          if (!ts.isCallExpression(element) || text(element.expression) !== 't.Object' || !ts.isObjectLiteralExpression(element.arguments[0])) continue
          const discriminant = element.arguments[0].properties.find(p => ts.isPropertyAssignment(p) && text(p.name) === 'type')
          const types = new Set()
          function literals(node) {
            if (ts.isCallExpression(node) && text(node.expression) === 't.Literal' && string(node.arguments[0])) types.add(string(node.arguments[0]))
            ts.forEachChild(node, literals)
          }
          if (discriminant) literals(discriminant.initializer)
          if (!types.size || [...types].some(type => !retiredActionTypes.has(type))) continue
          let end = element.end
          while (/\s/.test(source[end] ?? '')) end++
          if (source[end] === ',') end++
          edits.push({ start: element.getFullStart(), end, replacement: '', kind: 'retired-http-action-schema' })
        }
      }
      let parent = n.parent, typedScenes = false
      while (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent) || ts.isSatisfiesExpression(parent)) {
        if (parent.type && /\bSceneId\b/.test(text(parent.type))) typedScenes = true
        parent = parent.parent
      }
      typedScenes ||= ts.isVariableDeclaration(parent) && parent.type && /\bSceneId\b/.test(text(parent.type))
      if (path.endsWith('/scene-action-editor.tsx')) for (const element of n.elements) {
        if (!ts.isSpreadElement(element)) continue
        const types = new Set()
        function collectTypes(node) {
          if (ts.isPropertyAssignment(node) && text(node.name) === 'type' && string(node.initializer)) types.add(string(node.initializer))
          ts.forEachChild(node, collectTypes)
        }
        collectTypes(element)
        if (!types.size || [...types].some(type => !retiredActionTypes.has(type))) continue
        let end = element.end
        while (/\s/.test(source[end] ?? '')) end++
        if (source[end] === ',') end++
        edits.push({ start: element.getStart(tree), end, replacement: '', kind: 'retired-editor-action-spread' })
      }
      if (path.endsWith('/scene-action-editor.tsx')) for (const element of n.elements) {
        if (!ts.isObjectLiteralExpression(element)) continue
        const value = element.properties.find(p => ts.isPropertyAssignment(p) && text(p.name) === 'value')
        if (!value || !ts.isObjectLiteralExpression(value.initializer)) continue
        const type = value.initializer.properties.find(p => ts.isPropertyAssignment(p) && text(p.name) === 'type')
        if (!type || !retiredActionTypes.has(string(type.initializer))) continue
        let end = element.end
        while (/\s/.test(source[end] ?? '')) end++
        if (source[end] === ',') end++
        edits.push({ start: element.getStart(tree), end, replacement: '', kind: 'retired-editor-action' })
      }
      for (const element of n.elements) if ((typedScenes && retired.has(string(element))) || /\.test\.tsx?$/.test(path) && ts.isArrayLiteralExpression(element) && element.elements.length >= 2 && (retired.has(string(element.elements[0])) || [...retired].some(id => string(element.elements[0])?.startsWith(id + '-')))) {
        let end = element.end
        while (/\s/.test(source[end] ?? '')) end++
        if (source[end] === ',') end++
        edits.push({ start: element.getStart(tree), end, replacement: '', kind: 'scene-array-entry' })
      }
    }
    if (ts.isFunctionDeclaration(n) && n.name?.text === 'estadoVistoDaCena') {
      edit(n, '', 'retired-frame-only-state-projection'); return
    }
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'estadoVistoDaCena' && n.arguments[1]) {
      edit(n, '(' + text(n.arguments[1]) + ')', 'use-current-state-directly'); return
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

// Reorder four retained defaults after the catalog shrinks. IDs, labels and answer keys
// stay byte-for-byte unchanged; the current anti-pattern checks remain in force.
{
  const path = 'packages/core/src/learning/scene/questions.ts'
  const source = readFileSync(join(root, path), 'utf8')
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const name = node => node && (ts.isIdentifier(node) || ts.isStringLiteral(node)) ? node.text : undefined
  const property = (object, key) => ts.isObjectLiteralExpression(object) ? object.properties.find(p => ts.isPropertyAssignment(p) && name(p.name) === key)?.initializer : undefined
  let definitions
  for (const statement of tree.statements) if (ts.isVariableStatement(statement))
    for (const declaration of statement.declarationList.declarations) if (name(declaration.name) === 'SCENE_QUESTION_DEFINITIONS') definitions = declaration.initializer
  const flips = JSON.parse(readFileSync(join(root, '../operator/ops/morada-cors/question-order-flips.json')))
  const edits = []
  for (const flip of flips) {
    const question = property(property(definitions, flip.scene), flip.part)
    const choices = property(question, 'choices'), correct = property(question, 'correctChoiceId')
    if (!choices || !ts.isArrayLiteralExpression(choices) || !correct || !ts.isStringLiteral(correct)) throw Error('Unsupported question order edit: ' + flip.scene)
    const index = choices.elements.findIndex(choice => property(choice, 'id')?.text === correct.text)
    if (index < 0 || choices.elements.length < 2) throw Error('Missing answer key')
    if ((index === 0) === flip.first) continue
    const elements = [...choices.elements]
    const other = index === 0 ? 1 : index
    ;[elements[0], elements[other]] = [elements[other], elements[0]]
    edits.push({ start: choices.getStart(tree), end: choices.end, replacement: '[\n' + elements.map(e => e.getText(tree)).join(',\n') + '\n]' })
    report.push({ path, questionOrder: flip, preservedIdsLabelsAndAnswerKey: true })
  }
  let result = source
  for (const edit of edits.sort((a, b) => b.start - a.start)) result = result.slice(0, edit.start) + edit.replacement + result.slice(edit.end)
  writeFileSync(join(root, path), result)
}

// Explicit module boundaries: these exports only serve the retired scenes. The paper
// component used by the three current Jeito scenes, and the persisted copy scene, survive.
for (const [path, entries] of [
  ['packages/member-shell/src/components/scene-atelie-stages.tsx', ['FolhaDaNave']],
  ['packages/member-shell/src/components/scene-folha-da-nave.tsx', ['FolhaDaNave']],
  ['packages/member-shell/src/components/scene-copies.tsx', ['CopyVsOriginalStage', 'CopyVsOriginalControls']],
]) {
  if (!existsSync(join(root, path))) continue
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

// Remove pure engine helpers whose last caller was a retired action. Public helpers are
// removed only when no other tracked source references the name. Saved-state readers stay.
for (const path of ['packages/core/src/learning/scene/engine.ts', 'packages/core/src/learning/scene/nucleo.ts', 'packages/core/src/learning/scene/atelie.ts']) {
  for (let pass = 0; pass < 30; pass++) {
    const source = readFileSync(join(root, path), 'utf8')
    const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
    const counts = new Map()
    function count(node) {
      if (ts.isImportDeclaration(node)) return
      if (ts.isIdentifier(node)) counts.set(node.text, (counts.get(node.text) ?? 0) + 1)
      ts.forEachChild(node, count)
    }
    count(tree)
    const dead = []
    for (const statement of tree.statements) {
      if (!ts.isFunctionDeclaration(statement) || !statement.name || counts.get(statement.name.text) !== 1) continue
      if (statement.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
        let references = ''
        try { references = execFileSync('git', ['grep', '-l', '-w', statement.name.text, '--', 'packages', ':!'+path], { encoding: 'utf8' }).trim() }
        catch (error) { if (error.status !== 1) throw error }
        if (references) continue
      }
      dead.push(statement)
    }
    if (!dead.length) break
    let result = source
    for (const node of dead.toReversed()) result = result.slice(0, node.getFullStart()) + result.slice(node.end)
    writeFileSync(join(root, path), result)
    report.push({ path, removedUnusedEngineFunctions: dead.map(n => n.name.text) })
  }
}

// Retired branches also leave private declarations behind. Only definitions and pure
// initializers may disappear; calls with possible side effects are never discarded.
for (const path of ['packages/core/src/learning/scene/engine.ts', 'packages/core/src/learning/scene/readout.ts', 'packages/member-shell/src/components/exploration-stage.tsx', 'packages/member-shell/tests/scene-livre-meu-jeito-e.test.tsx']) {
  for (let pass = 0; pass < 20; pass++) {
    const source = readFileSync(join(root, path), 'utf8')
    const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const counts = new Map()
    function count(node) {
      if (ts.isImportDeclaration(node)) return
      if (ts.isIdentifier(node)) counts.set(node.text, (counts.get(node.text) ?? 0) + 1)
      ts.forEachChild(node, count)
    }
    count(tree)
    function pure(node) {
      if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node) || ts.isPrefixUnaryExpression(node)) return pure(node.expression ?? node.operand)
      if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return true
      if ([ts.SyntaxKind.RegularExpressionLiteral, ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(node.kind)) return true
      if (ts.isArrayLiteralExpression(node)) return node.elements.every(pure)
      if (ts.isObjectLiteralExpression(node)) return node.properties.every(p => ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name) && pure(p.initializer))
      return false
    }
    const dead = []
    function visit(node) {
      const exported = node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)
      if (!exported && ts.isFunctionDeclaration(node) && node.name && counts.get(node.name.text) === 1) { dead.push(node); return }
      if (!exported && ts.isVariableStatement(node) && node.declarationList.declarations.every(d => ts.isIdentifier(d.name) && counts.get(d.name.text) === 1 && d.initializer && (pure(d.initializer) || d.name.text === 'ocultarCoresDaCamera'))) { dead.push(node); return }
      ts.forEachChild(node, visit)
    }
    visit(tree)
    if (!dead.length) break
    let result = source
    for (const node of dead.sort((a,b) => b.getFullStart() - a.getFullStart())) result = result.slice(0, node.getFullStart()) + result.slice(node.end)
    writeFileSync(join(root, path), result)
    report.push({path, removedPrivateDeclarations: dead.length})
  }
}

// Remove imports of the retired renderers, and unused imports left by removed test cases.
// Imported side effects are preserved; only unused bindings from these closed source files go.
for (const path of files.filter(p => !removedModules.some(name => p.endsWith('/' + name)))) {
  if (path.endsWith('quiz-jardim-scene.tsx')) continue
  let source = readFileSync(join(root, path), 'utf8')
  let tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  // Remove pure, unreferenced test helpers left by retired test rows. Never remove a
  // test, an exported declaration, or an initializer that could perform a side effect.
  if (/\.test\.tsx?$/.test(path)) for (let pass = 0; pass < 20; pass++) {
    const counts = new Map(), dead = []
    function count(node) {
      if (ts.isImportDeclaration(node)) return
      if (ts.isIdentifier(node)) counts.set(node.text, (counts.get(node.text) ?? 0) + 1)
      ts.forEachChild(node, count)
    }
    count(tree)
    function unused(node) {
      if (node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) return
      if (ts.isFunctionDeclaration(node) && node.name && counts.get(node.name.text) === 1) { dead.push(node); return }
      if (ts.isVariableStatement(node) && node.declarationList.declarations.every(d => ts.isIdentifier(d.name) && counts.get(d.name.text) === 1 && d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)))) { dead.push(node); return }
      ts.forEachChild(node, unused)
    }
    unused(tree)
    if (!dead.length) break
    for (const node of dead.sort((a, b) => b.getStart(tree) - a.getStart(tree))) source = source.slice(0, node.getStart(tree)) + source.slice(node.end)
    tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  }
  writeFileSync(join(root, path), source)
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
