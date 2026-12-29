import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import {
  type ActivityPlayerView,
  RecordActivityInteractionCommandSchema,
} from '@sistemazero/core/activity-attempts'
import {
  createFaiscaGameState,
  FAISCA_TRAILS,
  jogadaCertaDoCon,
} from '@sistemazero/core/activity-games'
import { createFaiscaFinancasAvancadoManifest } from '@sistemazero/core/activity-games/catalog-decisoes'
import { createFaiscaFinancasIntermediarioManifest } from '@sistemazero/core/activity-games/catalog-planejamento'
import {
  createExploradorAvancadoManifest,
  createExploradorBasicoManifest,
  createExploradorIntermediarioManifest,
  createFaiscaAvancadoManifest,
  createFaiscaBasicoManifest,
  createFaiscaIntermediarioManifest,
} from '@sistemazero/core/activity-games/manifests'
import { createFaiscaFinancasBasicoManifest } from '@sistemazero/core/activity-games/manifests-financas'
import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  createMissaoSaberDraft,
  MISSAO_SABER_PILOT_ACTIVITIES,
} from '@sistemazero/core/activity-interactions/pilot'
import {
  ActivityPublicationContentSchema,
  diagnoseActivityDraft,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '@sistemazero/core/activity-manifests'
import tailwind from '@tailwindcss/postcss'
import {
  manifestoDoSimulado,
  simuladoDoArquitetoDeTeste,
  simuladoDoConstrutorDeTeste,
  simuladoDoInventorDeTeste,
  simuladoDoRealizadorDeTeste,
  simuladoDoVisionarioDeTeste,
  simuladoPublicado,
  type TentativaDoSimulado,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import { FONTE as baloo } from '../../../studio/src/official-extensions/gameUiFonts/baloo2'
import { FONTE as nunito } from '../../../studio/src/official-extensions/gameUiFonts/nunito'
import { playerView } from '../fixtures/activity-player-view'

// Somente ensaio visual em loopback. A prova de persistência real está no harness SQL do Members.
const app = resolve(import.meta.dir, '../..')
const workspace = resolve(app, '../..')
const postcss = createRequire(Bun.resolveSync('@tailwindcss/postcss', app))('postcss')
const cssPath = resolve(app, 'src/app/globals.css')
const [bundle, styles] = await Promise.all([
  Bun.build({
    entrypoints: [resolve(import.meta.dir, 'activity-interactive-preview.tsx')],
    target: 'browser',
    minify: true,
    define: { 'process.env': '{"NODE_ENV":"production"}' },
    // A abertura e a trilha da Faísca usam next/link: fora do Next, um <a> comum basta.
    plugins: [
      {
        name: 'next-link-preview',
        setup(build) {
          build.onResolve({ filter: /^next\/link$/ }, () => ({
            path: resolve(import.meta.dir, 'next-link-preview.tsx'),
          }))
        },
      },
    ],
  }),
  postcss([tailwind()]).process(await Bun.file(cssPath).text(), { from: cssPath }),
])
if (!bundle.success || !bundle.outputs[0]) throw new Error(bundle.logs.join('\n'))
const javascript = await bundle.outputs[0].text()
const sessions = new Map<
  string,
  { view: ActivityPlayerView; definitions: Map<string, ActivityInteractionDefinition> }
>()
// Os 13 jogos da Faísca (`?jogo=1` a `?jogo=13`), do mesmo manifesto 02 que vai ao Admin: o Básico,
// o Intermediário com `&nivel=intermediario` ou o Avançado com `&nivel=avancado`. `&rodada=3` abre
// direto na rodada 3 (o cartão).
// Os 32 jogos do Explorador Básico: `&perfil=explorador` (`?jogo=1` a `?jogo=32`); os do
// Intermediário: `&perfil=explorador&nivel=intermediario`; Avançado: `&perfil=explorador&nivel=avancado`.
// Os 14 jogos do conteúdo do ano do Construtor, nos três níveis: `&perfil=construtor` (`?jogo=26` a
// `?jogo=39`), da última parte de importação de cada biblioteca. `&etapa=quadro|registro|cartas` abre
// a rodada já nessa etapa, com o que vem antes dela pronto.
/** O manifesto do Explorador, enquanto os jogos chegam (sem nenhum, o manifesto não fecha). */
function exploradorManifest(criar: () => ReturnType<typeof createExploradorBasicoManifest>) {
  try {
    return criar()
  } catch {
    return null
  }
}
/** A jogada do Construtor até a etapa pedida, já guardada, para ver o teclado e as cartas do fim. */
function naEtapa(
  etapa: string | null,
  stepId: string,
  definitions: ReadonlyMap<string, ActivityInteractionDefinition>,
): NonNullable<ActivityPlayerView['interactions']> {
  const definition = definitions.get(stepId)
  if (!etapa || definition?.kind !== 'faisca_game') return []
  const { config, solution } = definition
  if (config.mechanic !== 'aula_con_ano' || solution.mechanic !== 'aula_con_ano') return []
  const certa = jogadaCertaDoCon(config, solution)
  const inicio = createFaiscaGameState(config)
  if (!certa || inicio.play.mechanic !== 'aula_con_ano') return []
  const state = {
    ...inicio,
    play: {
      ...inicio.play,
      antes: certa.antes,
      valores: etapa === 'quadro' ? inicio.play.valores : certa.valores,
      registro: etapa === 'cartas' ? certa.registro : inicio.play.registro,
    },
  }
  return [
    {
      stepId,
      state,
      withSupport: false,
      recordedAt: new Date().toISOString(),
      ...evaluateActivityInteraction(definition, state),
    },
  ]
}
const construtorManifest = (parte: string) =>
  ActivityManifestSchema.parse(
    JSON.parse(
      readFileSync(
        resolve(
          workspace,
          `docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/importacao/matematica-construtor-${parte}.json`,
        ),
        'utf8',
      ),
    ),
  )
const faiscaManifests = {
  basico: createFaiscaBasicoManifest(),
  intermediario: createFaiscaIntermediarioManifest(),
  avancado: createFaiscaAvancadoManifest(),
  explorador: exploradorManifest(createExploradorBasicoManifest),
  'explorador-intermediario': exploradorManifest(createExploradorIntermediarioManifest),
  'explorador-avancado': exploradorManifest(createExploradorAvancadoManifest),
  construtor: construtorManifest('basico-05'),
  'construtor-intermediario': construtorManifest('intermediario-06'),
  'construtor-avancado': construtorManifest('avancado-04'),
  'financas-basico': createFaiscaFinancasBasicoManifest(),
  'financas-avancado': createFaiscaFinancasAvancadoManifest(),
  'financas-intermediario': createFaiscaFinancasIntermediarioManifest(),
}
// Digitação e Oficina de Ideias, nas sete faixas: `&materia=digitacao&perfil=visionario&nivel=avancado`
// (`?jogo=1` a `?jogo=3`), do manifesto publicado; `&nivel=final` é o desafio da trilha.
const praticas = new Map<string, ReturnType<typeof ActivityManifestSchema.parse>>()
function manifestoDaPratica(chave: string) {
  const [, materia, faixa, nivel] = DA_PRATICA.exec(chave) ?? []
  if (!materia) return null
  const pronto =
    praticas.get(chave) ??
    ActivityManifestSchema.parse(
      JSON.parse(
        readFileSync(
          resolve(
            workspace,
            'docs/aulas-interativas',
            faixa ?? '',
            nivel === 'final'
              ? `${materia}/avaliacoes/${materia}-${faixa}-desafio-final.json`
              : `bibliotecas/${materia}/${nivel}.json`,
          ),
          'utf8',
        ),
      ),
    )
  praticas.set(chave, pronto)
  return pronto
}
const DA_PRATICA =
  /^(digitacao|empreendedorismo):(faisca|explorador|construtor|inventor|arquiteto|visionario|realizador):(basico|intermediario|avancado|final)$/
type Nivel = keyof typeof faiscaManifests | `${'digitacao' | 'empreendedorismo'}:${string}`
const manifestoDo = (nivel: Nivel) =>
  nivel in faiscaManifests
    ? faiscaManifests[nivel as keyof typeof faiscaManifests]
    : manifestoDaPratica(nivel)
const nivelDa = (url: URL): Nivel => {
  const nivel = url.searchParams.get('nivel')
  const perfil = url.searchParams.get('perfil')
  const materia = url.searchParams.get('materia')
  if (materia === 'digitacao' || materia === 'empreendedorismo')
    return `${materia}:${perfil ?? 'faisca'}:${nivel ?? 'basico'}`
  if (perfil === 'explorador' || perfil === 'construtor')
    return nivel === 'intermediario' || nivel === 'avancado' ? `${perfil}-${nivel}` : perfil
  return nivel === 'intermediario' ||
    nivel === 'avancado' ||
    nivel === 'financas-basico' ||
    nivel === 'financas-avancado' ||
    nivel === 'financas-intermediario'
    ? nivel
    : 'basico'
}
/** A trilha pública de cada chave da prévia (`explorador` é o Básico do perfil Explorador). */
const DO_PERFIL = /^(explorador|construtor)(?:-(.+))?$/
const trilhaDa = (nivel: Nivel) => {
  const [, perfil = 'faisca', deQual = perfil === 'faisca' ? nivel : 'basico'] =
    DO_PERFIL.exec(nivel) ?? []
  return FAISCA_TRAILS.find((trail) => trail.perfil === perfil && trail.level === deQual)
}
const paradasDo = (nivel: Nivel) => trilhaDa(nivel)?.stops.length ?? 13
function faiscaPublication(number: number, nivel: Nivel = 'basico') {
  const faiscaManifest = manifestoDo(nivel)
  if (faiscaManifest?.kind !== 'library') return null
  // Pela chave (`….NN`): no Explorador, os jogos podem chegar fora de ordem.
  const suffix = `.${String(number).padStart(2, '0')}`
  const entry = DO_PERFIL.test(nivel)
    ? faiscaManifest.activities.find((item) => item.key.endsWith(suffix))
    : faiscaManifest.activities[number - 1]
  if (!entry) return null
  const diagnosis = diagnoseActivityDraft(
    materializeActivityManifestContent(entry.content, () => randomUUID()),
    { curriculumFramework: null },
  )
  return diagnosis.content ? ActivityPublicationContentSchema.parse(diagnosis.content) : null
}
const interactionsOf = (publication: ReturnType<typeof faiscaPublication>) =>
  new Map(
    (publication?.variants[0]?.steps ?? []).flatMap((step) =>
      step.workspace.kind === 'interactive' ? [[step.id, step.workspace.interaction] as const] : [],
    ),
  )
/**
 * As paradas de um nível, como o acervo da biblioteca as entrega. No Explorador, enquanto um jogo
 * não chega ao catálogo, a parada leva o título da trilha pública (o mapa só precisa do título).
 */
function trilhaDoNivel(nivel: Nivel) {
  const manifest = manifestoDo(nivel)
  const total =
    nivel === 'explorador'
      ? paradasDo(nivel)
      : manifest?.kind === 'library'
        ? manifest.activities.length
        : 0
  const primeiro = trilhaDa(nivel)?.stops[0]?.number ?? 1
  return Array.from({ length: total }, (_, index) => {
    const item = faiscaPublication(primeiro + index, nivel)
    return {
      activityId: `9b000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      revisionId: '9e000000-0000-4000-8000-000000000001',
      number: index + 1,
      title: item?.title ?? trilhaDa(nivel)?.stops[index]?.title ?? '',
      publishedAt: new Date().toISOString(),
      variants: [],
      levels: null,
    }
  })
}
const AVALIACOES = [
  ['Avaliação reservada · Canguru E · 5º–6º anos', 24, 100, 'fresh'],
  ['Mirim 2 · 1ª fase', 15, 60, 'mixed'],
  ['Diagnóstico · Contar e explicar', 6, 20, 'practice'],
].map(([title, items, estimatedMinutes, novelty], i) => ({
  activityId: `9b000000-0000-4000-8000-00000000009${i}`,
  revisionId: '9e000000-0000-4000-8000-000000000001',
  variantId: `9c000000-0000-4000-8000-00000000009${i}`,
  libraryId: '9d000000-0000-4000-8000-000000000001',
  title,
  mode: i === 2 ? 'diagnostic' : 'exam',
  items,
  skillCount: 3,
  estimatedMinutes,
  novelty,
}))
// O Simulado do Explorador (`?simulado=mirim-1-fase-1`, também `mirim-1-fase-2` e
// `adaptado-canguru-p` quando o `.v2.json` existir) e o do Construtor
// (`?simulado=construtor/mirim-2-fase-1`, `construtor/mirim-2-fase-2`, `construtor/canguru-p` e
// `construtor/adaptado-canguru-e`, na versão vigente do `composicao.json`; `construtor/exemplo` é a prova
// pequena dos testes, com escolha e número) e o do Inventor (`?simulado=inventor/obmep-1-fase-1`,
// `inventor/obmep-1-fase-2`, `inventor/canguru-e` e `inventor/adaptado-canguru-b` quando o
// `.v2.json` existir; `inventor/exemplo` é a prova pequena dos testes, com escolha, número e uma
// questão em itens) e o do Arquiteto (`?simulado=arquiteto/obmep-2-fase-1`, `arquiteto/obmep-2-fase-2`,
// `arquiteto/canguru-b` e `arquiteto/canguru-c` quando o `.v2.json` existir; `arquiteto/exemplo` e
// `arquiteto/exemplo-canguru` são a prova pequena dos testes) e o do Visionário
// (`?simulado=visionario/obmep-3-fase-1`, `visionario/obmep-3-fase-2`, `visionario/canguru-j` e
// `visionario/canguru-s` quando o `.v2.json` existir; `visionario/exemplo` é a prova pequena dos
// testes com a questão em itens e `visionario/exemplo-objetiva` a objetiva, com o plano do dia) e o
// do Realizador (`?simulado=realizador/exemplo`, as questões 1, 17 e 19 da intermediária do canvas;
// `realizador/exemplo-olimpica`, a mesma como olímpica, com a escolha da calculadora;
// `realizador/intermediaria`, `realizador/base` etc. quando o gerador tiver escrito): a prova do manifesto, numa tentativa em memória com as regras da prova (sem
// correção até entregar). `&entregue=1` já abre entregue; `&tela=ficha` mostra a ficha (a
// abertura com Começar).
const simulados = new Map<string, TentativaDoSimulado>()
async function rotaDoSimulado(
  tentativa: TentativaDoSimulado,
  op: string | undefined,
  request: Request,
) {
  try {
    const body = request.method === 'POST' ? await request.json() : null
    const id = tentativa.attemptId
    const view =
      op === undefined
        ? await tentativa.api.get(id)
        : op === 'interactions'
          ? await tentativa.interactions(id, body)
          : op === 'complete'
            ? await tentativa.api.complete(id, body.expectedVersion)
            : op === 'pause'
              ? await tentativa.api.pause(id, body.expectedVersion)
              : op === 'resume'
                ? await tentativa.api.resume(id, body.expectedVersion)
                : null
    if (!view) return new Response('Operação inexistente', { status: 404 })
    return Response.json(view)
  } catch (failure) {
    const erro = failure as { status?: number; code?: string; message?: string }
    return Response.json(
      { error: { code: erro.code ?? 'UNAVAILABLE', message: erro.message ?? 'Falhou.' } },
      { status: erro.status && erro.status >= 400 ? erro.status : 503 },
    )
  }
}
// As figuras das provas pedem 'Baloo 2' pelo nome, como o next/font entrega no aplicativo.
const fontCss =
  '@font-face{font-family:PreviewNunito;src:url(/nunito.woff2);font-weight:200 900;font-display:swap}@font-face{font-family:PreviewBaloo;src:url(/baloo.woff2);font-weight:400 800;font-display:swap}@font-face{font-family:"Baloo 2";src:url(/baloo.woff2);font-weight:400 800;font-display:swap}:root{--font-nunito:PreviewNunito;--font-baloo:PreviewBaloo}'

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.env.ACTIVITY_PREVIEW_PORT ?? 4328),
  async fetch(request) {
    const url = new URL(request.url)
    const path = url.pathname
    if (path === '/app.js')
      return new Response(javascript, { headers: { 'content-type': 'text/javascript' } })
    if (path === '/app.css')
      return new Response(styles.css + fontCss, { headers: { 'content-type': 'text/css' } })
    if (path === '/baloo.woff2' || path === '/nunito.woff2')
      return new Response(
        Buffer.from(path === '/baloo.woff2' ? baloo.base64 : nunito.base64, 'base64'),
        { headers: { 'content-type': 'font/woff2' } },
      )
    if (path.startsWith('/marca/') && /^\/marca\/[a-z-]+\.svg$/.test(path))
      return new Response(Bun.file(resolve(app, `public${path}`)))
    // As ilustrações do Kids (o Dedé do mapa da expedição) e o Zappy parado, em flat 2D.
    if (/^\/(ilustra|zappy)\/(cenas\/)?[a-zA-Z-]+\.webp$/.test(path))
      return new Response(Bun.file(resolve(app, `public${path}`)))
    // As poses do Zappy e o baú aberto (chestOpen) preservam a caixa do nome do arquivo.
    if (/^\/edisvg\/[a-zA-Z]+\.[0-9a-f]+\.webp$/.test(path))
      return new Response(Bun.file(resolve(workspace, `packages/edisvg/assets${path.slice(7)}`)))
    // A tela de fim busca a trilha e as tentativas, como no Kids: o acervo do nível aberto.
    if (path.startsWith('/api/bibliotecas/acervo/'))
      return Response.json({
        // A página que pediu diz o nível: várias podem estar abertas ao mesmo tempo.
        items: trilhaDoNivel(nivelDa(new URL(request.headers.get('referer') ?? url))),
        hasMore: false,
        nextCursor: null,
      })
    if (path === '/api/bibliotecas/tentativas') return Response.json([])
    // "Simulados": `?vazia=1` e `?falha=1` valem pela página que pediu.
    if (path === '/api/bibliotecas/avaliacoes') {
      const pagina = new URL(request.headers.get('referer') ?? url).searchParams
      if (pagina.has('falha')) return new Response('', { status: 503 })
      return Response.json({ items: pagina.has('vazia') ? [] : AVALIACOES, next: null })
    }
    if (path === '/__preview/faisca') {
      // A ficha (abertura) de um jogo e a trilha da biblioteca, com dados públicos. A trilha abre
      // mesmo sem o jogo (o Explorador chega aos poucos): `content` fica nulo.
      const nivel = nivelDa(url)
      const publication = faiscaPublication(Number(url.searchParams.get('jogo') ?? 1), nivel)
      const variant = publication?.variants[0]
      if (url.searchParams.get('tela') !== 'trilha' && (!publication || !variant))
        return new Response('Jogo inexistente', { status: 404 })
      return Response.json({
        content: publication && variant ? toLearnerActivityContent(publication, variant.id) : null,
        items: trilhaDoNivel(nivel),
      })
    }
    if (path === '/__preview/simulado') {
      const prova = url.searchParams.get('simulado') ?? 'mirim-1-fase-1'
      const exemplo = [
        'construtor/exemplo',
        'inventor/exemplo',
        'arquiteto/exemplo',
        'arquiteto/exemplo-canguru',
        'visionario/exemplo',
        'visionario/exemplo-objetiva',
        'realizador/exemplo',
        'realizador/exemplo-olimpica',
      ].includes(prova)
      if (!exemplo && !manifestoDoSimulado(prova))
        return new Response('Prova inexistente', { status: 404 })
      const publicacao =
        prova === 'inventor/exemplo'
          ? simuladoDoInventorDeTeste()
          : prova === 'arquiteto/exemplo'
            ? simuladoDoArquitetoDeTeste()
            : prova === 'arquiteto/exemplo-canguru'
              ? simuladoDoArquitetoDeTeste({ titulo: 'Canguru B · exemplo' })
              : prova === 'visionario/exemplo'
                ? simuladoDoVisionarioDeTeste()
                : prova === 'visionario/exemplo-objetiva'
                  ? simuladoDoVisionarioDeTeste({ objetiva: true })
                  : prova === 'realizador/exemplo'
                    ? simuladoDoRealizadorDeTeste()
                    : prova === 'realizador/exemplo-olimpica'
                      ? simuladoDoRealizadorDeTeste({ titulo: 'OBMEP 3 · 1ª fase' })
                      : exemplo
                        ? simuladoDoConstrutorDeTeste()
                        : simuladoPublicado(prova)
      // A certa e uma errada de cada questão (a alternativa, ou o número na de número).
      const gabarito = (publicacao.variants[0]?.steps ?? []).map((step) => {
        const interacao = step.workspace.kind === 'interactive' ? step.workspace.interaction : null
        // O item c explicado: um texto da criança (a errada é o branco).
        if (interacao?.kind === 'justification')
          return { certa: 'Eu conferi com uma fila pequena.', errada: null }
        if (interacao?.kind === 'numeric') {
          const certa = String(interacao.solution.value)
          return {
            certa,
            errada: String(interacao.solution.misreads[0]?.value ?? interacao.solution.value + 1),
          }
        }
        const certa = interacao?.kind === 'choice' ? interacao.solution.answerId : 'a'
        return { certa, errada: certa === 'a' ? 'b' : 'a' }
      })
      // Entregue: dois terços certos, uma errada a cada três e as últimas em branco.
      const respostas = url.searchParams.has('entregue')
        ? gabarito.map(({ certa, errada }, i) =>
            i >= gabarito.length - 2 ? null : i % 3 === 1 ? errada : certa,
          )
        : undefined
      const tentativa = tentativaDoSimulado(publicacao, { respostas })
      simulados.set(tentativa.attemptId, tentativa)
      return Response.json(tentativa.view())
    }
    if (path === '/__preview/initial') {
      const jogo = url.searchParams.get('jogo')
      const templateId = url.searchParams.get('template') ?? MISSAO_SABER_PILOT_ACTIVITIES[0]!.id
      if (!jogo && !MISSAO_SABER_PILOT_ACTIVITIES.some((item) => item.id === templateId))
        return new Response('Modelo inexistente', { status: 404 })
      const publication = jogo
        ? faiscaPublication(Number(jogo), nivelDa(url))
        : ActivityPublicationContentSchema.parse(createMissaoSaberDraft(templateId, randomUUID))
      if (!publication) return new Response('Jogo inexistente', { status: 404 })
      const variant = publication.variants[0]!
      const definitions = jogo
        ? interactionsOf(publication)
        : new Map(
            variant.steps.map((step) => [
              step.id,
              MISSAO_SABER_PILOT_ACTIVITIES.find((item) => item.id === templateId)!.interaction,
            ]),
          )
      const learner = toLearnerActivityContent(publication, variant.id)!
      const rodada = Math.max(1, Number(url.searchParams.get('rodada') ?? 1))
      const content = { ...learner, steps: learner.steps.slice(rodada - 1) }
      const base = playerView()
      const view: ActivityPlayerView = {
        ...base,
        activityTitle: publication.title,
        attempt: { ...base.attempt, id: randomUUID(), variantId: variant.id, version: 1 },
        content,
        steps: content.steps.map((step) => ({
          stepId: step.id,
          stage: 'explore',
          latestRevision: 0,
          done: false,
        })),
        checks: [],
        interactions: naEtapa(
          url.searchParams.get('etapa'),
          content.steps[0]?.id ?? '',
          definitions,
        ),
        missing: content.steps.map((step) => ({
          kind: 'interactive_response',
          stepId: step.id,
          criterionId: null,
        })),
      }
      sessions.set(view.attempt.id, { view, definitions })
      return Response.json(view)
    }
    const route = /^\/__preview\/tentativas\/([^/]+)(?:\/([^/]+))?$/.exec(path)
    if (route) {
      const simulado = simulados.get(route[1]!)
      if (simulado) return rotaDoSimulado(simulado, route[2], request)
      const session = sessions.get(route[1]!)
      if (!session) return new Response('Tentativa inexistente', { status: 404 })
      if (route[2] === 'interactions') {
        const command = RecordActivityInteractionCommandSchema.parse(await request.json())
        const definition = session.definitions.get(command.stepId)
        if (!definition) return new Response('Etapa inexistente', { status: 404 })
        const evaluation =
          command.action === 'submit'
            ? evaluateActivityInteraction(definition, command.state)
            : {
                result: 'saved' as const,
                feedback: 'Resposta guardada. Você pode continuar depois.',
                summary: 'Resposta em andamento',
              }
        session.view = {
          ...session.view,
          attempt: { ...session.view.attempt, version: session.view.attempt.version + 1 },
          interactions: [
            ...(session.view.interactions ?? []).filter((item) => item.stepId !== command.stepId),
            {
              stepId: command.stepId,
              state: command.state,
              withSupport: command.withSupport,
              recordedAt: new Date().toISOString(),
              ...evaluation,
            },
          ],
          steps: session.view.steps.map((step) =>
            step.stepId === command.stepId
              ? { ...step, done: evaluation.result === 'passed' }
              : step,
          ),
        }
        session.view = {
          ...session.view,
          missing: session.view.steps
            .filter((step) => !step.done)
            .map((step) => ({
              kind: 'interactive_response' as const,
              stepId: step.stepId,
              criterionId: null,
            })),
        }
      } else if (route[2] === 'complete' && !session.view.missing.length)
        session.view = {
          ...session.view,
          attempt: {
            ...session.view.attempt,
            state: 'completed',
            completedAt: new Date().toISOString(),
            completionMode: session.view.interactions?.some((item) => item.withSupport)
              ? 'with_support'
              : 'independent',
            version: session.view.attempt.version + 1,
          },
        }
      else if (route[2] === 'restarts') {
        // Jogar de novo: uma tentativa nova, do zero, com as mesmas rodadas.
        const view: ActivityPlayerView = {
          ...session.view,
          attempt: {
            ...session.view.attempt,
            id: randomUUID(),
            state: 'in_progress',
            completedAt: null,
            completionMode: null,
            version: 1,
          },
          steps: session.view.steps.map((step) => ({ ...step, done: false })),
          interactions: [],
          missing: session.view.steps.map((step) => ({
            kind: 'interactive_response' as const,
            stepId: step.stepId,
            criterionId: null,
          })),
        }
        sessions.set(view.attempt.id, { view, definitions: session.definitions })
        return Response.json(view)
      } else if (route[2] === 'pause' || route[2] === 'resume')
        session.view = {
          ...session.view,
          attempt: {
            ...session.view.attempt,
            state: route[2] === 'pause' ? 'paused' : 'in_progress',
            version: session.view.attempt.version + 1,
          },
        }
      return Response.json(session.view)
    }
    const palette = url.searchParams.get('palette') === 'pink' ? 'pink' : 'blue'
    return new Response(
      `<!doctype html><html lang="pt-BR" data-sz-palette="${palette}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atividades interativas · Sistema Zero</title><link rel="stylesheet" href="/app.css"><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`,
      { headers: { 'content-type': 'text/html' } },
    )
  },
})
console.log(`Prévia local: ${server.url}`)
