/**
 * C4 (Sistema Zero Escola): o mural da escola como o BFF do tablet responde (`/api/escola/mural*`),
 * o mesmo na prova de navegador (`tests/escola-mural-browser.mjs`) e na montagem em happy-dom
 * (`tests/school-mural.test.tsx`). JavaScript puro: a prova roda no `node`. Os nomes são apelidos
 * do crachá; nenhum nome do cadastro aparece.
 */
export const ESCOLA = 'Escola Ipê Amarelo'
export const POST_FAROL = 'a7a7a7a7-a7a7-4a7a-8a7a-a7a7a7a7a7a7'
export const POST_NAVE = 'a8a8a8a8-a8a8-4a8a-8a8a-a8a8a8a8a8a8'
export const POST_MEU = 'a9a9a9a9-a9a9-4a9a-8a9a-a9a9a9a9a9a9'
export const POST_MUDOU = 'aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
/** Revisão do C4: o envio do próprio aluno que mudou depois do envio (dá para tirar). */
export const POST_MEU_MUDOU = 'aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
/** Revisão do C4: o jogo da segunda página de "Todos" (o "Ver mais"). */
export const POST_ROBO = 'aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
/** O cursor da primeira página de "Todos", na forma do hub. */
export const CURSOR_TODOS = `2027-03-09T13:00:00.000000Z|${POST_FAROL}`

const post = (id, title, authorNickname, className, patch = {}) => ({
  id,
  title,
  authorNickname,
  className,
  mine: false,
  state: 'no_mural',
  createdAt: '2027-03-09T14:00:00.000Z',
  reason: null,
  ...patch,
})

/**
 * `?visao=todos|turma|meus&cursor=` → a lista do mural. "Todos" tem duas páginas (revisão do C4: o
 * "Ver mais" com o cursor do hub); "Meus" tem o esperando, o recusado com o motivo e o que mudou.
 * @param {string} view
 * @param {string | null} [cursor]
 */
export function wallList(view, cursor = null) {
  const base = { schoolName: ESCOLA, canPublish: true, paused: false, view, nextCursor: null }
  if (view === 'meus')
    return {
      ...base,
      items: [
        post(POST_MEU, 'A chave do farol', 'Raio A.', '5º ano B', {
          mine: true,
          state: 'esperando',
        }),
        post(POST_MUDOU, 'Pizzaria das frações', 'Raio A.', '5º ano B', {
          mine: true,
          state: 'recusado',
          reason: 'Falta o farol apagar quando recomeça.',
        }),
        post(POST_MEU_MUDOU, 'A pista de corrida', 'Raio A.', '5º ano B', {
          mine: true,
          state: 'mudou',
        }),
      ],
    }
  const farol = post(POST_FAROL, 'O farol que pisca', 'Cometa B.', '5º ano B')
  if (view === 'turma') return { ...base, items: [farol] }
  if (cursor === CURSOR_TODOS)
    return { ...base, items: [post(POST_ROBO, 'O robô que dança', 'Lua P.', '3º ano A')] }
  return {
    ...base,
    items: [farol, post(POST_NAVE, 'A nave que desvia', 'Estrela M.', '4º ano A')],
    nextCursor: CURSOR_TODOS,
  }
}

/** O jogo aprovado, como o BFF devolve depois de conferir os bytes (um projeto em branco). */
export const WALL_GAME = {
  formatVersion: 2,
  projectTools: [],
  id: '99999999-9999-4999-8999-999999999999',
  name: 'O farol que pisca',
  createdAt: 1796540529076,
  updatedAt: 1796540529076,
  mode: 'blocks',
  files: {
    'index.html':
      '<!doctype html>\n<html lang="pt-BR">\n  <head>\n    <meta charset="UTF-8" />\n    <title>O farol que pisca</title>\n    <link rel="stylesheet" href="style.css" />\n  </head>\n  <body>\n    <script src="script.js"></script>\n  </body>\n</html>\n',
    'style.css': '',
    'script.js': '',
  },
  extraFiles: [],
  assets: [],
  ir: {
    version: 2,
    html: [],
    css: [],
    behavior: { start: [], events: [], loops: [] },
    extensions: [],
  },
  blocksState: { blocks: { languageVersion: 0, blocks: [] } },
  installedExtensions: [],
}

/**
 * O BFF falso do mural: a lista (`?visao=`), jogar e tirar o envio; `null` = não é rota do mural.
 * @param {string} path
 * @param {string} method
 * @param {URLSearchParams} [search]
 */
export function wallApi(path, method, search) {
  if (path === '/api/escola/mural' && method === 'GET')
    return { body: wallList(search?.get('visao') ?? 'todos', search?.get('cursor') ?? null) }
  if (path === `/api/escola/mural/${POST_FAROL}/jogar` && method === 'POST')
    return { body: { post: wallList('todos').items[0], project: WALL_GAME } }
  if (path === `/api/escola/mural/${POST_NAVE}/jogar` && method === 'POST')
    return { status: 404, body: { error: { code: 'SCHOOL_WALL_POST_NOT_FOUND' } } }
  if (
    (path === `/api/escola/mural/${POST_MEU}/cancelar` ||
      path === `/api/escola/mural/${POST_MEU_MUDOU}/cancelar`) &&
    method === 'POST'
  )
    return { body: { withdrawn: true } }
  return null
}
