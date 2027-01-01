/**
 * Uma parte de aula da Cena Viva (trilha de jogos do Explorador) no player de verdade, sem login. Serve
 * para conferir a atividade como a criança a vê e para capturar a tela dos vídeos
 * (`scripts/cursos/estudio/captura-explorador.mjs`).
 *
 *   bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
 *   http://127.0.0.1:5208/?curso=o-robo-explorador&parte=passo-1
 *
 * `aula` (1), `etapa` (o projeto depois do passo N), `codigo` (o projeto deste código da Cena Viva),
 * `visto` (0 a 1: o tanto do vídeo da parte), `feitos` (quantos passos do pé já estão feitos) e
 * `pronta=1` são opcionais. Na parte de desenhar, `desenho=pixel` abre o desenho em quadradinhos e
 * `desenho=molda` troca o Pinta pelo Molda. Sem eles, o Estúdio abre com o projeto do manifesto. O Verificar projeto usa as regras
 * do manifesto e o avaliador de verdade.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import {
  lessonCompletionRequirements,
  lessonObjectiveView,
  publicInteractiveBlock,
  type SectionStep,
  sectionProgressView,
  videoCoverageAnswers,
} from '@sistemazero/core/learning'
import { GET as figura } from '@sistemazero/member-shell/server/lesson-visuals'
import {
  CURSOS,
  etapasDoCurso,
} from '../../../../../docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva'
import { projetoCenaViva } from '../../../../../docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva'
import { pintaAssetToWire } from '../../../../pinta/src/assets'
import { createPixelSpriteAsset } from '../../../../pinta/src/core/projectConfig'
import { evaluateStudioProjectStructure } from '../../../../studio/src/blockly/projectCheckAuthoring'
import { loadKidsBrowserFonts } from '../../../tests/fixtures/kids-browser-fonts.mjs'

// biome-ignore lint/suspicious/noExplicitAny: os manifestos são lidos como estão no disco.
type Solto = any
interface Pedido {
  curso: string
  aula: number
  parte: string
  etapa?: number
  codigo?: string
  /** O tanto do vídeo já visto, de 0 a 1. Os manifestos não trazem o vídeo: sem isto ele não aparece. */
  visto?: number
  /** Quantos passos da parte já estão feitos. */
  feitos?: number
  pronta?: boolean
  /** Na parte de desenhar: o desenho em quadradinhos, ou o Molda no lugar do Pinta. */
  desenho?: string
}
const REVISAO = '99999999-9999-4999-8999-999999999999'
/** Um só para o servidor inteiro: o player relê a aula, e o desenho não pode trocar de identidade. */
const DESENHO_EM_PIXEL = pintaAssetToWire(
  createPixelSpriteAsset({ name: 'meu-heroi', frameSize: 32, now: 0 }),
)
const ENVIO = /_NOT_SUBMITTED$/
const app = resolve(import.meta.dir, '../../..')
const pasta = resolve(app, '../../docs/aulas-interativas/explorador/criacao-de-jogos')
/** O id da aula leva o pedido inteiro: o player relê a aula por ele. */
const idDe = (p: Pedido) => Buffer.from(JSON.stringify(p)).toString('base64url')
const pedidoDe = (id: string): Pedido => JSON.parse(Buffer.from(id, 'base64url').toString('utf8'))
const manifesto = (p: Pedido): Solto => {
  const curso = CURSOS.find((c) => c.slug === p.curso)
  if (!curso || !Number.isInteger(p.aula)) throw new Error(`Curso desconhecido: ${p.curso}`)
  const m = JSON.parse(
    readFileSync(join(pasta, curso.slug, `aula-${p.aula}.manifesto.json`), 'utf8'),
  )
  const projeto = m.blocks.find((b: Solto) => b.key === 'projeto')
  if (p.codigo) projeto.content.initialProject = projetoCenaViva(p.curso, curso.titulo, p.codigo)
  else if (p.etapa !== undefined)
    projeto.content.initialProject = etapasDoCurso(curso)[p.etapa] ?? projeto.content.initialProject
  const arte = m.blocks.find((b: Solto) => b.content?.kind === 'pinta')
  if (arte && p.desenho === 'pixel')
    arte.content = {
      ...arte.content,
      allowTools: undefined,
      initialAsset: DESENHO_EM_PIXEL,
    }
  if (arte && p.desenho === 'molda')
    arte.content = {
      kind: 'molda',
      purpose: 'submission',
      start: { kind: 'empty' },
      modelName: 'minha-peca',
      allowTools: 'basic',
      maxTriangles: 2000,
      artSlot: { name: 'minha-peca' },
    }
  return m
}
function lerAula(p: Pedido): Solto {
  const m = manifesto(p)
  const s = m.sections.find((x: Solto) => x.key === p.parte) ?? m.sections[0]
  const comVideo = (b: Solto): Solto =>
    p.visto === undefined || b.content || !String(b.key).startsWith('video')
      ? b
      : { ...b, content: { kind: 'video', provider: 'file', src: '/sem-video.webm' } }
  const blocks = m.blocks
    .map(comVideo)
    .filter((b: Solto) => b.content && (s.blockKeys.includes(b.key) || b.key === s.workspaceKey))
    .map((b: Solto, sortOrder: number) => ({
      id: b.key,
      kind: b.content.kind,
      sortOrder,
      blockRevision: 'r'.repeat(32),
      content: b.content.kind === 'interactive' ? publicInteractiveBlock(b.content) : b.content,
    }))
  const blockIds: string[] = blocks.map((b: Solto) => b.id)
  const checks = s.completion.projectChecks
  const pedidos: string[] = s.completion.blockIds.filter((x: string) => blockIds.includes(x))
  // Os passos da parte, como o members manda: enviar é o último.
  const steps: SectionStep[] = [
    ...lessonCompletionRequirements({
      completed: false,
      blocks: blocks
        .filter((b: Solto) => pedidos.includes(b.id))
        .map((b: Solto) =>
          b.kind === 'interactive' ? { ...b, content: { ...b.content, required: true } } : b,
        ),
      videoBlockIds: pedidos,
    }).map((r) => ({ kind: r.reason, text: r.action, done: r.complete, blockId: r.blockId })),
    ...(checks
      ? [
          {
            kind: 'project-check' as const,
            text: 'Cumpra os objetivos e verifique o seu projeto',
            done: false,
          },
        ]
      : []),
  ]
    .sort((a, b) => Number(ENVIO.test(a.kind)) - Number(ENVIO.test(b.kind)))
    .map((passo, i) => ({ ...passo, done: i < (p.feitos ?? 0) }))
  const videos = blocks.filter((b: Solto) => b.kind === 'video')
  return {
    learningProgress: {
      sectionId: s.key,
      blocks: videos.map((b: Solto) => ({
        blockId: b.id,
        revision: b.blockRevision,
        positionSeconds: null,
        answers: videoCoverageAnswers({ duration: 100, ranges: [[0, (p.visto ?? 0) * 100]] }),
        hintsUsed: 0,
        attemptsCount: 0,
        result: null,
        updatedAt: '2026-12-25T10:00:00.000Z',
      })),
    },
    sectionProgress: sectionProgressView(
      REVISAO,
      [{ id: s.key, title: s.title }],
      new Set(p.pronta ? [s.key] : []),
      new Map([[s.key, steps.filter((passo) => !passo.done)]]),
      { steps: new Map([[s.key, steps]]) },
    ),
    id: idDe(p),
    slug: `aula-${p.aula}`,
    title: m.title,
    courseSlug: 'ensaio',
    moduleId: 'modulo',
    estimatedMinutes: null,
    completed: false,
    positionSeconds: null,
    attachments: [],
    structureRevision: REVISAO,
    blocks,
    sections: [
      {
        id: s.key,
        title: s.title,
        objective: s.objective,
        externalTool: null,
        blockIds,
        workspaceBlockId: s.workspaceKey,
        completion: {
          version: 1,
          blockIds: pedidos,
          ...(checks ? { projectChecks: checks.map(lessonObjectiveView) } : {}),
        },
      },
    ],
  }
}

