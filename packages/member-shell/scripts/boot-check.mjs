/**
 * Launcher de PRODUÇÃO da área do aluno (CMD do Dockerfile): valida a env e SÓ
 * então sobe o `server.js` do Next standalone.
 *
 * Por que não só o `instrumentation.ts`? Em produção o Next 16 NÃO roda o
 * `register()` no boot: o `NextServer.prepare()` pula em prod e o
 * `route-module.prepare` chama `ensureInstrumentationRegistered` por request
 * SEM await (fire-and-forget) — um `throw` ali não derruba o servidor
 * (verificado empiricamente no standalone 16.2.7, no admin). A instrumentation
 * segue no repo p/ feedback em DEV; este script é o fail-fast REAL de produção.
 *
 * Mantenha as regras em sincronia com `src/instrumentation.ts`.
 */
const prod = process.env.NODE_ENV === 'production'
const requireCreationCleanup = process.argv.includes('--require-creation-cleanup')
// O app que sobe vem do CMD do Dockerfile (`--app=@sistemazero/escola`). Sem ele (ou com um nome
// fora do formato), vale o nome histórico do Família.
const appArgument = process.argv.find((arg) => arg.startsWith('--app='))?.slice('--app='.length)
const appName = /^@sistemazero\/[a-z0-9-]+$/.test(appArgument ?? '')
  ? appArgument
  : '@sistemazero/familia'
const problems = []

const hs256 = process.env.JWT_HS256_SECRET?.trim()
const jwksUrl = process.env.JWT_JWKS_URL?.trim()
if (!hs256 && !jwksUrl) {
  problems.push(
    'JWT_HS256_SECRET (dev/HS256) e/ou JWT_JWKS_URL (prod/RS256) — verificação de sessão',
  )
}
if (hs256 && hs256.length < 16) problems.push('JWT_HS256_SECRET com menos de 16 chars')

if (prod) {
  // Mesma régua que o gateway impõe a si mesmo em prod.
  if (!process.env.GATEWAY_URL?.trim()) {
    problems.push('GATEWAY_URL explícito (o default localhost não vale em produção)')
  }
  if (!process.env.JWT_ISSUER?.trim() || !process.env.JWT_AUDIENCE?.trim()) {
    problems.push('JWT_ISSUER e JWT_AUDIENCE (pinagem do emissor — regra de prod do gateway)')
  }
  // Prod usa SÓ RS256 via JWKS; um segredo HS256 forjaria a sessão local das
  // rotas de mídia/downloads (sincronia com src/instrumentation.ts e lib/env.ts).
  if (!jwksUrl) problems.push('JWT_JWKS_URL (produção exige RS256 via JWKS do gateway)')
  if (hs256) {
    problems.push(
      'JWT_HS256_SECRET não deve existir em produção (use só JWKS — HS256 forjaria sessão)',
    )
  }
  const memberShellSecret = process.env.MEMBER_SHELL_HMAC_SECRET?.trim()
  if (!memberShellSecret || memberShellSecret.length < 16) {
    problems.push('MEMBER_SHELL_HMAC_SECRET com pelo menos 16 chars (persistência do Zappy)')
  }
  if (requireCreationCleanup) {
    const cleanupSecret = process.env.CREATION_CLEANUP_CRON_SECRET?.trim()
    if (!cleanupSecret || cleanupSecret.length < 24) {
      problems.push(
        'CREATION_CLEANUP_CRON_SECRET com pelo menos 24 chars (limpeza durável de criações)',
      )
    }
  }
  if (process.env.REQUIRE_PARENT_GATE_HMAC_SECRET === '1') {
    const parentGateSecret = process.env.PARENT_GATE_HMAC_SECRET?.trim()
    if (!parentGateSecret || parentGateSecret.length < 32) {
      problems.push('PARENT_GATE_HMAC_SECRET com pelo menos 32 chars (portão dos pais)')
    }
  }
}

if (problems.length > 0) {
  console.error(`${appName}: env de boot inválida — ${problems.join('; ')}`)
  process.exit(1)
}

// Validação ok → sobe o servidor standalone (mesma pasta deste launcher na imagem).
await import('./server.js')
