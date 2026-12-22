import { createHash, randomBytes, randomUUID } from 'node:crypto'
import {
  type CreateSponsoredGuest,
  CreateSponsoredGuestSchema,
  type GuestSessionProof,
  GuestSessionProofRequestSchema,
  SPONSORED_GUEST_CODE_TTL_MS,
  type SponsoredGuestCodeIssued,
  SponsoredGuestCodeSchema,
  type SponsoredGuestList,
  type SponsoredGuestSelf,
  type SponsoredGuestSession,
  type SponsoredGuestView,
  sponsoredGuestNickname,
} from '@sistemazero/core/family-identity/sponsored-play'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import type { GuestTokenIssuer } from '../../domain/ports/guest-token-issuer.port'
import type {
  SponsoredGuestRecord,
  SponsoredPlayRepository,
} from '../../domain/ports/sponsored-play-repository.port'
import {
  GuestCodeInvalidError,
  SponsoredGuestLimitError,
  SponsoredGuestNotFoundError,
} from '../../domain/sponsored-play/errors'

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
/** 32 bytes aleatórios em base64url (43 caracteres): o código vai uma vez para a tela. */
const newCode = () => randomBytes(32).toString('base64url')

/**
 * Convidados gratuitos do Multiplayer (Etapa 5.4, MP-15, purpose `sponsored-play`).
 * - O responsável (conta adulta, na própria sessão regular: quem chama confere) cria até três
 *   convidados com o apelido montado, lista, apaga e gera o código de entrada.
 * - Quem tem o código troca por uma sessão de convidado (uso único, até o fim do código).
 * - Apagar revoga códigos e sessões na hora e avisa o Multiplayer para reconferir os lugares.
 * Convidado de outra conta recebe o mesmo que nada existir.
 */
export class SponsoredPlayService {
  constructor(
    private readonly deps: {
      repository: SponsoredPlayRepository
      tokens: GuestTokenIssuer
      clock: () => Date
      /** O aviso imediato ao Multiplayer (5.5c); nunca trava nem derruba quem apaga. */
      notifyMultiplayer?: (notice: ProfileRevocation) => void
    },
  ) {}

  async list(sponsorUserId: string): Promise<SponsoredGuestList> {
    const sponsor = this.idOf(sponsorUserId)
    const rows = await this.deps.repository.list(sponsor, this.deps.clock())
    return { guests: rows.map(view) }
  }

  async create(sponsorUserId: string, raw: CreateSponsoredGuest): Promise<SponsoredGuestView> {
    const sponsor = this.idOf(sponsorUserId)
    const command = CreateSponsoredGuestSchema.parse(raw)
    const result = await this.deps.repository.create({
      id: randomUUID(),
      sponsorUserId: sponsor,
      parts: command.nickname,
      now: this.deps.clock(),
    })
    if (result.outcome === 'created') return view(result.guest)
    if (result.outcome === 'full') throw new SponsoredGuestLimitError()
    throw new UnauthorizedError('Conta inativa.')
  }

  async remove(sponsorUserId: string, guestId: string): Promise<{ deleted: true }> {
    const sponsor = this.idOf(sponsorUserId)
    const guest = this.guestIdOf(guestId)
    const removed = await this.deps.repository.remove({
      sponsorUserId: sponsor,
      guestId: guest,
      now: this.deps.clock(),
    })
    if (!removed) throw new SponsoredGuestNotFoundError()
    // As sessões já foram revogadas (a borda corta o próximo pedido); o Multiplayer tira o lugar.
    this.deps.notifyMultiplayer?.({
      accountId: null,
      profileIds: [guest],
      reason: 'profile_archived',
    })
    return { deleted: true }
  }

  async issueCode(sponsorUserId: string, guestId: string): Promise<SponsoredGuestCodeIssued> {
    const sponsor = this.idOf(sponsorUserId)
    const guest = this.guestIdOf(guestId)
    const now = this.deps.clock()
    const code = newCode()
    const expiresAt = new Date(now.getTime() + SPONSORED_GUEST_CODE_TTL_MS)
    const issued = await this.deps.repository.issueCode({
      id: randomUUID(),
      sponsorUserId: sponsor,
      guestId: guest,
      tokenHash: sha256(code),
      now,
      expiresAt,
    })
    if (!issued) throw new SponsoredGuestNotFoundError()
    return { guestId: guest, code, expiresAt: expiresAt.toISOString() }
  }

  /** A troca pública do código pela sessão de convidado. */
  async exchange(rawCode: unknown): Promise<SponsoredGuestSession> {
    const code = SponsoredGuestCodeSchema.safeParse(rawCode)
    if (!code.success) throw new GuestCodeInvalidError()
    const now = this.deps.clock()
    const session = await this.deps.repository.exchange({
      tokenHash: sha256(code.data),
      sessionId: randomUUID(),
      now,
    })
    if (!session) throw new GuestCodeInvalidError()
    const nickname = sponsoredGuestNickname(session.parts)
    const issued = await this.deps.tokens.issue({
      guestId: session.guestId,
      guest: { sessionId: session.sessionId, accountId: session.sponsorUserId, nickname },
      expiresAt: session.expiresAt,
      now,
    })
    return {
      accessToken: issued.token,
      expiresAt: issued.expiresAt.toISOString(),
      guest: { id: session.guestId, nickname },
    }
  }

  /**
   * O token do convidado vale AGORA? A borda pergunta a cada pedido. `null` = encerrado, vencido,
   * convidado apagado ou conta do responsável inativa.
   */
  async validate(token: string | undefined): Promise<SponsoredGuestSelf | null> {
    if (!token) return null
    const claims = await this.deps.tokens.verify(token)
    if (!claims) return null
    const session = await this.deps.repository.session({
      sessionId: claims.guest.sessionId,
      guestId: claims.guestId,
      sponsorUserId: claims.guest.accountId,
      now: this.deps.clock(),
    })
    if (!session) return null
    const nickname = sponsoredGuestNickname(session.parts)
    // O apelido assinado tem de ser o de agora (o convidado não muda de apelido).
    if (nickname !== claims.guest.nickname) return null
    return {
      guest: { id: session.guestId, nickname },
      sessionExpiresAt: session.expiresAt.toISOString(),
    }
  }

  /** Prova S2S (Members): a sessão de convidado guardada num lugar da sala ainda vale? */
  async proveSession(raw: unknown): Promise<GuestSessionProof> {
    const request = GuestSessionProofRequestSchema.parse(raw)
    const now = this.deps.clock()
    const session = await this.deps.repository.session({
      sessionId: request.sessionId.toLowerCase(),
      guestId: request.guestId.toLowerCase(),
      sponsorUserId: request.accountId.toLowerCase(),
      now,
    })
    return { request, valid: session !== null, checkedAt: now.toISOString() }
  }

  private idOf(raw: string): string {
    const parsed = IdentityUuidSchema.safeParse(raw)
    if (!parsed.success) throw new UnauthorizedError('Sessão do responsável inválida.')
    return parsed.data.toLowerCase()
  }

  private guestIdOf(raw: string): string {
    const parsed = IdentityUuidSchema.safeParse(raw)
    if (!parsed.success) throw new SponsoredGuestNotFoundError()
    return parsed.data.toLowerCase()
  }
}

function view(row: SponsoredGuestRecord): SponsoredGuestView {
  return {
    id: row.id,
    nickname: sponsoredGuestNickname(row.parts),
    createdAt: row.createdAt.toISOString(),
    code: row.codeExpiresAt ? { expiresAt: row.codeExpiresAt.toISOString() } : null,
  }
}
