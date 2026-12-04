/**
 * O extra "A Tartaruga" (Construtor), o primeiro curso em Python: manifestos válidos no core e nas
 * réguas de publicação do Estúdio, o ambiente Python da release ativa, os projetos que voltam
 * inteiros dos blocos Python, os objetivos (a entrada reprova, a referência passa), o tamanho da
 * importação e os arquivos gerados em dia.
 *
 * O que usa o CPython (a ida e a volta pelos blocos, os fatos de estrutura e a execução local com
 * uma tartaruga de mentira) precisa de Python 3.13+ no PATH, como `areas.differential.test.ts` do
 * Estúdio (o CI instala o 3.13 antes destes testes). Sem ele, esses casos pulam com aviso.
 *
 * ⚠️ A execução local NÃO é o executor do Estúdio: roda o `main.py` com um módulo `turtle` falso
 * que só guarda a posição e a direção. A conferência real dos objetivos de execução é o
 * "Testar agora" do Admin (ou `packages/studio-runtime/tests/desafios-python-smoke.ts`, com Docker).
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  isLearningManifest,
  type LearningManifest,
  type LessonSection,
} from '../../../packages/core/src/learning'
import { remapStudioExampleSections } from '../../../packages/core/src/learning/authoring-manifest-projection'
import { cursoEditorialComum } from '../../../packages/core/src/learning/manifest-destination'
import {
  EXECUTION_LIMITS,
  type ExecutionObservation,
  executionRuleBudgetMs,
  judgeExecutionObservation,
} from '../../../packages/core/src/learning/project-execution'
import {
  type SectionPythonProjectCheck,
  sectionProjectChecksEnvironmentIssue,
  validateSectionPythonProjectChecks,
} from '../../../packages/core/src/learning/python-project-checks'
import { isPythonProjectExecutionRule } from '../../../packages/core/src/learning/python-project-execution'
import { readManifestStudioProjectExamples } from '../../../packages/core/src/learning/studio-project-examples'
import { StudioProjectDocumentSchema } from '../../../packages/core/src/studio/project-document'
import { StudioPythonStructureRuleSchema } from '../../../packages/core/src/studio/python-activity-structure'
import {
  type StudioPythonStructureFacts,
  StudioPythonStructureFactsSchema,
} from '../../../packages/core/src/studio/python-structure'
import { STUDIO_PYTHON_STRUCTURE_LIMITS } from '../../../packages/core/src/studio/python-structure-limits'
import { studioSectionCompletionIssues } from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import {
  analyzePythonModuleAreas,
  planPythonOrganize,
} from '../../../packages/studio/src/python/blocks/areas'
import { orderPythonAuthoringCodecs } from '../../../packages/studio/src/python/blocks/authoring'
import {
  type PythonVisualNode,
  pythonASTToVisual,
  pythonVisualToAST,
} from '../../../packages/studio/src/python/blocks/projection'
import { attachPythonResolverOptions } from '../../../packages/studio/src/python/blocks/resolverOptions'
import {
  describePythonCatalog,
  selectPythonPalette,
} from '../../../packages/studio/src/python/blocks/selection'
import {
  PYTHON_TURTLE_CODECS,
  TURTLE_STAR_EXPORTS,
} from '../../../packages/studio/src/python/extensions/turtle/catalog'
import { planPythonAreaMarkers } from '../../../packages/studio/src/python/language/areaMarkers'
import type { PythonParsedDocument } from '../../../packages/studio/src/python/language/types'
import {
  AMBIENTE_PYTHON_C02,
  EXTENSOES_DA_RELEASE_C02,
} from '../../desafios-do-jogo/ambiente-python'
import { gravarArquivo } from './gravar-arquivo'
import { tartarugaAjuda, tartarugaAulas } from './tartaruga-conteudo'
import { TARTARUGA_CHECKS } from './tartaruga-criterios'
import {
  type AulaDaTartaruga,
  DEMONSTRACAO_DO_SPINNER,
  EXTENSAO_TURTLE,
  PALETA_DA_TARTARUGA,
  PROJETOS_DA_TARTARUGA,
  projetoDemonstracaoDoSpinner,
  projetoTartaruga,
  TARTARUGA_CURSO,
} from './tartaruga-projeto'

const AULAS = ['aula-1', 'aula-2'] as const satisfies AulaDaTartaruga[]
const dir = fileURLToPath(
  new URL('../../aulas-interativas/construtor/a-tartaruga/', import.meta.url),
)
const ler = (nome: string) => readFileSync(`${dir}${nome}`, 'utf8')

function manifesto(aula: AulaDaTartaruga): LearningManifest {
  const value = JSON.parse(ler(`tartaruga-${aula}.manifesto.json`))
  if (!isLearningManifest(value)) throw new Error(`Manifesto inválido: ${aula}`)
  return value
}
const estudio = (m: LearningManifest) => {
  const block = m.blocks.find((b) => b.key === 'projeto')
  if (!block || !('content' in block) || block.content.kind !== 'studio')
    throw new Error('Bloco do Estúdio ausente')
  return block.content
}
const checksDa = (m: LearningManifest) =>
  m.sections.flatMap((s) => s.completion?.projectChecks ?? []) as SectionPythonProjectCheck[]

/** O manifesto como a aula publicada o enxerga (ids = chaves), para as réguas de publicação. */
function publicada(m: LearningManifest) {
  const uuid = (n: number) => `00000000-0000-4000-8000-${String(n + 1).padStart(12, '0')}`
  const ids = new Map(m.sections.map((section, i) => [section.key, uuid(i)]))
  const sections = m.sections.map((section) => ({
    ...section,
    id: ids.get(section.key)!,
    blockIds: section.blockKeys,
    workspaceBlockId: section.workspaceKey,
  })) as unknown as LessonSection[]
  const blocks = m.blocks.map((block) => {
    if (!('content' in block)) return { id: block.key, content: { kind: 'video' } }
    if (!('projectExamples' in block.content)) return { id: block.key, content: block.content }
    const read = readManifestStudioProjectExamples(block.content.projectExamples)
    if (read.kind !== 'valid') throw new Error('Exemplos inválidos')
    return {
      id: block.key,
      content: {
        ...block.content,
        projectExamples: remapStudioExampleSections(read.value, (key) => ids.get(key)),
      },
    }
  })
  return { sections, blocks }
}