const req = createRequire(join(app, 'package.json'))
const postcss = createRequire(req.resolve('@tailwindcss/postcss'))('postcss')
const cssPath = join(app, 'src/app/globals.css')
const out = join(tmpdir(), 'sz-aula-cena-viva')
mkdirSync(out, { recursive: true })
const [css, fonts, build] = await Promise.all([
  postcss([req('@tailwindcss/postcss')({ base: app })]).process(readFileSync(cssPath, 'utf8'), {
    from: cssPath,
  }),
  loadKidsBrowserFonts(),
  Bun.build({
    entrypoints: [join(import.meta.dir, 'entry.tsx')],
    target: 'browser',
    outdir: out,
    naming: { entry: 'fixture.[ext]', asset: '[name].[ext]' },
    define: { 'process.env': '{"NODE_ENV":"production"}' },
  }),
])
if (!build.success) throw new Error(build.logs.join('\n'))
const doBundle = join(out, 'fixture.css')
const estilo = fonts.css + css.css + (existsSync(doBundle) ? readFileSync(doBundle, 'utf8') : '')
const pagina =
  '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="x"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>'

const port = Number(process.env.PORT ?? 5208)
Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(r) {
    const u = new URL(r.url)
    const p = u.pathname
    const doPlayer = /^\/api\/members\/(?:courses\/ensaio\/)?lessons\/([\w-]+)/.exec(p)?.[1]
    if (p === '/aula.json') {
      const q = u.searchParams
      return Response.json(
        lerAula({
          curso: q.get('curso') ?? 'o-robo-explorador',
          aula: Number(q.get('aula') ?? 1),
          parte: q.get('parte') ?? 'passo-1',
          ...(q.has('etapa') ? { etapa: Number(q.get('etapa')) } : {}),
          ...(q.has('codigo') ? { codigo: q.get('codigo') ?? '' } : {}),
          ...(q.has('visto') ? { visto: Number(q.get('visto')) } : {}),
          ...(q.has('feitos') ? { feitos: Number(q.get('feitos')) } : {}),
          ...(q.has('pronta') ? { pronta: true } : {}),
          ...(q.has('desenho') ? { desenho: q.get('desenho') ?? '' } : {}),
        }),
      )
    }
    if (p.startsWith('/api/lesson-visuals/'))
      return figura(r, { params: Promise.resolve({ name: p.slice(20) }) })
    if (doPlayer && p.endsWith('/project-check') && r.method === 'POST') {
      const { project } = (await r.json()) as Solto
      const m = manifesto(pedidoDe(doPlayer))
      const s = m.sections.find((x: Solto) => x.key === p.split('/sections/')[1]?.split('/')[0])
      const results = s.completion.projectChecks.map((c: Solto) => ({
        id: c.id,
        passed: evaluateStudioProjectStructure(c.rule, project),
        optional: c.optional,
      }))
      return Response.json({
        passed: results.every((x: Solto) => x.passed || x.optional),
        results: results.map(({ id, passed }: Solto) => ({ id, passed })),
      })
    }
    if (doPlayer && p.endsWith('/studio-context')) {
      const { initialProject, level, allowBlocks, allowedModes, allowLevelReveal, chain } =
        manifesto(pedidoDe(doPlayer)).blocks.find((b: Solto) => b.key === 'projeto').content
      return Response.json({
        id: 'a'.repeat(64),
        blockId: 'projeto',
        lessonId: doPlayer,
        bound: true,
        configuration: {
          initialProject,
          level,
          allowBlocks,
          allowedModes,
          allowLevelReveal,
          chain,
        },
      })
    }
    if (doPlayer && r.method === 'GET' && p.endsWith(doPlayer))
      return Response.json(lerAula(pedidoDe(doPlayer)))
    // O resto da API não existe aqui: nada é salvo.
    if (p.startsWith('/api/'))
      return r.method === 'GET'
        ? Response.json({})
        : Response.json({ error: { code: 'SO_CONFERENCIA' } }, { status: 503 })
    if (p === '/style.css') return new Response(estilo, { headers: { 'content-type': 'text/css' } })
    const letra = fonts.assets.get(p)
    if (letra) return new Response(letra)
    for (const base of [out, join(app, 'public')]) {
      const arquivo = join(base, p)
      if (extname(p) && arquivo.startsWith(base) && existsSync(arquivo))
        return new Response(Bun.file(arquivo))
    }
    if (extname(p)) return new Response(null, { status: 404 })
    return new Response(pagina, { headers: { 'content-type': 'text/html' } })
  },
})
console.log(`http://127.0.0.1:${port}/?curso=o-robo-explorador&parte=passo-1`)
