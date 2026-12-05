import { schoolTicketRoutes } from '@/server/school-routes'

// O bilhete da escola (lote F, F1): confere o código e o nascimento no Auth (a própria conta do
// responsável, com o documento da mesma sessão). Só depois aparecem o nome, a turma e a escola.
export const { POST } = schoolTicketRoutes.check