describe('A Tartaruga: manifestos e ambiente', () => {
  test('os dois manifestos são válidos, do curso reservado, com as partes na ordem', () => {
    const a1 = manifesto('aula-1')
    const a2 = manifesto('aula-2')
    expect([a1.courseSlug, a1.lessonSlug, a2.courseSlug, a2.lessonSlug]).toEqual([
      'jornada-construtor-extra-2',
      'aula-1',
      'jornada-construtor-extra-2',
      'aula-2',
    ])
    expect(cursoEditorialComum(`${TARTARUGA_CURSO}-adulto`)).toBe(TARTARUGA_CURSO)
    expect(a1.sections.map((s) => [s.key, s.intent])).toEqual([
      ['abertura', 'explanation'],
      ['material', 'material'],
      ['prever', 'explanation'],
      ['mudar', 'delivery'],
    ])
    expect(a2.sections.map((s) => [s.key, s.intent])).toEqual([
      ['abertura', 'explanation'],
      ['criar', 'delivery'],
      ['revisao', 'closing'],
    ])
  })

  test('as conclusões passam pelas réguas de publicação do core e do Estúdio', () => {
    for (const aula of AULAS) {
      const m = manifesto(aula)
      const { sections, blocks } = publicada(m)
      expect(studioSectionCompletionIssues(sections, blocks), aula).toEqual([])
      expect(sectionProjectChecksEnvironmentIssue(checksDa(m), estudio(m).initialProject)).toBe(
        null,
      )
      expect(() => validateSectionPythonProjectChecks(checksDa(m))).not.toThrow()
    }
  })

  test('o Estúdio é Python na release ativa, com a Turtle, nos blocos e na Ponte', () => {
    for (const aula of AULAS) {
      const content = estudio(manifesto(aula))
      expect(content.purpose).toBe('submission')
      expect(content.pythonLevel).toBe(1)
      expect(content.allowedModes).toEqual(['blocks', 'bridge'])
      expect(content.allowLevelReveal).toBe(false)
      const project = StudioProjectDocumentSchema.parse(content.initialProject)
      if (project.programmingLanguage !== 'python') throw new Error('Projeto não é Python')
      expect(project.runtime).toEqual({
        profileId: AMBIENTE_PYTHON_C02.profileId,
        releaseId: AMBIENTE_PYTHON_C02.releaseId,
        manifestSha256: AMBIENTE_PYTHON_C02.manifestSha256,
      })
      if (project.kind !== 'classic') throw new Error('Projeto Python não é clássico')
      expect(project.mode).toBe('bridge')
      expect(project.installedExtensions.map((e) => [e.id, e.version])).toEqual([
        [EXTENSAO_TURTLE, '1.0.0'],
      ])
      expect(
        EXTENSOES_DA_RELEASE_C02.some(
          (e) => e.id === EXTENSAO_TURTLE && (e.versions as readonly string[]).includes('1.0.0'),
        ),
      ).toBe(true)
      expect(Object.keys(project.files).sort()).toEqual(['main.py', 'requirements.txt'])
      expect(readManifestStudioProjectExamples(content.projectExamples).kind).toBe('valid')
    }
  })

  test('o catálogo publicado aprova a release, a Turtle e os objetivos de projeto Python', () => {
    const catalogo = catalogoAtivo()
    expect(catalogo.release.manifest.python.features).toContain('project-missions-v1')
    expect(catalogo.release.manifest.extensions.map((e: { id: string }) => e.id)).toContain(
      EXTENSAO_TURTLE,
    )
    expect(catalogo.aprovacao.status).toBe('active')
  })

  test('a paleta de cada aula é aprovada pela release e cobre os blocos dos projetos', () => {
    const approved = new Set<string>(catalogoAtivo().aprovacao.blockIds)
    for (const aula of AULAS) {
      expect(estudio(manifesto(aula)).allowBlocks).toEqual(PALETA_DA_TARTARUGA[aula])
      const palette = paletaDa(aula, approved)
      expect(palette.entries.length).toBeGreaterThan(10)
      expect(palette.explicitIds).toEqual(PALETA_DA_TARTARUGA[aula])
    }
  })

  test('as falas, os quizzes e os objetivos ficam dentro dos limites da tela', () => {
    for (const [i, aula] of tartarugaAulas.entries()) {
      const m = manifesto(AULAS[i]!)
      for (const block of m.blocks)
        if ('content' in block && block.content.kind === 'dialogue')
          expect(block.content.text.length, block.key).toBeLessThanOrEqual(400)
      const quiz = m.blocks.find((b) => 'content' in b && b.content.kind === 'quiz')
      expect(quiz, aula.slug).toBeDefined()
      for (const q of aula.quiz.questions) {
        expect(
          q.choices.some((c) => q.correctChoiceIds.includes(c.id)),
          q.id,
        ).toBe(true)
        expect(q.explanation.trim().length, q.id).toBeGreaterThan(20)
      }
      // A resposta certa não fica sempre no mesmo lugar.
      const certas = aula.quiz.questions.map((q) => q.correctChoiceIds[0])
      expect(new Set(certas).size, aula.slug).toBeGreaterThan(1)
      for (const check of checksDa(m)) {
        expect(check.label.length).toBeLessThanOrEqual(200)
        expect((check.hint ?? '').length).toBeLessThanOrEqual(300)
      }
    }
  })

  test('cada aula tem um envio só, na parte de entrega, com o envio em dia', () => {
    for (const aula of AULAS) {
      const m = manifesto(aula)
      const comEnvio = m.sections.filter((s) => s.completion?.blockIds.includes('projeto'))
      expect(comEnvio.map((s) => s.intent)).toEqual(['delivery'])
      expect(comEnvio[0]?.completion?.submissionUpToDate).toBe(true)
      expect(comEnvio[0]?.workspaceKey).toBe('projeto')
    }
  })

  test('os objetivos que rodam o programa são válidos e cabem no prazo da parte', () => {
    for (const aula of AULAS) {
      const exec = TARTARUGA_CHECKS[aula].filter(
        (c) => c.rule.type === 'behavior' || c.rule.type === 'functionReturns',
      )
      expect(exec).toHaveLength(1)
      for (const c of exec) expect(isPythonProjectExecutionRule(c.rule), c.id).toBe(true)
      const total = exec.reduce(
        (s, c) => s + executionRuleBudgetMs(c.rule as Parameters<typeof executionRuleBudgetMs>[0]),
        0,
      )
      expect(total).toBeLessThanOrEqual(EXECUTION_LIMITS.maxSectionWaitMs)
      for (const c of TARTARUGA_CHECKS[aula].filter((x) => !exec.includes(x)))
        expect(StudioPythonStructureRuleSchema.safeParse(c.rule).success, c.id).toBe(true)
      expect(TARTARUGA_CHECKS[aula].filter((c) => c.optional).length).toBe(1)
    }
  })
})

