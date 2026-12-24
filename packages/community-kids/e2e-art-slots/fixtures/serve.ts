/**
 * O ensaio de ponta a ponta da vaga de arte (etapa 9 de
 * `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`), com o extra "Meu primeiro desenho
 * no Pinta":
 *
 * - o MEMBERS DE VERDADE, em memória (o mesmo `buildApp` dos testes de integração), com o curso
 *   importado do manifesto do extra pelas rotas do Admin e publicado;
 * - o EXECUTOR DE VERDADE: o adaptador de produção (`createStudioRuntimeChecker`, que monta o
 *   documento com o `server-check` do Estúdio) responde o `POST /v1/check` aqui mesmo, rodando o
 *   `check-objectives.mjs` do studio-runtime no Chromium (o Worker da Cloudflare não roda local);
 * - a PÁGINA com os componentes reais do member-shell (`LessonSections`, `PintaBlockView`,
 *   `StudioBlockView`), falando com `/api/members/*` como o BFF repassa ao gateway.
 *
 * Os vídeos ainda são `plannedVideo`: saem do manifesto antes de importar (a publicação pede a
 * mídia pronta). O conteúdo da aula é o do manifesto; a semente histórica é admitida como
 * documento integral pela mesma API nova de autoria antes da publicação.
 *
 * O segundo curso é o extra do Construtor "Minha primeira peça" (29/11/2026): a Aula 1 tem o bloco
 * de MOLDA (a oficina 3D de verdade, `MoldaBlockView`) que preenche a vaga `minha-peca`, e a Aula 2
 * o Estúdio 3D que recebe a peça como `model3d`. A página abre um curso e uma aula pela busca
 * (`/?curso=peca&aula=2`; sem busca, o do Pinta).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isLearningManifest, manifestoParaDestino } from '@sistemazero/core/learning'
import tailwind from '@tailwindcss/postcss'
import {
  type ExecutionObjectiveRequest,
  judgeExecutionObservation,
  type SectionExecutionRule,
} from '../../../core/src/learning/project-execution'
import { createArtSlotsStorage } from './storage'

const app = resolve(import.meta.dir, '../..')
const root = resolve(app, '../..')

// O members entra por import dinâmico de caminho CALCULADO: o typecheck do Kids (lib ES2022) não
// segue o caminho e não compila o members, que usa a lib mais nova. Os tipos abaixo são só o que o
// ensaio usa.
type MembersApp = { handle(request: Request): Promise<Response> }
type MembersEnv = {
  app: MembersApp
  courses: {
    lessons: { id: string; slug: string; sortOrder: number }[]
    blocks: { id: string; lessonId: string; content: { kind: string; [key: string]: unknown } }[]
  }
  entitlements: unknown
}
const membersDir = resolve(root, 'packages/members')
const { createStudioRuntimeChecker } = (await import(
  resolve(membersDir, 'src/infrastructure/gateways/studio-runtime-checker.ts')
)) as {
  createStudioRuntimeChecker(options: {
    runtimeUrl: string
    runtimeToken: string
    fetchImpl: (url: string | URL, init?: RequestInit) => Promise<Response>
    timeoutMs?: number
  }): unknown
}
const { draftRequest } = (await import(
  resolve(membersDir, 'tests/draft-authoring-helpers.ts')
)) as {
  draftRequest(
    app: MembersApp,
    lessonId: string,
    action: string,
    method?: string,
    body?: unknown,
  ): Promise<Response>
}
const { buildApp, grantLifetime, seedSampleCourse } = (await import(
  resolve(membersDir, 'tests/support/art-slots-current-owned-fixture.ts')
)) as {
  buildApp(options: {
    projectExecutor: unknown
    internalToken: string
    pintaLessonSource: unknown
    pintaLessonModelSource: unknown
    currentOwnedLessonFixture: { accountId: string; sessionId: string; sessionExpiresAt: string }
  }): MembersEnv
  grantLifetime(entitlements: unknown, options: { userId: string; courseRef: string }): unknown
  seedSampleCourse(
    courses: MembersEnv['courses'],
    slug: string,
    status: 'published',
    audience: 'adult',
  ): { lessonIds: string[] }
}
const { createPintaModelAuthoringFixture } = (await import(
  resolve(membersDir, 'tests/fixtures/pinta-model-authoring.ts')
)) as {
  createPintaModelAuthoringFixture(): {
    source: unknown
    bytes(key: string): Uint8Array | undefined
    publish(
      app: MembersApp,
      lessonId: string,
      body: { content: { kind: string; [key: string]: unknown }; draftOnly: true },
      headers: Record<string, string>,
      blockId: string,
    ): Promise<Response>
  }
}
export const CRIANCA = '33333333-3333-4333-8333-333333333333'
const models = createPintaModelAuthoringFixture()
const token = 'ct03-art-slots-fixture-only'
const storage = createArtSlotsStorage(CRIANCA, token, models.bytes)
const ADMIN = {
  'content-type': 'application/json',
  'x-internal-token': token,
  'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
}

// ── O executor: o check-objectives.mjs do studio-runtime, com o Chromium do Playwright ─────────
const runtime = resolve(root, 'packages/studio-runtime/runtime')
const checks = resolve(app, '.cache/art-slots-checks')
mkdirSync(checks, { recursive: true })
const studio = resolve(root, 'packages/studio')
// Page and runtime driver use the Chromium installed for this owning application.
const driver = Bun.resolveSync('playwright-core', dirname(Bun.resolveSync('@playwright/test', app)))
// O jogo 3D importa o three.js do esm.sh, e o executor responde com o three PINADO da imagem
// (`runtime/node_modules/three`). Sem o node_modules do runtime instalado, o do Estúdio (a mesma
// versão; o executor confere), como em `docs/aulas-interativas-tecnico/qa/minha-peca-browser.ts`.
const threeVersion = (
  JSON.parse(readFileSync(resolve(runtime, 'package.json'), 'utf8')) as {
    dependencies: { three: string }
  }
).dependencies.three
const threeDir = existsSync(resolve(runtime, 'node_modules/three'))
  ? resolve(runtime, 'node_modules/three')
  : resolve(studio, 'node_modules/three')
for (const f of readdirSync(runtime))
  if (f.endsWith('.mjs')) {
    let s = readFileSync(resolve(runtime, f), 'utf8')
    if (f === 'check-objectives.mjs')
      s = s.replace("from 'playwright-core'", `from ${JSON.stringify(pathToFileURL(driver).href)}`)
    if (f === 'check-javascript-modules.mjs') {
      const pinned = s.replace(
        /export async function createImageThreeModuleResolver\(\) \{[\s\S]*$/m,
        `export async function createImageThreeModuleResolver() {\n  return createPinnedThreeModuleResolver(${JSON.stringify(threeDir)}, ${JSON.stringify(threeVersion)})\n}\n`,
      )
      if (pinned === s) throw new Error('O resolvedor do three do executor mudou de forma')
      s = pinned
    }
    writeFileSync(resolve(checks, f), s)
  }
const chromium =
  process.env.SZ_CHECK_CHROMIUM ??
  (
    createRequire(resolve(app, 'package.json'))('@playwright/test') as {
      chromium: { executablePath(): string }
    }
  ).chromium.executablePath()
if (!existsSync(chromium))
  throw new Error('Instale o Chromium do Community Kids antes deste ensaio.')
let run = 0
async function localCheck(_url: string | URL, init?: RequestInit): Promise<Response> {
  const body = JSON.parse(String(init?.body)) as {
    mode: 'classic'
    scope: string
    document: string
    objectives: ExecutionObjectiveRequest[]
    screenshots: boolean
  }
  if (body.mode !== 'classic') return Response.json({ ok: false }, { status: 502 })
  const cwd = resolve(checks, `run-${++run}`)
  mkdirSync(cwd, { recursive: true })
  for (const f of readdirSync(checks))
    if (f.endsWith('.mjs')) writeFileSync(resolve(cwd, f), readFileSync(resolve(checks, f)))
  writeFileSync(resolve(cwd, 'game.html'), body.document)
  writeFileSync(
    resolve(cwd, 'check-options.json'),
    JSON.stringify({
      mode: 'classic',
      scope: body.scope,
      kit: false,
      screenshots: false,
      objectives: body.objectives,
      deadlineMs: 90_000,
    }),
  )
  const child = Bun.spawn(['node', resolve(cwd, 'check-objectives.mjs')], {
    cwd,
    env: { ...process.env, SZ_CHECK_CHROMIUM: chromium },
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [code, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
  if (code) {
    console.error('[executor]', stderr)
    return Response.json({ ok: false }, { status: 502 })
  }
  const report = JSON.parse(readFileSync(resolve(cwd, 'check-result.json'), 'utf8')) as {
    observations: { id: string }[]
  }
  return Response.json({
    ok: true,
    results: body.objectives.map((objective) => ({
      id: objective.id,
      ...judgeExecutionObservation(
        objective.rule as SectionExecutionRule,
        report.observations.find((o) => o.id === objective.id) as never,
      ),
    })),
  })
}

// ── O members, com os extras importados e publicados ───────────────────────────────────────────
const env = buildApp({
  internalToken: token,
  currentOwnedLessonFixture: storage.identity,
  pintaLessonSource: storage.source,
  pintaLessonModelSource: models.source,
  projectExecutor: createStudioRuntimeChecker({
    runtimeUrl: 'http://executor.local',
    runtimeToken: 'ensaio',
    fetchImpl: localCheck,
    timeoutMs: 150_000,
  }),
})
const storageRoute = storage.connect(env.app)
// The test teacher is an authenticated internal caller too; keep the real token guard enabled.
const authoringApp: MembersApp = {
  handle(request) {
    const headers = new Headers(request.headers)
    headers.set('x-internal-token', token)
    return env.app.handle(new Request(request, { headers }))
  },
}

/**
 * Prepara o curso de exemplo do helper com as aulas do extra (só os slugs e os blocos dele). O
 * helper traz duas aulas; as que passam disso são cópias da última, nas posições seguintes.
 */
