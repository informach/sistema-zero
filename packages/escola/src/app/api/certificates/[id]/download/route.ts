// P9 (A3): baixar o certificado da trilha da formação, pela leitura própria do member-shell (o
// mesmo atalho do Família). Baixar nunca emite um certificado novo.
import { shell } from '@/server/shell'

export const { GET } = shell.routes.certificateOwnExport
