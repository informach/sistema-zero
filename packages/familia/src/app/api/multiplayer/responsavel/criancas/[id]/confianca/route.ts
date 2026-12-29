import { shell } from '@/server/shell'

// Os vínculos de confiança da criança (Etapa 5.3b): só o apelido da criança amiga.
export const { GET } = shell.routes.multiplayer.guardianTrustedLinks