function semearCurso(slug: string, aulas: string[]): Record<string, string> {
  const course = seedSampleCourse(env.courses, slug, 'published', 'adult')
  const ultima = env.courses.lessons.find((l) => l.id === course.lessonIds.at(-1))
  if (!ultima) throw new Error(`Curso sem aulas: ${slug}`)
  for (let i = course.lessonIds.length; i < aulas.length; i++) {
    const id = crypto.randomUUID()
    env.courses.lessons.push({ ...ultima, id, slug: `aula-${i + 1}`, sortOrder: i })
    course.lessonIds.push(id)
  }
  const ids: Record<string, string> = {}
  for (const [index, lessonSlug] of aulas.entries()) {
    const lessonId = course.lessonIds[index]
    const lesson = env.courses.lessons.find((l) => l.id === lessonId)
    if (!lessonId || !lesson) throw new Error(`Curso sem a ${lessonSlug}`)
    lesson.slug = lessonSlug
    // A aula de exemplo do helper traz blocos próprios (um embed antigo, um e-book): a aula do
    // ensaio é só a do manifesto.
    for (let i = env.courses.blocks.length - 1; i >= 0; i--)
      if (env.courses.blocks[i]?.lessonId === lessonId) env.courses.blocks.splice(i, 1)
    ids[lessonSlug] = lessonId
  }
  grantLifetime(env.entitlements, { userId: CRIANCA, courseRef: slug })
  return ids
}

