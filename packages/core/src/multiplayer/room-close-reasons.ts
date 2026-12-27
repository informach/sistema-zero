/**
 * MP-63: os motivos de encerramento de uma sala de jogo, fonte única. O serviço de salas grava o
 * motivo em `rooms.close_reason` (e no evento `room-<motivo>` do diário) e o registro `room.ended`
 * o repete; todo fechamento do serviço é tipado por esta lista. Os runbooks da operação
 * (`docs/operacao/multiplayer/incidentes.md`, "Índice dos motivos") têm uma linha para cada um,
 * conferida por `packages/multiplayer/tests/unit/runbooks.test.ts`: motivo novo aqui sem
 * orientação para a operação e texto para a pessoa reprova o teste.
 *
 * Só código do registro: a tela nunca mostra o motivo cru (a pessoa vê o texto do código de erro
 * do contrato, `./errors`, ou a frase da tela de fim da sala).
 */
export const ROOM_CLOSE_REASONS = [
  // Quem joga ou a própria sala.
  /** Quem hospeda encerrou a partida. */
  'host-closed',
  /** Quem hospedava saiu e ninguém conectado pôde receber a vez (60 s, 5.5). */
  'host-left',
  /** Ninguém na sala por 120 s. */
  'empty',
  /** Sala esperando começar, parada por 300 s. */
  'lobby-idle',
  /** Sala só reservada: o processo dono não chegou em 30 s. */
  'reservation-expired',
  // Direitos.
  /** O direito de hospedar acabou (prazo, revogação, chave do responsável, tempo do dia). */
  'access-ended',
  /** A publicação do Mural saiu do ar (MP-25). */
  'publication-withdrawn',
  // Processo, posse e durabilidade.
  /** A posse venceu sem renovação: o processo se cercou (a linha não muda). */
  'lease-expired',
  /** Outro processo tomou a posse (a linha não muda). */
  'lease-lost',
  /** Posse vencida sem retomada ligada: a varredura fecha a sala sem dono. */
  'owner-lost',
  /** 60 s sem gravar o diário. */
  'durability-lost',
  /** O kernel da sala travou, saiu ou passou do orçamento (MP-18). */
  'kernel-failed',
  // Abertura no processo dono (a sala reservada não chega a jogar).
  /** A sala não chegou a abrir no processo depois da reserva. */
  'create-failed',
  /** A sala foi reservada para outro kernel que o deste processo. */
  'kernel-mismatch',
  /** As regras conferidas da sala não estavam disponíveis para este processo. */
  'rules-unavailable',
  /** As regras da sala não passaram na validação do contrato. */
  'rules-invalid',
  /** As regras lidas não têm o hash gravado na sala. */
  'rules-mismatch',
  /** A cópia conferida do jogo não foi gravada no armazenamento privado. */
  'artifact-unavailable',
  // Saída do processo.
  /** O processo encerrou a sala ao ser descartado. */
  'disposed',
  /** Drenagem sem durabilidade: a sala passou do prazo de `MP_DRAIN_GRACE_MS`. */
  'node-drained',
  // Retomada (6.5).
  /** O prazo da retomada venceu, ou só um nó de outro kernel podia retomar. */
  'recovery-expired',
  /** Checkpoint, diário ou cópia das regras não conferiram na retomada. */
  'recovery-failed',
  /** A chave do diário saiu do anel `MP_JOURNAL_KEYS` antes de a sala acabar. */
  'recovery-key-unknown',
  // Quem cuida.
  /** A equipe encerrou pelo Admin (Conteúdo › Multiplayer, MP-48). */
  'admin-closed',
  /** O responsável encerrou pelo Família (MP-47). */
  'guardian-closed',
  /** A escola encerrou pela aba "Salas de jogo". */
  'school-closed',
  /** A escola desligou as salas de jogo da turma em Combinados. */
  'school-switched-off',
  /** A exclusão da conta ou do perfil (MP-55) fechou as salas da pessoa. */
  'account-purged',
] as const

export type RoomCloseReason = (typeof ROOM_CLOSE_REASONS)[number]

const KNOWN: ReadonlySet<string> = new Set(ROOM_CLOSE_REASONS)

export function isRoomCloseReason(value: unknown): value is RoomCloseReason {
  return typeof value === 'string' && KNOWN.has(value)
}