// ── O CPython do Estúdio ─────────────────────────────────────────────────────

/** O analisador do Estúdio usa `ast.parse(..., optimize=0)`: só do Python 3.13 em diante. */
function findPython(): string | undefined {
  for (const command of ['python3', 'python']) {
    try {
      const probe = Bun.spawnSync([command, '-c', 'import sys; print(sys.version_info >= (3, 13))'])
      if (probe.exitCode === 0 && probe.stdout.toString().trim() === 'True') return command
    } catch {
      // sem este comando: tenta o próximo
    }
  }
  return undefined
}
const PYTHON = findPython()
if (!PYTHON) console.warn('[tartaruga] sem Python 3.13+ no PATH: provas com o CPython puladas')

const DRIVER = fileURLToPath(
  new URL('../../../packages/studio/src/python/blocks/areas.differential.py', import.meta.url),
)
function servico(request: Record<string, unknown>) {
  const result = Bun.spawnSync([PYTHON!, '-I', DRIVER], {
    stdin: new TextEncoder().encode(JSON.stringify({ op: 'service', request })),
  })
  if (result.exitCode !== 0) throw new Error(result.stderr.toString())
  const parsed = JSON.parse(result.stdout.toString())
  if (!parsed.ok) throw new Error(parsed.message)
  return parsed
}

