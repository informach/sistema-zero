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
/** D2: o jogo de Python e o do Estúdio Pro na segunda página de "Todos". */
export const POST_TARTARUGA = 'aaaaaaa4-aaaa-4aaa-8aaa-aaaaaaaaaaa4'
export const POST_PRO = 'aaaaaaa5-aaaa-4aaa-8aaa-aaaaaaaaaaa5'
/** A versão de cada envio que o BFF devolve com o jogo (a decisão do Python repete as duas). */
export const WALL_VERSION = { revision: 3, contentFingerprint: `v2:${'c'.repeat(64)}` }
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
    return {
      ...base,
      items: [
        post(POST_ROBO, 'O robô que dança', 'Lua P.', '3º ano A'),
        post(POST_TARTARUGA, 'A tartaruga que desenha', 'Vento C.', '5º ano A'),
        post(POST_PRO, 'A corrida no Pro', 'Pedra L.', '5º ano A'),
      ],
    }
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
 * D2: o jogo de Python (o documento da versão 3) e o do Estúdio Pro, como o BFF devolve depois de
 * ler e conferir os bytes. O ambiente do Python depende dos bytes do catálogo, que a prova não tem:
 * o BFF falso responde 503 ao `/ambiente` e a prova confere o pedido (o envio, a prova da sessão,
 * nenhum projeto no corpo). O Pro devolve um artefato isolado servido pela própria prova.
 */
export const WALL_PYTHON_GAME = {
  formatVersion: 3,
  runtime: {
    profileId: 'python-test',
    releaseId: 'test-1',
    manifestSha256: '36b90fa07da53401185263ce543df78321a41532f2020cb1d53233f3d9688e73',
  },
  id: 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3',
  name: 'A tartaruga que desenha',
  createdAt: 1796559589937,
  updatedAt: 1796559589937,
  projectTools: [],
  installedExtensions: [],
  assets: [],
  programmingLanguage: 'python',
  kind: 'classic',
  mode: 'blocks',
  files: {
    'main.py': '',
    'requirements.txt': '',
  },
  python: {
    entrypoint: 'main.py',
    dependencyLock: {
      lockVersion: 1,
      target: 'browser',
      pythonVersion: '3.14.2',
      runtimeManifestSha256: '36b90fa07da53401185263ce543df78321a41532f2020cb1d53233f3d9688e73',
      requirementsSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      packages: [],
    },
  },
  ir: null,
  blocksState: null,
}

export const WALL_PRO_GAME = {
  formatVersion: 3,
  runtime: {
    profileId: 'javascript-test',
    releaseId: 'test-1',
    manifestSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  },
  id: 'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4',
  name: 'A corrida no Pro',
  createdAt: 10,
  updatedAt: 20,
  projectTools: [],
  installedExtensions: [],
  assets: [],
  programmingLanguage: 'javascript',
  kind: 'pro',
  mode: 'code',
  files: {
    'index.html': '<canvas></canvas>',
    'style.css': 'body{}',
    'script.js': 'let n = 1',
  },
  extraFiles: [
    {
      name: 'helpers.ts',
      language: 'typescript',
      content: 'export const n = 2',
    },
  ],
  tree: {
    src: {
      kind: 'dir',
    },
    'src/main.ts': {
      kind: 'file',
      content: 'console.log(42)',
    },
  },
  proMeta: {
    templateId: 'vanilla-js',
    devScript: 'dev',
  },
  ir: null,
  blocksState: null,
}

/** O artefato do Pro (a prova serve o `index.html` na própria origem). */
export const WALL_PRO_ARTIFACT_ID = 'd'.repeat(64)
export function wallProArtifact(origin) {
  return {
    id: WALL_PRO_ARTIFACT_ID,
    url: `${origin}/v1/artifacts/${WALL_PRO_ARTIFACT_ID}/index.html`,
    sha256: 'e'.repeat(64),
    expiresAt: 4_102_444_800_000,
  }
}

/**
 * O BFF falso do mural: a lista (`?visao=`), jogar e tirar o envio; `null` = não é rota do mural.
 * @param {string} path
 * @param {string} method
 * @param {URLSearchParams} [search]
 * @param {string} [origin] D2: a origem da prova (o artefato do Pro é servido por ela).
 */
export function wallApi(path, method, search, origin) {
  if (path === '/api/escola/mural' && method === 'GET')
    return { body: wallList(search?.get('visao') ?? 'todos', search?.get('cursor') ?? null) }
  if (path === `/api/escola/mural/${POST_FAROL}/jogar` && method === 'POST')
    return { body: { post: wallList('todos').items[0], project: WALL_GAME, version: WALL_VERSION } }
  const second = wallList('todos', CURSOR_TODOS).items
  if (path === `/api/escola/mural/${POST_TARTARUGA}/jogar` && method === 'POST')
    return { body: { post: second[1], project: WALL_PYTHON_GAME, version: WALL_VERSION } }
  if (path === `/api/escola/mural/${POST_PRO}/jogar` && method === 'POST')
    return { body: { post: second[2], project: WALL_PRO_GAME, version: WALL_VERSION } }
  if (path === `/api/escola/mural/${POST_TARTARUGA}/ambiente` && method === 'POST')
    return { status: 503, body: { error: { code: 'SCHOOL_WALL_RUNTIME_UNAVAILABLE' } } }
  if (path === `/api/escola/mural/${POST_PRO}/pro` && method === 'POST')
    return { body: { artifact: wallProArtifact(origin ?? 'http://127.0.0.1') } }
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
