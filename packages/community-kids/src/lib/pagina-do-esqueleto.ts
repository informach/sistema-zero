/** A página que está chegando (os esqueletos da Faísca e do Explorador desenham as formas dela). */
export type PaginaDoEsqueleto =
  | 'inicio'
  | 'criar'
  | 'aprender'
  | 'curso'
  | 'aula'
  | 'meu-espaco'
  | 'mural'
  | 'outra'

/** A página de agora pelo endereço (o `loading.tsx` de fora serve a várias rotas). */
export function paginaDoEndereco(caminho: string): PaginaDoEsqueleto {
  if (caminho === '/' || caminho === '') return 'inicio'
  if (caminho === '/criar' || caminho.startsWith('/criar/')) return 'criar'
  if (caminho === '/trilhas' || caminho.startsWith('/trilhas/')) return 'aprender'
  if (/^\/cursos\/[^/]+\/aulas\//.test(caminho)) return 'aula'
  if (/^\/cursos\/[^/]+\/?$/.test(caminho)) return 'curso'
  if (caminho === '/perfil' || caminho.startsWith('/perfil/')) return 'meu-espaco'
  if (caminho.startsWith('/mural-dos-criadores')) return 'mural'
  return 'outra'
}
