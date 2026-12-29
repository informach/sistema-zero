// Shim: "Marcar como feita" (e desfazer) da ideia para casa do curso (Mesa da família, lote 4); a
// lógica vive no member-shell. Guardar a ideia é o PUT de `../route.ts` com `kind: 'ideia'`.
import { shell } from '@/server/shell'

export const { PATCH } = shell.routes.courseIdeaDone
