import type { ProMultiplayerBuild } from './multiplayerBuild'

type Entry = {
  build: Promise<ProMultiplayerBuild>
  expiresAt?: number
}

/** Quatro telas podem pedir o mesmo jogo. Reusar a promessa inteira (inclusive a falha)
 * e decidir a renovação antes de qualquer await, para só a primeira disparar o compilador.
 * O cache contém só o jogo, nunca os dados ou a autorização de quem vai jogar. */
export class ProMultiplayerBuildCache {
  private readonly entries = new Map<string, Entry>()

  get(key: string, compile: () => Promise<ProMultiplayerBuild>) {
    const cached = this.entries.get(key)
    if (cached) {
      this.entries.delete(key)
      if (cached.expiresAt === undefined || cached.expiresAt > Date.now() + 60_000) {
        this.entries.set(key, cached)
        return cached.build
      }
    }
    const entry: Entry = { build: compile() }
    this.entries.set(key, entry)
    if (this.entries.size > 4) {
      const oldest = this.entries.keys().next()
      if (!oldest.done) this.entries.delete(oldest.value)
    }
    void entry.build.then(
      ({ game }) => {
        if (game.kind === 'artifact') entry.expiresAt = game.expiresAt
      },
      () => {
        if (this.entries.get(key) === entry) this.entries.delete(key)
      },
    )
    return entry.build
  }

  clear() {
    this.entries.clear()
  }
}