/** Os exemplos de projeto do bloco de Estúdio (o "ver a solução" de cada parte do Admin). */
type ExemplosDoEstudio = {
  version: 1
  examples: Record<string, unknown>
  sections: Record<string, { entryExampleId: string; solutionExampleId: string }>
}

/**
 * Os exemplos do Estúdio só das partes que ficaram: o manifesto recusa exemplo de parte que não
 * existe e exemplo que nenhuma parte usa.
 */
function semExemplosDePartesFora<B extends { content?: { kind?: string } }>(
  block: B,
  partes: Set<string>,
): B {
  const content = block.content as { kind?: string; projectExamples?: ExemplosDoEstudio }
  const registro = content?.projectExamples
  if (content?.kind !== 'studio' || !registro) return block
  const sections = Object.fromEntries(
    Object.entries(registro.sections).filter(([key]) => partes.has(key)),
  )
  const usados = new Set(
    Object.values(sections).flatMap((s) => [s.entryExampleId, s.solutionExampleId]),
  )
  const examples = Object.fromEntries(
    Object.entries(registro.examples).filter(([id]) => usados.has(id)),
  )
  return { ...block, content: { ...content, projectExamples: { ...registro, examples, sections } } }
}

/**
 * Importa o manifesto da aula pelas rotas do Admin e publica. Saem os vídeos (`plannedVideo`), a
 * parte que só pedia o vídeo (critério vazio não publica) e a parte que pede um quiz (esta página
 * não desenha quiz, e ele não é o que o ensaio confere). `manter` guarda blocos fora das partes.
 */
