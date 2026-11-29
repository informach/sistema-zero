// Aceite do convite para trabalhar numa instituição (Famílias e Escolas, lote 11). Handler só
// deste app: a lógica e a régua da conta própria estão em `server/institution-invitation.ts`.
import { acceptInvitation } from '@/server/institution-invitation'

export const POST = acceptInvitation
