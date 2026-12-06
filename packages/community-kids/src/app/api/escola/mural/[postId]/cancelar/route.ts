import { shell } from '@/server/shell'

// C4: tirar o próprio envio do mural da escola (member-shell `routes/school-wall.ts`).
export const { POST } = shell.routes.schoolWallWithdraw
