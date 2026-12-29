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

/**
 * MP-63: como a sala acabou para quem estava nela, no tanto que a tela pode dizer (a rota
 * `GET /v1/rooms/:id/outcome` do serviço, só para quem teve lugar na sala). Nunca o motivo cru nem
 * quem é a outra família:
 *
 * - `open`: a sala continua aberta (a pessoa saiu ou foi tirada; a tela não diz por quê);
 * - `staff`: a equipe do Sistema Zero encerrou;
 * - `your-guardian`: o responsável de quem pergunta encerrou (a sala era de um jogo da família dela);
 * - `closed`: outro responsável encerrou, ou a exclusão de uma conta fechou a sala;
 * - `failed`: a sala parou de funcionar (processo, diário, retomada ou abertura);
 * - `withdrawn`: o jogo da sala saiu do Mural (MP-45, 28/12/2026: a sala do jogo de outro autor
 *   fecha com o motivo, para quem abriu e para quem entrou);
 * - `other`: o resto (quem hospeda encerrou, sala vazia, direito do autor, escola), que a tela já
 *   explica pelo jeito que a conexão fechou.
 */
export const ROOM_OUTCOMES = [
  'open',
  'staff',
  'your-guardian',
  'closed',
  'failed',
  'withdrawn',
  'other',
] as const

export type RoomOutcome = (typeof ROOM_OUTCOMES)[number]

const OUTCOMES: ReadonlySet<string> = new Set(ROOM_OUTCOMES)

export function isRoomOutcome(value: unknown): value is RoomOutcome {
  return typeof value === 'string' && OUTCOMES.has(value)
}

/** Os motivos em que a sala parou de funcionar (nada que alguém escolheu). */
const FAILURES: ReadonlySet<RoomCloseReason> = new Set<RoomCloseReason>([
  'lease-expired',
  'lease-lost',
  'owner-lost',
  'durability-lost',
  'kernel-failed',
  'create-failed',
  'kernel-mismatch',
  'rules-unavailable',
  'rules-invalid',
  'rules-mismatch',
  'artifact-unavailable',
  'disposed',
  'node-drained',
  'recovery-expired',
  'recovery-failed',
  'recovery-key-unknown',
])

/**
 * O que a tela diz de uma sala fechada com `reason`. `sameFamilyAsAuthor`: quem pergunta é o autor
 * do jogo ou entrou pela própria família (o responsável que encerra é o do autor).
 */
export function roomOutcomeOf(
  reason: RoomCloseReason,
  input: { readonly sameFamilyAsAuthor: boolean },
): RoomOutcome {
  if (reason === 'admin-closed') return 'staff'
  if (reason === 'guardian-closed') return input.sameFamilyAsAuthor ? 'your-guardian' : 'closed'
  if (reason === 'account-purged') return 'closed'
  if (reason === 'publication-withdrawn') return 'withdrawn'
  return FAILURES.has(reason) ? 'failed' : 'other'
}
