import 'server-only'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { readMyWallsView } from '@sistemazero/member-shell/lib/kids-walls'
import { cache } from 'react'
import { getSession } from './session'
import { shell } from './shell'

/**
 * Os murais da criança (Famílias e Escolas, lote 17; contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 3.4 e 8): o que o menu, a
 * Comunidade, o Início, a página do curso e a página `/murais/[instituicao]` mostram.
 *
 * Uma ida por requisição (`cache` aqui e no member-shell), só na sessão de perfil da criança (o hub
 * responde `KIDS_ONLY` ao resto) e com o prazo curto do menu (1,5 s). Qualquer falha (rede, prazo,
 * hub antigo sem a rota, resposta torta) = `null`: as telas ficam como hoje.
 */
export const getMyWallsReadonly = cache(async (): Promise<MyWallsView | null> => {
  const session = await getSession()
  if (!session?.activeProfile || session.kids?.kind === 'parent') return null
  try {
    const res = await shell.hub.myWallsReadonly()
    return res.status === 200 ? readMyWallsView(res.body) : null
  } catch {
    return null
  }
})
