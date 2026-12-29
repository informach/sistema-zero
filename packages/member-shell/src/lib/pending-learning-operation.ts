import { canonicalJson } from '@sistemazero/core/creations'

/** Resposta perdida conserva o nonce. Após o aceite, até conteúdo igual é uma nova intenção. */
export class PendingLearningOperation {
  private pending: { key: string; id: string } | null = null
  constructor(private readonly id: () => string = () => crypto.randomUUID()) {}
  capture<T extends object>(scope: string, payload: T): T & { operationId: string } {
    const captured = structuredClone(payload),
      key = canonicalJson({ scope, payload: captured })
    if (this.pending?.key !== key) this.pending = { key, id: this.id() }
    return { ...captured, operationId: this.pending.id }
  }
  confirmed(operationId: string) {
    if (this.pending?.id === operationId) this.pending = null
  }
}
