import { randomUUID } from 'node:crypto'
import { existsSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import {
  ActivityPlayerViewSchema,
  SubmitActivityInteractionsCommandSchema,
} from '@sistemazero/core/activity-attempts'
import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import {
  mergeActivityInteractionSupport,
  parseActivityInteractionState,
} from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import { loadKidsBrowserFonts } from '../../tests/fixtures/kids-browser-fonts.mjs'
import { type Atividade, type Biblioteca, carregarAcervo, uuid } from './acervo'

/**
 * Bancada de revisão das bibliotecas e dos desafios: as telas REAIS do Kids, com os manifestos do
 * repositório e a correção real do Core, e um BFF em memória por sessão (cookie `sz_qa`). Nada sai
 * da máquina. `bun qa/bibliotecas/servidor.ts [porta]`; ver `LEIA-ME.md`.
 */
const kids = resolve(import.meta.dir, '../..')
const porta = Number(process.argv[2] ?? 5311)
let { bibliotecas, avisos } = carregarAcervo()
for (const aviso of avisos) console.warn(aviso)
const PERFIL = uuid('perfil')
const FAMILIA = uuid('familia')

type Guardada = Record<string, unknown> & { stepId: string; result: string; withSupport: boolean }
type Tentativa = {
  id: string
  biblioteca: Biblioteca
  atividade: Atividade
  variante: string
  estado: 'created' | 'in_progress' | 'paused' | 'completed'
  versao: number
  respostas: Map<string, Guardada>
  feitas: Set<string>
  atualizada: string
}
const sessoes = new Map<string, Map<string, Tentativa>>()
let relogio = Date.UTC(2027, 1, 1, 13)
function agora() {
  relogio += 1000
  return new Date(relogio).toISOString()
}

function variante(t: Tentativa) {
  const v = t.atividade.publicacao.variants.find((each) => each.id === t.variante)
  if (!v) throw Error('Variante desconhecida.')
  return v
}
const prova = (t: Tentativa) => variante(t).interactionPolicy?.mode === 'assessment'

function ver(t: Tentativa) {
  const v = variante(t)
  const content = toLearnerActivityContent(t.atividade.publicacao, v.id)
  if (!content) throw Error('Sem conteúdo para a criança.')
  const encerrada = t.estado === 'completed'
  const ehProva = prova(t)
  const interactions = v.steps.flatMap((step) => {
    const r = t.respostas.get(step.id)
    if (!r) return []
    if (!ehProva || !encerrada || r.submitted !== true || step.workspace.kind !== 'interactive')
      return [r]
    const a = evaluateActivityInteraction(step.workspace.interaction, r.state)
    return [{ ...r, result: a.result, feedback: a.feedback, summary: a.summary }]
  })
  const steps = content.steps.map((step) => ({
    stepId: step.id,
    stage: 'explore' as const,
    latestRevision: 0,
    done: t.feitas.has(step.id),
  }))
  const origin = {
    kind: 'family_library' as const,
    familyId: FAMILIA,
    libraryLicenseId: t.biblioteca.licenseId,
  }
  return ActivityPlayerViewSchema.parse({
    attempt: {
      id: t.id,
      profileId: PERFIL,
      activityId: t.atividade.activityId,
      libraryId: t.biblioteca.libraryId,
      revisionId: t.atividade.revisionId,
      variantId: v.id,
      origin,
      state: t.estado,
      version: t.versao,
      startedAt: '2027-02-01T13:00:00.000Z',
      completedAt: encerrada ? t.atualizada : null,
      completionMode: encerrada ? 'independent' : null,
      predecessorAttemptId: null,
      sharedSessionId: null,
      continuationEndsAt: null,
      exportEndsAt: null,
    },
    activityTitle: t.atividade.title,
    revisionNumber: 1,
    revisionWithdrawn: false,
    content,
    steps,
    checks: [],
    ...(interactions.length ? { interactions } : {}),
    ...(ehProva && encerrada
      ? { assessmentReview: toActivityAssessmentReview(t.atividade.publicacao, v.id) }
      : {}),
    missing: steps
      .filter((s) => !s.done)
      .map((s) => ({ kind: 'interactive_response', stepId: s.stepId, criterionId: null })),
    context: {
      kind: 'activity',
      activityId: t.atividade.activityId,
      revisionId: t.atividade.revisionId,
      variantId: v.id,
      attemptId: t.id,
      origin,
    },
  })
}

function criar(
  sessao: Map<string, Tentativa>,
  biblioteca: Biblioteca,
  atividade: Atividade,
  v?: string,
) {
  const t: Tentativa = {
    id: randomUUID(),
    biblioteca,
    atividade,
    variante: v ?? atividade.publicacao.variants[0]?.id ?? '',
    estado: 'created',
    versao: 1,
    respostas: new Map(),
    feitas: new Set(),
    atualizada: agora(),
  }
  sessao.set(t.id, t)
  return t
}

type Ordenar = Extract<ActivityInteractionDefinition, { kind: 'ordering' }>
function emOrdem(d: Ordenar) {
  if (d.solution.mode === 'exact') return d.solution.order
  const falta = d.config.steps.map((s) => s.id)
  const { constraints } = d.solution
  const ordem: string[] = []
  while (falta.length) {
    const livre = falta.findIndex(
      (id) => !constraints.some(([antes, depois]) => depois === id && falta.includes(antes)),
    )
    ordem.push(...falta.splice(Math.max(0, livre), 1))
  }
  return ordem
}
/** A resposta certa, quando ela cabe direto na solução (escolha, número, ordem). */
function certa(d: ActivityInteractionDefinition) {
  switch (d.kind) {
    case 'choice':
      return { kind: 'choice', choiceId: d.solution.answerId }
    case 'numeric':
      return { kind: 'numeric', answer: String(d.solution.value).replace('.', ',') }
    case 'ordering':
      return { kind: 'ordering', order: emOrdem(d) }
    case 'justification':
      return { kind: 'justification', answer: d.solution.sampleResponse ?? 'Pensei assim.' }
    default:
      return null
  }
}
/** Deixa as primeiras `n` rodadas feitas, para abrir direto na seguinte. */
function semear(t: Tentativa, n: number) {
  for (const step of variante(t).steps.slice(0, n)) {
    t.feitas.add(step.id)
    t.estado = 'in_progress'
    if (step.workspace.kind !== 'interactive') continue
    const state = certa(step.workspace.interaction)
    if (!state) continue
    const a = evaluateActivityInteraction(step.workspace.interaction, state)
    t.respostas.set(step.id, {
      stepId: step.id,
      state,
      result: prova(t) ? 'pending' : a.result,
      ...(prova(t) ? { submitted: true } : {}),
      feedback: prova(t) ? '' : a.feedback,
      summary: prova(t) ? '' : a.summary,
      withSupport: false,
      recordedAt: agora(),
    })
  }
  t.versao += n
  if (n >= variante(t).steps.length) t.estado = 'completed'
}

function interagir(t: Tentativa, command: Record<string, unknown> & { stepId: string }) {
  const step = variante(t).steps.find((s) => s.id === command.stepId)
  if (step?.workspace.kind !== 'interactive') throw Error('Rodada sem interação.')
  const apoio = mergeActivityInteractionSupport(
    command as never,
    t.respostas.get(command.stepId) as never,
  )
  const entregou = command.action === 'submit'
  const a = entregou ? evaluateActivityInteraction(step.workspace.interaction, command.state) : null
  const emProva = prova(t)
  t.respostas.set(command.stepId, {
    stepId: command.stepId,
    state: command.state,
    result: !a ? 'saved' : emProva ? 'pending' : a.result,
    ...(emProva ? { submitted: entregou } : {}),
    feedback: emProva ? '' : (a?.feedback ?? ''),
    summary: emProva ? '' : (a?.summary ?? ''),
    ...(!emProva && a?.marks ? { marks: a.marks } : {}),
    ...(!emProva && a?.review ? { review: a.review } : {}),
    withSupport: apoio.withSupport,
    ...(apoio.support ? { support: apoio.support } : {}),
    recordedAt: agora(),
  })
  // No treino livre (`practice`, os desafios da Faísca) basta conferir; no domínio, é preciso acertar.
  const basta = emProva || variante(t).interactionPolicy?.mode === 'practice'
  if (a && (basta || a.result === 'passed' || a.result === 'recorded')) t.feitas.add(step.id)
  else if (emProva && !entregou) t.feitas.delete(step.id)
  t.estado = 'in_progress'
}

/** As formas que a criança alcança: a do educador fica com ele. */
const paraCasa = (a: Atividade) =>
  a.publicacao.variants.filter(({ audience }) => audience === 'home')
const cartao = (t: Tentativa) => ({
  attemptId: t.id,
  activityId: t.atividade.activityId,
  libraryId: t.biblioteca.libraryId,
  activityTitle: t.atividade.title,
  state: t.estado,
  sharedSessionId: null,
  updatedAt: t.atualizada,
})
/** O histórico de uma atividade, como o Members: a aberta e a última entrega de cada forma. */
function historico(sessao: Map<string, Tentativa>, activityId: string) {
  const daAtividade = [...sessao.values()].filter((t) => t.atividade.activityId === activityId)
  const entregues = daAtividade
    .filter((t) => t.estado === 'completed')
    .sort((a, b) => b.atualizada.localeCompare(a.atualizada))
  return [
    ...daAtividade.filter((t) => t.estado !== 'completed').slice(-1),
    ...entregues.filter((t, i) => entregues.findIndex((o) => o.variante === t.variante) === i),
  ].map((t) => ({ ...cartao(t), variantId: t.variante }))
}
const item = (b: Biblioteca, a: Atividade, n: number) => ({
  activityId: a.activityId,
  revisionId: a.revisionId,
  number: n + 1,
  title: a.title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: paraCasa(a).map((v) => ({ id: v.id, title: v.title })),
  levels: null,
  ageBand: b.faixa,
  learningArea: b.nome.includes('/computacao/')
    ? 'computacao'
    : b.nome.includes('/financeira/')
      ? 'educacao-financeira'
      : 'matematica',
})
const daBiblioteca = (b: Biblioteca) => ({
  libraryId: b.libraryId,
  title: b.title,
  description: '',
  libraryLicenseId: b.licenseId,
})
const GUARDA = { 'cache-control': 'public, max-age=86400, immutable' }
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function api(request: Request, url: URL, sessao: Map<string, Tentativa>) {
  const partes = url.pathname.replace('/api/bibliotecas', '').split('/').filter(Boolean)
  const [tipo, id, acao] = partes
  const corpo =
    request.method === 'POST'
      ? ((await request.json().catch(() => ({}))) as Record<string, never>)
      : null
  if (!tipo) {
    // A tela lê até 20 bibliotecas por página: vão as da mesma faixa e matéria da última tentativa.
    const grupo = [...sessao.values()].at(-1)?.biblioteca.nome.split('/').slice(0, 2).join('/')
    const visiveis = bibliotecas
      .filter((b) => !grupo || b.nome.startsWith(`${grupo}/`))
      .slice(0, 20)
    return json({
      libraries: { items: visiveis.map(daBiblioteca), hasMore: false, nextCursor: null },
      attempts: [...sessao.values()].map(cartao),
    })
  }
  // Os catálogos desta bancada não têm o slug público das bibliotecas irmãs.
  if (tipo === 'vizinhas') return json({ niveis: [], final: null })
  if (tipo === 'acesso') {
    const b = bibliotecas.find((each) => each.libraryId === id)
    return b ? json(daBiblioteca(b)) : json({ error: { code: 'NOT_FOUND' } }, 404)
  }
  if (tipo === 'acervo') {
    const b = bibliotecas.find((each) => each.libraryId === id)
    if (!b) return json({ error: { code: 'NOT_FOUND' } }, 404)
    const depois = url.searchParams.get('after')
    const inicio = depois
      ? b.atividades.findIndex((a) => a.activityId === JSON.parse(depois).id) + 1
      : 0
    // Do tamanho pedido em `limit`, como o servidor.
    const limite = Number(url.searchParams.get('limit') ?? 20)
    const items = b.atividades.slice(inicio, inicio + limite).map((a, i) => item(b, a, inicio + i))
    const hasMore = inicio + limite < b.atividades.length
    return json({
      items,
      hasMore,
      nextCursor: hasMore
        ? {
            kind: 'activities',
            libraryId: b.libraryId,
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: items.at(-1)?.activityId,
          }
        : null,
    })
  }
  if (tipo === 'fichas') {
    for (const b of bibliotecas)
      for (const a of b.atividades)
        if (a.activityId === id && a.revisionId === acao) {
          const formas = paraCasa(a)
          const v =
            formas.find((each) => each.id === url.searchParams.get('variantId')) ?? formas[0]
          return json({
            activityId: a.activityId,
            libraryId: b.libraryId,
            libraryAccess: daBiblioteca(b),
            revisionId: a.revisionId,
            current: true,
            withdrawn: false,
            variants: formas.map((each) => ({ id: each.id, title: each.title })),
            content: v ? toLearnerActivityContent(a.publicacao, v.id) : null,
          })
        }
    return json({ error: { code: 'NOT_FOUND' } }, 404)
  }
  if (tipo === 'tentativas' && !id) {
    if (request.method === 'GET') {
      const a = url.searchParams.get('activityId')
      const l = url.searchParams.get('libraryId')
      if (a && url.searchParams.get('history')) return json(historico(sessao, a))
      return json(
        [...sessao.values()]
          .filter(
            (t) => (!a || t.atividade.activityId === a) && (!l || t.biblioteca.libraryId === l),
          )
          .map(cartao),
      )
    }
    for (const b of bibliotecas)
      for (const a of b.atividades)
        if (a.revisionId === corpo?.revisionId)
          return json(ver(criar(sessao, b, a, corpo?.variantId)))
    return json({ error: { code: 'NOT_FOUND' } }, 404)
  }
  if (tipo === 'tentativas') {
    const t = sessao.get(id ?? '')
    if (!t) return json({ error: { code: 'NOT_FOUND', message: 'Tentativa sumiu.' } }, 404)
    if (acao === 'measurements') return json({ ok: true })
    if (acao === 'interactions') {
      if (corpo && 'items' in corpo) {
        const lote = SubmitActivityInteractionsCommandSchema.safeParse(corpo)
        if (!prova(t) || !lote.success) return json({ error: { code: 'INVALID_BATCH' } }, 400)
        if (lote.data.expectedVersion !== t.versao)
          return json({ error: { code: 'VERSION_CONFLICT' } }, 409)
        // Como no Members, só troca as respostas se todas forem válidas e avança uma versão.
        const copia = { ...t, respostas: new Map(t.respostas), feitas: new Set(t.feitas) }
        for (const item of lote.data.items) {
          const step = variante(t).steps.find((s) => s.id === item.stepId)
          if (step?.workspace.kind !== 'interactive')
            return json({ error: { code: 'INVALID_STEP' } }, 400)
          try {
            parseActivityInteractionState(step.workspace.interaction, item.state)
          } catch {
            return json({ error: { code: 'INVALID_STATE' } }, 400)
          }
          interagir(copia, { ...item, action: 'submit' })
        }
        Object.assign(t, copia)
      } else interagir(t, corpo as never)
      t.versao++
      t.atualizada = agora()
    } else if (acao === 'complete') {
      t.estado = 'completed'
      t.versao++
      t.atualizada = agora()
    } else if (acao === 'pause' || acao === 'resume') {
      t.estado = acao === 'pause' ? 'paused' : 'in_progress'
      t.versao++
    } else if (acao === 'restarts')
      return json(ver(criar(sessao, t.biblioteca, t.atividade, t.variante)))
    return json(ver(t))
  }
  return json({ error: { code: 'NOT_USED' } }, 404)
}

// ── Página, estilo e arquivos ──────────────────────────────────────────────────────────────
const pastaDaPorta = resolve(kids, `../../.cache/bancada-bibliotecas/${porta}`)
let pastaDoPacote = ''
let css = ''
let VERSAO = ''
const gerado = (caminho: string, pasta = pastaDoPacote) => {
  const arquivo = resolve(pasta, `.${caminho}`)
  return arquivo.startsWith(pasta + sep) && existsSync(arquivo) && statSync(arquivo).isFile()
    ? Bun.file(arquivo)
    : null
}
let empacotando: Promise<boolean> | null = null
/** Refaz a página e troca só no fim: quem está jogando não fica sem ela. Um pedido por vez. */
const empacotarTelas = () => {
  empacotando ??= (async () => {
    // Duas pastas em rodízio: a que está no ar e a que está sendo feita.
    const nova = join(pastaDaPorta, pastaDoPacote.endsWith('a') ? 'b' : 'a')
    const processo = Bun.spawn(
      [process.execPath, '--no-env-file', join(import.meta.dir, 'empacotar.ts'), nova],
      { stdout: 'inherit', stderr: 'inherit' },
    )
    if ((await processo.exited) !== 0) return false
    const partes = ['/estilo-do-app.css', '/pagina.css'].map(
      (caminho) => gerado(caminho, nova)?.text() ?? '',
    )
    css = (await Promise.all(partes)).join('')
    pastaDoPacote = nova
    VERSAO = Date.now().toString(36)
    return true
  })().finally(() => {
    empacotando = null
  })
  return empacotando
}
const [fontes, pronta] = await Promise.all([loadKidsBrowserFonts(), empacotarTelas()])
if (!pronta) process.exit(1)
const TIPOS: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.html': 'text/html',
  '.mp4': 'video/mp4',
  '.csv': 'text/csv',
}
const pagina = () =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="${PERFIL}"><link rel="stylesheet" href="/estilo.css?v=${VERSAO}"><title>Bancada das bibliotecas</title></head><body><div id="root"></div><script type="module" src="/pagina.js?v=${VERSAO}"></script></body></html>`

Bun.serve({
  port: porta,
  hostname: '127.0.0.1',
  idleTimeout: 240,
  async fetch(request) {
    const url = new URL(request.url)
    const chave = /sz_qa=([\w-]+)/.exec(request.headers.get('cookie') ?? '')?.[1] ?? 'comum'
    let sessao = sessoes.get(chave)
    if (!sessao) {
      sessao = new Map()
      sessoes.set(chave, sessao)
    }
    try {
      if (url.pathname.startsWith('/api/bibliotecas')) return await api(request, url, sessao)
      if (url.pathname === '/qa/recarregar') {
        // Relê os manifestos do disco, depois de arrumar um texto. As tentativas abertas seguem na versão
        // antiga. Com `?telas=1` refaz também a página (telas, tipos das etapas), em uns 30 segundos. O
        // que o servidor confere (Core) pede outro servidor.
        const telas = url.searchParams.has('telas') ? await empacotarTelas() : undefined
        ;({ bibliotecas, avisos } = carregarAcervo())
        return json({ bibliotecas: bibliotecas.length, avisos, telas })
      }
      if (url.pathname === '/qa/bibliotecas')
        return json(
          bibliotecas.map((b) => ({
            nome: b.nome,
            faixa: b.faixa,
            title: b.title,
            libraryId: b.libraryId,
            atividades: b.atividades.map((a) => ({
              chave: a.chave,
              title: a.title,
              activityId: a.activityId,
              rodadas: a.publicacao.variants[0]?.steps.length,
            })),
          })),
        )
      if (url.pathname === '/qa/abrir') {
        // `?bib=construtor/financeira/basico&jogo=3&rodada=2`: cria a tentativa e vai para ela.
        const b = bibliotecas.find((each) => each.nome === url.searchParams.get('bib'))
        const a = b?.atividades[Number(url.searchParams.get('jogo') ?? 1) - 1]
        if (!b || !a) return json({ error: 'Biblioteca ou jogo desconhecido.' }, 404)
        const rodada = Number(url.searchParams.get('rodada') ?? 1)
        const t = criar(sessao, b, a)
        semear(t, rodada - 1)
        return json({
          faixa: b.faixa,
          libraryId: b.libraryId,
          attemptId: t.id,
          title: a.title,
          mapa: `/bibliotecas/${b.libraryId}?faixa=${b.faixa}`,
          href: `/bibliotecas/tentativa/${t.id}?rodada=${rodada}&faixa=${b.faixa}`,
        })
      }
      if (url.pathname === '/estilo.css')
        return new Response(fontes.css + css, {
          headers: { 'content-type': 'text/css', ...GUARDA },
        })
      const pronto = gerado(url.pathname)
      if (pronto)
        return new Response(pronto, {
          headers: {
            'content-type': TIPOS[extname(url.pathname)] ?? 'application/octet-stream',
            ...GUARDA,
          },
        })
      if (fontes.assets.has(url.pathname))
        return new Response(fontes.assets.get(url.pathname), {
          headers: { 'content-type': 'font/woff2', ...GUARDA },
        })
      const publico = join(kids, 'public')
      const arquivo = resolve(publico, `.${decodeURIComponent(url.pathname)}`)
      if (
        extname(arquivo) &&
        arquivo.startsWith(publico + sep) &&
        existsSync(arquivo) &&
        statSync(arquivo).isFile()
      )
        return new Response(Bun.file(arquivo), {
          headers: {
            'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream',
            ...GUARDA,
          },
        })
      if (extname(url.pathname)) return new Response('', { status: 404 })
      return new Response(pagina(), { headers: { 'content-type': 'text/html' } })
    } catch (causa) {
      console.error(request.method, url.pathname, String(causa).slice(0, 600))
      return json({ error: { code: 'BANCADA', message: String(causa).slice(0, 300) } }, 500)
    }
  },
})
console.log(`Bancada pronta: http://127.0.0.1:${porta} (${bibliotecas.length} bibliotecas)`)