/**
 * Os fatos de estrutura do analisador do Estúdio, configurado com os limites do core, como o
 * `verify-python-structure.ts` do Estúdio (é o que o executor usa para conferir os objetivos).
 */
const ANALISADOR = fileURLToPath(
  new URL('../../../packages/studio/src/python/language/analyzer.py', import.meta.url),
)
const LIMITES = fileURLToPath(
  new URL('../../../packages/studio/src/python/language/limits.json', import.meta.url),
)
const ESTRUTURA = [
  'import sys,json,pathlib',
  'namespace={}',
  "exec(compile(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'),sys.argv[1],'exec'),namespace)",
  'request=json.load(sys.stdin)',
  "configured=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))",
  "configured['structure']=request['structure']",
  "service=namespace['PythonLanguageService'](json.dumps(configured))",
  "print(service.request(json.dumps({'operation':'structure','path':'main.py','bytesBase64':request['bytesBase64']})))",
].join('\n')
function estrutura(fonte: string): unknown {
  const result = Bun.spawnSync(
    [PYTHON!, '-I', '-B', '-X', 'utf8', '-c', ESTRUTURA, ANALISADOR, LIMITES],
    {
      stdin: new TextEncoder().encode(
        JSON.stringify({
          structure: STUDIO_PYTHON_STRUCTURE_LIMITS,
          bytesBase64: Buffer.from(fonte).toString('base64'),
        }),
      ),
    },
  )
  if (result.exitCode !== 0) throw new Error(result.stderr.toString())
  const parsed = JSON.parse(result.stdout.toString())
  if (!parsed.ok) throw new Error(parsed.message)
  expect(parsed.diagnostics).toEqual([])
  return parsed.structure
}

const FEATURES = ['turtle-compound-shapes', 'project-missions-v1']
const CODECS = attachPythonResolverOptions(
  orderPythonAuthoringCodecs(PYTHON_TURTLE_CODECS, FEATURES),
  {
    starExports: new Map([['turtle', TURTLE_STAR_EXPORTS]]),
  },
)