async function importarEPublicar(options: {
  slug: string
  lessonSlug: string
  lessonId: string
  manifesto: string
  manter?: string[]
}) {
  const authored = JSON.parse(readFileSync(resolve(root, options.manifesto), 'utf8')) as {
    blocks: { key: string; plannedVideo?: string; content?: { kind?: string } }[]
    sections: Record<string, unknown>[]
  }
  const videos = new Set(authored.blocks.filter((b) => 'plannedVideo' in b).map((b) => b.key))
  const quizzes = new Set(
    authored.blocks.filter((b) => b.content?.kind === 'quiz').map((b) => b.key),
  )
  const partes = authored.sections
    .map((s) => {
      const completion = s.completion as { blockIds: string[] }
      return {
        ...s,
        blockKeys: (s.blockKeys as string[]).filter((k) => !videos.has(k)),
        completion: { ...completion, blockIds: completion.blockIds.filter((k) => !videos.has(k)) },
      }
    })
    .filter(
      (s) => s.completion.blockIds.length > 0 && !s.completion.blockIds.some((k) => quizzes.has(k)),
    )
  const usados = new Set(partes.flatMap((s) => s.blockKeys as string[]))
  const semVideos = {
    ...authored,
    blocks: authored.blocks
      .filter((b) => usados.has(b.key) || (options.manter ?? []).includes(b.key))
      .map((b) =>
        semExemplosDePartesFora(
          b,
          new Set(partes.map((s) => (s as Record<string, unknown>).key as string)),
        ),
      ),
    sections: partes,
  }
  if (!isLearningManifest(semVideos))
    throw new Error(`Manifesto sem vídeos inválido: ${options.manifesto}`)
  const document = manifestoParaDestino(semVideos, {
    courseSlug: options.slug,
    lessonSlug: options.lessonSlug,
  })
  const { importedLearningId } = await import(
    resolve(membersDir, 'src/domain/learning/learning-import.ts')
  )
  for (const block of document.blocks) {
    if (!('content' in block) || block.content.kind !== 'pinta') continue
    const attached = await models.publish(
      authoringApp,
      options.lessonId,
      { content: block.content, draftOnly: true },
      {},
      importedLearningId(options.lessonId, 'block', block.key),
    )
    if (attached.status !== 200) throw new Error(`Modelo completo: ${await attached.text()}`)
  }
  const admin = (action: string, body: unknown) =>
    env.app.handle(
      new Request(`http://localhost/members/admin/lessons/${options.lessonId}/${action}`, {
        method: 'POST',
        headers: ADMIN,
        body: JSON.stringify(body),
      }),
    )
  const preview = await admin('import-preview', { document, mode: 'preserve' })
  const proposal = (await preview.json()) as { fingerprint: string }
  if (preview.status !== 200) throw new Error(`Prévia da importação: ${JSON.stringify(proposal)}`)
  const applied = await admin('import-learning', {
    document,
    mode: 'preserve',
    expectedFingerprint: proposal.fingerprint,
    operationId: crypto.randomUUID(),
  })
  if (applied.status !== 200) throw new Error(`Importação: ${await applied.text()}`)
  const draft = (await (await draftRequest(authoringApp, options.lessonId, '')).json()) as {
    revision: number
  }
  const published = await draftRequest(authoringApp, options.lessonId, '/publish', 'POST', {
    expectedRevision: draft.revision,
    operationId: crypto.randomUUID(),
    readyVideoIds: [],
  })
  if (published.status !== 200)
    throw new Error(`Publicação de ${options.manifesto}: ${await published.text()}`)
}

// O extra do Faísca "Meu primeiro desenho no Pinta": o Pinta e o Estúdio na mesma aula.
const slug = 'jornada-faisca-extra-2-adulto'
const pinta = semearCurso(slug, ['aula-1'])
const lessonId = pinta['aula-1'] as string
await importarEPublicar({
  slug,
  lessonSlug: 'aula-1',
  lessonId,
  manifesto:
    'docs/aulas-interativas/arquivados/meu-primeiro-desenho-no-pinta/meu-desenho-aula-1.manifesto.json',
  manter: ['desenho', 'projeto'],
})

