const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}'
export const idDoAcervo = new RegExp(`^${uuid}$`)
export const conviteDoAcervo = new RegExp(`^criar-(pessoal|rotina|juntos)-(${uuid})$`)