function catalogoAtivo() {
  const caminho = fileURLToPath(
    new URL(
      '../../../packages/members/src/infrastructure/config/studio-authoring-catalogs/022e5b54bce19be4a83b90fad0049b8d951e0d88d9e9cdb2eb6a896bf17544d8.json',
      import.meta.url,
    ),
  )
  const dados = JSON.parse(readFileSync(caminho, 'utf8'))
  const mesma = (r: { profileId?: string; releaseId?: string; runtime?: { releaseId: string } }) =>
    (r.runtime?.releaseId ?? r.releaseId) === AMBIENTE_PYTHON_C02.releaseId
  const release = dados.catalog.releases.find(mesma)
  const aprovacao = dados.releases.find(mesma)
  if (!release || !aprovacao) throw new Error('A release Python ativa não está no catálogo')
  expect(aprovacao.runtime.manifestSha256).toBe(AMBIENTE_PYTHON_C02.manifestSha256)
  return { release, aprovacao }
}

function paletaDa(aula: AulaDaTartaruga, approved: ReadonlySet<string>) {
  return selectPythonPalette({
    level: 1,
    allowBlocks: PALETA_DA_TARTARUGA[aula],
    installedExtensions: new Set([EXTENSAO_TURTLE]),
    approvedBlockIds: approved,
    catalog: describePythonCatalog(CODECS),
  })
}

function blocosUsados(
  nodes: readonly PythonVisualNode[],
  out = new Set<string>(),
  opacos: unknown[] = [],
) {
  for (const n of nodes) {
    if (n.kind === 'source') opacos.push(n.node)
    else for (const input of n.inputs) blocosUsados(input.nodes, out.add(n.codecId), opacos)
  }
  return { ids: out, opacos }
}

/** As regras de estrutura sobre os fatos do CPython (o mesmo `switch` do avaliador do core). */
function cumpre(facts: StudioPythonStructureFacts, raw: unknown): boolean {
  const rule = StudioPythonStructureRuleSchema.parse(raw)
  switch (rule.type) {
    case 'usesLoop':
      return facts.usesLoop
    case 'usesConditional':
      return facts.usesConditional
    case 'declaresVariable':
      return facts.assignedNames.includes(rule.name)
    case 'definesFunction':
      return facts.definedFunctions.includes(rule.name)
    case 'callsFunction':
      return facts.callTargets.includes(rule.name)
  }
}

/**
 * Roda o `main.py` com um `turtle` de mentira (posição, direção e os traços) e devolve as
 * configurações do módulo e onde a tartaruga parou.
 */
const TARTARUGA_FALSA = `
import json, math, sys, types
source = sys.stdin.buffer.read().decode('utf-8')
log = {"segments": 0, "dots": 0, "circles": 0}
class Turtle:
    def __init__(self, *a, **k):
        self.x = 0.0; self.y = 0.0; self.h = 0.0
    def forward(self, d):
        self.x += d * math.cos(math.radians(self.h)); self.y += d * math.sin(math.radians(self.h)); log["segments"] += 1
    def back(self, d): self.forward(-d)
    def right(self, a): self.h -= a
    def left(self, a): self.h += a
    def dot(self, *a): log["dots"] += 1
    def circle(self, *a): log["circles"] += 1
    def color(self, *a): pass
    def pensize(self, *a): pass
module = types.ModuleType("turtle")
module.Turtle = Turtle
module.done = lambda: None
sys.modules["turtle"] = module
scope = {"__name__": "__main__"}
exec(compile(source, "main.py", "exec"), scope)
t = scope["t"]
print(json.dumps({"values": {k: v for k, v in scope.items() if k.isupper() and isinstance(v, (int, float, str))},
  "end": [round(t.x, 6), round(t.y, 6), round(t.h % 360, 6)], **log}))
`
function rodar(fonte: string) {
  const result = Bun.spawnSync([PYTHON!, '-I', '-c', TARTARUGA_FALSA], {
    stdin: new TextEncoder().encode(fonte),
  })
  if (result.exitCode !== 0) throw new Error(result.stderr.toString())
  return JSON.parse(result.stdout.toString()) as {
    values: Record<string, number | string>
    end: [number, number, number]
    segments: number
    dots: number
    circles: number
  }
}

