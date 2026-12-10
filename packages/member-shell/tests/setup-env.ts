import { afterEach } from 'bun:test'
// Sem dependências nem leitura de env: carregar antes das variáveis abaixo não muda nada.
import { resetPageSessionIdForTests } from '../src/lib/session-fetch'

// O cache de `getEnv()` pode ser aquecido por qualquer arquivo da suíte.
// Defina a configuração compartilhada antes que os testes sejam carregados.
process.env.JWT_HS256_SECRET ??= 'test-jwt-secret-with-32-characters'
process.env.GATEWAY_URL ??= 'http://gateway.test'
process.env.MEMBER_SHELL_HMAC_SECRET ??= 'member-shell-test-secret-32-characters'
process.env.R2_ACCOUNT_ID ??= 'test-account'
process.env.R2_ACCESS_KEY_ID ??= 'test-access-key'
process.env.R2_SECRET_ACCESS_KEY ??= 'test-secret-key'
process.env.R2_UGC_BUCKET ??= 'test-ugc'
process.env.R2_PRIVATE_BUCKET ??= 'test-private'
process.env.CREATION_CLEANUP_CRON_SECRET ??= 'test-creation-cleanup-secret'
process.env.STUDIO_AI_RECONCILE_CRON_SECRET ??= 'local-studio-reconciliation-test-only'

// A prova da sessão que o `sessionFetch` guarda na primeira leitura da meta `sz-session` é do
// documento, e o bun roda todos os arquivos no mesmo processo: a de um teste não pode assinar os
// pedidos do seguinte (run 47664514443; o mesmo do community-kids, run 47655861472).
afterEach(resetPageSessionIdForTests)
