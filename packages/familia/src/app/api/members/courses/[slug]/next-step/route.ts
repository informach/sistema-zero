// Shim: o próximo passo do adulto num curso (redesenho do Família, 12/12/2026); a lógica vive no
// member-shell.
import { shell } from '@/server/shell'

export const { GET, PUT } = shell.routes.courseNextStep