describe.skipIf(!PYTHON)('A Tartaruga: os projetos no CPython do Estúdio', () => {
  test.each([
    ...AULAS.flatMap((aula) =>
      (['inicio', 'gabarito'] as const).map(
        (qual) =>
          [
            aula,
            qual,
            PROJETOS_DA_TARTARUGA[aula][qual].fonte,
            projetoTartaruga(aula, qual).files['main.py'],
          ] as const,
      ),
    ),
    [
      'aula-2',
      'demonstracao',
      DEMONSTRACAO_DO_SPINNER.fonte,
      projetoDemonstracaoDoSpinner().files['main.py'],
    ] as const,
  ])('%s %s: o main.py vai aos blocos e volta inteiro, sem o Estúdio reescrever', (aula, _qual, fonte, arquivo) => {
    expect(fonte).not.toContain('\r')
    expect(arquivo).toBe(fonte)
    // A tartaruga tem a forma de tartaruga (sem ela, o Turtle desenha uma seta) e a caneta grossa.
    expect(fonte).toContain('t = turtle.Turtle(shape="turtle")\nt.color(COR)\nt.pensize(3)\n')
    const parsed = servico({ operation: 'parse', path: 'main.py', source: fonte, compilable: true })
    expect(parsed.diagnostics).toEqual([])
    const document = {
      version: 1,
      language: 'python',
      identity: {
        projectId: 'p',
        instanceId: 'i',
        path: 'main.py',
        revision: 'a'.repeat(64),
        generation: 1,
      },
      source: fonte,
      tree: parsed.tree,
      tokens: parsed.tokens,
      diagnostics: parsed.diagnostics,
    } as PythonParsedDocument
    const projection = pythonASTToVisual(parsed.tree, {
      codecs: CODECS,
      officialModules: new Set(['turtle']),
    })
    const { ids, opacos } = blocosUsados(projection.body)
    // Nenhuma linha fica como código solto: tudo vira bloco.
    expect(opacos).toEqual([])
    // Todos os blocos estão na paleta da aula (com as dependências que o Estúdio acrescenta).
    const palette = new Set(
      paletaDa(aula, new Set(catalogoAtivo().aprovacao.blockIds)).entries.map((e) => e.id),
    )
    expect([...ids].filter((id) => !palette.has(id))).toEqual([])
    // O Organizar blocos não muda nada, e os comentários de área já estão no lugar.
    const analysis = analyzePythonModuleAreas(
      parsed.tree,
      projection.body.map((v) => (v.kind === 'block' ? v.codecId : undefined)),
      { starExports: new Map([['turtle', TURTLE_STAR_EXPORTS]]) },
    )
    const plan = planPythonOrganize(analysis)
    expect(plan.order).toEqual(plan.order.map((_, i) => i))
    expect(planPythonAreaMarkers(document, plan.areas).edits).toEqual([])
    // Ida e volta: o programa dos blocos é o mesmo programa.
    const volta = pythonVisualToAST(projection, CODECS)
    expect(servico({ operation: 'render', node: volta }).source).toBe(
      servico({ operation: 'render', node: parsed.tree }).source,
    )
  })

  test.each(
    AULAS,
  )('%s: a entrada reprova e a referência cumpre os objetivos de estrutura', (aula) => {
    const fatos = (fonte: string) => StudioPythonStructureFactsSchema.parse(estrutura(fonte))
    const regras = TARTARUGA_CHECKS[aula].filter(
      (c) => c.rule.type !== 'behavior' && c.rule.type !== 'functionReturns',
    )
    expect(regras.length).toBeGreaterThan(0)
    const inicio = fatos(PROJETOS_DA_TARTARUGA[aula].inicio.fonte)
    const gabarito = fatos(PROJETOS_DA_TARTARUGA[aula].gabarito.fonte)
    for (const c of regras) {
      expect(cumpre(gabarito, c.rule), `${c.id} na referência`).toBe(true)
      if (!c.optional) expect(cumpre(inicio, c.rule), `${c.id} na entrada`).toBe(false)
    }
  })

  test('aula-2: a demonstração cumpre os obrigatórios, e um quadrado ou a virada à direita não mudam isso', () => {
    const fatos = (fonte: string) => StudioPythonStructureFactsSchema.parse(estrutura(fonte))
    const obrigatorias = TARTARUGA_CHECKS['aula-2'].filter(
      (c) => !c.optional && c.rule.type !== 'behavior' && c.rule.type !== 'functionReturns',
    )
    const passa = (fonte: string) => obrigatorias.every((c) => cumpre(fatos(fonte), c.rule))
    expect(passa(DEMONSTRACAO_DO_SPINNER.fonte)).toBe(true)
    // Virar para o outro lado também faz o spinner: a virada não é objetivo.
    expect(passa(DEMONSTRACAO_DO_SPINNER.fonte.replace('t.left(', 't.right('))).toBe(true)
    // Um quadrado (andar e virar no repetir) não passa: falta voltar ao centro e o ponto.
    const quadrado = PROJETOS_DA_TARTARUGA['aula-2'].inicio.fonte.replace(
      't.pensize(3)\n',
      't.pensize(3)\nfor _ in range(4):\n    t.forward(TAMANHO)\n    t.left(90)\n',
    )
    expect(quadrado).toContain('range(4)')
    expect(passa(quadrado)).toBe(false)
  })

  test.each(
    AULAS,
  )('%s: rodando com uma tartaruga de mentira, a execução reprova a entrada e aprova a referência', (aula) => {
    const exec = TARTARUGA_CHECKS[aula].filter((c) => c.rule.type === 'behavior')
    const julgar = (fonte: string) => {
      const run = rodar(fonte)
      return exec.map((c) => {
        if (c.rule.type !== 'behavior' || c.rule.expect.target.kind !== 'value')
          throw new Error('Objetivo de execução inesperado')
        const path = c.rule.expect.target.path
        const observation: ExecutionObservation = {
          id: c.id,
          type: 'behavior',
          final: { found: path in run.values, value: run.values[path] },
        }
        return judgeExecutionObservation(c.rule, observation).passed
      })
    }
    expect(julgar(PROJETOS_DA_TARTARUGA[aula].inicio.fonte).every((p) => !p)).toBe(true)
    expect(julgar(PROJETOS_DA_TARTARUGA[aula].gabarito.fonte).every(Boolean)).toBe(true)
  })

  test('a estrela fecha e o spinner volta ao centro, como os vídeos dizem', () => {
    const estrela = rodar(PROJETOS_DA_TARTARUGA['aula-1'].inicio.fonte)
    expect(estrela.segments).toBe(5)
    expect(Math.abs(estrela.end[0]) + Math.abs(estrela.end[1])).toBeLessThan(1e-3)
    const sete = rodar(PROJETOS_DA_TARTARUGA['aula-1'].gabarito.fonte)
    expect([sete.segments, sete.dots]).toEqual([7, 1])
    expect(Math.abs(sete.end[0]) + Math.abs(sete.end[1])).toBeLessThan(1e-3)
    for (const fonte of [
      PROJETOS_DA_TARTARUGA['aula-2'].gabarito.fonte,
      DEMONSTRACAO_DO_SPINNER.fonte,
    ]) {
      const spinner = rodar(fonte)
      expect([spinner.segments, spinner.dots]).toEqual([12, 6])
      expect(spinner.end.map((v) => Math.abs(v) % 360 < 1e-3 || Math.abs(v - 360) < 1e-3)).toEqual([
        true,
        true,
        true,
      ])
    }
  })

  test('PONTAS: os ímpares maiores que 5 fecham a estrela e passam; 3, 5 e os pares não', () => {
    const regra = TARTARUGA_CHECKS['aula-1'].find((c) => c.id === 'pontas-mudou')!.rule
    for (const pontas of [3, 4, 5, 6, 7, 8, 9, 11]) {
      const run = rodar(
        PROJETOS_DA_TARTARUGA['aula-1'].inicio.fonte.replace('PONTAS = 5', `PONTAS = ${pontas}`),
      )
      const fecha = Math.abs(run.end[0]) + Math.abs(run.end[1]) < 1e-3
      expect(fecha, `PONTAS = ${pontas}`).toBe(pontas % 2 === 1)
      const passou = judgeExecutionObservation(
        regra as Parameters<typeof judgeExecutionObservation>[0],
        {
          id: 'pontas-mudou',
          type: 'behavior',
          final: { found: true, value: pontas },
        },
      ).passed
      expect(passou, `PONTAS = ${pontas}`).toBe(pontas > 5)
    }
  })
})

