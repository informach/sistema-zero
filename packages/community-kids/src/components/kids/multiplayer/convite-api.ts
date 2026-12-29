import { ADMISSION_REFUSAL_TEXT } from '@sistemazero/core/multiplayer/invitation'
import type { RecusaDoConvite } from '@sistemazero/member-shell/lib/convite-da-sala'

/**
 * O convite da sala no Kids (MP-45 e MP-46). A leitura do código, a consulta e o pedido são os do
 * member-shell (`lib/convite-da-sala`, comuns ao Família desde 28/12/2026); aqui ficam as frases da
 * prancha "Criança: o convite não vale mais".
 */
export {
  ateQuando,
  type Buscar,
  codigoDoConvite,
  consultarConvite,
  esquecerConvite,
  guardarConvite,
  lerConviteDoEndereco,
  pedirParaEntrar,
  type RecusaDoConvite,
} from '@sistemazero/member-shell/lib/convite-da-sala'

/** As frases da prancha "Criança: o convite não vale mais" para os outros motivos. */
export const FRASE_DA_RECUSA: Record<
  Exclude<RecusaDoConvite, 'convite-invalido' | 'sem-sessao' | 'sessao-mudou' | 'adulto-de-fora'>,
  string
> = {
  'sem-permissao':
    'Quem cuida de você ainda não deixou entrar em salas de jogo de outras pessoas. Peça para olharem em Limites, no app Família.',
  'sala-cheia': 'Esta sala já tem quatro jogadores. Tente de novo mais tarde.',
  'sem-apelido': ADMISSION_REFUSAL_TEXT.public_nickname_required,
  outra:
    'Você não vai entrar nesta sala agora. Pode jogar sozinho ou chamar alguém da sua família.',
}

/** A frase de um motivo de recusa (o convite inválido tem a janela própria). */
export function fraseDaRecusa(motivo: RecusaDoConvite): string {
  if (motivo === 'sem-permissao' || motivo === 'sala-cheia' || motivo === 'sem-apelido')
    return FRASE_DA_RECUSA[motivo]
  return FRASE_DA_RECUSA.outra
}
