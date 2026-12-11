import assert from 'node:assert/strict'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join, resolve } from 'node:path'
import { generateKeyPair, exportJWK, SignJWT, jwtVerify } from '../../packages/auth/node_modules/jose/dist/webapi/index.js'
import { chromium } from '../../packages/community-kids/node_modules/@playwright/test/index.mjs'
import { buildApp, grantCommunity } from '../../packages/members/tests/helpers'
import { LearnerTracksViewSchema } from '../../packages/core/src/band-tracks'
import { AgeBandsCatalogSchema } from '../../packages/core/src/band-authoring'
import { KidsPlatformContextSchema } from '../../packages/core/src/kids-platform'
import { learnerToolsView } from '../../packages/core/src/creator-tools'
import { PensaBoardListSchema, PensaProjectListItemSchema } from '../../packages/core/src/pensa'
import { ActivityAttemptCardSchema, LearnerLibraryPageSchema } from '../../packages/core/src/activity-attempts'
import { childGuideWelcomeSeenKey, childGuideAvatarDismissedKey, childGuideStartDismissedKey } from '../../packages/community-kids/src/lib/guide'

// Isolated runner only: no staging URL, real token, user or database is used.
const baseline = resolve(process.env.QA_BASELINE_ROOT!)
const candidate = resolve(process.env.QA_CANDIDATE_ROOT!)
const baselineSha = process.env.QA_BASELINE_SHA ?? '3adf1b9eb6edae1fc435754bf6518530100a6c7c'
const candidateSha = process.env.QA_CANDIDATE_SHA ?? 'a61e0cc88e202713382f2b419b3cd511c374cf3a'
const artifacts = resolve(process.env.QA_ARTIFACTS!)
const profiling = process.env.QA_PROFILE === 'true'
const resourceInventory: unknown[] = []
mkdirSync(artifacts, { recursive: true })
const issuer = 'http://127.0.0.1:3050'
const origin = 'https://localhost:3049'
const accountId = '11111111-1111-4111-8111-111111111111'
const profiles = [
  { id: '22222222-2222-4222-8222-222222222222', band: 'faisca' as const },
  { id: '33333333-3333-4333-8333-333333333333', band: 'inventor' as const },
]
const { privateKey, publicKey } = await generateKeyPair('RS256')
const jwk = { ...await exportJWK(publicKey), kid: 'isolated-qa', use: 'sig', alg: 'RS256' }
let fixture: ReturnType<typeof buildApp>
const observed = new Map<string, number>()
const invalid: unknown[] = []
function reset() {
  fixture = buildApp({ now: new Date('2026-12-10T12:00:00.000Z') })
  for (const p of profiles) {
    fixture.gamification.learnerBands.set(p.id, p.band)
    fixture.gamification.learnerAgeBands.set(p.id, p.band)
    fixture.authProfiles.set(p.id, { firstName: 'QA', public: false })
  }
  for (const communityKey of ['pinta', 'pensa', 'molda', 'estudio-completo'])
    grantCommunity(fixture.entitlements, { userId: accountId, communityKey })
}
reset()
const gateway = Bun.serve({ hostname: '127.0.0.1', port: 3050, async fetch(req) {
  const url = new URL(req.url)
  const key = `${req.method} ${url.pathname}`
  observed.set(key, (observed.get(key) ?? 0) + 1)
  if (url.pathname === '/auth/.well-known/jwks.json') return Response.json({ keys: [jwk] })
  let claims: Record<string, any>
  try {
    const token = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
    claims = (await jwtVerify(token, publicKey, { issuer, audience: 'kids-ssr-qa' })).payload
    assert(profiles.some(p => p.id === claims.sub))
    assert.equal(claims.pfl.accountId, accountId)
    assert.equal(claims.kids.kind, 'student')
  } catch { invalid.push({ key, reason: 'fixture-token-invalid' }); return new Response(null, { status: 401 }) }
  // Same deterministic service latency in both app builds.
  await Bun.sleep(20)
  const band = profiles.find(p => p.id === claims.sub)!.band
  const platform = KidsPlatformContextSchema.parse({ presentationBand: band, state: 'ready' })
  const ageBand = { band, source: 'age', classEndsOn: null, stale: false }
  if (url.pathname === '/auth/kids/session/validate' && req.method === 'POST') return new Response(null, { status: 204 })
  if (url.pathname === '/auth/me') return Response.json({ profile: { id: claims.sub, name: 'QA', avatarUrl: null } })
  if (url.pathname === '/hub/my-walls') return Response.json({ creators: 'not-in-plan', walls: [], defaultWall: null })
  if (url.pathname === '/members/kids/platform-context') return Response.json(platform)
  if (url.pathname === '/members/band-tracks') return Response.json(LearnerTracksViewSchema.parse({ band: ageBand, official: [], challenges: null, free: [], allAges: [], review: [] }))
  if (url.pathname === '/members/age-bands') return Response.json(AgeBandsCatalogSchema.parse({ bands: [], areas: [] }))
  if (url.pathname === '/members/live/catalog') return Response.json({ programs: [], courses: [], cohorts: [], sessions: [], enrollments: [] })
  if (url.pathname === '/members/pensa/boards') return Response.json(PensaBoardListSchema.parse([]))
  if (url.pathname === '/members/pensa/projects') return Response.json(PensaProjectListItemSchema.array().parse([]))
  if (url.pathname === '/members/live/workspaces') return Response.json({ workspaces: [] })
  if (url.pathname === '/members/activity-attempts') return Response.json(ActivityAttemptCardSchema.array().parse([]))
  if (url.pathname === '/members/activity-libraries') return Response.json(LearnerLibraryPageSchema.parse({ items: [], nextCursor: null, hasMore: false }))
  if (url.pathname === '/members/teacher-threads/unread-count') return Response.json({ count: 0 })
  if (['/members/gamification/ranking', '/members/gamification/league/me'].includes(url.pathname))
    return Response.json({ error: { code: 'RANKING_NOT_IN_PLAN' } }, { status: 403 })
  if (url.pathname.startsWith('/members/')) {
    const headers = new Headers(req.headers)
    headers.set('x-auth-user-id', claims.sub)
    headers.set('x-auth-account-id', accountId)
    headers.set('x-auth-user-role', 'customer')
    headers.set('x-auth-user-status', 'active')
    headers.set('x-auth-kids-context', 'student')
    const response = await fixture.app.handle(new Request(req, { headers }))
    if (url.pathname === '/members/gamification/me' && response.status === 200) {
      const data = await response.json()
      return Response.json({ ...data, platform, ageBand, tools: learnerToolsView({ band, ageBand: band, policy: new Map(), retained: [], legacyJourney: [] }) })
    }
    if (!response.ok) {
      const body = await response.clone().json().catch(() => null)
      const expectedRankingDenial = response.status === 403
        && ['/members/gamification/ranking', '/members/gamification/league/me'].includes(url.pathname)
        && body?.error?.code === 'RANKING_NOT_IN_PLAN'
      if (!expectedRankingDenial) invalid.push({ key, status: response.status, code: body?.error?.code ?? null })
    }
    return response
  }
  invalid.push({ key, reason: 'unsupported-fixture-route' })
  return Response.json({ error: { code: 'UNSUPPORTED_QA_ROUTE' } }, { status: 404 })
} })
const tls = createHttpsServer({ key: readFileSync(process.env.QA_TLS_KEY!), cert: readFileSync(process.env.QA_TLS_CERT!) }, async (req, res) => {
  try {
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(Buffer.from(chunk))
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) if (v && !['host', 'connection'].includes(k)) headers.set(k, Array.isArray(v) ? v.join(',') : v)
    const response = await fetch(`http://127.0.0.1:3048${req.url}`, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined, redirect: 'manual' })
    const replyHeaders = new Headers(response.headers)
    // fetch decodes compressed bodies; the proxy must not advertise the original encoding/size.
    replyHeaders.delete('content-encoding'); replyHeaders.delete('content-length'); replyHeaders.delete('transfer-encoding')
    res.writeHead(response.status, Object.fromEntries(replyHeaders))
    if (response.body) for await (const chunk of response.body) res.write(chunk)
    res.end()
  } catch { res.writeHead(502); res.end('ISOLATED_NEXT_UNAVAILABLE') }
})
await new Promise<void>(resolve => tls.listen(3049, '127.0.0.1', resolve))
const browser = await chromium.launch({ headless: true })
const rows: any[] = []
const pageErrors: string[] = []
const failedRequests: any[] = []
const externalRequests = new Set<string>()
const serverLogs: { version: string; text: string }[] = []
let next: ReturnType<typeof spawn> | undefined
async function start(root: string, version: string) {
  reset()
  next = spawn('node', ['scripts/serve-e2e.mjs'], { cwd: join(root, 'packages/community-kids'), env: {
    ...process.env, NODE_ENV: 'production', PORT: '3048', HOSTNAME: '127.0.0.1', APP_PUBLIC_URL: origin,
    GATEWAY_URL: issuer, JWT_ISSUER: issuer, JWT_AUDIENCE: 'kids-ssr-qa', JWT_JWKS_URL: `${issuer}/auth/.well-known/jwks.json`,
    MEMBER_SHELL_HMAC_SECRET: 'isolated-qa-member-shell-secret-32', CREATION_CLEANUP_CRON_SECRET: 'isolated-qa-cleanup-secret-32',
    PARENT_GATE_HMAC_SECRET: 'isolated-qa-parent-gate-secret-at-least-32-characters', COMMUNITY_URL: 'https://family.example.test',
  }, stdio: ['ignore', 'pipe', 'pipe'] })
  const logs: string[] = []
  next.stdout!.on('data', d => { logs.push(String(d)); serverLogs.push({ version, text: String(d) }) })
  next.stderr!.on('data', d => { logs.push(String(d)); serverLogs.push({ version, text: String(d) }) })
  for (let attempt = 0; attempt < 120; attempt++) {
    if (next.exitCode !== null) throw Error(`NEXT_EXIT_${version}: ${logs.join('').slice(-3000)}`)
    try { const r = await fetch('http://127.0.0.1:3048/login'); if (r.status === 200) return } catch {}
    await Bun.sleep(500)
  }
  throw Error(`NEXT_NOT_READY_${version}`)
}
async function stop() {
  if (!next) return
  const child = next; next = undefined
  const ended = new Promise<void>(resolve => child.once('exit', () => resolve()))
  child.kill('SIGTERM')
  await Promise.race([ended, Bun.sleep(5000).then(() => { if (child.exitCode === null) child.kill('SIGKILL') })])
}
try {
  for (let repetition = 0; repetition < (profiling ? 1 : 3); repetition++) {
    const versions = repetition % 2 ? [['candidate', candidate], ['baseline', baseline]] : [['baseline', baseline], ['candidate', candidate]]
    for (const [version, root] of versions) {
      await start(root, version)
      if (profiling) {
        const serverRoot = join(root, 'packages/community-kids/.next/standalone/packages/community-kids/.next/server')
        for (const file of readdirSync(serverRoot, { recursive: true }) as string[])
          if (file.endsWith('/criar/page_client-reference-manifest.js'))
            writeFileSync(join(artifacts, `${version}-criar-client-manifest.js`), readFileSync(join(serverRoot, file)))
      }
      for (const profile of (profiling ? [profiles[0]] : profiles)) for (const route of (profiling ? ['/criar'] : ['/', '/criar'])) {
        const token = await new SignJWT({ email: 'synthetic@example.test', firstName: 'QA', lastName: '', role: 'customer', status: 'active', typ: 'access', app: 'kids', pfl: { accountId, name: 'QA' }, kids: { kind: 'student', sessionId: '44444444-4444-4444-8444-444444444444', deviceId: '55555555-5555-4555-8555-555555555555', grantId: '66666666-6666-4666-8666-666666666666' } })
          .setProtectedHeader({ alg: 'RS256', kid: jwk.kid }).setSubject(profile.id).setIssuer(issuer).setAudience('kids-ssr-qa').setIssuedAt().setExpirationTime('1h').sign(privateKey)
        const context = await browser.newContext({ viewport: { width: 1441, height: 936 }, ignoreHTTPSErrors: true })
        // Returning learner, browser cache cold: the same previously-dismissed legacy guide
        // in both versions. First-use presentation is qualified separately in the 84-case matrix.
        await context.addInitScript(({ expectedOrigin, welcome, avatar, start }) => {
          if (location.origin !== expectedOrigin) return
          localStorage.setItem(welcome, '1'); localStorage.setItem(start, '1'); sessionStorage.setItem(avatar, '1')
        }, { expectedOrigin: origin, welcome: childGuideWelcomeSeenKey(profile.id), avatar: childGuideAvatarDismissedKey(profile.id), start: childGuideStartDismissedKey(profile.id) })
        await context.addCookies(['__Host-sz_kids_access', '__Host-sz_kids_refresh'].map(name => ({ name, value: name.endsWith('access') ? token : 'isolated-refresh-not-used', url: origin, secure: true, httpOnly: true, sameSite: 'Lax' as const })))
        const page = await context.newPage()
        const profiler = profiling ? await context.newCDPSession(page) : null
        if (profiler) { await profiler.send('Profiler.enable'); await profiler.send('Profiler.start') }
        let phase = 'navigation'
        page.on('pageerror', error => pageErrors.push(error.message))
        page.on('requestfailed', req => failedRequests.push({ version, band: profile.band, route, phase, path: new URL(req.url()).pathname, error: req.failure()?.errorText }))
        page.on('request', req => { if (new URL(req.url()).origin !== origin) externalRequests.add(new URL(req.url()).origin) })
        for (const temperature of (profiling ? ['cold'] : ['cold', 'warm'])) {
          phase = 'navigation'
          const response = await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 20000 })
          assert.equal(response?.status(), 200, `${version}/${profile.band}/${route}: ${serverLogs.slice(-5).map(x => x.text).join('').slice(-2000)}`)
          assert.equal(new URL(page.url()).pathname, route)
          await page.locator('main').waitFor()
          if (route === '/') await page.locator('main h1').first().waitFor()
          await page.evaluate(() => document.fonts.ready)
          // A usable destination exists in both versions; record before any screenshot/assertion traversal.
          const selector = route === '/' ? '#kids-app-sidebar a[href="/trilhas"]' : 'main a[href="/pinta"]'
          const action = page.locator(selector).first()
          await action.waitFor({ timeout: 10000 })
          await action.click({ trial: true, timeout: 10000 })
          const metrics = await page.evaluate(() => {
            const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
            const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
            return { actionReadyMs: Math.round(performance.now()), ttfbMs: Math.round(nav.responseStart), transferBytes: nav.transferSize + resources.reduce((sum, r) => sum + r.transferSize, 0), resourceRequests: resources.length, usedJSHeapBytes: (performance as any).memory?.usedJSHeapSize ?? null }
          })
          if (profiler) {
            const profileData = await profiler.send('Profiler.stop')
            writeFileSync(join(artifacts, `${version}-criar.cpuprofile`), JSON.stringify(profileData.profile))
            await page.waitForTimeout(1500)
            const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(r => {
              const v = r as PerformanceResourceTiming
              return { path: new URL(v.name).pathname, initiator: v.initiatorType, transferBytes: v.transferSize, encodedBytes: v.encodedBodySize, decodedBytes: v.decodedBodySize, startMs: Math.round(v.startTime), durationMs: Math.round(v.duration) }
            }))
            resourceInventory.push({ version, route, phase: '1500ms-after-action-ready', resources })
            for (const r of resources)
              if (r.path.startsWith('/_next/static/chunks/') && r.path.endsWith('.js') && r.decodedBytes > 300000)
                writeFileSync(join(artifacts, `${version}-${r.path.split('/').pop()}`), readFileSync(join(root, 'packages/community-kids/.next/static/chunks', r.path.split('/').pop()!)))
          }
          await action.focus()
          assert.equal(await action.evaluate(a => a === document.activeElement), true)
          rows.push({ version, repetition, band: profile.band, route, temperature, actionTarget: route === '/' ? 'Aprender (with Home h1 rendered)' : 'Pinta (Criar)', ...metrics })
          phase = 'stationary'; await page.waitForTimeout(1000)
        }
        phase = 'closing'; await context.close()
      }
      await stop()
    }
  }
  assert.deepEqual(invalid, [], 'Every fixture route must be explicit and valid')
  assert.deepEqual(pageErrors, [])
  assert.equal(externalRequests.size, 0)
  const receipt = { kind: profiling ? 'controlled-next-ssr-cpu-resource-profile' : 'controlled-next-ssr-comparison', baseline: baselineSha, candidate: candidateSha, capturedAt: new Date().toISOString(), protocol: profiling ? 'Separate CPU/resource diagnostic, not latency qualification: one Faisca cold-cache Criar page per version, same runner/browser/fixtures and returning-learner guide flags. Profiler active during readiness; inventory captured 1500ms later. No three-sample or alternating-order claim. No real data or staging traffic.' : 'Actual standalone production Next builds, same runner/Chromium/viewport, RS256 synthetic student sessions and current Members in-memory HTTP implementation, same empty learner work/course fixtures and owned creator tools, fixed backend clock and 20ms gateway delay; no staging credentials or data. Returning learner: legacy welcome/avatar/start guide flags previously dismissed identically in both versions; cold refers to browser cache, not first use. Alternating A/B order, fresh browser context per band/route then immediate warm load. 3 samples per cell, not p95. Fonts plus rendered Home heading and trial-clickable Aprender entry; Criar requires the Pinta entry. Keyboard focus confirmed; editor itself is not entered.', rows, pageErrors, failedRequests, invalid, externalRequests: [...externalRequests], gatewayRoutes: Object.fromEntries(observed) }
  writeFileSync(join(artifacts, profiling ? 'controlled-ssr-profile.json' : 'controlled-ssr-comparison.json'), JSON.stringify({ ...receipt, resourceInventory }, null, 2) + '\n')
  console.log(JSON.stringify({ rows: rows.length, pageErrors: pageErrors.length, invalid: invalid.length }))
} finally {
  writeFileSync(join(artifacts, 'isolated-diagnostic-state.json'), JSON.stringify({ rows, invalid, observed: Object.fromEntries(observed), serverLogs, pageErrors, failedRequests }, null, 2) + '\n')
  await stop(); await browser.close(); await new Promise<void>(resolve => tls.close(() => resolve())); gateway.stop(true)
}