describe('A Tartaruga: o texto da tela', () => {
  const CADERNO = fileURLToPath(
    new URL('../recursos/a-tartaruga/caderno-conteudo.json', import.meta.url),
  )
  const caderno = JSON.parse(readFileSync(CADERNO, 'utf8')) as {
    paginas: { id: string; items: { kind: string; title?: string; text?: string }[] }[]
  }

  test('os painéis têm nome, nunca "à esquerda" ou "à direita" (os blocos virar são nomes)', () => {
    const textos = [
      ...AULAS.flatMap((a) => [
        ler(`tartaruga-${a}.roteiro.md`),
        ler(`tartaruga-${a}.manifesto.json`),
      ]),
      ler('passo-a-passo.md'),
      readFileSync(CADERNO, 'utf8'),
    ]
    for (const texto of textos) {
      const semBlocos = texto.replace(/virar? (?:à|a) (?:esquerda|direita)|virada à direita/g, '')
      expect(semBlocos.match(/à (?:esquerda|direita)|Python ao lado/g)).toBeNull()
    }
  })

  test('a fala diz em que clicar nos blocos que chegam com valor e minha_funcao', () => {
    const criar = tartarugaAulas[1]!.trechos.find((t) => t.key === 'criar')!
    expect(criar.text).toContain('Clique em valor e escreva REPETICOES, com letras maiúsculas')
    expect(criar.text).toContain('clique em valor e escreva TAMANHO')
    expect(criar.text).toContain('escolha o sinal de dividir')
    expect(criar.text).toContain('NameError')
    const extra = tartarugaAjuda.find((h) => h.key === 'extra')!
    expect(extra.steps.filter((s) => s.includes('minha_funcao')).length).toBe(2)
  })

  test('a página do caderno antes do quiz só pergunta: as respostas ficam para o quiz', () => {
    const prever = caderno.paginas.find((p) => p.id === 'prever')!
    const passos = prever.items.filter((i) => i.kind === 'step')
    expect(passos.length).toBeGreaterThan(0)
    for (const passo of passos) {
      expect(passo.text?.trim().endsWith('?'), passo.title).toBe(true)
      expect(passo.text).not.toMatch(/menor|maior|cor da linha|7 pontas|sete pontas|rosa/i)
    }
  })
})

