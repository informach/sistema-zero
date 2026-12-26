export const COMO_FAZER = '/como-fazer'
export const enderecoDaExplicacao = (slug: string) => `${COMO_FAZER}/${encodeURIComponent(slug)}`
export const enderecoDoAssunto = (slug: string) =>
  `${COMO_FAZER}/colecao/${encodeURIComponent(slug)}`
export const enderecoDaDica = (id: string) => `${COMO_FAZER}?dica=${encodeURIComponent(id)}`