// O extra do Construtor "Minha primeira peça": a Aula 1 (Molda) precisa estar PUBLICADA antes de
// a Aula 2 (Estúdio) publicar, porque a conferência das vagas do curso lê os blocos publicados; e
// a Aula 2 existe antes da importação (o seed do helper já traz a segunda aula).
const pecaSlug = 'jornada-construtor-extra-3-adulto'
const peca = semearCurso(pecaSlug, ['aula-1', 'aula-2'])
for (const lessonSlug of ['aula-1', 'aula-2'])
  await importarEPublicar({
    slug: pecaSlug,
    lessonSlug,
    lessonId: peca[lessonSlug] as string,
    manifesto: `packages/community-kids/e2e-art-slots/fixtures/molda-course/minha-peca-${lessonSlug}.manifesto.json`,
  })

// O extra do Construtor "O Jogo do Meu Jeito" (reescrito em 29/11/2026): as Aulas 2 e 3 desenham a
// nave no Pinta (cadeia `meu-jeito-nave`; a 3 preenche a vaga `minha-nave`) e a Aula 6 a põe no
// jogo (cadeia `o-jogo-do-meu-jeito`, vaga em `add`). As aulas entram e PUBLICAM em ordem: a
// conferência das vagas recusa a Aula 6 antes de a Aula 3 (que preenche a vaga) estar publicada.
const jeitoSlug = 'o-jogo-do-meu-jeito'
const jeitoAulas = ['aula-01', 'aula-02', 'aula-03', 'aula-04', 'aula-05', 'aula-06']
const jeito = semearCurso(jeitoSlug, jeitoAulas)
for (const lessonSlug of jeitoAulas)
  await importarEPublicar({
    slug: jeitoSlug,
    lessonSlug,
    lessonId: jeito[lessonSlug] as string,
    manifesto: `docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-${lessonSlug}.manifesto.json`,
  })

/**
 * O gabarito do bloco de Estúdio da Aula 6: a solução da parte "A nave animada" nos exemplos do
 * próprio manifesto (o projeto da etapa `nave-animada`, com a nave de exemplo nos materiais; a
 * página troca os materiais pelos da criança).
 */
const gabaritoJeito = (() => {
  const manifesto = JSON.parse(
    readFileSync(
      resolve(
        root,
        'docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-06.manifesto.json',
      ),
      'utf8',
    ),
  ) as { blocks: { key: string; content?: { projectExamples?: ExemplosDoEstudio } }[] }
  const exemplos = manifesto.blocks.find((b) => b.key === 'projeto')?.content?.projectExamples
  const solucao = exemplos?.examples[exemplos.sections['animar-nave']?.solutionExampleId ?? '']
  if (!solucao) throw new Error('A Aula 6 do Meu Jeito ficou sem a solução de "A nave animada"')
  return JSON.stringify(solucao)
})()

/** Os cursos de várias aulas que a página abre pela busca (`/?curso=peca&aula=2`). */
const CURSOS: Record<string, { slug: string; ids: Record<string, string>; gabarito: string }> = {
  peca: { slug: pecaSlug, ids: peca, gabarito: '/gabarito-peca.json' },
  jeito: { slug: jeitoSlug, ids: jeito, gabarito: '/gabarito-jeito.json' },
}

/** O curso e a aula que a página abre (`/?curso=jeito&aula=03`; sem busca, o do Pinta). */
function fixtureDe(search: URLSearchParams) {
  const curso = CURSOS[search.get('curso') ?? '']
  if (curso) {
    const id = curso.ids[`aula-${search.get('aula') ?? '1'}`]
    if (!id) return null
    return {
      slug: curso.slug,
      lessonId: id,
      viewerId: CRIANCA,
      regularSessionId: storage.identity.sessionId,
      lessons: curso.ids,
      gabarito: curso.gabarito,
    }
  }
  return { slug, lessonId, viewerId: CRIANCA, regularSessionId: storage.identity.sessionId }
}

/**
 * Os workers do Molda (`new Worker(new URL('./x.worker.ts', import.meta.url))`): o `Bun.build`
 * deixa a URL como está, então o navegador os pede ao lado do `/client.js`. Cada um vira um bundle
 * próprio na primeira vez que é pedido, como o empacotador do Next faria.
 */
const workerDir = resolve(root, 'packages/molda/src/workers')
const workers = new Map<string, Promise<string | null>>()
function workerBundle(name: string): Promise<string | null> {
  let pending = workers.get(name)
  if (!pending) {
    pending = (async () => {
      if (!/^[A-Za-z]+\.worker\.ts$/.test(name) || !existsSync(resolve(workerDir, name)))
        return null
      const built = await Bun.build({
        entrypoints: [resolve(workerDir, name)],
        target: 'browser',
        format: 'esm',
        define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      })
      if (!built.success) throw new Error(built.logs.join('\n'))
      const out = built.outputs.find((output) => output.path.endsWith('.js'))
      return out ? out.text() : null
    })()
    workers.set(name, pending)
  }
  return pending
}

