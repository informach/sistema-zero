import { test } from 'bun:test'

/**
 * Testes com Postgres e Redis reais são opt-in (CLAUDE.md da raiz): sem `MP_TEST_DATABASE_URL`
 * eles pulam calados, e as suítes passam sem nenhum `.env`. O CI roda todos pelo
 * `scripts/multiplayer/test-foundation.ts`, que sempre sobe os serviços descartáveis e fornece a
 * variável, então lá nada é pulado. Pulado não qualifica SQL.
 */
export const dbTest = process.env.MP_TEST_DATABASE_URL ? test : test.skip
