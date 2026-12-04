import type {
  AdultPublicIdentity,
  AdultPublicIdentitySource,
} from '../../src/domain/ports/adult-public-identity-source.port'

/**
 * Dublê do Auth `/auth/internal/adult-public-identities`. Toda conta tem o apelido padrão, salvo
 * a que o teste configurar (`set(id, null)` = sem apelido; `moderate(id)` = tirado pela equipe).
 */
export class FakeAdultPublicIdentities implements AdultPublicIdentitySource {
  readonly identities = new Map<string, AdultPublicIdentity>()
  fail = false
  calls: string[][] = []
  constructor(public defaultNickname: string | null = 'Apelido Teste') {}

  set(userId: string, nickname: string | null) {
    this.identities.set(userId, { nickname, moderated: false })
  }

  moderate(userId: string) {
    this.identities.set(userId, { nickname: null, moderated: true })
  }

  async read(userIds: readonly string[]) {
    this.calls.push([...userIds])
    if (this.fail) throw new Error('auth indisponível')
    return new Map(
      userIds.map((id) => [
        id,
        this.identities.get(id) ?? { nickname: this.defaultNickname, moderated: false },
      ]),
    )
  }
}
