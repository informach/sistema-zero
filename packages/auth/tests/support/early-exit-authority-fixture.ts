import { Elysia } from 'elysia'
import { SignJWT } from 'jose'
import { ReadOwnRegularSessionService } from '../../src/application/internal/read-own-regular-session.service'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleOwnRegularSessionRepository } from '../../src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { ownRegularSessionRoutes } from '../../src/interfaces/http/routes/own-regular-session.routes'
/** Auth HTTP real; JWT sintético assinado só para testar stale claims na borda. */
export function earlyExitAuthServer(
  connection: DbConnection,
  clock: () => Date,
  internalToken: string,
) {
  const app = new Elysia().use(
    ownRegularSessionRoutes({
      service: new ReadOwnRegularSessionService(
        new DrizzleOwnRegularSessionRepository(connection.db, clock),
      ),
      internalToken,
    }),
  )
  return Bun.serve({ port: 0, fetch: app.fetch })
}
export function earlyExitStaleAdminJwt(
  actor: { userId: string; sessionId: string },
  secret: string,
) {
  return new SignJWT({
    typ: 'access',
    role: 'admin',
    status: 'active',
    sid: actor.sessionId,
    email: 'admin-sintetico@example.invalid',
    firstName: 'Admin',
    lastName: 'Sintético',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(actor.userId)
    .setIssuer('fam33')
    .setAudience('fam33')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret))
}
