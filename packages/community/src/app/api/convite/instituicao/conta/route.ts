// Cadastro de quem foi convidado e ainda não tem conta (Famílias e Escolas, lote 11). Handler só
// deste app: a lógica está em `server/institution-invitation.ts`.
import { createInvitedAccount } from '@/server/institution-invitation'

export const POST = createInvitedAccount
