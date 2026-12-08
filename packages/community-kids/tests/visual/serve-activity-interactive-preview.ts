import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import {
  type ActivityPlayerView,
  RecordActivityInteractionCommandSchema,
} from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  createMissaoSaberDraft,
  MISSAO_SABER_PILOT_ACTIVITIES,
} from '@sistemazero/core/activity-interactions/pilot'
import {
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import tailwind from '@tailwindcss/postcss'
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
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  }),
  postcss([tailwind()]).process(await Bun.file(cssPath).text(), { from: cssPath }),
])
if (!bundle.success || !bundle.outputs[0]) throw new Error(bundle.logs.join('\n'))
const javascript = await bundle.outputs[0].text()
const sessions = new Map<string, { view: ActivityPlayerView; templateId: string }>()
const fontCss =
  '@font-face{font-family:PreviewNunito;src:url(/nunito.woff2);font-weight:200 900;font-display:swap}@font-face{font-family:PreviewBaloo;src:url(/baloo.woff2);font-weight:400 800;font-display:swap}:root{--font-nunito:PreviewNunito;--font-baloo:PreviewBaloo}'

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
    if (path === '/edisvg/thinking.ee7ed2421dca.webp')
      return new Response(
        Bun.file(resolve(workspace, 'packages/edisvg/assets/thinking.ee7ed2421dca.webp')),
      )
    if (path === '/__preview/initial') {
      const templateId = url.searchParams.get('template') ?? MISSAO_SABER_PILOT_ACTIVITIES[0]!.id
      if (!MISSAO_SABER_PILOT_ACTIVITIES.some((item) => item.id === templateId))
        return new Response('Modelo inexistente', { status: 404 })
      const publication = ActivityPublicationContentSchema.parse(
        createMissaoSaberDraft(templateId, randomUUID),
      )
      const variant = publication.variants[0]!
      const content = toLearnerActivityContent(publication, variant.id)!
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
        interactions: [],
        missing: content.steps.map((step) => ({
          kind: 'interactive_response',
          stepId: step.id,
          criterionId: null,
        })),
      }
      sessions.set(view.attempt.id, { view, templateId })
      return Response.json(view)
    }
    const route = /^\/__preview\/tentativas\/([^/]+)(?:\/([^/]+))?$/.exec(path)
    if (route) {
      const session = sessions.get(route[1]!)
      if (!session) return new Response('Tentativa inexistente', { status: 404 })
      if (route[2] === 'interactions') {
        const command = RecordActivityInteractionCommandSchema.parse(await request.json())
        const definition = MISSAO_SABER_PILOT_ACTIVITIES.find(
          (item) => item.id === session.templateId,
        )!.interaction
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
            {
              stepId: command.stepId,
              state: command.state,
              withSupport: command.withSupport,
              recordedAt: new Date().toISOString(),
              ...evaluation,
            },
          ],
          steps: session.view.steps.map((step) => ({
            ...step,
            done: evaluation.result === 'passed',
          })),
          missing:
            evaluation.result === 'passed'
              ? []
              : [{ kind: 'interactive_response', stepId: command.stepId, criterionId: null }],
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
      else if (route[2] === 'pause' || route[2] === 'resume')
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
