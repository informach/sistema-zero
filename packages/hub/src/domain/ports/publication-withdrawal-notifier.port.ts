/**
 * MP-25: um post de vitrine do Estúdio (com `playId`) saiu do ar. O Hub avisa o Multiplayer para
 * as salas daquela publicação conferirem já; o aviso nunca trava nem derruba quem mudou o post
 * (falhou, a reconferência periódica das salas continua valendo).
 */
export interface PublicationWithdrawalNotifier {
  withdrawn(input: { playId: string; status: 'hidden' | 'rejected' | 'deleted' }): void
}

export const noopPublicationWithdrawalNotifier: PublicationWithdrawalNotifier = {
  withdrawn() {},
}
