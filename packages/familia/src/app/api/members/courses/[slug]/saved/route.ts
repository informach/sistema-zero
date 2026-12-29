// Shim: guardar/tirar da "Minha lista" (proposta Família 1.8); a lógica vive no member-shell.
import { shell } from '@/server/shell'

export const { PUT, DELETE } = shell.routes.savedCourse
