import { parseGuestSessionClaim } from '@sistemazero/core/security'
import { jwtVerify, SignJWT } from 'jose'
import type { GuestTokenIssuer } from '../../domain/ports/guest-token-issuer.port'
import type { SigningMaterial } from './keys'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * O token do convidado: o mínimo. `sub` = o convidado, `role` cliente, `status` ativo e a claim
 * `guest` (sessão, conta do responsável e apelido). Sem e-mail, nome, `pfl`, `kids`, `act`,
 * `desktop`, `sid`, `inst` ou `app`. O prazo é o da sessão (no máximo o fim do código, 24 h): não há
 * refresh, e a borda confere a sessão no Auth A CADA pedido, então apagar o convidado corta na hora.
 * O `verifyAccessToken` comum recusa este token (sem a identidade da conta).
 */
export function createGuestTokenIssuer(opts: {
  signing: SigningMaterial
  issuer: string
  audience: string
}): GuestTokenIssuer {
  const { signing, issuer, audience } = opts
  return {
    async issue(input) {
      const guest = parseGuestSessionClaim(input.guest)
      if (!guest || !UUID.test(input.guestId)) throw new Error('Sessão de convidado inválida.')
      const nowSeconds = Math.floor(input.now.getTime() / 1000)
      const expSeconds = Math.floor(input.expiresAt.getTime() / 1000)
      if (expSeconds <= nowSeconds) throw new Error('Prazo da sessão de convidado inválido.')
      const header: { alg: string; kid?: string } = { alg: signing.alg }
      if (signing.kid) header.kid = signing.kid
      const token = await new SignJWT({ role: 'customer', status: 'active', typ: 'access', guest })
        .setProtectedHeader(header)
        .setSubject(input.guestId.toLowerCase())
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt(nowSeconds)
        .setExpirationTime(expSeconds)
        .sign(signing.signKey)
      return { token, expiresAt: new Date(expSeconds * 1000) }
    },

    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, signing.verifyKey, {
          algorithms: [signing.alg],
          issuer,
          audience,
        })
        if (payload.typ !== 'access') return null
        // A claim `guest` nunca convive com outro contexto de sessão.
        for (const name of ['kids', 'pfl', 'act', 'desktop', 'sid', 'auth_time', 'email'])
          if (payload[name] !== undefined) return null
        const guest = parseGuestSessionClaim(payload.guest)
        const sub = typeof payload.sub === 'string' ? payload.sub : ''
        if (!guest || !UUID.test(sub) || typeof payload.exp !== 'number') return null
        return { guestId: sub.toLowerCase(), guest, expiresAt: new Date(payload.exp * 1000) }
      } catch {
        return null
      }
    },
  }
}