/** O gabarito da Aula 2 (o projeto do Admin, com o foguete de exemplo nos materiais). */
const gabaritoPeca = resolve(
  root,
  'packages/community-kids/e2e-art-slots/fixtures/molda-course/minha-peca-aula-2.szproject.json',
)

// ── A página: CSS do app, o bundle do player e o repasse das rotas do BFF ──────────────────────
const postcss = createRequire(Bun.resolveSync('@tailwindcss/postcss', app))('postcss')
const cssPath = resolve(app, 'src/app/globals.css')
const styles = await postcss([tailwind()]).process(await Bun.file(cssPath).text(), {
  from: cssPath,
})
const bundle = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'client.tsx')],
  target: 'browser',
  define: { 'process.env': JSON.stringify({ NODE_ENV: 'production' }) },
})
if (!bundle.success) throw new Error(bundle.logs.join('\n'))
const js = bundle.outputs.find((output) => output.path.endsWith('.js'))
const css = bundle.outputs.find((output) => output.path.endsWith('.css'))
if (!js) throw new Error('Bundle do ensaio ausente')

async function repassar(request: Request, path: string): Promise<Response> {
  const url = new URL(request.url)
  let upstream = `/members/${path.slice('/api/members/'.length)}`
  let method = request.method
  // O BFF chama a navegação e o progresso com PUT no members (`routes/learning.ts`).
  if (method === 'POST' && /\/(navigation|learning-progress)$/.test(upstream)) method = 'PUT'
  const search = new URLSearchParams(url.search)
  if (upstream.endsWith('/studio-context')) search.set('audience', 'adult')
  const query = search.toString()
  upstream += query ? `?${query}` : ''
  const response = await env.app.handle(
    new Request(`http://localhost${upstream}`, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-auth-user-id': CRIANCA,
        'x-internal-token': token,
      },
      ...(method === 'GET' || method === 'HEAD' ? {} : { body: await request.text() }),
    }),
  )
  const text = await response.text()
  // Como o BFF: resposta sem corpo vira `{ok}` (`routes/learning.ts`).
  return new Response(text || JSON.stringify({ ok: response.status === 200 }), {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  })
}

Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.env.ART_SLOTS_PORT ?? 5207),
  idleTimeout: 180,
  async fetch(request) {
    const path = new URL(request.url).pathname
    const stored = await storageRoute(request)
    if (stored) return stored
    if (path === '/client.js') return new Response(js)
    if (path === '/app.css')
      return new Response(styles.css, { headers: { 'Content-Type': 'text/css' } })
    if (path === '/studio.css')
      return new Response(css ?? '', { headers: { 'Content-Type': 'text/css' } })
    if (path === '/fixture.json') {
      const fixture = fixtureDe(new URL(request.url).searchParams)
      return fixture ? Response.json(fixture) : new Response('Not found', { status: 404 })
    }
    if (path === '/gabarito-peca.json') return new Response(Bun.file(gabaritoPeca))
    if (path === '/gabarito-jeito.json')
      return new Response(gabaritoJeito, { headers: { 'Content-Type': 'application/json' } })
    if (path.endsWith('.worker.ts')) {
      const worker = await workerBundle(path.slice(1))
      return worker
        ? new Response(worker, { headers: { 'Content-Type': 'text/javascript' } })
        : new Response('Not found', { status: 404 })
    }
    if (path.startsWith('/api/members/')) return repassar(request, path)
    if (path.startsWith('/api/')) return Response.json({})
    if (path === '/favicon.ico') return new Response(null, { status: 204 })
    if (path.startsWith('/studio-sounds/'))
      return new Response(Bun.file(resolve(app, 'public', path.slice(1))))
    if (path !== '/') return new Response('Not found', { status: 404 })
    return new Response(
      `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="sz-session" content="${storage.identity.sessionId}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/studio.css"></head><body><div id="root"></div><script type="module" src="/client.js"></script></body></html>`,
      { headers: { 'Content-Type': 'text/html' } },
    )
  },
})
console.log('Art slots fixture ready')