describe('A Tartaruga: arquivos gerados', () => {
  test('o gerador não muda nada (os arquivos estão em dia)', () => {
    const antes = new Map(
      [
        'passo-a-passo.md',
        'modulos.md',
        'blocos.json',
        'tartaruga-aula-1.debinha.elevenlabs.txt',
        'tartaruga-aula-2.dede.elevenlabs.txt',
        'tartaruga-aula-2-demonstracao.szproject.json',
        ...AULAS.flatMap((a) => [
          `tartaruga-${a}.manifesto.json`,
          `tartaruga-${a}.roteiro.md`,
          `tartaruga-${a}.elevenlabs.txt`,
          `tartaruga-${a}.edicao.json`,
          `tartaruga-${a}.md`,
          `tartaruga-${a}.szproject.json`,
          `tartaruga-${a}-inicio.szproject.json`,
        ]),
      ].map((nome) => [nome, ler(nome)]),
    )
    const result = Bun.spawnSync(
      ['bun', fileURLToPath(new URL('./gerar-tartaruga.ts', import.meta.url))],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    expect(result.exitCode, result.stderr.toString()).toBe(0)
    const mudaram = [...antes].filter(([nome, texto]) => ler(nome) !== texto).map(([n]) => n)
    // Volta ao que estava, para o teste nunca deixar a árvore diferente do commit.
    for (const [nome, texto] of antes)
      if (ler(nome) !== texto) gravarArquivo(`${dir}${nome}`, texto)
    expect(mudaram, 'rode bun docs/aulas-interativas-tecnico/qa/gerar-tartaruga.ts').toEqual([])
  }, 60_000)

  // O caderno confere o caderno-conteudo.json contra a aula real (aula e parte de cada folha, a
  // saída de cada envio) e que cada linha dos programas tem o nome de um bloco do Estúdio. Ele só
  // escreve em tmp/ (fora do git); o PDF é o render à parte, com o Chrome.
  test('o caderno-conteudo.json acompanha a aula e os programas', () => {
    const result = Bun.spawnSync(
      ['bun', fileURLToPath(new URL('../recursos/a-tartaruga/gerar-caderno.ts', import.meta.url))],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    expect(result.exitCode, result.stderr.toString()).toBe(0)
  }, 60_000)
})
